import { useState, writeClipboard } from '@devansharora18/tardis-ts/scene'
import { highlightCode } from '../landing/lib/highlight'

type Value<T> = T | (() => T)

function read<T>(value: Value<T>): T {
  let current: unknown = value
  while (typeof current === 'function') current = (current as () => unknown)()
  return current as T
}

export function CodeBlock(props: {
  source: Value<string>
  filename: Value<string>
  language?: Value<string>
}) {
  const source = read(props.source)
  const filename = read(props.filename)
  const language = props.language === undefined ? 'tsx' : read(props.language)
  const lines = highlightCode(source, language)
  const [copied, setCopied] = useState(false)

  const copy = (): void => {
    void writeClipboard(source)
    setCopied(true)
    setTimeout(() => setCopied(false), 1200)
  }

  return (
    <div className="code-block">
      <div className="code-bar">
        <span className="code-name">{filename}</span>
        <button className="code-copy" type="button" onClick={copy}>
          {copied() ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="code-lines">
        {lines.map((tokens, index) => (
          <div className="code-row" key={index}>
            <span className="code-line-number" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <div className="code-text">
              {tokens.map((token, tokenIndex) => (
                <span className={`token token-${token.kind}`} key={tokenIndex}>
                  {token.text}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
