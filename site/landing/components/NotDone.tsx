import { SectionHead } from '../../shared/SectionHead'
import { GAPS, GITHUB, STATUS_PAGE } from '../lib/content'

export function NotDone() {
  return (
    <section className="section" id="not-done">
      <SectionHead index="07" title="Not done yet" note="Pre-alpha means pre-alpha" />
      <p className="section-lede">
        Use Tardis TS to experiment. Do not ship production apps on it yet.
      </p>
      <div className="gap-list">
        {GAPS.slice(0, 6).map(([area, gap, effect]) => (
          <div className="gap-row" key={area}>
            <span className="gap-dot" aria-hidden="true" />
            <span className="gap-area">{area}</span>
            <span className="gap-text">
              <strong>{gap}.</strong> {effect}
            </span>
          </div>
        ))}
      </div>
      <div className="section-actions">
        <a className="text-link" href={STATUS_PAGE}>Read the full status →</a>
        <a className="text-link" href={`${GITHUB}/blob/main/docs/AUDIT.md`}>Audit in the repo →</a>
      </div>
    </section>
  )
}
