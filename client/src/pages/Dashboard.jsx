import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { api } from "../api/client";
import { streamReportGeneration } from "../api/stream";
import Layout from "../components/Layout";
import StageTimeline from "../components/StageTimeline";
import ReportViewer from "../components/ReportViewer";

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
      <div className="mb-6">
        <span className="font-mono text-xs tracking-wider uppercase text-text-muted">New entry</span>
        <h1 className="text-2xl sm:text-3xl md:text-4xl font-display font-semibold mt-1.5 mb-6 text-text-primary leading-tight">
          What are you researching?
        </h1>
      </div>

      <form className="flex flex-col sm:flex-row gap-2.5 mb-8 w-full" onSubmit={handleGenerate}>
        <input
          type="text"
          placeholder="e.g. Impact of AI on renewable energy forecasting"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          disabled={isGenerating}
          className="flex-1 bg-ink-bg border border-ink-border text-text-primary rounded-sm py-3 px-4 focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent text-[15px] sm:text-base transition-all placeholder:text-text-muted/50"
        />
        <button
          className="bg-accent text-ink-bg rounded-sm py-3 px-6 font-semibold hover:bg-[#d9b661] disabled:bg-ink-surface-raised disabled:text-text-muted disabled:cursor-not-allowed transition-colors whitespace-nowrap text-[15px] sm:text-base"
          type="submit"
          disabled={isGenerating || !topic.trim()}
        >
          {isGenerating ? "Researching…" : "Research"}
        </button>
      </form>

      {error && <p className="text-danger text-sm font-medium mb-6">{error}</p>}

      {(isGenerating || statusLog.length > 0) && (
        <div className="flex flex-col gap-6">
          <div className="bg-ink-surface border border-ink-border rounded p-6 sm:p-7">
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