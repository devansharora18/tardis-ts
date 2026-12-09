import { DOCS, GITHUB } from '../lib/content'

export function SiteHeader() {
  return (
    <header className="top">
      <a className="brand" href={DOCS}>
        <span className="brand-mark">T</span>
        <span className="brand-name">
          Tardis<span>/ts</span>
        </span>
      </a>
      <nav className="top-nav" aria-label="Primary">
        <a className="top-link" href={DOCS}>Docs</a>
        <a className="top-link" href="#quickstart">Quickstart</a>
        <a className="top-link" href="#examples">Examples</a>
        <a className="top-link" href="#benchmarks">Benchmarks</a>
        <a className="top-link" href={GITHUB}>GitHub</a>
      </nav>
      <span className="version">v2.0.0-alpha</span>
    </header>
  )
}
