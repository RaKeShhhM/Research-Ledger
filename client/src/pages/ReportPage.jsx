import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";
import Layout from "../components/Layout";
import ReportViewer from "../components/ReportViewer";
import "./ReportPage.css";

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
      <Link to="/dashboard" className="back-link">← New research</Link>

      {loading && <p className="eyebrow">Loading…</p>}
      {error && <p className="error-text">{error}</p>}

      {report && (
        <>
          <div className="report-page-header">
            <span className="eyebrow">
              {new Date(report.createdAt).toLocaleDateString(undefined, {
                month: "long",
                day: "numeric",
                year: "numeric",
              })}
            </span>
            <h1>{report.topic}</h1>

            <div className="report-actions">
              <button className="btn-secondary" onClick={handleExportPdf} disabled={exporting}>
                {exporting ? "Exporting…" : "Export PDF"}
              </button>

              {report.isPublic ? (
                <button className="btn-secondary" onClick={handleUnshare} disabled={sharing}>
                  {sharing ? "Updating…" : "Unshare"}
                </button>
              ) : (
                <button className="btn-secondary" onClick={handleShare} disabled={sharing}>
                  {sharing ? "Sharing…" : "Share"}
                </button>
              )}

              <button className="btn-danger" onClick={handleDeleteCurrent} disabled={deleting}>
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>

            {report.isPublic && report.shareId && (
              <div className="share-link-row">
                <input
                  readOnly
                  value={`${window.location.origin}/share/${report.shareId}`}
                  onClick={(e) => e.target.select()}
                />
                <button className="btn-secondary" onClick={copyShareLink}>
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