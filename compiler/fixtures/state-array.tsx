import { useState } from 'react'

function Row({ value }: { value: string }) {
  return <span>{value}</span>
}

export default function App() {
  const [items, setItems] = useState(['alpha', 'beta'])
  const [count, setCount] = useState(0)
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setItems(['gamma', 'delta'])}>replace</button>
      <button onClick={() => setCount(count + 1)}>count {count}</button>
      <div>{items.map((item) => <Row value={item} />)}</div>
    </main>
  )
}
