import { LAYERS } from '../lib/content'
import { SectionHead } from './SectionHead'

export function Architecture() {
  return (
    <section className="section" id="architecture">
      <SectionHead index="02" title="One tree. Two backends." note="Same patch stream" />
      <div className="layers">
        <div className="layer layer-head">
          <span className="layer-name">Layer</span>
          <span className="layer-native">Native</span>
          <span className="layer-web">Web</span>
        </div>
        {LAYERS.map(([layer, native, web]) => (
          <div className="layer" key={layer}>
            <span className="layer-name">{layer}</span>
            <span className="layer-native">{native}</span>
            <span className="layer-web">{web}</span>
          </div>
        ))}
      </div>
    </section>
  )
}
