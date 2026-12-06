import { useEffect, useState } from 'react'

function Panel({ step }: { step: number }) {
  useEffect(() => {
    setReady(step)
    return () => setClosed(true)
  }, [step])
  return <span>panel</span>
}

export default function App() {
  const [ready, setReady] = useState(0)
  const [closed, setClosed] = useState(false)
  const [step, setStep] = useState(0)
  const [show, setShow] = useState(true)
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setStep(step + 1)}>step</button>
      <button onClick={() => setClosed(false)}>reset</button>
      <button onClick={() => setShow(!show)}>toggle</button>
      <span>ready {ready}</span>
      <span>{closed ? 'closed' : 'open'}</span>
      {show && <Panel step={step} />}
    </main>
  )
}
