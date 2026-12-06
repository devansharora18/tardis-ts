import { useState } from 'react'

function Header({ count }: { count: number }) {
  return (
    <header style={{ display: 'flex', gap: 12, padding: 16, alignItems: 'center' }}>
      <strong style={{ fontSize: 18 }}>Tardis benchmark</strong>
      <span>count {count}</span>
    </header>
  )
}

function Row({ index }: { index: number }) {
  return (
    <div style={{ height: 24, lineHeight: '24px', padding: '0 8px' }}>
      row {index} — the quick brown fox jumps over the lazy dog
    </div>
  )
}

export default function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ margin: 0, font: '14px/1.4 sans-serif' }}>
      <Header count={count} />
      <button onClick={() => setCount(count + 1)}>increment</button>
      <div style={{ padding: '0 16px' }}>
        {Array.from({ length: 1000 }, (_, index) => (
          <Row index={index} />
        ))}
      </div>
    </main>
  )
}
