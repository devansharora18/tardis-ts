import { DOCS, GITHUB } from '../lib/content'

export function Hero() {
  return (
    <section className="hero">
      <div className="hero-copy">
        <div className="hero-kicker">TSX-native desktop + web</div>
        <h1>
          <span>One codebase.</span>
          <span className="soft">Two machines.</span>
        </h1>
        <p className="hero-sub">
          Word, Sheet, Paint and Todo are real apps on one retained scene tree.
          A Rust renderer draws them natively. A DOM host applies the same patch
          stream in the browser.
        </p>
        <div className="hero-actions">
          <a className="button button-primary" href={DOCS}>Read the docs</a>
          <a className="button" href={GITHUB}>View source</a>
        </div>
        <div className="install">
          <span className="install-prompt">$</span>
          <span className="install-code">npx @devansharora18/tardis-ts create</span>
        </div>
      </div>

      <div className="diagram" aria-hidden="true">
        <div className="diagram-top">
          <span>Application</span>
          <span>1 entry</span>
        </div>
        <div className="diagram-body">
          <span className="diagram-source">{'render(<App />)'}</span>
          <div className="diagram-split">
            <div className="diagram-lane">
              <span className="lane-tag">Native</span>
              <div className="lane-box">
                <span>Rust</span>
                <span>QuickJS</span>
                <span>taffy</span>
              </div>
            </div>
            <div className="diagram-lane">
              <span className="lane-tag">Web</span>
              <div className="lane-box">
                <span>DOM</span>
                <span>CSS</span>
                <span>ARIA</span>
              </div>
            </div>
          </div>
        </div>
        <div className="diagram-foot">
          <span>Scene tree</span>
          <span>One patch stream</span>
        </div>
      </div>
    </section>
  )
}
