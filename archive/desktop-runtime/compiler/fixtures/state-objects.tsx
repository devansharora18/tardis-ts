import { useState } from 'react'

function TaskRow({ label, done }: { label: string; done: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 8, padding: 6 }}>
      <span>{label}</span>
      <span>{done ? 'done' : 'open'}</span>
    </div>
  )
}

export default function App() {
  const [tasks, setTasks] = useState([
    { id: 1, label: 'Design', done: false },
    { id: 2, label: 'Build', done: true },
  ])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setTasks(tasks.filter((task) => task.done))}>done only</button>
      <button onClick={() => setTasks([...tasks, { id: 3, label: 'Ship', done: false }])}>add</button>
      <p>{tasks.length} tasks</p>
      <div>{tasks.map((task) => <TaskRow label={task.label} done={task.done} />)}</div>
    </main>
  )
}
