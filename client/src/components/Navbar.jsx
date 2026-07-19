/**
 * Navbar.jsx
 * ----------
 * Slim top bar: branding on the left, sidebar collapse toggle on the
 * right. Kept minimal on purpose -- the real navigation lives in the
 * sidebar's ledger list, so the navbar's job is just orientation
 * ("what app am I in") plus the one global control that affects layout.
 * Styling is completely managed via Tailwind CSS utilities.
 */

import { PanelLeftClose, PanelLeftOpen, Menu } from "lucide-react";

export default function Navbar({ collapsed, onToggleCollapse, onToggleMobile }) {
  return (
    <header className="h-14 min-h-[56px] flex items-center gap-3.5 px-4 bg-ink-surface border-b border-ink-border sticky top-0 z-50">
      {/* Mobile Toggle Button */}
      <button
        className="flex md:hidden bg-transparent border border-ink-border text-text-muted rounded-sm w-8 h-8 items-center justify-center hover:border-accent-dim hover:text-text-primary transition-colors focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        onClick={onToggleMobile}
        aria-label="Toggle navigation drawer"
        title="Toggle navigation drawer"
      >
        <Menu size={18} />
      </button>

      {/* Desktop Toggle Button */}
      <button
        className="hidden md:flex bg-transparent border border-ink-border text-text-muted rounded-sm w-8 h-8 items-center justify-center hover:border-accent-dim hover:text-text-primary transition-colors focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
        onClick={onToggleCollapse}
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
      </button>

      <div className="flex items-baseline gap-2">
        <span className="font-display text-xl text-accent leading-none font-bold">§</span>
        <span className="font-display text-base font-semibold text-text-primary">Research Ledger</span>
      </div>
    </header>
  );
}