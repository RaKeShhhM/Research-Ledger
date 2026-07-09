/**
 * Navbar.jsx
 * ----------
 * Slim top bar: branding on the left, sidebar collapse toggle on the
 * right. Kept minimal on purpose -- the real navigation lives in the
 * sidebar's ledger list, so the navbar's job is just orientation
 * ("what app am I in") plus the one global control that affects layout.
 */

import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import "./Navbar.css";

export default function Navbar({ collapsed, onToggleCollapse }) {
  return (
    <header className="navbar">
      <button
        className="navbar-collapse-btn"
        onClick={onToggleCollapse}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
      </button>

      <div className="navbar-brand">
        <span className="navbar-mark">§</span>
        <span className="navbar-title">Research Ledger</span>
      </div>
    </header>
  );
}