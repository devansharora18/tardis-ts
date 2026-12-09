import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Counter</h1>
      <p>Count: {count}</p>
      <button style={{ width: 160 }} onClick={() => setCount(count + 1)}>Increment</button>
    </main>
  )
}

render(<App />)
