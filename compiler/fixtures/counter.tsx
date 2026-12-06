import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <h1>Counter {count}</h1>
      <button onClick={() => setCount(count + 1)}>increment</button>
    </main>
  )
}
