import { useState } from 'react'

export default function Workspace() {
  const [count, setCount] = useState(0)

  return (
    <main
      style={{
        font: '16px/1.6 sans-serif',
        padding: 24,
        background: '#fff',
        minHeight: 400,
      }}
    >
      <h1 style={{ margin: '0 0 8px' }}>Editable workspace</h1>
      <p style={{ margin: '0 0 16px', color: '#555' }}>
        This file is read from disk. Edit it, then press SAVE in the editor.
      </p>
      <button
        onClick={() => setCount((value) => value + 1)}
        style={{ font: 'inherit', padding: '8px 14px' }}
      >
        count {count}
      </button>
    </main>
  )
}
