import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ minHeight: 800, padding: 32, background: '#0f1216', color: '#e8e8e4', fontFamily: 'sans-serif' }}>
      <h1 style={{ margin: 0, fontSize: 28 }}>Hello, Tardis</h1>
      <p style={{ color: '#8b949e' }}>This TSX compiles to a native binary with no Node.</p>
      <p>count {count}</p>
      <button
        onClick={() => setCount(count + 1)}
        style={{ padding: '8px 12px', borderRadius: 6, border: '1px solid #39434f', background: '#171c22', color: '#e8e8e4' }}
      >
        increment
      </button>
    </main>
  )
}
