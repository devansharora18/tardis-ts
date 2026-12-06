import { useState } from 'react'

export default function App() {
  const [items, setItems] = useState(['alpha', 'beta'])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setItems([...items, 'gamma'])}>add</button>
      <p>count {items.length}</p>
      <div>{items.map((item) => <span>{item}</span>)}</div>
    </main>
  )
}
