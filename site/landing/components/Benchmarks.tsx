import { BENCHMARKS, DOCS } from '../lib/content'
import { SectionHead } from './SectionHead'

export function Benchmarks() {
  return (
    <section className="section" id="benchmarks">
      <SectionHead index="03" title="Measured. Published." note="Linux / CI hardware" />
      <div className="bench">
        {BENCHMARKS.map((item) => (
          <div className="bench-row" key={item.name}>
            <div className="bench-head">
              <span className="bench-name">{item.name}</span>
              <span className={`verdict verdict-${item.verdict}`}>{item.verdict}</span>
            </div>
            <div className="bench-line">
              <span className="bench-label">Tardis</span>
              <span className="bench-track">
                <span
                  className="bench-bar bench-tardis-bar"
                  style={{ width: `${item.ratio}%` }}
                />
              </span>
              <span className="bench-value">{item.tardis}</span>
            </div>
            <div className="bench-line">
              <span className="bench-label">Dioxus</span>
              <span className="bench-track">
                <span
                  className="bench-bar bench-base-bar"
                  style={{ width: `${item.baseRatio}%` }}
                />
              </span>
              <span className="bench-value">{item.baseline}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="section-foot">
        The 10k mounted-row stress case is slower than Dioxus and stays on the
        page. Workloads and hardware are recorded in{' '}
        <a href={`${DOCS}#benchmarks`}>the benchmarks document</a>.
      </p>
    </section>
  )
}
