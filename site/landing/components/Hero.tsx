import { CodeBlock } from '../../shared/CodeBlock'
import { GET_STARTED, HOW_IT_WORKS, QUICKSTART } from '../lib/content'

export function Hero() {
  return (
    <section className="hero">
      <div className="hero-head">
        <p className="eyebrow">PRE-ALPHA · 2.0.0-alpha.0</p>
        <h1 className="hero-title">
          <span>One TSX codebase.</span>
          <span>Native windows and the web.</span>
        </h1>
      </div>

      <div className="hero-row">
        <div className="hero-copy">
          <p className="hero-lede">
            Tardis TS builds a retained scene tree from TSX. Signals update only
            the nodes that changed. A Rust renderer draws it natively. A DOM host
            draws it in the browser.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href={GET_STARTED}>Get started</a>
            <a className="button" href={HOW_IT_WORKS}>How it works</a>
          </div>
        </div>

        <div className="hero-shot">
          <div className="shot-pair">
            <div className="shot">
              <img
                src="./assets/counter-native.png"
                aria-label="Counter running in a native Tardis TS window"
              />
              <span className="shot-label">Native</span>
            </div>
            <div className="shot">
              <img
                src="./assets/counter-web.png"
                aria-label="Counter running in a browser through the DOM host"
              />
              <span className="shot-label">Web</span>
            </div>
          </div>
          <p className="caption">Same file. Native window on the left, browser on the right.</p>
        </div>
      </div>

      <div className="hero-code">
        <CodeBlock source={QUICKSTART} filename="app.tsx" />
      </div>
    </section>
  )
}
