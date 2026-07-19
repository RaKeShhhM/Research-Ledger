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
 * Styled completely using Tailwind CSS.
 */

import { useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function ReportViewer({ content, streaming = false, allowEdit = true }) {
  const [mode, setMode] = useState("preview"); // "preview" | "edit"
  const [draft, setDraft] = useState(content);

  // Keep the draft in sync while streaming so switching to edit mode
  // mid-stream shows the latest text rather than a stale snapshot.
  if (streaming && draft !== content) {
    setDraft(content);
  }

  return (
    <div className="flex flex-col gap-3">
      {!streaming && allowEdit && (
        <div className="flex gap-1">
          <button
            className={`bg-transparent border border-ink-border text-text-muted py-1.5 px-3.5 rounded-sm text-[13px] hover:border-accent-dim hover:text-text-primary transition-all font-body font-medium ${
              mode === "preview" ? "!text-ink-bg bg-accent border-accent" : ""
            }`}
            onClick={() => setMode("preview")}
          >
            Preview
          </button>
          <button
            className={`bg-transparent border border-ink-border text-text-muted py-1.5 px-3.5 rounded-sm text-[13px] hover:border-accent-dim hover:text-text-primary transition-all font-body font-medium ${
              mode === "edit" ? "!text-ink-bg bg-accent border-accent" : ""
            }`}
            onClick={() => setMode("edit")}
          >
            Edit markdown
          </button>
        </div>
      )}

      <div className="bg-paper border border-paper-border rounded p-5 sm:p-8 md:p-10 lg:p-12 min-h-[200px]">
        {mode === "edit" && !streaming ? (
          <textarea
            className="w-full min-h-[400px] bg-transparent border-none text-text-on-paper font-mono text-[13px] md:text-sm leading-relaxed resize-y focus:outline-none"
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