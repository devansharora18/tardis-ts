import { GITHUB } from '../landing/lib/content'

export function SiteFooter(props: { base: string }) {
  return (
    <footer className="site-footer">
      <div className="shell site-footer-inner">
        <span className="site-footer-meta">
          Tardis TS 2.0.0-alpha.0 · pre-alpha
        </span>
        <nav className="site-footer-links" aria-label="Footer">
          <a href={`${GITHUB}/blob/main/LICENSE`}>License</a>
          <a href={GITHUB}>GitHub</a>
          <a href={`${props.base}docs/index.html`}>Docs</a>
          <a href={`${props.base}benchmarks/`}>Benchmarks</a>
          <a href={`${props.base}status/`}>Status</a>
          <a href={`${props.base}faq/`}>FAQ</a>
        </nav>
        <span className="site-footer-note">This site is built with Tardis TS.</span>
      </div>
    </footer>
  )
}
