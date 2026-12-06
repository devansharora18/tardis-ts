import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  const [name, setName] = useState('')

  return (
    <main style={{ font: '16px/1.5 sans-serif', padding: 24, background: '#fff', minHeight: 800 }}>
      <h1 style={{ margin: '0 0 16px', fontSize: 28 }}>Tardis desktop</h1>
      <button
        onClick={() => setCount((value) => value + 1)}
        style={{ font: 'inherit', padding: '8px 14px', marginRight: 12 }}
      >
        count {count}
      </button>
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder="type here"
        style={{ font: 'inherit', padding: '8px 10px', width: 220 }}
      />
    </main>
  )
}
