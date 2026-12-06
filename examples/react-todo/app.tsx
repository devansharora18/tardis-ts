import '@devansharora18/tardis-ts/web'
import { render, TextField, useMemo, useState } from '@devansharora18/tardis-ts/scene'
import { TermButton, TermCheck, TermFrame, TermLabel, TermPanel, TermRule, term } from '../shared/terminal'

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

  const visible = useMemo(() => {
    const current = todos()
    if (filter() === 'open') return current.filter((todo) => !todo.done)
    if (filter() === 'done') return current.filter((todo) => todo.done)
    return current
  }, [todos, filter])

  const done = useMemo(() => todos().filter((todo) => todo.done).length, [todos])
  const total = useMemo(() => todos().length, [todos])
  const next = useMemo(() => todos().find((todo) => !todo.done)?.text ?? 'all clear', [todos])
  const percent = useMemo(
    () => (total() === 0 ? 0 : Math.round((done() / total()) * 100)),
    [done, total]
  )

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
    <TermFrame
      title="tardis://todo"
      meta="examples/react-todo"
      footer={[
        <span key="hooks">useState · useMemo</span>,
        <span key="count">{done} / {total} done</span>,
        <div key="grow" style={{ flexGrow: 1 }} />,
        <span key="host">native + web</span>,
      ]}
    >
      <TermPanel title="views" width={166}>
        {(['all', 'open', 'done'] as Filter[]).map((name) => {
          const active = filter() === name
          const count = name === 'all' ? total : name === 'open' ? total - done : done
          return (
            <div
              key={name}
              role="button"
              tabIndex={0}
              onClick={() => setFilter(name)}
              style={{
                height: 30,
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
        <TermRule />
        <div style={{ gap: 4, paddingTop: 2 }}>
          <TermLabel>queue</TermLabel>
          <span style={{ fontSize: 11, color: term.ink }}>{total} tasks</span>
          <span style={{ fontSize: 11, color: term.muted }}>{total - done} open</span>
        </div>
        <div style={{ flexGrow: 1 }} />
        <span style={{ fontSize: 10, color: term.dim }}>local state only</span>
      </TermPanel>

      <TermPanel title="queue" flexGrow={1}>
        <div style={{ flexDirection: 'row', alignItems: 'baseline', gap: 10 }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: term.ink }}>Tardis Todo</span>
          <span style={{ fontSize: 11, color: term.dim }}>Today</span>
          <div style={{ flexGrow: 1 }} />
          <span style={{ fontSize: 10, color: term.accent }}>{visible.length} shown</span>
        </div>
        <div style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextField
            value={draft}
            onChange={setDraft}
            placeholder="add a task, press Add"
            ariaLabel="New task"
            width={280}
            height={32}
            padding={8}
            fontSize={12}
            borderWidth={1}
            borderRadius={0}
            backgroundColor={term.paper2}
            color={term.ink}
            borderColor={term.rule}
            placeholderColor={term.dim}
            caretColor={term.accent}
            selectionColor={term.paper3}
          />
          <TermButton label="Add" onClick={add} primary width={70} height={32} />
          <div style={{ flexGrow: 1 }} />
          <span style={{ fontSize: 10, color: term.dim }}>{percent}%</span>
        </div>
        <TermRule />
        <div style={{ flexGrow: 1, minHeight: 0 }}>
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
                  style={{
                    height: 40,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingLeft: 4,
                    paddingRight: 4,
                  }}
                >
                  <TermCheck done={todo.done} onClick={() => toggle(todo.id)} label={todo.text} />
                  <span
                    style={{
                      flexGrow: 1,
                      fontSize: 12,
                      color: todo.done ? term.dim : term.ink,
                    }}
                  >
                    {todo.text}
                  </span>
                  <span style={{ fontSize: 10, color: todo.done ? term.accent : term.dim }}>
                    {todo.done ? 'done' : 'open'}
                  </span>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => remove(todo.id)}
                    style={{ width: 24, height: 24, alignItems: 'center', justifyContent: 'center' }}
                  >
                    <span style={{ fontSize: 14, color: term.dim }}>x</span>
                  </div>
                </div>
                <TermRule />
              </div>
            ))
          )}
        </div>
        <div style={{ flexGrow: 1 }} />
        <TermRule />
        <div style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 10, color: term.accent }}>next</span>
          <span style={{ fontSize: 11, color: term.ink }}>{next}</span>
          <div style={{ flexGrow: 1 }} />
          <span style={{ fontSize: 10, color: term.dim }}>{visible.length} of {total} tasks</span>
        </div>
      </TermPanel>

      <TermPanel title="session" width={186}>
        <div style={{ gap: 4 }}>
          <TermLabel>completion</TermLabel>
          <span style={{ fontSize: 34, fontWeight: 700, color: term.accent }}>{percent}%</span>
        </div>
        <div style={{ height: 6, backgroundColor: term.paper3 }}>
          <div
            style={() => ({
              height: 6,
              width: Math.round(150 * (percent() / 100)),
              backgroundColor: term.accent,
            })}
          />
        </div>
        <TermRule />
        <div style={{ gap: 6 }}>
          <div style={{ flexDirection: 'row' }}>
            <span style={{ fontSize: 11, color: term.muted }}>done</span>
            <div style={{ flexGrow: 1 }} />
            <span style={{ fontSize: 11, color: term.ink }}>{done}</span>
          </div>
          <div style={{ flexDirection: 'row' }}>
            <span style={{ fontSize: 11, color: term.muted }}>open</span>
            <div style={{ flexGrow: 1 }} />
            <span style={{ fontSize: 11, color: term.ink }}>{total - done}</span>
          </div>
          <div style={{ flexDirection: 'row' }}>
            <span style={{ fontSize: 11, color: term.muted }}>total</span>
            <div style={{ flexGrow: 1 }} />
            <span style={{ fontSize: 11, color: term.ink }}>{total}</span>
          </div>
        </div>
        <TermRule />
        <div style={{ gap: 4 }}>
          <TermLabel>note</TermLabel>
          <span style={{ fontSize: 10, color: term.muted, lineHeight: 15 }}>
            the list is derived with useMemo and patched in place.
          </span>
        </div>
        <div style={{ flexGrow: 1 }} />
        <span style={{ fontSize: 10, color: term.dim }}>3 of 3 in view</span>
      </TermPanel>
    </TermFrame>
  )
}

render(<App />)
