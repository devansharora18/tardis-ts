import { GITHUB, GET_STARTED } from '../lib/content'

export function Closing() {
  return (
    <section className="closing">
      <div className="closing-copy">
        <p className="eyebrow">Pre-alpha · 2.0.0-alpha.0</p>
        <h2>Try it in five minutes.</h2>
        <p className="closing-cmd">npx @devansharora18/tardis-ts@alpha create my-app</p>
        <div className="hero-actions">
          <a className="button button-primary" href={GET_STARTED}>Get started</a>
          <a className="button" href={GITHUB}>Star on GitHub</a>
        </div>
      </div>
      <div className="closing-panel">
        <span className="closing-label">Next</span>
        <p>Tardis Code, an editor in the class of VS Code.</p>
      </div>
    </section>
  )
}
