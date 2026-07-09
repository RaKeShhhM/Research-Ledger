/**
 * stream.js
 * ---------
 * Handles the one request that isn't a simple JSON round-trip: report
 * generation. The Node backend sends back NDJSON (one JSON object per
 * line) as the pipeline progresses. This function reads the response
 * body as a stream and calls onEvent() for each parsed line as it
 * arrives -- this is what makes the UI feel live instead of frozen.
 */

import { API_URL } from "./client";

export async function streamReportGeneration(topic, token, onEvent) {
  const res = await fetch(`${API_URL}/api/reports/stream`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ topic }),
  });

  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Failed to start report generation");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop(); // last line may be incomplete -- wait for more data

    for (const line of lines) {
      if (!line.trim()) continue;
      try {
        onEvent(JSON.parse(line));
      } catch {
        // Ignore any malformed line rather than crashing the whole stream
      }
    }
  }
}
