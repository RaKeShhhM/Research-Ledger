/**
 * StageTimeline.jsx
 * -----------------
 * The signature visual element of the app. Rather than a generic
 * spinner, this renders the pipeline's real 4 stages as a vertical
 * ledger -- each one gets "stamped" complete as its status messages
 * arrive from the stream. Numbering is legitimate here because these
 * genuinely are sequential pipeline stages, not decoration.
 * Styled completely with Tailwind CSS.
 */

const STAGES = [
  { key: "plan", label: "Plan", match: (m) => m.startsWith("Planning") || m.startsWith("Sub-topics") },
  { key: "search", label: "Search", match: (m) => m.startsWith("Searching") },
  { key: "embed", label: "Embed & Dedupe", match: (m) => m.startsWith("Embedded") || m.startsWith("Embedding") },
  { key: "write", label: "Write", match: (m) => m.startsWith("Writing") },
];

export default function StageTimeline({ statusLog, activeStage }) {
  return (
    <div className="flex flex-col gap-0">
      {STAGES.map((stage, i) => {
        const isDone = STAGES.findIndex((s) => s.key === activeStage) > i;
        const isActive = stage.key === activeStage;
        const messages = statusLog.filter((m) => stage.match(m));

        const rowOpacity = isActive || isDone ? "opacity-100" : "opacity-[0.45]";
        const markerBorder = isActive ? "border-accent" : isDone ? "border-accent bg-accent" : "border-ink-border bg-ink-surface";

        return (
          <div key={stage.key} className={`flex gap-4 py-3.5 border-l border-ink-border pl-5 ml-3.5 relative min-w-0 transition-opacity duration-300 ${rowOpacity}`}>
            <div className={`absolute -left-[15px] top-3.5 w-[30px] h-[30px] rounded-full border flex items-center justify-center transition-colors duration-300 ${markerBorder}`}>
              {!isDone && <span className="font-mono text-[11px] text-text-muted">{String(i + 1).padStart(2, "0")}</span>}
              {isDone && <span className="text-[#1b1508] font-bold text-[13px]">✓</span>}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-[15px] font-semibold text-text-primary">{stage.label}</div>
              {(isActive || isDone) && messages.length > 0 && (
                <div className="mt-1.5 font-mono text-[12px] text-text-muted flex flex-col gap-1">
                  {messages.slice(-3).map((m, idx) => (
                    <div key={idx} className="whitespace-nowrap overflow-hidden text-ellipsis truncate max-w-full">{m}</div>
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
