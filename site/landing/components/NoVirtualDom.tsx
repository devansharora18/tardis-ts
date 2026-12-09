import { useState } from '@devansharora18/tardis-ts/scene'
import { SectionHead } from '../../shared/SectionHead'

export function NoVirtualDom() {
  const [count, setCount] = useState(0)
  const [log, setLog] = useState<string[]>([
    'create #14 text',
    'text #14 "Count: 0"',
  ])

  const increment = (): void => {
    const next = count() + 1
    setCount(next)
    setLog([...log().slice(-3), `text #14 "Count: ${next}"`])
  }

  return (
    <section className="section" id="how-it-works">
      <SectionHead index="01" title="No virtual DOM" note="Components run once" />
      <div className="split">
        <div className="split-copy">
          <p className="lead">
            React re-runs components and diffs a tree. Tardis TS does the
            opposite.
          </p>
          <ul className="plain-list">
            <li>A component runs once and returns scene nodes.</li>
            <li>State lives in signals.</li>
            <li>Reading a signal in JSX binds that node to it.</li>
            <li>A write updates only the bound nodes and emits a small patch.</li>
            <li>The host applies the patch.</li>
          </ul>
          <p className="quiet">A game engine scene graph, written in TSX.</p>
        </div>

        <div className="patch-demo">
          <div className="patch-bar">
            <span>Patch log</span>
            <span>node #14</span>
          </div>
          <div className="patch-body">
            <div className="patch-count">
              <span>Bound text</span>
              <strong>Count: {count}</strong>
            </div>
            <button className="button button-small" type="button" onClick={increment}>
              Increment
            </button>
          </div>
          <div className="patch-log" aria-live="polite">
            {log().map((line, index) => (
              <span
                className={`patch-line${index === log().length - 1 ? ' patch-new' : ''}`}
                key={`${line}-${index}`}
              >
                {line}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
