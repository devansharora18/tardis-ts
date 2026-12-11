import '@devansharora18/tardis-ts/web'
import { render, ScrollView, TextField, useMemo, useState } from '@devansharora18/tardis-ts/scene'

const NAMES = Array.from({ length: 200 }, (_, index) => `Person ${index + 1}`)

function App() {
  const [query, setQuery] = useState("")
  const filtered = useMemo(() => {
    const text = query().trim().toLowerCase()
    return text ? NAMES.filter((name) => name.toLowerCase().includes(text)) : NAMES
  }, [query])

  return (
    <main style={{ padding: 32, gap: 12, width: 420 }}>
      <h1>Search</h1>
      <TextField value={query()} onChange={setQuery} placeholder="Filter names" />
      <ScrollView height={400} contentHeight={filtered().length * 32 + 16}>
        <div style={{ gap: 8, padding: 8 }}>
          {filtered().map((name) => <p key={name}>{name}</p>)}
        </div>
      </ScrollView>
    </main>
  )
}

render(<App />)
