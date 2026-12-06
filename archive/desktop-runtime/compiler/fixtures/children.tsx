import { useState } from 'react'

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section style={{ border: '1px solid #cccccc', padding: 12 }}>
      <h2>{title}</h2>
      {children}
    </section>
  )
}

export default function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <Card title="Counter">
        <button onClick={() => setCount(count + 1)}>count {count}</button>
      </Card>
    </main>
  )
}
