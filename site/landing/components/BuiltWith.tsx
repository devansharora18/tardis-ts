import { SectionHead } from '../../shared/SectionHead'
import { APPS, GITHUB } from '../lib/content'

export function BuiltWith() {
  return (
    <section className="section" id="examples">
      <SectionHead index="03" title="Built with it" note="Four apps. Web and native." />
      <p className="section-lede">One codebase each.</p>
      <div className="app-grid">
        {APPS.map((app) => (
          <div className="app-card" key={app.slug}>
            <div className="app-card-head">
              <h3>{app.name}</h3>
              {app.checks ? (
                <a className="app-check" href={`${GITHUB}/blob/main/${app.report}`}>
                  {app.checks}
                </a>
              ) : null}
            </div>
            <p className="app-note">{app.note}</p>
            <div className="shot-pair app-shots">
              <div className="shot">
                <img
                  src={`./assets/${app.slug}-native.png`}
                  aria-label={`${app.name} running in a native window`}
                />
                <span className="shot-label">Native</span>
              </div>
              <div className="shot">
                <img
                  src={`./assets/${app.slug}-web.png`}
                  aria-label={`${app.name} running in a browser`}
                />
                <span className="shot-label">Web</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <p className="note">Next: Tardis Code, an editor in the class of VS Code.</p>
    </section>
  )
}
