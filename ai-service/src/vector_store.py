"""
vector_store.py
----------------
This is the Phase 2 addition. It gives us real RAG (Retrieval-Augmented
Generation) instead of just stuffing raw search results into a prompt.

Three jobs:
  1. CHUNK   -> split long source text into small, focused pieces
  2. EMBED + DEDUP -> convert chunks to vectors, skip near-duplicates
  3. RETRIEVE -> for each sub-topic, pull back only the most relevant,
                 already-deduplicated chunks

Why this matters: if 3 sources all say roughly the same thing about a
sub-topic, without this step the LLM would see that fact 3 times
(wasted tokens, sometimes repetitive-sounding output). With this step,
near-duplicate chunks are detected via embedding similarity and only
one copy makes it into the context sent to the LLM.

Everything here runs 100% locally and free -- sentence-transformers
downloads a small model once and runs on CPU, no API calls involved.
"""

import os
import uuid
import chromadb
from chromadb.utils import embedding_functions

from src.config import (
    CHUNK_SIZE,
    DEDUP_SIMILARITY_THRESHOLD,
    RETRIEVAL_TOP_K,
    EMBEDDING_MODEL,
)

from chromadb.api.types import Documents, Embeddings, EmbeddingFunction

class LocalHashingEmbeddingFunction(EmbeddingFunction):
    """
    A 100% offline, zero-network fallback embedding function.
    Uses scikit-learn's HashingVectorizer to convert text chunks into fixed-size
    numerical vectors without downloading any files or making any HTTP requests.
    """
    def __init__(self, n_features: int = 384):
        from sklearn.feature_extraction.text import HashingVectorizer
        self.vectorizer = HashingVectorizer(n_features=n_features)

    def __call__(self, input: Documents) -> Embeddings:
        # transform returns a sparse matrix; convert to dense list of floats
        return self.vectorizer.transform(input).toarray().tolist()

# Dynamically select embedding function. Hugging Face Inference API is used if API key is provided,
# which avoids loading PyTorch and local models in RAM-constrained environments like Render.
# If the local network blocks Hugging Face completely, the user can set USE_OFFLINE_EMBEDDINGS=true
# to use a local HashingVectorizer.
hf_api_key = os.getenv("HUGGINGFACE_API_KEY")
use_offline = os.getenv("USE_OFFLINE_EMBEDDINGS", "false").lower() == "true"

if use_offline:
    _embedding_fn = LocalHashingEmbeddingFunction()
elif hf_api_key:
    _embedding_fn = embedding_functions.HuggingFaceEmbeddingFunction(
        api_key=hf_api_key,
        model_name="sentence-transformers/all-MiniLM-L6-v2"
    )
else:
    try:
        # Fallback to local SentenceTransformer (requires sentence-transformers package to be installed)
        _embedding_fn = embedding_functions.SentenceTransformerEmbeddingFunction(
            model_name=EMBEDDING_MODEL
        )
    except Exception:
        # If PyTorch is broken or download fails, fall back to offline hashing
        _embedding_fn = LocalHashingEmbeddingFunction()


def chunk_text(text: str, max_chars: int = CHUNK_SIZE) -> list[str]:
    """
    Splits a block of text into smaller chunks, breaking on sentence
    boundaries so we don't cut a sentence in half mid-thought.
    """
    sentences = text.replace("\n", " ").split(". ")
    chunks = []
    current = ""

    for sentence in sentences:
        if len(current) + len(sentence) < max_chars:
            current += sentence + ". "
        else:
            if current.strip():
                chunks.append(current.strip())
            current = sentence + ". "

    if current.strip():
        chunks.append(current.strip())

    # Filter out tiny fragments that aren't useful on their own
    return [c for c in chunks if len(c) > 20]


class ResearchVectorStore:
    """
    A fresh, in-memory vector store for a single research run.
    (In-memory is intentional for Phase 2 -- Phase 3 will switch this
    to a persistent per-report store tied to the database record.)
    """

    def __init__(self):
        self.client = chromadb.Client()
        # Unique collection name avoids collisions if multiple reports
        # ever run in the same process.
        self.collection = self.client.create_collection(
            name=f"research_{uuid.uuid4().hex[:8]}",
            embedding_function=_embedding_fn,
        )
        self._chunk_count = 0

    def add_sources(self, subtopic: str, sources: list[dict]) -> tuple[int, int]:
        """
        Chunks and embeds all sources for a sub-topic, skipping any
        chunk that's a near-duplicate of something already stored.

        Returns (num_added, num_skipped_as_duplicate) -- useful for
        showing the dedup effect happening.
        """
        added, skipped = 0, 0

        for source in sources:
            for chunk in chunk_text(source["content"]):
                if self._is_duplicate(chunk):
                    skipped += 1
                    continue

                self.collection.add(
                    documents=[chunk],
                    metadatas=[{
                        "subtopic": subtopic,
                        "title": source["title"],
                        "url": source["url"],
                    }],
                    ids=[f"chunk_{self._chunk_count}"],
                )
                self._chunk_count += 1
                added += 1

        return added, skipped

    def _is_duplicate(self, chunk: str) -> bool:
        """Checks if a chunk is near-identical to something already stored."""
        if self._chunk_count == 0:
            return False

        result = self.collection.query(query_texts=[chunk], n_results=1)
        distances = result.get("distances", [[]])[0]

        if not distances:
            return False

        # Lower distance = more similar. Below threshold = treat as duplicate.
        return distances[0] < DEDUP_SIMILARITY_THRESHOLD

    def retrieve(self, subtopic: str, top_k: int = RETRIEVAL_TOP_K) -> list[dict]:
        """
        Pulls back the top_k most relevant (already-deduplicated) chunks
        for a given sub-topic, ranked by embedding similarity.
        """
        if self._chunk_count == 0:
            return []

        result = self.collection.query(
            query_texts=[subtopic],
            n_results=min(top_k, self._chunk_count),
        )

        chunks = []
        docs = result.get("documents", [[]])[0]
        metas = result.get("metadatas", [[]])[0]

        for doc, meta in zip(docs, metas):
            chunks.append({
                "content": doc,
                "title": meta.get("title", ""),
                "url": meta.get("url", ""),
            })
        return chunks
