import { useState } from 'react'

function Counter({ label }: { label: string }) {
  const [count, setCount] = useState(0)
  return (
    <div style={{ display: 'flex', gap: 8, padding: 8 }}>
      <span>{label}</span>
      <button onClick={() => setCount(count + 1)}>add {label}</button>
      <span>{count}</span>
    </div>
  )
}

export default function App() {
  const [shown, setShown] = useState(true)
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <Counter label="first" />
      <Counter label="second" />
      <button onClick={() => setShown(!shown)}>toggle</button>
      {shown && <p>visible</p>}
    </main>
  )
}
