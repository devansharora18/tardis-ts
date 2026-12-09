import { SectionHead } from '../../shared/SectionHead'
import { BENCHMARKS, BENCHMARKS_PAGE } from '../lib/content'

export function Benchmarks() {
  return (
    <section className="section" id="benchmarks">
      <SectionHead index="04" title="Benchmarks" note="Losses published" />
      <p className="section-lede">We publish the losses too.</p>
      <div className="table benchmark-table">
        <div className="table-row table-head">
          <span>Workload</span>
          <span>Tardis TS</span>
          <span>Dioxus</span>
          <span>Result</span>
        </div>
        {BENCHMARKS.map((item) => (
          <div className="table-row" key={item.name}>
            <span className="table-key">{item.name}</span>
            <span className="number">{item.tardis}</span>
            <span className="number table-muted">{item.dioxus}</span>
            <span>
              <span className={`result result-${item.result.toLowerCase()}`}>
                {item.result}
              </span>
            </span>
          </div>
        ))}
      </div>
      <p className="section-body">
        Large data belongs in VirtualList, which mounts only the visible rows. A
        fully mounted 10k-node tree is a stress test, and right now we lose it.
      </p>
      <a className="text-link" href={BENCHMARKS_PAGE}>See the method →</a>
    </section>
  )
}
