import { useState } from 'react'

export default function App() {
  const [text, setText] = useState('')
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <input
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="type here"
        style={{ width: 300, height: 40, fontSize: 20 }}
      />
      <p>value {text}</p>
    </main>
  )
}
