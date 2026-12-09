import '@devansharora18/tardis-ts/web'
import { createMutation, render, useState } from '@devansharora18/tardis-ts/scene'

type Item = { id: number; text: string }

function App() {
  const [items, setItems] = useState<Item[]>([{ id: 1, text: "Alpha" }])
  const nextId = 2
  const save = createMutation(async (text: string) => text, {
    onSuccess: (text) => {
      setItems(items().map((item) => item.text === "Saving..." ? { id: item.id, text } : item))
    },
  })

  const add = (): void => {
    setItems([...items(), { id: nextId, text: "Saving..." }])
    void save.mutate("Gamma")
  }

  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Optimistic</h1>
      <button onClick={add}>Add Gamma</button>
      {items().map((item) => <p key={item.id}>{item.text}</p>)}
    </main>
  )
}

render(<App />)
