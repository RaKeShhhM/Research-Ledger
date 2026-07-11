"""
api.py
------
This is the Phase 3 addition: it exposes the existing Phase 1-2 pipeline
(src/pipeline.py) as an HTTP microservice using FastAPI, so the Node.js
backend can call it over the network instead of running Python directly.

Why a separate microservice instead of rewriting the pipeline in Node?
LangChain, Tavily, ChromaDB, and sentence-transformers all have more
mature Python support -- this lets us keep that working code as-is,
and Node just becomes a client of this service (same pattern as calling
any third-party API).

Run this with:
    uvicorn api:app --reload --port 8000

Once running, the Node backend will POST to:
    http://localhost:8000/research
"""

# Override sqlite3 with pysqlite3 if available (important for hosting platforms with older SQLite)
try:
    __import__('pysqlite3')
    import sys
    sys.modules['sqlite3'] = sys.modules.pop('pysqlite3')
except ImportError:
    pass

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
import json

from src.config import validate_config
from src.pipeline import run_pipeline, run_pipeline_stream

app = FastAPI(title="AI Research Assistant - AI Service")

# In production this service is only ever called by the Node backend,
# not the browser directly -- but allowing all origins in dev makes it
# easy to test this endpoint directly from a browser or tool if needed.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# --- Request / response shapes -------------------------------------------
# Pydantic models here do the same job as a Mongoose schema does on the
# Node side: they validate incoming data and document the expected shape.

class ResearchRequest(BaseModel):
    topic: str


class ResearchResponse(BaseModel):
    topic: str
    report: str


# --- Routes ----------------------------------------------------------------

@app.get("/health")
def health_check():
    """Simple endpoint the Node backend can ping to confirm this service is up."""
    return {"status": "ok"}


@app.post("/research", response_model=ResearchResponse)
def create_research_report(request: ResearchRequest):
    """
    Runs the full plan -> search -> dedupe/retrieve -> write pipeline
    for the given topic and returns the resulting markdown report.

    This is a synchronous/blocking call by design for Phase 3 -- it can
    take 20-60 seconds depending on topic complexity. Phase 4 will add
    streaming so the frontend can show live progress instead of waiting.
    """
    if not request.topic or not request.topic.strip():
        raise HTTPException(status_code=400, detail="Topic must not be empty")

    try:
        validate_config()
        report = run_pipeline(request.topic)
        return ResearchResponse(topic=request.topic, report=report)
    except EnvironmentError as e:
        # Missing API keys -- a config problem, not the caller's fault
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Pipeline failed: {str(e)}")


@app.post("/research/stream")
def create_research_report_stream(request: ResearchRequest):
    """
    Same pipeline as /research, but streams progress as NDJSON
    (newline-delimited JSON) instead of waiting for the full result.

    Each line is one JSON object, one of:
        {"type": "status", "message": "..."}
        {"type": "token", "content": "..."}
        {"type": "done", "report": "..."}
        {"type": "error", "message": "..."}

    NDJSON (rather than full SSE) keeps this simple: the Node backend
    just pipes these lines through, and the React frontend parses each
    line as it arrives using a basic ReadableStream reader.
    """
    if not request.topic or not request.topic.strip():
        raise HTTPException(status_code=400, detail="Topic must not be empty")

    def event_generator():
        try:
            validate_config()
            for event in run_pipeline_stream(request.topic):
                yield json.dumps(event) + "\n"
        except Exception as e:
            yield json.dumps({"type": "error", "message": str(e)}) + "\n"

    return StreamingResponse(event_generator(), media_type="application/x-ndjson")
