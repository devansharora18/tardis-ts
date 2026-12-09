import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'
import { TermButton, TermFrame, TermLabel, TermPanel, TermRule, term } from '../../examples/shared/terminal'

const HOST =
  typeof document === 'undefined' ? 'native · quickjs' : 'web · dom host'

function App() {
  const [count, setCount] = useState(0)
  const [status, setStatus] = useState('ready')

  const reset = () => {
    setCount(0)
    setStatus('reset')
  }

  return (
    <TermFrame
      title="tardis://counter"
      meta="examples/native-counter"
      footer={[
        <span key="state">useState · no vdom</span>,
        <span key="count">count = {count}</span>,
        <div key="grow" style={{ flexGrow: 1 }} />,
        <span key="host">native + web</span>,
      ]}
    >
      <TermPanel title="state" width={190}>
        <div style={{ gap: 8 }}>
          <TermLabel>count</TermLabel>
          <span style={{ fontSize: 28, fontWeight: 700, color: term.accent }}>{count}</span>
        </div>
        <TermRule />
        <div style={{ gap: 4 }}>
          <TermLabel>status</TermLabel>
          <span style={{ fontSize: 12, color: term.ink }}>{status}</span>
        </div>
        <div style={{ gap: 4 }}>
          <TermLabel>host</TermLabel>
          <span style={{ fontSize: 11, color: term.muted }}>{HOST}</span>
        </div>
        <div style={{ flexGrow: 1 }} />
        <TermButton label="reset" onClick={reset} width={166} />
      </TermPanel>

      <TermPanel title="counter" flexGrow={1}>
        <div style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: term.ink }}>Tardis Counter</span>
          <span style={{ fontSize: 11, color: term.dim }}>One hook. Two hosts.</span>
          <div style={{ flexGrow: 1 }} />
          <span style={{ fontSize: 10, color: term.accent }}>live</span>
        </div>
        <div
          style={{
            flexGrow: 1,
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          <span style={{ fontSize: 10, color: term.dim }}>current value</span>
          <span style={{ fontSize: 112, fontWeight: 700, lineHeight: 118, color: term.ink }}>
            {count}
          </span>
          <span style={{ fontSize: 11, color: term.muted }}>
            {count() === 0 ? 'start counting' : count() === 1 ? 'one step' : `${count} steps`}
          </span>
        </div>
        <div style={{ flexDirection: 'row', gap: 8 }}>
          <TermButton label="decrement" onClick={() => setCount(count - 1)} width={120} height={34} />
          <div style={{ flexGrow: 1 }} />
          <TermButton label="copy" onClick={() => setStatus(`copied ${count}`)} width={90} height={34} />
          <TermButton label="increment" onClick={() => setCount(count + 1)} primary width={120} height={34} />
        </div>
      </TermPanel>

      <TermPanel title="source" width={216}>
        <div style={{ gap: 2 }}>
          <span style={{ fontSize: 10, color: term.dim }}>app.tsx</span>
          <span style={{ fontSize: 11, color: term.muted }}>const [count, setCount]</span>
          <span style={{ fontSize: 11, color: term.muted }}>  = useState(0)</span>
          <span style={{ fontSize: 11, color: term.muted }}>{'onClick={() =>'}</span>
          <span style={{ fontSize: 11, color: term.accent }}>{'  setCount(count + 1)}'}</span>
        </div>
        <TermRule />
        <div style={{ gap: 4 }}>
          <TermLabel>one file</TermLabel>
          <span style={{ fontSize: 11, color: term.ink }}>compiles to a retained</span>
          <span style={{ fontSize: 11, color: term.ink }}>scene tree; only the</span>
          <span style={{ fontSize: 11, color: term.ink }}>changed text is patched.</span>
        </div>
        <div style={{ flexGrow: 1 }} />
        <span style={{ fontSize: 10, color: term.dim }}>no react runtime</span>
      </TermPanel>
    </TermFrame>
  )
}

render(<App />)
