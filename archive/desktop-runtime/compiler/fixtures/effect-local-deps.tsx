import { useEffect, useState } from 'react'

export default function App() {
  const [count, setCount] = useState(2)
  const [saved, setSaved] = useState(0)
  const doubled = count * 2
  useEffect(() => setSaved(doubled), [doubled])
  return (
    <main style={{ padding: 20 }}>
      <button onClick={() => setCount(count + 1)}>inc</button>
      <p>saved {saved}</p>
    </main>
  )
}
