import { COMMANDS, DOCS, QUICKSTART } from '../lib/content'
import { highlight } from '../lib/highlight'
import { SectionHead } from './SectionHead'

export function Quickstart() {
  const lines = highlight(QUICKSTART)

  return (
    <section className="section" id="quickstart">
      <SectionHead index="04" title="Sixty seconds to a window." note="One file" />
      <div className="quick">
        <div className="code-panel" aria-label="Example source">
          <div className="code-top">
            <span>app.tsx</span>
            <span>TSX</span>
          </div>
          <div className="code">
            {lines.map((tokens, index) => (
              <div className="code-line" key={index}>
                <span className="code-num" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div className="code-src">
                  {tokens.map((token, tokenIndex) => (
                    <span className={`tok-${token.kind}`} key={tokenIndex}>
                      {token.text}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="quick-side">
          <p className="quick-lede">
            Components run once. State is a signal underneath, and the reads
            inside JSX bind to scene nodes. Updating count patches text without
            re-running the tree.
          </p>
          <div className="commands">
            {COMMANDS.map(([command, note]) => (
              <div className="command" key={command}>
                <span className="command-code">{command}</span>
                <span className="command-note">{note}</span>
              </div>
            ))}
          </div>
          <a className="button" href={`${DOCS}#readme`}>Install guide</a>
        </div>
      </div>
    </section>
  )
}
