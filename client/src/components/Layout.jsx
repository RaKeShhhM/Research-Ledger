/**
 * Layout.jsx
 * ----------
 * Shared page shell used by Dashboard and ReportPage: Navbar on top,
 * collapsible Sidebar on the left, page content + Footer in the main
 * column. Collapse state lives here (not inside Sidebar) since it
 * affects the overall page layout, not just the sidebar itself.
 * Responsive overlay sidebar added for mobile devices.
 */

import { useState } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";

export default function Layout({ reports, onDeleteReport, children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  return (
    <div className="flex flex-col min-h-screen bg-ink-bg text-text-primary font-body">
      <Navbar
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        onToggleMobile={() => setIsMobileOpen((o) => !o)}
      />
      <div className="flex flex-1 relative min-w-0">
        {/* Backdrop for mobile sidebar */}
        {isMobileOpen && (
          <div
            className="fixed inset-0 bg-black/60 z-30 md:hidden transition-opacity"
            onClick={() => setIsMobileOpen(false)}
          />
        )}
        
        <Sidebar
          reports={reports}
          collapsed={collapsed}
          isMobileOpen={isMobileOpen}
          onCloseMobile={() => setIsMobileOpen(false)}
          onDeleteReport={onDeleteReport}
        />
        
        <div className="flex-1 min-w-0 flex flex-col p-4 sm:p-6 md:p-10 lg:p-12 max-w-4xl">
          <main className="flex-1 min-w-0">{children}</main>
          <Footer />
        </div>
      </div>
    </div>
  );
}