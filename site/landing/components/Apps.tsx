import { APPS } from '../lib/content'
import { SectionHead } from './SectionHead'

export function Apps() {
  return (
    <section className="section" id="examples">
      <SectionHead index="01" title="Four apps. No ports." note="Live on both hosts" />
      <div className="apps">
        {APPS.map((app) => (
          <a className="app" href={`./${app.slug}/`} key={app.slug}>
            <span className="app-glyph">{app.mark}</span>
            <span className="app-copy">
              <span className="app-index">{app.index} / Tardis</span>
              <span className="app-name">{app.name}</span>
              <span className="app-note">{app.note}</span>
            </span>
            <span className="app-arrow">→</span>
          </a>
        ))}
      </div>
      <p className="section-foot">
        Tardis Code — a VS Code-class app — is the fifth capability test.
      </p>
    </section>
  )
}
