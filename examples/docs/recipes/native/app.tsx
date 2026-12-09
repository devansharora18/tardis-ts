import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [clicks, setClicks] = useState(0)
  return (
    <main style={{ padding: 32, gap: 12, width: 360 }}>
      <h1>Native check</h1>
      <p>Clicks: {clicks}</p>
      <button style={{ width: 160 }} onClick={() => setClicks(clicks + 1)}>Click</button>
    </main>
  )
}

render(<App />)
