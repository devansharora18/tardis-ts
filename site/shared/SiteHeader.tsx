import { GITHUB } from '../landing/lib/content'
import { light, toggleTheme } from './theme'

export function SiteHeader(props: { base: string }) {
  return (
    <header className="site-nav">
      <div className="shell site-nav-inner">
        <a className="site-brand" href={props.base} aria-label="Tardis TS home">
          <span className="site-wordmark">tardis</span>
          <span className="site-wordmark-ts">ts</span>
        </a>
        <span className="badge badge-pre">pre-alpha</span>
        <nav className="site-links" aria-label="Primary">
          <a className="site-link" href={`${props.base}docs/index.html`}>Docs</a>
          <a className="site-link" href={`${props.base}benchmarks/`}>Benchmarks</a>
          <a className="site-link" href={`${props.base}status/`}>Status</a>
          <a className="site-link" href={GITHUB}>GitHub</a>
        </nav>
        <button
          className="theme-toggle"
          type="button"
          onClick={toggleTheme}
          aria-label={light() ? 'Use dark theme' : 'Use light theme'}
        >
          {light() ? 'Dark' : 'Light'}
        </button>
      </div>
    </header>
  )
}
