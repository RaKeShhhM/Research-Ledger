/**
 * Layout.jsx
 * ----------
 * Shared page shell used by Dashboard and ReportPage: Navbar on top,
 * collapsible Sidebar on the left, page content + Footer in the main
 * column. Collapse state lives here (not inside Sidebar) since it
 * affects the overall page layout, not just the sidebar itself.
 */

import { useState } from "react";
import Navbar from "./Navbar";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import "./Layout.css";

export default function Layout({ reports, onDeleteReport, children }) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="layout-shell">
      <Navbar collapsed={collapsed} onToggleCollapse={() => setCollapsed((c) => !c)} />
      <div className="layout-body">
        <Sidebar reports={reports} collapsed={collapsed} onDeleteReport={onDeleteReport} />
        <div className="layout-content">
          <main className="layout-main">{children}</main>
          <Footer />
        </div>
      </div>
    </div>
  );
}