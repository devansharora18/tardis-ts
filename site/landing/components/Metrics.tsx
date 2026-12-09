import { METRICS } from '../lib/content'

export function Metrics() {
  return (
    <section className="metrics" aria-label="Project metrics">
      {METRICS.map(([value, label]) => (
        <div className="metric" key={label}>
          <span className="metric-value">{value}</span>
          <span className="metric-label">{label}</span>
        </div>
      ))}
    </section>
  )
}
