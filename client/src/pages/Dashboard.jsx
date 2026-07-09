import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";
import { streamReportGeneration } from "../api/stream";
import Layout from "../components/Layout";
import StageTimeline from "../components/StageTimeline";
import ReportViewer from "../components/ReportViewer";
import "./Dashboard.css";

export default function Dashboard() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [reports, setReports] = useState([]);
  const [topic, setTopic] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusLog, setStatusLog] = useState([]);
  const [activeStage, setActiveStage] = useState(null);
  const [streamedText, setStreamedText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.listReports(token).then((data) => setReports(data.reports)).catch(() => {});
  }, [token]);

  async function handleDeleteReport(reportId) {
    try {
      await api.deleteReport(reportId, token);
      setReports((prev) => prev.filter((r) => r._id !== reportId));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleGenerate(e) {
    e.preventDefault();
    if (!topic.trim() || isGenerating) return;

    setError("");
    setStatusLog([]);
    setStreamedText("");
    setActiveStage("plan");
    setIsGenerating(true);

    try {
      await streamReportGeneration(topic, token, (event) => {
        if (event.type === "status") {
          setStatusLog((prev) => [...prev, event.message]);
          if (event.message.startsWith("Searching")) setActiveStage("search");
          else if (event.message.startsWith("Embed")) setActiveStage("embed");
          else if (event.message.startsWith("Writing")) setActiveStage("write");
        } else if (event.type === "token") {
          setStreamedText((prev) => prev + event.content);
        } else if (event.type === "saved") {
          navigate(`/reports/${event.reportId}`);
        } else if (event.type === "error") {
          setError(event.message);
        }
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setIsGenerating(false);
    }
  }

  return (
    <Layout reports={reports} onDeleteReport={handleDeleteReport}>
      <div className="dashboard-header">
        <span className="eyebrow">New entry</span>
        <h1>What are you researching?</h1>
      </div>

      <form className="ask-form" onSubmit={handleGenerate}>
        <input
          type="text"
          placeholder="e.g. Impact of AI on renewable energy forecasting"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={isGenerating}
        />
        <button className="btn-primary" type="submit" disabled={isGenerating || !topic.trim()}>
          {isGenerating ? "Researching…" : "Research"}
        </button>
      </form>

      {error && <p className="error-text">{error}</p>}

      {(isGenerating || statusLog.length > 0) && (
        <div className="generation-panel">
          <div className="card timeline-card">
            <StageTimeline statusLog={statusLog} activeStage={activeStage} />
          </div>

          {streamedText && (
            <ReportViewer content={streamedText} streaming={isGenerating} />
          )}
        </div>
      )}
    </Layout>
  );
}