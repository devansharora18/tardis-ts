import { useEffect, useState } from 'react'

function Status() {
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  return <span>{ready ? <b>ready</b> : <i>loading</i>}</span>
}

export default function App() {
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <Status />
      <Status />
    </main>
  )
}
