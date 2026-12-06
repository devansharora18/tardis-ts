import { useState } from 'react'

function TaskRow({ label, done }: { label: string; done: boolean }) {
  const status = done ? 'done' : 'open'
  return (
    <div style={{ display: 'flex', gap: 8, padding: 6 }}>
      <span>{label}</span>
      <span>{status}</span>
    </div>
  )
}

export default function App() {
  const [tasks, setTasks] = useState([
    { label: 'Design', done: true },
    { label: 'Build', done: false },
  ])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <div>{tasks.map((task) => <TaskRow label={task.label} done={task.done} />)}</div>
    </main>
  )
}
