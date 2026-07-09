"""
pipeline.py
-----------
This is the orchestrator. It runs four stages in order:

  1. PLAN     -> break the user's topic into focused sub-questions
  2. SEARCH   -> fetch sources for each sub-question (Tavily)
  3. DEDUPE + RETRIEVE -> embed all source chunks, drop near-duplicates,
                          keep only the most relevant chunks per sub-topic
  4. WRITE    -> synthesize the deduplicated, relevant chunks into one
                 cited markdown report

Stage 3 is the Phase 2 addition -- this is what turns "dump everything
into the prompt" into proper Retrieval-Augmented Generation (RAG).
"""

from rich.console import Console
from src.config import NUM_SUBTOPICS, RETRIEVAL_TOP_K
from src.llm_client import ask_llm, stream_llm
from src.search_agent import search_web
from src.vector_store import ResearchVectorStore

console = Console()


def plan_subtopics(topic: str) -> list[str]:
    """Stage 1: Ask the LLM to break the topic into sub-questions."""
    prompt = f"""You are a research planning assistant.
Break the following topic into exactly {NUM_SUBTOPICS} focused,
non-overlapping sub-questions that together give a complete picture
of the topic. Return ONLY a numbered list, nothing else.

Topic: "{topic}"
"""
    raw = ask_llm(prompt)

    # Parse numbered list lines like "1. What is X?" into clean strings
    subtopics = []
    for line in raw.strip().split("\n"):
        line = line.strip()
        if line and line[0].isdigit():
            # Strip the leading "1. " / "1) " etc.
            cleaned = line.split(".", 1)[-1].split(")", 1)[-1].strip()
            if cleaned:
                subtopics.append(cleaned)

    return subtopics[:NUM_SUBTOPICS] if subtopics else [topic]


def gather_sources(subtopics: list[str]) -> dict[str, list[dict]]:
    """Stage 2: Search the web for each sub-question."""
    all_sources = {}
    for sub in subtopics:
        console.log(f"[cyan]Searching:[/cyan] {sub}")
        all_sources[sub] = search_web(sub)
    return all_sources


def dedupe_and_retrieve(
    sources_by_subtopic: dict[str, list[dict]]
) -> dict[str, list[dict]]:
    """
    Stage 3: Embeds every source chunk into a vector store, automatically
    skipping near-duplicate content, then retrieves only the most relevant
    chunks per sub-topic for the writer to use.
    """
    store = ResearchVectorStore()
    retrieved_by_subtopic = {}

    for subtopic, sources in sources_by_subtopic.items():
        added, skipped = store.add_sources(subtopic, sources)
        console.log(
            f"[cyan]Embedded:[/cyan] {subtopic} "
            f"-> [green]{added} chunks added[/green], "
            f"[yellow]{skipped} duplicates skipped[/yellow]"
        )

    for subtopic in sources_by_subtopic:
        retrieved_by_subtopic[subtopic] = store.retrieve(subtopic, top_k=RETRIEVAL_TOP_K)

    return retrieved_by_subtopic


def build_report_prompt(topic: str, sources_by_subtopic: dict[str, list[dict]]) -> str:
    """
    Builds the final synthesis prompt from deduplicated, retrieved chunks.
    Shared by both write_report() (blocking) and run_pipeline_stream()
    (token-by-token), so there's exactly one place that defines what
    the writer prompt looks like.
    """
    reference_list = []
    context_blocks = []
    counter = 1

    for subtopic, sources in sources_by_subtopic.items():
        block_lines = [f"### Sub-topic: {subtopic}"]
        for src in sources:
            reference_list.append(f"[{counter}] {src['title']} - {src['url']}")
            block_lines.append(
                f"Source [{counter}] ({src['title']}): {src['content']}"
            )
            counter += 1
        context_blocks.append("\n".join(block_lines))

    context = "\n\n".join(context_blocks)
    references = "\n".join(reference_list)

    return f"""You are a research report writer. Using ONLY the source
material below, write a well-structured markdown report on the topic:
"{topic}"

Requirements:
- Use markdown headings (##, ###) to organize sections
- Cite sources inline using [1], [2] etc. matching the reference numbers below
- Do not invent facts that aren't in the sources
- End with a "## References" section listing all sources used

SOURCE MATERIAL:
{context}

REFERENCE LIST (use these exact numbers when citing):
{references}
"""


def write_report(topic: str, sources_by_subtopic: dict[str, list[dict]]) -> str:
    """
    Stage 4 (blocking): Feed the deduplicated, retrieved chunks to the
    LLM and ask it to write a structured, cited markdown report.
    """
    prompt = build_report_prompt(topic, sources_by_subtopic)
    return ask_llm(prompt)


def run_pipeline(topic: str) -> str:
    """Runs the full pipeline (plan -> search -> dedupe/retrieve -> write) and returns the final markdown report."""
    console.log(f"[bold green]Planning sub-topics for:[/bold green] {topic}")
    subtopics = plan_subtopics(topic)
    console.log(f"[bold]Sub-topics:[/bold] {subtopics}")

    sources_by_subtopic = gather_sources(subtopics)

    console.log("[bold green]Embedding sources + removing duplicates...[/bold green]")
    retrieved_by_subtopic = dedupe_and_retrieve(sources_by_subtopic)

    console.log("[bold green]Writing final report...[/bold green]")
    report = write_report(topic, retrieved_by_subtopic)

    return report


def run_pipeline_stream(topic: str):
    """
    Same four stages as run_pipeline(), but implemented as a generator
    so the API layer can forward live progress to the frontend instead
    of the caller waiting 30-60 seconds for one final response.

    Yields dicts of two shapes:
        {"type": "status", "message": "..."}   -- a stage update
        {"type": "token", "content": "..."}     -- one piece of the report as it's written
        {"type": "done", "report": "..."}       -- the final, complete report
    """
    yield {"type": "status", "message": f"Planning sub-topics for: {topic}"}
    subtopics = plan_subtopics(topic)
    yield {"type": "status", "message": f"Sub-topics: {', '.join(subtopics)}"}

    sources_by_subtopic = {}
    for sub in subtopics:
        yield {"type": "status", "message": f"Searching: {sub}"}
        sources_by_subtopic[sub] = search_web(sub)

    yield {"type": "status", "message": "Embedding sources + removing duplicates..."}
    store = ResearchVectorStore()
    retrieved_by_subtopic = {}

    for subtopic, sources in sources_by_subtopic.items():
        added, skipped = store.add_sources(subtopic, sources)
        yield {
            "type": "status",
            "message": f"Embedded: {subtopic} -> {added} chunks added, {skipped} duplicates skipped",
        }

    for subtopic in sources_by_subtopic:
        retrieved_by_subtopic[subtopic] = store.retrieve(subtopic, top_k=RETRIEVAL_TOP_K)

    yield {"type": "status", "message": "Writing final report..."}
    prompt = build_report_prompt(topic, retrieved_by_subtopic)

    full_report = ""
    for token in stream_llm(prompt):
        full_report += token
        yield {"type": "token", "content": token}

    yield {"type": "done", "report": full_report}
