import '@devansharora18/tardis-ts/web'
import { render, TextField, useMemo, useRef, useState } from '@devansharora18/tardis-ts/scene'
import {
  TermButton,
  TermCheck,
  TermFrame,
  TermIconButton,
  TermLabel,
  TermPanel,
  TermRule,
  term,
} from '../shared/terminal'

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
    const current = todos()
    if (filter() === 'open') return current.filter((todo) => !todo.done)
    if (filter() === 'done') return current.filter((todo) => todo.done)
    return current
  }, [todos, filter])

  const done = useMemo(() => todos().filter((todo) => todo.done).length, [todos])
  const total = useMemo(() => todos().length, [todos])
  const percent = useMemo(
    () => (total() === 0 ? 0 : Math.round((done() / total()) * 100)),
    [done, total]
  )
  const next = useMemo(() => todos().find((todo) => !todo.done)?.text ?? 'all clear', [todos])

  const add = () => {
    const text = draft().trim()
    if (!text) return
    setTodos([...todos(), { id: nextId.current++, text, done: false }])
    setDraft('')
  }

  const toggle = (id: number) => {
    setTodos(todos().map((todo) => (todo.id === id ? { ...todo, done: !todo.done } : todo)))
  }

  const remove = (id: number) => {
    setTodos(todos().filter((todo) => todo.id !== id))
  }

  return (
    <TermFrame
      id="app-root"
      title="tardis://todo"
      meta="examples/react-todo"
      footer={[
        <span key="hooks">useState · useMemo</span>,
        <span key="done" id="footer-done">
          {done} / {total} done
        </span>,
        <div key="grow" style={{ flexGrow: 1 }} />,
        <span key="size">800 × 600</span>,
      ]}
    >
      <TermPanel id="views-panel" title="views" width={166}>
        {(['all', 'open', 'done'] as Filter[]).map((name) => {
          const active = filter() === name
          const count = name === 'all' ? total : name === 'open' ? total - done : done
          return (
            <div
              id={`views-${name}`}
              key={name}
              role="button"
              tabIndex={0}
              aria-selected={active ? 'true' : 'false'}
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

      <TermPanel id="queue-panel" title="queue" minWidth={0} flexGrow={1} flexBasis={0}>
        <div style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
          <span style={{ fontSize: 28, fontWeight: 700, color: term.ink }}>Tardis Todo</span>
          <span style={{ fontSize: 11, color: term.dim, marginBottom: 4 }}>Today</span>
          <div style={{ flexGrow: 1 }} />
          <span id="shown-count" style={{ fontSize: 10, color: term.accent, marginBottom: 4 }}>
            {visible.length} shown
          </span>
        </div>
        <div style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <TextField
            id="task-field"
            value={draft}
            onChange={setDraft}
            placeholder="add a task, press Add"
            ariaLabel="New task"
            width={280}
            height={32}
            padding={8}
            fontSize={12}
            lineHeight={15}
            borderWidth={1}
            borderRadius={0}
            backgroundColor={term.paper2}
            color={term.ink}
            borderColor={term.rule}
            placeholderColor={term.dim}
            caretColor={term.accent}
            selectionColor={term.paper3}
          />
          <div style={{ flexShrink: 0 }}>
            <TermButton id="add-button" label="Add" onClick={add} primary width={70} height={32} />
          </div>
          <div style={{ flexGrow: 1 }} />
          <span
            id="percent-value"
            style={{ fontSize: 10, color: term.dim, flexShrink: 0, whiteSpace: 'nowrap' }}
          >
            {percent}%
          </span>
        </div>
        <TermRule />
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
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                    paddingLeft: 4,
                    paddingRight: 4,
                  }}
                >
                  <TermCheck
                    id={`task-check-${todo.id}`}
                    done={todo.done}
                    onClick={() => toggle(todo.id)}
                    label={todo.text}
                  />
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
                  <TermIconButton
                    id={`task-delete-${todo.id}`}
                    label={`Delete ${todo.text}`}
                    glyph="×"
                    onClick={() => remove(todo.id)}
                  />
                </div>
                <TermRule />
              </div>
            ))
          )}
        </div>
        <div style={{ flexGrow: 1 }} />
        <TermRule />
        <div
          id="task-footer"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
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
      </TermPanel>

      <TermPanel id="session-panel" title="session" width={186}>
        <div style={{ gap: 4 }}>
          <TermLabel>completion</TermLabel>
          <span style={{ fontSize: 34, fontWeight: 700, color: term.accent }}>{percent}%</span>
        </div>
        <div id="session-progress" style={{ height: 6, backgroundColor: term.paper3 }}>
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
            <span id="done-stat" style={{ fontSize: 11, color: term.ink }}>{done}</span>
          </div>
          <div style={{ flexDirection: 'row' }}>
            <span style={{ fontSize: 11, color: term.muted }}>open</span>
            <div style={{ flexGrow: 1 }} />
            <span id="open-stat" style={{ fontSize: 11, color: term.ink }}>{total - done}</span>
          </div>
          <div style={{ flexDirection: 'row' }}>
            <span style={{ fontSize: 11, color: term.muted }}>total</span>
            <div style={{ flexGrow: 1 }} />
            <span id="total-stat" style={{ fontSize: 11, color: term.ink }}>{total}</span>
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
        <span id="in-view" style={{ fontSize: 10, color: term.dim }}>
          {visible.length} of {total} in view
        </span>
      </TermPanel>
    </TermFrame>
  )
}

render(<App />)
