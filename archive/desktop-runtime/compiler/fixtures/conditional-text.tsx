import { useState } from 'react'

export default function App() {
  const [on, setOn] = useState(false)
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <p>{on ? 'on' : 'off'}</p>
      <p>{on && 'extra'}</p>
      <button onClick={() => setOn(!on)}>toggle</button>
    </main>
  )
}
