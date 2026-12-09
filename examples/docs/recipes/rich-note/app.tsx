import '@devansharora18/tardis-ts/web'
import { applyMark, render, RichTextEditor, runsText, useState, type RichRun } from '@devansharora18/tardis-ts/scene'

function App() {
  const [runs, setRuns] = useState<RichRun[]>([{ text: "A short note.", bold: true }])
  const [caret, setCaret] = useState(0)
  const [anchor, setAnchor] = useState(0)

  const format = (patch: Partial<RichRun>): void => {
    const start = Math.min(anchor(), caret())
    const end = Math.max(anchor(), caret())
    if (start !== end) setRuns(applyMark(runs(), start, end, patch))
  }

  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Rich note</h1>
      <div style={{ flexDirection: "row", gap: 8 }}>
        <button onClick={() => format({ bold: true })}>Bold</button>
        <button onClick={() => format({ italic: true })}>Italic</button>
      </div>
      <RichTextEditor
        runs={runs}
        caret={caret}
        anchor={anchor}
        onChange={(next, nextCaret, nextAnchor) => {
          setRuns(next)
          setCaret(nextCaret)
          setAnchor(nextAnchor)
        }}
        ariaLabel="Note"
      />
      <p>{runsText(runs())}</p>
    </main>
  )
}

render(<App />)
