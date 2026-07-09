/**
 * Sidebar.jsx
 * -----------
 * The left rail: report history styled as ledger entries, plus the
 * user's name and a logout control. Kept as its own component since
 * it appears on both the Dashboard and ReportPage.
 */

import { Link, useNavigate } from "react-router-dom";
import { Plus, LogOut, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import "./Sidebar.css";

export default function Sidebar({ reports, collapsed, onDeleteReport }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login");
  }

  function handleDelete(e, report) {
    e.preventDefault();  // don't navigate to the report
    e.stopPropagation(); // don't let the click bubble to the Link
    if (window.confirm(`Delete "${report.topic}"? This can't be undone.`)) {
      onDeleteReport?.(report._id);
    }
  }

  // Collapsed state shows an icon-only rail: full labels would just
  // get clipped, so we swap to compact controls instead of trying to
  // cram text into a narrow column.
  if (collapsed) {
    return (
      <aside className="sidebar sidebar-collapsed">
        <Link to="/dashboard" className="sidebar-icon-btn" title="New research">
          <Plus size={18} />
        </Link>
        <div className="sidebar-collapsed-spacer" />
        <button className="sidebar-icon-btn" onClick={handleLogout} title="Log out">
          <LogOut size={18} />
        </button>
      </aside>
    );
  }

  return (
    <aside className="sidebar">
      <div>
        <div className="eyebrow">Research Ledger</div>
        <Link to="/dashboard" className="sidebar-new-link">+ New research</Link>
      </div>

      <nav className="ledger-list">
        {reports.length === 0 && <p className="ledger-empty">No entries yet.</p>}
        {reports.map((r) => (
          <Link key={r._id} to={`/reports/${r._id}`} className="ledger-item">
            <span className="ledger-item-topic">{r.topic}</span>
            <span className="ledger-item-date">
              {new Date(r.createdAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
            </span>
            <button
              className="ledger-item-delete"
              onClick={(e) => handleDelete(e, r)}
              aria-label={`Delete ${r.topic}`}
              title="Delete"
            >
              <Trash2 size={14} />
            </button>
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <span className="sidebar-user">{user?.name}</span>
        <button className="btn-secondary" onClick={handleLogout}>Log out</button>
      </div>
    </aside>
  );
}