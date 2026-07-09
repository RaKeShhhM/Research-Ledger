/**
 * Footer.jsx
 * ----------
 * A quiet closing line for the main content column. Deliberately not
 * a heavy site-wide footer with link columns -- this is a working
 * dashboard, not a marketing page, so it just signs off the page.
 */

import "./Footer.css";

export default function Footer() {
  return (
    <footer className="app-footer">
      <span>Research Ledger — generated with Groq, Tavily &amp; ChromaDB</span>
    </footer>
  );
}