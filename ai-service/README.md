# AI Research Assistant — Phase 1 + Phase 2

**Phase 1** is a working command-line tool that takes a topic, searches
the web, and produces a structured, cited markdown report.

**Phase 2** adds real RAG (Retrieval-Augmented Generation): every source
gets chunked and embedded locally, near-duplicate chunks across sources
are automatically skipped, and only the most relevant chunks per
sub-topic are sent to the LLM for writing.

No auth, no frontend, no database yet — that's Phase 3.

## Folder structure

```
research-assistant/
├── .venv/                 # Python virtual environment (you create this locally, see below)
├── .env                   # your real API keys (create this, don't commit it)
├── .env.example           # template showing which keys are needed
├── requirements.txt        # Python dependencies
├── main.py                 # CLI entry point — run this
├── src/
│   ├── config.py            # loads & validates API keys + settings
│   ├── search_agent.py       # Tavily web search wrapper
│   ├── llm_client.py          # Groq LLM wrapper
│   ├── vector_store.py         # Phase 2: chunk, embed, dedup, retrieve
│   └── pipeline.py               # orchestrates plan → search → dedupe/retrieve → write
└── reports/                # generated reports get saved here (auto-created)
```

## Setup (run these on your own machine)

1. **Create and activate the virtual environment**

   ```bash
   cd research-assistant
   python3 -m venv .venv
   ```

   Then activate it:

   macOS/Linux:
   ```bash
   source .venv/bin/activate
   ```

   Windows:
   ```bash
   .venv\Scripts\activate
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Get your free API keys**
   - Groq: https://console.groq.com/keys
   - Tavily: https://app.tavily.com

4. **Set up your `.env` file**
   ```bash
   cp .env.example .env
   ```
   Then open `.env` and paste in your two keys.

5. **Run it**
   ```bash
   python main.py "Impact of AI on renewable energy forecasting"
   ```

You should see live progress logs (planning → searching → writing),
and end up with a markdown file inside `reports/`.

We're building bottom-up so each layer is testable in isolation.

## How Phase 2's dedup actually works (for reference)

When you run `main.py`, you'll now see log lines like:

```
Embedded: What is X? -> 7 chunks added, 2 duplicates skipped
```

Here's the mechanism: each source's text is split into ~400-character
chunks (`chunk_text` in `vector_store.py`). Before adding a new chunk,
we embed it and query ChromaDB for its nearest existing neighbor. If
the distance is below `DEDUP_SIMILARITY_THRESHOLD` (0.15), it's treated
as a duplicate and skipped. Once all sources for a sub-topic are
embedded, we query the store with the sub-topic itself to retrieve the
`RETRIEVAL_TOP_K` most relevant chunks -- this is what actually gets
sent to the LLM for writing, instead of every raw source.

## Running this service directly (for local testing)

You can still run the pipeline as a standalone CLI tool:
```bash
python cli.py "your research topic"
```

Or as an HTTP API for the Node backend to call:
```bash
uvicorn api:app --reload --port 8000
```

See the top-level `../README.md` for how this fits together with the
Node/Express server and MongoDB.
