"""
config.py
---------
Loads API keys from the .env file and makes them available to the
rest of the app. Keeping this in one place means if a key is missing,
we fail fast with a clear error instead of a confusing crash later.
"""

import os
from dotenv import load_dotenv

# Load variables from .env into the environment
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")

# The specific free Groq model we'll use.
# llama-3.3-70b-versatile is currently free on Groq and strong for
# reasoning/synthesis tasks like report writing.
GROQ_MODEL = "llama-3.3-70b-versatile"

# How many sub-questions to break the main topic into.
NUM_SUBTOPICS = 4

# How many search results to pull per sub-question.
RESULTS_PER_SUBTOPIC = 3

# --- Phase 2: Embeddings / Dedup / RAG settings ---

# Max characters per chunk before we split source text into smaller pieces.
# Smaller chunks = more precise retrieval, but too small loses context.
CHUNK_SIZE = 400

# Cosine DISTANCE threshold below which two chunks are considered duplicates.
# ChromaDB returns distance (0 = identical, higher = more different).
# 0.15 is fairly strict -- only near-identical content gets skipped.
DEDUP_SIMILARITY_THRESHOLD = 0.15

# How many of the most relevant chunks to retrieve per sub-topic when
# writing the final report (instead of dumping everything into the prompt).
RETRIEVAL_TOP_K = 5

# Local embedding model (runs on CPU, no API key, no cost).
EMBEDDING_MODEL = "all-MiniLM-L6-v2"


def validate_config():
    """Raise a clear error early if any required key is missing."""
    missing = []
    if not GROQ_API_KEY:
        missing.append("GROQ_API_KEY")
    if not TAVILY_API_KEY:
        missing.append("TAVILY_API_KEY")

    if missing:
        raise EnvironmentError(
            f"Missing required environment variable(s): {', '.join(missing)}.\n"
            f"Copy .env.example to .env and fill in your free API keys."
        )
