/**
 * Footer.jsx
 * ----------
 * A quiet closing line for the main content column. Styled with Tailwind CSS.
 */

export default function Footer() {
  return (
    <footer className="mt-12 pt-4 border-t border-ink-border text-text-muted font-mono text-[11px] md:text-xs">
      <span>Research Ledger — generated with Groq, Tavily &amp; ChromaDB</span>
    </footer>
  );
}