import { useState } from 'react'

export default function App() {
  const [items, setItems] = useState(['alpha', 'beta', 'gamma'])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <div>
        {items.map((item, index) => (
          <div style={{ height: 24, background: index % 2 === 0 ? '#ffffff' : '#f4f4f2' }}>
            {index}: {item}
          </div>
        ))}
      </div>
    </main>
  )
}
