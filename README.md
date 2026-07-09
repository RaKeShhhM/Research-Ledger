# Research Ledger — AI Research Assistant

An AI-powered research assistant that takes a topic, autonomously searches
the web, deduplicates and synthesizes what it finds, and streams back a
structured, cited report in real time — built as a mini Perplexity +
NotebookLM, using only free tools and APIs.

Ask a question. Watch it plan sub-topics, search the web, embed and
deduplicate sources, and write a cited report — live, token by token.

---

## What it does

- Takes any research topic and breaks it into focused sub-questions
- Searches the web for each sub-question (Tavily)
- Chunks and embeds every source locally, automatically skipping
  near-duplicate content across sources (ChromaDB + sentence-transformers)
- Synthesizes a structured, cited markdown report (Groq / Llama 3.3),
  streamed live to the browser
- Saves reports to your account history, exportable as PDF, shareable
  via a public read-only link

## Architecture

Three services, each with a single clear responsibility:

```mermaid
flowchart LR
    subgraph Browser
        A[React + Vite<br/>Login · Dashboard · Report Viewer]
    end

    subgraph Node["Node / Express — server/"]
        B[Auth · JWT]
        C[MongoDB<br/>Users + Report History]
        D[AI Service Client]
    end

    subgraph Python["Python / FastAPI — ai-service/"]
        E[Pipeline Orchestrator]
        F[Plan] --> G[Search] --> H[Embed + Dedupe] --> I[Write]
    end

    A -- "REST + NDJSON stream" --> B
    B --> C
    B --> D
    D -- "REST + NDJSON stream" --> E
    E --> F
    I -- "Groq LLM" --> J[(Groq)]
    G -- "web search" --> K[(Tavily)]
    H -- "local embeddings" --> L[(ChromaDB)]
```

**The boundary that matters:** Node never talks to Groq, Tavily, or
ChromaDB directly — it only ever talks to `ai-service` over HTTP, the
same way it would call any third-party API. **Node owns users and
history. Python owns research generation.**

## The AI pipeline, in detail

```mermaid
sequenceDiagram
    participant U as User
    participant N as Node/Express
    participant F as FastAPI
    participant T as Tavily
    participant C as ChromaDB (local)
    participant G as Groq LLM

    U->>N: POST /api/reports/stream {topic}
    N->>F: POST /research/stream {topic}
    F->>G: Break topic into sub-questions
    G-->>F: 4 focused sub-questions
    F-->>N: {"type":"status", "message":"Sub-topics: ..."}
    loop for each sub-question
        F->>T: search_web(sub-question)
        T-->>F: cleaned source excerpts
        F-->>N: {"type":"status", "message":"Searching: ..."}
    end
    loop for each source chunk
        F->>C: embed + check nearest neighbor
        C-->>F: distance (duplicate or not)
        F-->>N: {"type":"status", "message":"Embedded: X added, Y skipped"}
    end
    F->>C: retrieve top-K relevant chunks per sub-topic
    F->>G: stream_llm(synthesis prompt)
    loop token by token
        G-->>F: next token
        F-->>N: {"type":"token", "content":"..."}
        N-->>U: forwarded live
    end
    F-->>N: {"type":"done", "report": "full markdown"}
    N->>N: save report to MongoDB
    N-->>U: {"type":"saved", "reportId": "..."}
```

Every arrow from FastAPI back to Node is one line of NDJSON (newline-
delimited JSON) — no SSE library, no WebSocket, just `\n`-separated
JSON objects that both the Node proxy and the React client parse with
a plain `ReadableStream` reader.

## Tech stack

| Layer | Choice | Why |
|---|---|---|
| AI orchestration | LangChain (Python) | Multi-agent pipeline: plan → search → retrieve → write |
| LLM | Groq (Llama 3.3 70B) | Free, very fast inference |
| Web search | Tavily | Built for LLM agents — pre-cleaned excerpts, not raw HTML |
| Embeddings | sentence-transformers (local) | Free, runs on CPU, no API calls |
| Vector store | ChromaDB (local) | Free, open-source, powers dedup + retrieval |
| AI service | FastAPI | Thin HTTP wrapper around the pipeline, with NDJSON streaming |
| Backend | Node / Express | Auth (JWT), MongoDB, proxies the AI service's stream |
| Database | MongoDB Atlas (free tier) | Users + report history |
| Frontend | React + Vite | Dashboard, live streaming report view, markdown editor |
| PDF export | Puppeteer + marked | Renders report markdown to a real PDF on demand |

Every single piece of this stack has a free tier or is fully open-source
and self-hosted — there's no paid dependency anywhere in the project.

## Project structure

```
ai-research-assistant/
├── ai-service/          # Python + FastAPI -- the AI pipeline
│   ├── api.py             # HTTP + streaming endpoints
│   ├── cli.py              # standalone CLI for local testing
│   └── src/
│       ├── pipeline.py       # plan -> search -> dedupe/retrieve -> write
│       ├── search_agent.py    # Tavily wrapper
│       ├── llm_client.py       # Groq wrapper (blocking + streaming)
│       ├── vector_store.py      # chunking, embedding, dedup, retrieval
│       └── config.py             # settings + API key validation
│
├── server/              # Node + Express -- auth, history, proxy
│   └── src/
│       ├── models/           # User, Report (Mongoose schemas)
│       ├── controllers/       # auth + report business logic
│       ├── routes/             # URL -> controller mapping
│       ├── middleware/          # JWT auth guard
│       └── services/             # aiServiceClient (calls FastAPI), pdfService
│
└── client/              # React + Vite -- the UI
    └── src/
        ├── pages/           # Login, Register, Dashboard, ReportPage, PublicReportPage
        ├── components/       # Layout, Sidebar, StageTimeline, ReportViewer
        ├── context/            # AuthContext (JWT + user session)
        └── api/                 # client.js (REST), stream.js (NDJSON parsing)
```

## Features

- **Auth** — JWT-based register/login, passwords hashed with bcrypt
- **Live streaming generation** — watch the pipeline's 4 real stages
  (Plan → Search → Embed/Dedupe → Write) complete in real time, with
  the report itself streaming in token by token
- **Deduplication** — near-duplicate source content is detected via
  embedding similarity and skipped before it ever reaches the LLM
- **Report history** — every generated report is saved and browsable
- **Markdown editor** — preview/edit toggle on any saved report
- **PDF export** — download any report as a real PDF
- **Share links** — make a report public via a short link, no login
  required to view it
- **Delete** — remove reports you no longer need, from the sidebar or
  the report page itself

## Getting started

You'll need free API keys for **Groq** and **Tavily**, plus a free
**MongoDB Atlas** cluster.

### Quick start

```bash
# Terminal 1 -- AI service
cd ai-service
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # add GROQ_API_KEY and TAVILY_API_KEY
uvicorn api:app --reload --port 8000

# Terminal 2 -- Node server
cd server
npm install
cp .env.example .env   # add MONGO_URI and JWT_SECRET
npm run dev

# Terminal 3 -- React client
cd client
npm install
cp .env.example .env
npm run dev
```

Open http://localhost:5173, register an account, and ask a research question.

## Deployment

See `DEPLOYMENT.md` for a full free-tier deployment guide (Render for
both backends, Vercel for the client, MongoDB Atlas for the database).

## License

MIT