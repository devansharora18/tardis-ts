import { useEffect, useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  const [last, setLast] = useState(-1)
  useEffect(() => setLast(count), [count])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <p>last {last}</p>
      <button onClick={() => setCount(count + 1)}>count {count}</button>
    </main>
  )
}
