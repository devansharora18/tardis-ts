import { useState } from 'react'

export default function App() {
  const [items, setItems] = useState(['alpha', 'beta', 'gamma'])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setItems(items.filter((item) => item !== 'beta'))}>
        remove beta
      </button>
      <div>{items.map((item) => <span>{item} </span>)}</div>
    </main>
  )
}
