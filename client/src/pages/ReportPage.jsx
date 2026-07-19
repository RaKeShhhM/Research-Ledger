import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";
import Layout from "../components/Layout";
import ReportViewer from "../components/ReportViewer";

export default function ReportPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { token } = useAuth();

  const [reports, setReports] = useState([]);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api.listReports(token).then((data) => setReports(data.reports)).catch(() => {});
  }, [token]);

  useEffect(() => {
    setLoading(true);
    setError("");
    api
      .getReport(id, token)
      .then((data) => setReport(data.report))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, token]);

  async function handleExportPdf() {
    setExporting(true);
    setError("");
    try {
      const blob = await api.downloadPdf(id, token);
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${report.topic.slice(0, 60)}.pdf`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err.message);
    } finally {
      setExporting(false);
    }
  }

  async function handleShare() {
    setSharing(true);
    setError("");
    try {
      const data = await api.shareReport(id, token);
      setReport((r) => ({ ...r, shareId: data.shareId, isPublic: true }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSharing(false);
    }
  }

  async function handleUnshare() {
    setSharing(true);
    setError("");
    try {
      await api.unshareReport(id, token);
      setReport((r) => ({ ...r, isPublic: false }));
    } catch (err) {
      setError(err.message);
    } finally {
      setSharing(false);
    }
  }

  function copyShareLink() {
    const url = `${window.location.origin}/share/${report.shareId}`;
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Used by the sidebar's quick-delete on any OTHER report in the list.
  async function handleDeleteReport(reportId) {
    try {
      await api.deleteReport(reportId, token);
      setReports((prev) => prev.filter((r) => r._id !== reportId));
      // If that happened to be the report currently open, leave the page.
      if (reportId === id) navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    }
  }

  // Used by the "Delete" button on the currently open report itself.
  async function handleDeleteCurrent() {
    if (!window.confirm(`Delete "${report.topic}"? This can't be undone.`)) return;
    setDeleting(true);
    try {
      await api.deleteReport(id, token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      setDeleting(false);
    }
  }

  return (
    <Layout reports={reports} onDeleteReport={handleDeleteReport}>
      <Link to="/dashboard" className="text-text-muted hover:text-accent text-sm inline-block mb-6 transition-colors">
        ← New research
      </Link>

      {loading && <p className="font-mono text-xs tracking-wider uppercase text-text-muted animate-pulse">Loading…</p>}
      {error && <p className="text-danger text-sm font-medium mb-4">{error}</p>}

      {report && (
        <>
          <div className="mb-6">
            <span className="font-mono text-xs tracking-wider uppercase text-text-muted">
              {new Date(report.createdAt).toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-semibold mt-1.5 text-text-primary leading-tight">{report.topic}</h1>

            <div className="flex flex-wrap gap-2.5 mt-4">
              <button
                className="bg-transparent hover:border-accent-dim hover:text-text-primary text-text-primary border border-ink-border rounded-sm py-1.5 px-3.5 text-[13px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleExportPdf}
                disabled={exporting}
              >
                {exporting ? "Exporting…" : "Export PDF"}
              </button>

              {report.isPublic ? (
                <button
                  className="bg-transparent hover:border-accent-dim hover:text-text-primary text-text-primary border border-ink-border rounded-sm py-1.5 px-3.5 text-[13px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleUnshare}
                  disabled={sharing}
                >
                  {sharing ? "Updating…" : "Unshare"}
                </button>
              ) : (
                <button
                  className="bg-transparent hover:border-accent-dim hover:text-text-primary text-text-primary border border-ink-border rounded-sm py-1.5 px-3.5 text-[13px] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  onClick={handleShare}
                  disabled={sharing}
                >
                  {sharing ? "Sharing…" : "Share"}
                </button>
              )}

              <button
                className="bg-transparent hover:border-danger hover:bg-danger/10 text-danger border border-ink-border rounded-sm py-1.5 px-3.5 text-[13px] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={handleDeleteCurrent}
                disabled={deleting}
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>

            {report.isPublic && report.shareId && (
              <div className="flex flex-col sm:flex-row gap-2 mt-4 max-w-[480px] w-full">
                <input
                  readOnly
                  value={`${window.location.origin}/share/${report.shareId}`}
                  onClick={(e) => e.target.select()}
                  className="flex-1 min-w-0 bg-ink-bg border border-ink-border rounded-sm py-1.5 px-3 font-mono text-xs text-text-muted cursor-pointer focus:outline-none focus:ring-1 focus:ring-accent"
                />
                <button
                  className="bg-transparent hover:border-accent-dim hover:text-text-primary text-text-primary border border-ink-border rounded-sm py-1.5 px-3.5 text-[13px] transition-colors whitespace-nowrap"
                  onClick={copyShareLink}
                >
                  {copied ? "Copied!" : "Copy link"}
                </button>
              </div>
            )}
          </div>

          <ReportViewer content={report.content} />
        </>
      )}
    </Layout>
  );
}