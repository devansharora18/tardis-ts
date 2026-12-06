import { useState } from 'react'

export default function App() {
  const [items, setItems] = useState(['alpha', 'beta', 'gamma'])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setItems(items.slice(0, -1))}>chop</button>
      <button onClick={() => setItems(items.slice(-2))}>pair</button>
      <button onClick={() => setItems(items.slice(-1))}>solo</button>
      <button onClick={() => setItems(items.slice())}>copy</button>
      <button onClick={() => setItems(items.slice(1, 1))}>empty</button>
      <div>{items.map((item) => <span>{item} </span>)}</div>
    </main>
  )
}
