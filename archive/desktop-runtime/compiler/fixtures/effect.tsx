import { useEffect, useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <p>{ready ? <span>ready</span> : <span>loading</span>}</p>
      <button onClick={() => setCount(count + 1)}>count {count}</button>
    </main>
  )
}
