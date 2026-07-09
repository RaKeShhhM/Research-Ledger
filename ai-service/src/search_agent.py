"""
search_agent.py
---------------
Responsible for ONE job: given a query string, go fetch relevant,
reliable sources from the web using Tavily.

Why Tavily instead of a generic search API? Tavily is built specifically
for LLM apps -- it returns cleaned, pre-summarized page content instead
of raw HTML, which saves us a ton of scraping/parsing work.
"""

from tavily import TavilyClient
from src.config import TAVILY_API_KEY, RESULTS_PER_SUBTOPIC

client = TavilyClient(api_key=TAVILY_API_KEY)


def search_web(query: str, max_results: int = RESULTS_PER_SUBTOPIC) -> list[dict]:
    """
    Searches the web for a given query.

    Returns a list of dicts, each shaped like:
        {
            "title": "...",
            "url": "...",
            "content": "...",   # cleaned excerpt of the page
        }
    """
    response = client.search(
        query=query,
        search_depth="advanced",   # "advanced" = better quality, still free tier
        max_results=max_results,
        include_answer=False,
    )

    sources = []
    for result in response.get("results", []):
        sources.append({
            "title": result.get("title", "Untitled source"),
            "url": result.get("url", ""),
            "content": result.get("content", ""),
        })
    return sources
