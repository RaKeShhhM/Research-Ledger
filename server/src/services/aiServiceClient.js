/**
 * aiServiceClient.js
 * ------------------
 * The Node backend doesn't run the AI pipeline itself -- it calls the
 * Python FastAPI microservice (ai-service/) over HTTP, the same way
 * you'd call any third-party API like Stripe or Tavily directly.
 *
 * This is the ONLY file that knows the AI service exists. If the AI
 * service's URL or shape ever changes, this is the only place to update.
 */

import axios from "axios";

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

/**
 * Calls the FastAPI /research endpoint and returns the generated report.
 * Throws an error with a helpful message if the AI service is unreachable
 * or returns a failure -- the route handler decides how to respond to the client.
 */
export async function generateResearchReport(topic) {
  try {
    const response = await axios.post(
      `${AI_SERVICE_URL}/research`,
      { topic },
      { timeout: 120_000 } // pipeline can take up to ~1-2 min; give it room
    );
    return response.data.report;
  } catch (err) {
    if (err.code === "ECONNREFUSED") {
      throw new Error(
        "Could not reach the AI service. Is it running? (uvicorn api:app --port 8000)"
      );
    }
    // Bubble up FastAPI's error detail if present, otherwise the raw message
    const detail = err.response?.data?.detail || err.message;
    throw new Error(`AI service error: ${detail}`);
  }
}

/**
 * Streaming version: calls the FastAPI /research/stream endpoint and
 * returns the raw Node readable stream of NDJSON lines. The route
 * handler (reportController.js) forwards these lines to the client
 * and saves the final report once it sees the "done" event.
 */
export async function streamResearchReport(topic) {
  try {
    const response = await axios.post(
      `${AI_SERVICE_URL}/research/stream`,
      { topic },
      { responseType: "stream", timeout: 0 } // no timeout -- this is a long-lived stream
    );
    return response.data;
  } catch (err) {
    if (err.code === "ECONNREFUSED") {
      throw new Error(
        "Could not reach the AI service. Is it running? (uvicorn api:app --port 8000)"
      );
    }
    throw new Error(`AI service error: ${err.message}`);
  }
}
