import { useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'

const term = {
  paper: '#000000',
  paper2: '#0a0a0a',
  paper3: '#111111',
  ink: '#ededed',
  muted: '#a1a1a1',
  dim: '#666666',
  rule: '#262626',
  accent: '#ffffff',
  accentInk: '#0a0a0a',
}

interface Todo {
  id: number
  text: string
  done: boolean
}

const START: Todo[] = [
  { id: 1, text: 'Read the TSX guide', done: true },
  { id: 2, text: 'Build a hook-based app', done: false },
  { id: 3, text: 'Ship it to the web host', done: false },
]

type Filter = 'all' | 'open' | 'done'

function App() {
  const [todos, setTodos] = useState<Todo[]>(START)
  const [draft, setDraft] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const nextId = useRef(4)

  const visible = useMemo(() => {
    if (filter === 'open') return todos.filter((todo) => !todo.done)
    if (filter === 'done') return todos.filter((todo) => todo.done)
    return todos
  }, [todos, filter])

  const done = todos.filter((todo) => todo.done).length
  const total = todos.length
  const percent = total === 0 ? 0 : Math.round((done / total) * 100)
  const next = todos.find((todo) => !todo.done)?.text ?? 'all clear'

  const add = () => {
    const text = draft.trim()
    if (!text) return
    setTodos([...todos, { id: nextId.current++, text, done: false }])
    setDraft('')
  }

  const toggle = (id: number) => {
    setTodos(todos.map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)))
  }

  const remove = (id: number) => {
    setTodos(todos.filter((todo) => todo.id !== id))
  }

  return (
    <main
      id="app-root"
      style={{
        width: 800,
        height: 600,
        backgroundColor: term.paper,
        color: term.ink,
        fontFamily: 'Liberation Sans, sans-serif',
        fontSize: 13,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <header
        style={{
          height: 44,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          paddingLeft: 16,
          paddingRight: 16,
          backgroundColor: term.paper2,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, color: term.accent }}>tardis://todo</span>
        <span style={{ fontSize: 11, color: term.dim, marginLeft: 12 }}>examples/react-todo</span>
        <div style={{ flexGrow: 1 }} />
      </header>
      <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
      <div
        style={{
          flexGrow: 1,
          minHeight: 0,
          display: 'flex',
          flexDirection: 'row',
          gap: 10,
          padding: 10,
        }}
      >
        <section
          id="views-panel"
          style={{
            width: 166,
            minHeight: 0,
            backgroundColor: term.paper2,
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: term.rule,
            borderRadius: 8,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              height: 30,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: 12,
              paddingRight: 12,
              backgroundColor: term.paper3,
              borderRadius: 8,
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 600, color: term.muted }}>views</span>
          </div>
          <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
          <div
            style={{
              flexGrow: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: 12,
            }}
          >
            {(['all', 'open', 'done'] as Filter[]).map((name) => {
              const active = filter === name
              const count = name === 'all' ? total : name === 'open' ? total - done : done
              return (
                <div
                  id={`views-${name}`}
                  key={name}
                  role="button"
                  tabIndex={0}
                  aria-selected={active}
                  onClick={() => setFilter(name)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') setFilter(name)
                  }}
                  style={{
                    height: 30,
                    display: 'flex',
                    flexDirection: 'row',
                    alignItems: 'center',
                    paddingLeft: 8,
                    paddingRight: 8,
                    backgroundColor: active ? term.paper3 : 'transparent',
                  }}
                >
                  <span style={{ fontSize: 11, color: active ? term.accent : term.muted }}>{name}</span>
                  <div style={{ flexGrow: 1 }} />
                  <span style={{ fontSize: 10, color: active ? term.accent : term.dim }}>
                    {String(count).padStart(2, '0')}
                  </span>
                </div>
              )
            })}
            <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingTop: 2 }}>
              <span style={{ fontSize: 10, color: term.dim }}>queue</span>
              <span style={{ fontSize: 11, color: term.ink }}>{total} tasks</span>
              <span style={{ fontSize: 11, color: term.muted }}>{total - done} open</span>
            </div>
            <div style={{ flexGrow: 1 }} />
            <span style={{ fontSize: 10, color: term.dim }}>local state only</span>
          </div>
        </section>

        <section
          id="queue-panel"
          style={{
            flexGrow: 1,
            flexBasis: 0,
            minWidth: 0,
            minHeight: 0,
            backgroundColor: term.paper2,
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: term.rule,
            borderRadius: 8,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              height: 30,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: 12,
              paddingRight: 12,
              backgroundColor: term.paper3,
              borderRadius: 8,
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 600, color: term.muted }}>queue</span>
          </div>
          <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
          <div
            style={{
              flexGrow: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: 12,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
              <span style={{ fontSize: 28, fontWeight: 700, color: term.ink }}>Tardis Todo</span>
              <span style={{ fontSize: 11, color: term.dim, marginBottom: 4 }}>Today</span>
              <div style={{ flexGrow: 1 }} />
              <span id="shown-count" style={{ fontSize: 10, color: term.accent, marginBottom: 4 }}>
                {visible.length} shown
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'row', gap: 8, alignItems: 'center' }}>
              <input
                id="task-field"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="add a task, press Add"
                aria-label="New task"
                style={{
                  width: 280,
                  height: 32,
                  padding: 8,
                  fontSize: 12,
                  lineHeight: '15px',
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderRadius: 0,
                  backgroundColor: term.paper2,
                  color: term.ink,
                  borderColor: term.rule,
                  outline: 'none',
                }}
              />
              <button
                id="add-button"
                type="button"
                onClick={add}
                style={{
                  width: 70,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  padding: 0,
                  borderWidth: 1,
                  borderStyle: 'solid',
                  borderColor: term.accent,
                  borderRadius: 6,
                  backgroundColor: term.accent,
                  color: term.accentInk,
                  fontSize: 11,
                  fontWeight: 600,
                  flexShrink: 0,
                  cursor: 'pointer',
                }}
              >
                Add
              </button>
              <div style={{ flexGrow: 1 }} />
              <span
                id="percent-value"
                style={{ fontSize: 10, color: term.dim, flexShrink: 0, whiteSpace: 'nowrap' }}
              >
                {percent}%
              </span>
            </div>
            <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
            <div id="task-list" style={{ flexGrow: 1, minHeight: 0 }}>
              {visible.length === 0 ? (
                <div style={{ padding: 12 }}>
                  <span style={{ fontSize: 11, color: term.muted }}>
                    no tasks in this view. add one above or switch the filter.
                  </span>
                </div>
              ) : (
                visible.map((todo) => (
                  <div key={todo.id}>
                    <div
                      id={`task-row-${todo.id}`}
                      style={{
                        height: 40,
                        display: 'flex',
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 10,
                        paddingLeft: 4,
                        paddingRight: 4,
                      }}
                    >
                      <div
                        id={`task-check-${todo.id}`}
                        role="checkbox"
                        tabIndex={0}
                        aria-checked={todo.done}
                        aria-label={todo.text}
                        onClick={() => toggle(todo.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') toggle(todo.id)
                        }}
                        style={{
                          width: 18,
                          height: 18,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          borderWidth: 1,
                          borderStyle: 'solid',
                          borderColor: todo.done ? term.accent : term.rule,
                          backgroundColor: todo.done ? term.accent : term.paper2,
                          borderRadius: 4,
                        }}
                      >
                        <span
                          style={{
                            width: 18,
                            fontSize: 11,
                            fontWeight: 700,
                            color: term.accentInk,
                            textAlign: 'center',
                            lineHeight: '16px',
                          }}
                        >
                          {todo.done ? '✓' : ''}
                        </span>
                      </div>
                      <span
                        id={`task-text-${todo.id}`}
                        style={{
                          flexGrow: 1,
                          fontSize: 12,
                          color: todo.done ? term.dim : term.ink,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {todo.text}
                      </span>
                      <span
                        id={`task-status-${todo.id}`}
                        style={{
                          fontSize: 10,
                          color: todo.done ? term.accent : term.dim,
                          flexShrink: 0,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {todo.done ? 'done' : 'open'}
                      </span>
                      <div
                        id={`task-delete-${todo.id}`}
                        role="button"
                        tabIndex={0}
                        aria-label={`Delete ${todo.text}`}
                        onClick={() => remove(todo.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') remove(todo.id)
                        }}
                        style={{
                          width: 24,
                          height: 24,
                          display: 'flex',
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          borderRadius: 4,
                        }}
                      >
                        <span
                          style={{
                            width: 24,
                            fontSize: 16,
                            lineHeight: '20px',
                            textAlign: 'center',
                            color: term.muted,
                          }}
                        >
                          ×
                        </span>
                      </div>
                    </div>
                    <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
                  </div>
                ))
              )}
            </div>
            <div style={{ flexGrow: 1 }} />
            <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
            <div
              id="task-footer"
              style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 8 }}
            >
              <span style={{ fontSize: 10, color: term.accent, flexShrink: 0 }}>next</span>
              <span
                id="next-text"
                style={{
                  fontSize: 11,
                  color: term.ink,
                  flexGrow: 1,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {next}
              </span>
              <span
                id="shown-total"
                style={{ fontSize: 10, color: term.dim, flexShrink: 0, whiteSpace: 'nowrap' }}
              >
                {visible.length} of {total} tasks
              </span>
            </div>
          </div>
        </section>

        <section
          id="session-panel"
          style={{
            width: 186,
            minHeight: 0,
            backgroundColor: term.paper2,
            borderWidth: 1,
            borderStyle: 'solid',
            borderColor: term.rule,
            borderRadius: 8,
            display: 'flex',
            flexDirection: 'column',
          }}
        >
          <div
            style={{
              height: 30,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'row',
              alignItems: 'center',
              paddingLeft: 12,
              paddingRight: 12,
              backgroundColor: term.paper3,
              borderRadius: 8,
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 600, color: term.muted }}>session</span>
          </div>
          <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
          <div
            style={{
              flexGrow: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              padding: 12,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 10, color: term.dim }}>completion</span>
              <span style={{ fontSize: 34, fontWeight: 700, color: term.accent }}>{percent}%</span>
            </div>
            <div id="session-progress" style={{ height: 6, backgroundColor: term.paper3 }}>
              <div
                style={{
                  height: 6,
                  width: Math.round(150 * (percent / 100)),
                  backgroundColor: term.accent,
                }}
              />
            </div>
            <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', flexDirection: 'row' }}>
                <span style={{ fontSize: 11, color: term.muted }}>done</span>
                <div style={{ flexGrow: 1 }} />
                <span id="done-stat" style={{ fontSize: 11, color: term.ink }}>{done}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'row' }}>
                <span style={{ fontSize: 11, color: term.muted }}>open</span>
                <div style={{ flexGrow: 1 }} />
                <span id="open-stat" style={{ fontSize: 11, color: term.ink }}>{total - done}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'row' }}>
                <span style={{ fontSize: 11, color: term.muted }}>total</span>
                <div style={{ flexGrow: 1 }} />
                <span id="total-stat" style={{ fontSize: 11, color: term.ink }}>{total}</span>
              </div>
            </div>
            <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 10, color: term.dim }}>note</span>
              <span style={{ fontSize: 10, color: term.muted, lineHeight: '15px' }}>
                the list is derived with useMemo and patched in place.
              </span>
            </div>
            <div style={{ flexGrow: 1 }} />
            <span id="in-view" style={{ fontSize: 10, color: term.dim }}>
              {visible.length} of {total} in view
            </span>
          </div>
        </section>
      </div>
      <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
      <footer
        style={{
          height: 26,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
          paddingLeft: 16,
          paddingRight: 16,
          color: term.dim,
          fontSize: 10,
        }}
      >
        <span>useState · useMemo</span>
        <span id="footer-done">
          {done} / {total} done
        </span>
        <div style={{ flexGrow: 1 }} />
        <span>800 × 600</span>
      </footer>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
