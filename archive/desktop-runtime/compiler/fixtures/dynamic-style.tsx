import { useState } from 'react'

export default function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setCount(count + 1)}>count {count}</button>
      {Array.from({ length: 8 }, (_, index) => (
        <div
          key={index}
          style={{
            height: 24,
            lineHeight: '24px',
            background: index % 2 === 0 ? '#ffffff' : '#f4f4f2',
          }}
        >
          row {index}
        </div>
      ))}
    </main>
  )
}
