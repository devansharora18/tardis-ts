import '@devansharora18/tardis-ts/web'
import {
  Checkbox,
  render,
  TextField,
  useMemo,
  useState,
} from '@devansharora18/tardis-ts/scene'
import { accents, DesktopApp, office, Toolbar, ToolbarButton } from '../shared/office'

interface Todo {
  id: number
  text: string
  done: boolean
}

const ACCENT = accents.word
const START: Todo[] = [
  { id: 1, text: 'Read the TSX guide', done: true },
  { id: 2, text: 'Build a hook-based app', done: false },
  { id: 3, text: 'Ship it to the web host', done: false },
]

function App() {
  const [todos, setTodos] = useState<Todo[]>(START)
  const [draft, setDraft] = useState('')
  const [filter, setFilter] = useState<'all' | 'open' | 'done'>('all')

  const visible = useMemo(() => {
    const current = todos()
    if (filter() === 'open') return current.filter((todo) => !todo.done)
    if (filter() === 'done') return current.filter((todo) => todo.done)
    return current
  }, [todos, filter])

  const add = () => {
    const text = draft.trim()
    if (!text) return
    setTodos([...todos, { id: Date.now(), text, done: false }])
    setDraft('')
  }

  const toggle = (id: number) => {
    setTodos(todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)))
  }

  const remove = (id: number) => {
    setTodos(todos.filter((todo) => todo.id !== id))
  }

  return (
    <DesktopApp
      app="Tardis Todo"
      initial="T"
      file="Today.tsx"
      accent={ACCENT}
      toolbar={
        <Toolbar accent={ACCENT}>
          <ToolbarButton icon="plus" label="Add" accent={ACCENT} onClick={add} />
          <ToolbarButton
            icon="list"
            label="Open"
            accent={ACCENT}
            active={filter() === 'open'}
            onClick={() => setFilter('open')}
          />
          <ToolbarButton
            icon="check"
            label="Done"
            accent={ACCENT}
            active={filter() === 'done'}
            onClick={() => setFilter('done')}
          />
          <ToolbarButton
            icon="undo"
            label="All"
            accent={ACCENT}
            active={filter() === 'all'}
            onClick={() => setFilter('all')}
          />
          <div style={{ flexGrow: 1 }} />
          <span style={{ fontSize: 10.5, color: office.muted }}>
            {visible.length} of {todos.length}
          </span>
        </Toolbar>
      }
      statusLeft={<span style={{ color: '#ffffff', fontSize: 10.5 }}>Ready</span>}
      statusCenter={<span style={{ color: '#ffffff', fontSize: 10.5 }}>useState + useMemo</span>}
      statusRight={<span style={{ color: '#ffffff', fontSize: 10.5 }}>TSX · Rust speed</span>}
    >
      <div style={{ flexGrow: 1, alignItems: 'center', padding: 32, backgroundColor: '#e8e8e6' }}>
        <div
          style={{
            width: 620,
            padding: 26,
            gap: 16,
            backgroundColor: office.surface,
            borderWidth: 1,
            borderColor: office.border,
            borderRadius: 8,
          }}
        >
          <div style={{ gap: 4 }}>
            <span style={{ fontSize: 24, fontWeight: 600, color: office.ink }}>Today</span>
            <span style={{ fontSize: 12, color: office.muted }}>
              A small React-shaped app: hooks, JSX, a controlled field and a derived list.
            </span>
          </div>

          <div style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <TextField
              value={draft}
              onChange={setDraft}
              placeholder="What needs doing?"
              ariaLabel="New task"
              width={400}
              height={34}
              padding={8}
              fontSize={13}
              backgroundColor="#ffffff"
              color="#1a1a19"
              borderColor="#c9c9c6"
              caretColor={ACCENT.main}
            />
            <div
              role="button"
              tabIndex={0}
              onClick={add}
              style={{
                width: 90,
                height: 34,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: ACCENT.main,
                borderRadius: 4,
              }}
            >
              <span style={{ fontSize: 12, fontWeight: 600, color: '#ffffff' }}>Add</span>
            </div>
          </div>

          <div style={{ gap: 6 }}>
            {visible.map((todo) => (
              <div
                key={todo.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  padding: 8,
                  borderWidth: 1,
                  borderColor: office.borderSoft,
                  borderRadius: 4,
                  backgroundColor: todo.done ? '#f4f4f2' : '#ffffff',
                }}
              >
                <Checkbox checked={todo.done} onChange={() => toggle(todo.id)} ariaLabel={todo.text} />
                <span
                  style={{
                    flexGrow: 1,
                    fontSize: 13,
                    color: todo.done ? office.muted : office.ink,
                    textDecoration: todo.done ? 'line-through' : 'none',
                  }}
                >
                  {todo.text}
                </span>
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => remove(todo.id)}
                  style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center' }}
                >
                  <span style={{ fontSize: 16, color: office.muted }}>×</span>
                </div>
              </div>
            ))}
          </div>

          <span style={{ fontSize: 11, color: office.dim }}>
            {visible.length === 0 ? 'Nothing here. Add a task or switch the filter.' : `${visible.length} task(s)`}
          </span>
        </div>
      </div>
    </DesktopApp>
  )
}

render(<App />)
