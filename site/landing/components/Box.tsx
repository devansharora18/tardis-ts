import { SectionHead } from '../../shared/SectionHead'
import { BOX, GITHUB } from '../lib/content'

export function Box() {
  return (
    <section className="section" id="box">
      <SectionHead index="05" title="What's in the box" note="The parts every app needs" />
      <div className="box-grid">
        {BOX.map(([title, body]) => (
          <div className="box-item" key={title}>
            <h3>{title}</h3>
            <p>{body}</p>
          </div>
        ))}
      </div>
      <a className="text-link" href={`${GITHUB}/blob/main/docs/API.md`}>
        API reference →
      </a>
    </section>
  )
}
