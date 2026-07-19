/**
 * PublicReportPage.jsx
 * --------------------
 * The page a share link points to. Deliberately doesn't use Layout --
 * there's no logged-in user here, so no sidebar/history/logout makes
 * sense. Just the report itself, read-only, on its own page.
 * Styled completely using Tailwind CSS.
 */

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api/client";
import ReportViewer from "../components/ReportViewer";

export default function PublicReportPage() {
  const { shareId } = useParams();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getPublicReport(shareId)
      .then((data) => setReport(data.report))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [shareId]);

  return (
    <div className="min-h-screen bg-ink-bg text-text-primary font-body">
      <header className="h-14 min-h-[56px] flex items-center gap-2 px-6 bg-ink-surface border-b border-ink-border">
        <span className="font-display text-xl text-accent leading-none font-bold">§</span>
        <span className="font-display text-base font-semibold text-text-primary">Research Ledger</span>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 sm:px-6 sm:py-10 md:px-10">
        {loading && <p className="font-mono text-xs tracking-wider uppercase text-text-muted animate-pulse">Loading…</p>}

        {error && (
          <div className="bg-ink-surface border border-ink-border rounded p-5 flex flex-col gap-4 items-start shadow-lg">
            <p className="text-danger text-sm font-medium">{error}</p>
            <Link
              to="/login"
              className="bg-transparent hover:border-accent-dim hover:text-text-primary text-text-primary border border-ink-border rounded-sm py-1.5 px-3.5 text-xs transition-colors"
            >
              Go to Research Ledger
            </Link>
          </div>
        )}

        {report && (
          <>
            <div className="mb-6">
              <span className="font-mono text-xs tracking-wider uppercase text-text-muted">
                Shared report ·{" "}
                {new Date(report.createdAt).toLocaleDateString(undefined, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <h1 className="text-2xl sm:text-3xl font-display font-semibold mt-1.5 text-text-primary leading-tight">{report.topic}</h1>
            </div>
            <ReportViewer content={report.content} allowEdit={false} />
          </>
        )}
      </main>
    </div>
  );
}