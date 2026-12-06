import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ margin: 0, font: '14px/1.4 sans-serif', background: '#ffffff', color: '#1a1a19' }}>
      <header style={{ display: 'flex', gap: 12, padding: 16, alignItems: 'center' }}>
        <strong style={{ fontSize: 18 }}>Tardis benchmark</strong>
        <button onClick={() => setCount(count + 1)}>count {count}</button>
        <input placeholder="type here" style={{ marginLeft: 'auto' }} />
      </header>
      <div style={{ padding: '0 16px' }}>
        {Array.from({ length: 1000 }, (_, index) => (
          <div key={index} style={{
            height: 24,
            lineHeight: '24px',
            padding: '0 8px',
            background: index % 2 === 0 ? '#ffffff' : '#f4f4f2',
          }}>
            row {index} — the quick brown fox jumps over the lazy dog
          </div>
        ))}
      </div>
    </main>
  )
}
