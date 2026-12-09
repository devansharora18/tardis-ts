import { DOCS, GITHUB } from '../lib/content'

export function Closing() {
  return (
    <section className="closing">
      <div>
        <div className="closing-kicker">Next / 05</div>
        <h2 className="closing-title">
          <span>The fifth app</span>
          <span>is next.</span>
        </h2>
      </div>
      <div>
        <p className="closing-copy">
          Tardis Code is a VS Code-class app built in Tardis. It is the last
          capability test before the framework leaves alpha.
        </p>
        <div className="closing-actions">
          <a className="button button-dark" href={GITHUB}>Follow the build</a>
          <a className="button button-ghost-dark" href={DOCS}>Read the docs</a>
        </div>
        <div className="closing-cmd">$ npx @devansharora18/tardis-ts create</div>
      </div>
    </section>
  )
}
