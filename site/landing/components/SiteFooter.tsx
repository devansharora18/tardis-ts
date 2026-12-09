import { DOCS, GITHUB } from '../lib/content'

export function SiteFooter() {
  return (
    <footer className="footer">
      <span>MIT · v2.0.0-alpha.0 · pre-alpha, no mobile target</span>
      <div className="footer-links">
        <a href={DOCS}>Docs</a>
        <a href={`${DOCS}#benchmarks`}>Benchmarks</a>
        <a href={GITHUB}>GitHub</a>
      </div>
    </footer>
  )
}
