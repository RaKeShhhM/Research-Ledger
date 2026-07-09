/**
 * reportController.js
 * --------------------
 * Ties everything together: calls the AI service to generate a report,
 * saves it to MongoDB against the logged-in user, and provides history
 * endpoints for the dashboard.
 */

import crypto from "crypto";
import Report from "../models/Report.js";
import { generateResearchReport, streamResearchReport } from "../services/aiServiceClient.js";
import { renderReportToPdf } from "../services/pdfService.js";

export async function createReport(req, res) {
  try {
    const { topic } = req.body;

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: "topic is required" });
    }

    // This calls the Python FastAPI service and waits for the full report.
    // Phase 4 will replace this blocking call with streaming.
    const content = await generateResearchReport(topic);

    const report = await Report.create({
      user: req.userId,
      topic,
      content,
    });

    res.status(201).json({ report });
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
}

export async function listReports(req, res) {
  try {
    // Only return this user's own reports, most recent first.
    // Excluding "content" here keeps the history list lightweight --
    // the full report is fetched separately when a user opens one.
    const reports = await Report.find({ user: req.userId })
      .select("topic createdAt")
      .sort({ createdAt: -1 });

    res.json({ reports });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch reports", details: err.message });
  }
}

export async function getReport(req, res) {
  try {
    const report = await Report.findOne({ _id: req.params.id, user: req.userId });

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    res.json({ report });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch report", details: err.message });
  }
}

/**
 * Permanently deletes a report. Scoped to req.userId (same pattern as
 * every other lookup here) so a user can only ever delete their own
 * reports, never guess another user's report id and remove it.
 */
export async function deleteReport(req, res) {
  try {
    const report = await Report.findOneAndDelete({ _id: req.params.id, user: req.userId });

    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete report", details: err.message });
  }
}

/**
 * Generates a PDF of a report and streams it back as a file download.
 * The PDF is generated on demand rather than stored -- reports are
 * small enough, and this way editing/regenerating never leaves a
 * stale PDF lying around.
 */
export async function exportPdf(req, res) {
  try {
    const report = await Report.findOne({ _id: req.params.id, user: req.userId });
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    const pdfBuffer = await renderReportToPdf(report);
    const filename = report.topic.replace(/[^a-z0-9]+/gi, "-").toLowerCase().slice(0, 60);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${filename || "report"}.pdf"`);
    res.send(pdfBuffer);
  } catch (err) {
    res.status(500).json({ error: "Failed to generate PDF", details: err.message });
  }
}

/**
 * Makes a report publicly viewable via a share link. Generates a
 * shareId the first time (idempotent after that -- re-sharing an
 * already-shared report just returns the existing link).
 */
export async function shareReport(req, res) {
  try {
    const report = await Report.findOne({ _id: req.params.id, user: req.userId });
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    if (!report.shareId) {
      report.shareId = crypto.randomBytes(6).toString("hex"); // short, URL-safe id
    }
    report.isPublic = true;
    await report.save();

    res.json({ shareId: report.shareId });
  } catch (err) {
    res.status(500).json({ error: "Failed to share report", details: err.message });
  }
}

/**
 * Revokes public access. Keeps the shareId on the document (so
 * re-sharing later reuses the same link) but flips isPublic off.
 */
export async function unshareReport(req, res) {
  try {
    const report = await Report.findOne({ _id: req.params.id, user: req.userId });
    if (!report) {
      return res.status(404).json({ error: "Report not found" });
    }

    report.isPublic = false;
    await report.save();

    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: "Failed to unshare report", details: err.message });
  }
}

/**
 * Public, unauthenticated fetch of a shared report by its shareId.
 * Only returns anything if the report is currently marked public --
 * unsharing immediately makes this 404 again even though the
 * shareId/document still exist.
 */
export async function getPublicReport(req, res) {
  try {
    const report = await Report.findOne({
      shareId: req.params.shareId,
      isPublic: true,
    }).select("topic content createdAt");

    if (!report) {
      return res.status(404).json({ error: "This report isn't available (it may not be shared)" });
    }

    res.json({ report });
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch report", details: err.message });
  }
}

/**
 * Streaming version of createReport. Proxies the NDJSON stream from the
 * FastAPI service straight through to the client so the frontend can
 * show live progress (status updates, then the report growing
 * token-by-token). Once the "done" event arrives, saves the completed
 * report to MongoDB and appends a final "saved" event with its id.
 */
export async function streamReport(req, res) {
  const { topic } = req.body;

  if (!topic || !topic.trim()) {
    return res.status(400).json({ error: "topic is required" });
  }

  res.setHeader("Content-Type", "application/x-ndjson");
  res.setHeader("Cache-Control", "no-cache");

  let buffer = "";       // holds a partial line that arrived mid-chunk
  let fullReport = "";   // accumulated from the "done" event

  try {
    const aiStream = await streamResearchReport(topic);

    aiStream.on("data", (chunk) => {
      buffer += chunk.toString();
      const lines = buffer.split("\n");
      buffer = lines.pop(); // last entry may be incomplete -- keep it for next chunk

      for (const line of lines) {
        if (!line.trim()) continue;

        const event = JSON.parse(line);
        if (event.type === "done") {
          fullReport = event.report;
        }

        // Forward the event to the client exactly as received
        res.write(line + "\n");
      }
    });

    aiStream.on("end", async () => {
      if (fullReport) {
        const report = await Report.create({
          user: req.userId,
          topic,
          content: fullReport,
        });
        res.write(JSON.stringify({ type: "saved", reportId: report._id }) + "\n");
      }
      res.end();
    });

    aiStream.on("error", (err) => {
      res.write(JSON.stringify({ type: "error", message: err.message }) + "\n");
      res.end();
    });
  } catch (err) {
    res.write(JSON.stringify({ type: "error", message: err.message }) + "\n");
    res.end();
  }
}