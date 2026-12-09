import { DOCS, DOCS_LINKS } from '../lib/content'
import { SectionHead } from './SectionHead'

export function Docs() {
  return (
    <section className="section" id="docs">
      <SectionHead index="05" title="Read the system." note="From the repository" />
      <div className="docs-grid">
        {DOCS_LINKS.map(([label, slug], index) => (
          <a className="doc" href={`${DOCS}#${slug}`} key={slug}>
            <span className="doc-index">{String(index + 1).padStart(2, '0')}</span>
            <span className="doc-name">{label}</span>
            <span className="doc-arrow">↗</span>
          </a>
        ))}
      </div>
    </section>
  )
}
