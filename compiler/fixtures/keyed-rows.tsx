import { useEffect, useState } from 'react'

function Row({ label }: { label: string }) {
  const [count, setCount] = useState(0)
  const [picked, setPicked] = useState('none')
  const [seen, setSeen] = useState(false)
  useEffect(() => setSeen(true), [])
  return (
    <div style={{ display: 'flex', gap: 8, padding: 6 }}>
      <span>{label}</span>
      <button onClick={() => setCount(count + 1)}>{label}+</button>
      <span>{count}</span>
      <button onClick={() => setPicked(label)}>{label}?</button>
      <span>{picked}</span>
      <span>{seen ? 'seen' : 'new'}</span>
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
      <button onClick={() => setItems([{ id: 'a', label: 'Alpha' }, { id: 'b', label: 'Beta' }, { id: 'c', label: 'Gamma' }])}>Reset</button>
      <button onClick={() => setItems([{ id: 'b', label: 'Beta' }, { id: 'a', label: 'Alpha' }])}>Flip</button>
      <div>{items.map((item) => <Row key={item.id} label={item.label} />)}</div>
    </main>
  )
}
