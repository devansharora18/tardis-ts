import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

const TABS = ["Overview", "Activity", "Settings"]

function App() {
  const [active, setActive] = useState("Overview")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Tabs</h1>
      <div style={{ flexDirection: "row", gap: 8 }}>
        {TABS.map((tab) => (
          <button key={tab} onClick={() => setActive(tab)}>{tab}</button>
        ))}
      </div>
      <p>{active()} panel</p>
    </main>
  )
}

render(<App />)
