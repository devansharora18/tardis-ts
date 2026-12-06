import { useEffect, useState } from 'react'

function Ping({ value }: { value: number }) {
  useEffect(() => setCount(value), [])
  return <span>{value}</span>
}

function Row({ label }: { label: string }) {
  const [count, setCount] = useState(0)
  return (
    <div style={{ display: 'flex', gap: 6, padding: 4 }}>
      <span>{label}</span>
      <span>{count}</span>
      <Ping value={count + 1} />
    </div>
  )
}

export default function App() {
  const [items, setItems] = useState([
    { id: 'a', label: 'Alpha' },
    { id: 'b', label: 'Beta' },
  ])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setItems([...items, { id: 'c', label: 'Gamma' }])}>Add</button>
      <button onClick={() => setItems(items.slice(1))}>Drop</button>
      <button onClick={() => setItems([{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }])}>Reset</button>
      <div>{items.map((item) => <Row key={item.id} label={item.label} />)}</div>
    </main>
  )
}
