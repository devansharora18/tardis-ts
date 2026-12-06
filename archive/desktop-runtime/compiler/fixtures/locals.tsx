import { useState } from 'react'

function TaskRow({ label }: { label: string }) {
  return <span>{label}</span>
}

export default function App() {
  const [tasks, setTasks] = useState([
    { label: 'Design', done: true },
    { label: 'Build', done: false },
    { label: 'Ship', done: true },
  ])
  const done = tasks.filter((task) => task.done)
  const remaining = tasks.length - done.length
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setTasks(done)}>keep done</button>
      <p>{remaining} remaining</p>
      <div>{done.map((task) => <TaskRow label={task.label} />)}</div>
    </main>
  )
}
