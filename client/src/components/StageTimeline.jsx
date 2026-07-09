/**
 * StageTimeline.jsx
 * -----------------
 * The signature visual element of the app. Rather than a generic
 * spinner, this renders the pipeline's real 4 stages as a vertical
 * ledger -- each one gets "stamped" complete as its status messages
 * arrive from the stream. Numbering is legitimate here because these
 * genuinely are sequential pipeline stages, not decoration.
 */

import "./StageTimeline.css";

const STAGES = [
  { key: "plan", label: "Plan", match: (m) => m.startsWith("Planning") || m.startsWith("Sub-topics") },
  { key: "search", label: "Search", match: (m) => m.startsWith("Searching") },
  { key: "embed", label: "Embed & Dedupe", match: (m) => m.startsWith("Embedded") || m.startsWith("Embedding") },
  { key: "write", label: "Write", match: (m) => m.startsWith("Writing") },
];

export default function StageTimeline({ statusLog, activeStage }) {
  return (
    <div className="stage-timeline">
      {STAGES.map((stage, i) => {
        const isDone = STAGES.findIndex((s) => s.key === activeStage) > i;
        const isActive = stage.key === activeStage;
        const messages = statusLog.filter((m) => stage.match(m));

        return (
          <div key={stage.key} className={`stage-row ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}>
            <div className="stage-marker">
              <span className="stage-number">{String(i + 1).padStart(2, "0")}</span>
              {isDone && <span className="stage-stamp">✓</span>}
            </div>
            <div className="stage-body">
              <div className="stage-label">{stage.label}</div>
              {(isActive || isDone) && messages.length > 0 && (
                <div className="stage-log">
                  {messages.slice(-3).map((m, idx) => (
                    <div key={idx} className="stage-log-line">{m}</div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
