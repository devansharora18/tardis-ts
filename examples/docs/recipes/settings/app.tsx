import '@devansharora18/tardis-ts/web'
import { Checkbox, RadioGroup, render, Select, useState } from '@devansharora18/tardis-ts/scene'

const THEMES = [{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }]
const DENSITY = [{ value: "comfortable", label: "Comfortable" }, { value: "compact", label: "Compact" }]

function App() {
  const [notifications, setNotifications] = useState(true)
  const [theme, setTheme] = useState("dark")
  const [density, setDensity] = useState("comfortable")
  return (
    <main style={{ padding: 32, gap: 16, width: 420 }}>
      <h1>Settings</h1>
      <Checkbox checked={notifications()} onChange={setNotifications} label="Notifications" />
      <Select value={theme()} options={THEMES} onChange={setTheme} ariaLabel="Theme" />
      <RadioGroup value={density()} options={DENSITY} onChange={setDensity} ariaLabel="Density" direction="row" />
      <p>{theme()} · {density()}</p>
    </main>
  )
}

render(<App />)
