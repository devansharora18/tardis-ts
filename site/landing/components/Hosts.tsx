import { SectionHead } from '../../shared/SectionHead'
import { GITHUB, HOSTS } from '../lib/content'

export function Hosts() {
  return (
    <section className="section" id="hosts">
      <SectionHead index="02" title="One patch stream, three hosts" note="Eight ops" />
      <p className="section-lede">The runtime does not know what draws it.</p>
      <p className="section-body">
        Every frame is a JSON patch made of eight ops: create, destroy, style,
        text, image, insert, scroll, clip. Any host that applies them can draw
        the app.
      </p>
      <div className="table">
        <div className="table-row table-head">
          <span>Host</span>
          <span>What draws it</span>
          <span>Used for</span>
        </div>
        {HOSTS.map(([host, what, use]) => (
          <div className="table-row" key={host}>
            <span className="table-key">{host}</span>
            <span>{what}</span>
            <span className="table-muted">{use}</span>
          </div>
        ))}
      </div>
      <p className="note">A bad patch is dropped whole. The last good frame stays on screen.</p>
      <a className="text-link" href={`${GITHUB}/blob/main/docs/native/architecture.md`}>
        Architecture source →
      </a>
    </section>
  )
}
