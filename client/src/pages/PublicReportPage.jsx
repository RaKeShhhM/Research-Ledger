/**
 * PublicReportPage.jsx
 * --------------------
 * The page a share link points to. Deliberately doesn't use Layout --
 * there's no logged-in user here, so no sidebar/history/logout makes
 * sense. Just the report itself, read-only, on its own page.
 */

import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api/client";
import ReportViewer from "../components/ReportViewer";
import "./PublicReportPage.css";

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
    <div className="public-page">
      <header className="public-header">
        <span className="navbar-mark">§</span>
        <span className="navbar-title">Research Ledger</span>
      </header>

      <main className="public-main">
        {loading && <p className="eyebrow">Loading…</p>}

        {error && (
          <div className="card public-error">
            <p className="error-text">{error}</p>
            <Link to="/login" className="btn-secondary">Go to Research Ledger</Link>
          </div>
        )}

        {report && (
          <>
            <div className="report-page-header">
              <span className="eyebrow">
                Shared report ·{" "}
                {new Date(report.createdAt).toLocaleDateString(undefined, {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                })}
              </span>
              <h1>{report.topic}</h1>
            </div>
            <ReportViewer content={report.content} allowEdit={false} />
          </>
        )}
      </main>
    </div>
  );
}