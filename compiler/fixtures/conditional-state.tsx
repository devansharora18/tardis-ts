import { useState } from 'react'

function Panel() {
  const [n, setN] = useState(0)
  return <button onClick={() => setN(n + 1)}>panel {n}</button>
}

export default function App() {
  const [show, setShow] = useState(true)
  return (
    <main>
      <button onClick={() => setShow(!show)}>toggle</button>
      {show && <Panel />}
    </main>
  )
}
