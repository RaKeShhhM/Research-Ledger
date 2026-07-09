"""
llm_client.py
-------------
Single point of contact with the LLM (Groq). Every "agent" in our
pipeline (planner, writer, etc.) reuses this same client instead of
each creating its own connection.
"""

from langchain_groq import ChatGroq
from src.config import GROQ_API_KEY, GROQ_MODEL

llm = ChatGroq(
    api_key=GROQ_API_KEY,
    model=GROQ_MODEL,
    temperature=0.3,   # lower temperature = more focused, factual output
)


def ask_llm(prompt: str) -> str:
    """Sends a prompt to the LLM and returns its text response."""
    response = llm.invoke(prompt)
    return response.content


def stream_llm(prompt: str):
    """
    Same as ask_llm, but yields the response token-by-token as it's
    generated instead of waiting for the full response. Used by the
    streaming API endpoint so the frontend can show live progress
    instead of a blank screen for 30+ seconds.
    """
    for chunk in llm.stream(prompt):
        if chunk.content:
            yield chunk.content
