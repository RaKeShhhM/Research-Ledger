/**
 * pdfService.js
 * -------------
 * Converts a report's markdown content into a downloadable PDF.
 *
 * Approach: markdown -> HTML (via `marked`) -> styled HTML page ->
 * PDF (via Puppeteer, which renders the page in a real headless
 * Chromium and prints it, so it looks exactly like a browser print --
 * no separate PDF layout engine to fight with).
 *
 * Puppeteer is launched fresh per request rather than kept as a long-
 * lived singleton -- simpler to reason about, and report generation
 * is infrequent enough that the launch cost (~1s) doesn't matter here.
 */

import puppeteer from "puppeteer";
import { marked } from "marked";

function buildHtml(topic, contentHtml, createdAt) {
  // Inline styles only -- this HTML is only ever rendered once, inside
  // Puppeteer, to produce a PDF. No need for a separate stylesheet file.
  return `
<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  body {
    font-family: Georgia, "Times New Roman", serif;
    color: #2b2620;
    max-width: 720px;
    margin: 48px auto;
    line-height: 1.6;
    font-size: 14px;
  }
  h1 { font-size: 22px; margin-bottom: 4px; }
  h2 { font-size: 18px; margin-top: 28px; border-bottom: 1px solid #ddd; padding-bottom: 6px; }
  h3 { font-size: 15px; margin-top: 20px; }
  .meta { color: #777; font-size: 12px; margin-bottom: 24px; }
  a { color: #8a7038; }
  table { border-collapse: collapse; width: 100%; margin: 12px 0; }
  th, td { border: 1px solid #ddd; padding: 6px 8px; text-align: left; font-size: 13px; }
</style>
</head>
<body>
  <h1>${topic}</h1>
  <div class="meta">Generated ${new Date(createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  })}</div>
  ${contentHtml}
</body>
</html>`;
}

/**
 * Renders a report's markdown content to a PDF buffer.
 */
export async function renderReportToPdf({ topic, content, createdAt }) {
  const contentHtml = marked.parse(content);
  const html = buildHtml(topic, contentHtml, createdAt);

  const browser = await puppeteer.launch({
    headless: true,
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || undefined,
    args: ["--no-sandbox", "--disable-setuid-sandbox"], // needed in most container/CI environments
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });
    const pdfBuffer = await page.pdf({
      format: "A4",
      margin: { top: "20mm", bottom: "20mm", left: "18mm", right: "18mm" },
      printBackground: true,
    });
    // Puppeteer returns a Uint8Array here, not a true Node Buffer.
    // Express's res.send() only sends raw binary when Buffer.isBuffer()
    // is true -- otherwise it silently JSON-encodes the object, which
    // produces a file that LOOKS downloaded but isn't valid PDF bytes.
    // Wrapping it here (rather than trusting the caller to know this)
    // is what actually fixes the "can't open this file" error.
    return Buffer.from(pdfBuffer);
  } finally {
    await browser.close();
  }
}