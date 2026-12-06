import { useEffect, useState } from 'react'

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span style={{ border: '1px solid #2f5a48', background: '#12251c', color: '#6ee7b7', borderRadius: 99, padding: '2px 8px', fontSize: 11 }}>
      {children}
    </span>
  )
}

function TaskRow({ value }: { value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '10px 12px', borderBottom: '1px solid #252d37' }}>
      <span style={{ color: '#e8e8e4' }}>{value}</span>
      <span style={{ marginLeft: 'auto' }}><Badge>open</Badge></span>
    </div>
  )
}

export default function App() {
  const [tasks, setTasks] = useState(['Design compiler', 'Wire runtime', 'Ship alpha'])
  const [count, setCount] = useState(0)
  const [ready, setReady] = useState(false)
  useEffect(() => setReady(true), [])
  useEffect(() => setCount(tasks.length), [tasks.length])

  return (
    <main style={{ minHeight: 800, background: '#0f1216', color: '#e8e8e4', fontFamily: 'sans-serif' }}>
      <section style={{ width: 720, margin: '0 auto', padding: 32 }}>
      <header style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: '-0.02em' }}>Compiled tasks</h1>
        <span style={{ marginLeft: 'auto' }}><Badge>{ready ? 'ready' : 'loading'}</Badge></span>
      </header>
      <p style={{ margin: '0 0 18px', color: '#8b949e', fontSize: 13 }}>{count} tasks · React TSX compiled to native</p>
      <button
        onClick={() => setTasks([...tasks, 'New task'])}
        style={{ marginBottom: 16, padding: '8px 12px', borderRadius: 6, border: '1px solid #39434f', background: '#171c22', color: '#e8e8e4' }}
      >
        Add task
      </button>
      <section style={{ background: '#171c22', border: '1px solid #252d37', borderRadius: 10, overflow: 'hidden' }}>
        {tasks.map((task) => <TaskRow value={task} />)}
      </section>
      </section>
    </main>
  )
}
