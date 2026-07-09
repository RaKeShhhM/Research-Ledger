/**
 * ReportViewer.jsx
 * ----------------
 * Renders a report's markdown on a warm "paper" surface (the one place
 * in the whole app that departs from the ink-dark palette -- reports
 * are meant to be read like a printed page). Includes a simple
 * edit/preview toggle: this is the "Markdown Editor" feature from the
 * original spec, kept intentionally lightweight (no heavy WYSIWYG
 * dependency) since raw markdown + live preview is what researchers
 * actually want to tweak citations and headings.
 */

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import "./ReportViewer.css";

export default function ReportViewer({ content, streaming = false, allowEdit = true }) {
  const [mode, setMode] = useState("preview"); // "preview" | "edit"
  const [draft, setDraft] = useState(content);

  // Keep the draft in sync while streaming so switching to edit mode
  // mid-stream shows the latest text rather than a stale snapshot.
  if (streaming && draft !== content) {
    setDraft(content);
  }

  return (
    <div className="report-viewer">
      {!streaming && allowEdit && (
        <div className="report-toolbar">
          <button
            className={`toolbar-tab ${mode === "preview" ? "active" : ""}`}
            onClick={() => setMode("preview")}
          >
            Preview
          </button>
          <button
            className={`toolbar-tab ${mode === "edit" ? "active" : ""}`}
            onClick={() => setMode("edit")}
          >
            Edit markdown
          </button>
        </div>
      )}

      <div className="report-paper">
        {mode === "edit" && !streaming ? (
          <textarea
            className="report-editor"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            spellCheck={false}
          />
        ) : (
          <div className="report-markdown">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{draft || content}</ReactMarkdown>
            {streaming && <span className="stream-cursor" aria-hidden="true" />}
          </div>
        )}
      </div>
    </div>
  );
}