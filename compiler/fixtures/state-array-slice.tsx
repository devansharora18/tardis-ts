import { useState } from 'react'

export default function App() {
  const [items, setItems] = useState(['alpha', 'beta', 'gamma'])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setItems(items.slice(0, items.length - 1))}>drop last</button>
      <div>{items.map((item) => <span>{item} </span>)}</div>
    </main>
  )
}
