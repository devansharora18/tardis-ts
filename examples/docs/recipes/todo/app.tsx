import '@devansharora18/tardis-ts/web'
import { render, TextField, useEffect, useRef, useState } from '@devansharora18/tardis-ts/scene'

type Todo = { id: number; text: string; done: boolean }

const START: Todo[] = [
  { id: 1, text: 'Read the TSX guide', done: true },
  { id: 2, text: 'Build a hook-based app', done: false },
]

function load(): Todo[] {
  if (typeof localStorage === 'undefined') return START
  try {
    const raw = localStorage.getItem('tardis-todos')
    return raw ? JSON.parse(raw) : START
  } catch {
    return START
  }
}

function App() {
  const [todos, setTodos] = useState<Todo[]>(load())
  const [draft, setDraft] = useState("")
  const nextId = useRef(3)

  useEffect(() => {
    if (typeof localStorage !== 'undefined') localStorage.setItem('tardis-todos', JSON.stringify(todos()))
  }, [todos])

  const add = (): void => {
    const text = draft().trim()
    if (!text) return
    setTodos([...todos(), { id: nextId.current++, text, done: false }])
    setDraft("")
  }

  return (
    <main style={{ padding: 32, gap: 12, width: 480 }}>
      <h1>Todo</h1>
      <TextField value={draft} onChange={setDraft} placeholder="New task" onSubmit={add} />
      <button style={{ width: 120 }} onClick={add}>Add</button>
      {todos().map((todo) => (
        <div key={todo.id} style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
          <button onClick={() => setTodos(todos().map((item) => item.id === todo.id ? { ...item, done: !item.done } : item))}>
            {todo.done ? "Undo" : "Done"}
          </button>
          <span style={{ textDecoration: todo.done ? "line-through" : "none" }}>{todo.text}</span>
        </div>
      ))}
    </main>
  )
}

render(<App />)
