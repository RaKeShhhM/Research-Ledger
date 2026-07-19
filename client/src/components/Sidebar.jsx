/**
 * Sidebar.jsx
 * -----------
 * The left rail: report history styled as ledger entries, plus the
 * user's name and a logout control. Completely styled with Tailwind CSS,
 * featuring a responsive drawer layout on mobile viewports.
 */

import { Link, useNavigate } from "react-router-dom";
import { Plus, LogOut, Trash2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Sidebar({ reports, collapsed, isMobileOpen, onCloseMobile, onDeleteReport }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    onCloseMobile?.();
    navigate("/login");
  }

  function handleDelete(e, report) {
    e.preventDefault(); // don't navigate to the report
    e.stopPropagation(); // don't let the click bubble to the Link
    if (window.confirm(`Delete "${report.topic}"? This can't be undone.`)) {
      onDeleteReport?.(report._id);
    }
  }

  const asideClasses = [
    // Base layout (mobile drawer)
    "fixed inset-y-0 left-0 w-72 z-40 bg-ink-surface border-r border-ink-border flex flex-col p-5 transform transition-transform duration-200 ease-in-out",
    isMobileOpen ? "translate-x-0" : "-translate-x-full",
    // Desktop layout (sticky sidebar)
    "md:translate-x-0 md:static md:z-auto md:h-[calc(100vh-56px)] md:sticky md:top-14",
    collapsed ? "md:w-16 md:min-w-[64px] md:px-3 md:items-center" : "md:w-70 md:min-w-[280px] md:px-5",
  ].join(" ");

  return (
    <aside className={asideClasses}>
      {/* 1. Full Sidebar Header (Hidden on Desktop when Collapsed) */}
      <div className={collapsed ? "md:hidden w-full" : "w-full"}>
        <div className="text-[11px] font-mono tracking-widest uppercase text-text-muted">
          Research Ledger
        </div>
        <Link
          to="/dashboard"
          onClick={() => onCloseMobile?.()}
          className="inline-block mt-2 text-accent hover:text-accent/80 font-medium text-sm transition-colors"
        >
          + New research
        </Link>
      </div>

      {/* 2. Collapsed Sidebar Header (Only visible on Desktop when Collapsed) */}
      {collapsed && (
        <Link
          to="/dashboard"
          className="hidden md:flex w-9 h-9 items-center justify-center rounded-sm border border-ink-border text-text-muted hover:text-accent hover:border-accent-dim transition-colors mb-4"
          title="New research"
        >
          <Plus size={18} />
        </Link>
      )}

      {/* 3. Ledger Navigation List (Hidden on Desktop when Collapsed) */}
      <nav className={`flex-1 overflow-y-auto mt-6 flex flex-col gap-0.5 w-full ${collapsed ? "md:hidden" : ""}`}>
        {reports.length === 0 && (
          <p className="text-text-muted text-xs italic">No entries yet.</p>
        )}
        {reports.map((r) => (
          <Link
            key={r._id}
            to={`/reports/${r._id}`}
            onClick={() => onCloseMobile?.()}
            className="group flex items-center gap-2 p-2.5 rounded-sm text-text-primary border-b border-dashed border-ink-border hover:bg-ink-surface-raised transition-colors"
          >
            <span className="flex-1 min-w-0 text-[13px] truncate">{r.topic}</span>
            <span className="font-mono text-[10px] text-text-muted whitespace-nowrap">
              {new Date(r.createdAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
              })}
            </span>
            <button
              className="bg-transparent border-none text-text-muted p-1 rounded-sm flex items-center justify-center opacity-100 md:opacity-0 group-hover:opacity-100 hover:!text-danger transition-all"
              onClick={(e) => handleDelete(e, r)}
              aria-label={`Delete ${r.topic}`}
              title="Delete"
            >
              <Trash2 size={13} />
            </button>
          </Link>
        ))}
      </nav>

      {/* 4. Full Sidebar Footer (Hidden on Desktop when Collapsed) */}
      <div className={`flex items-center justify-between pt-4 border-t border-ink-border mt-auto w-full ${collapsed ? "md:hidden" : ""}`}>
        <span className="text-xs text-text-muted truncate max-w-[120px]">{user?.name}</span>
        <button
          className="bg-transparent hover:border-accent-dim hover:text-text-primary text-text-primary border border-ink-border rounded-sm py-1.5 px-3.5 text-xs transition-colors"
          onClick={handleLogout}
        >
          Log out
        </button>
      </div>

      {/* 5. Collapsed Sidebar Footer (Only visible on Desktop when Collapsed) */}
      {collapsed && (
        <div className="hidden md:flex flex-col items-center mt-auto gap-2">
          <button
            className="w-9 h-9 flex items-center justify-center rounded-sm border border-ink-border text-text-muted hover:text-accent hover:border-accent-dim transition-colors"
            onClick={handleLogout}
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      )}
    </aside>
  );
}