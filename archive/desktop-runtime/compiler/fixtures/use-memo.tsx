import { useMemo, useState } from 'react'

export default function App() {
  const [tasks, setTasks] = useState(['Design', 'Build', 'Ship'])
  const total = useMemo(() => tasks.length * 2, [tasks.length])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <p>{total} estimated hours</p>
    </main>
  )
}
