import { useState } from 'react'
import { metaFor, type Entry } from './meta.mjs'

export type EditorBackend = {
  tree: Entry[]
  initialOpen: string[]
  workspaceName: string
  read: (name: string) => string
  write: (name: string, text: string) => void
  createFile: (name: string) => void
  createDir: (name: string) => void
  rename: (from: string, to: string) => void
  remove: (name: string) => void
  list: () => Entry[]
}

const COLORS = {
  plain: '#d4d4d4',
  keyword: '#569cd6',
  string: '#ce9178',
  comment: '#6a9955',
  number: '#b5cea8',
  tag: '#4ec9b0',
}

const KEYWORDS = new Set([
  'import', 'from', 'export', 'default', 'function', 'return', 'const', 'let', 'var',
  'if', 'else', 'new', 'use', 'pub', 'fn', 'struct', 'impl', 'mut', 'match', 'mod',
  'Some', 'None', 'Ok', 'Err', 'true', 'false',
])

const TOKEN =
  /(\/\/[^\n]*|#[^\n]*|"[^"]*"|'[^']*'|`[^`]*`|\b\d+(?:\.\d+)?\b|<\/?[A-Za-z][\w.]*|\b[A-Za-z_][A-Za-z0-9_]*\b)/g

function tokens(line: string) {
  const out: Array<[string, string]> = []
  let last = 0
  for (const match of line.matchAll(TOKEN)) {
    if (match.index > last) out.push([line.slice(last, match.index), COLORS.plain])
    const text = match[0]
    let color = COLORS.plain
    if (text.startsWith('//') || text.startsWith('#')) color = COLORS.comment
    else if (/^["'`]/.test(text)) color = COLORS.string
    else if (/^\d/.test(text)) color = COLORS.number
    else if (text.startsWith('<')) color = COLORS.tag
    else if (KEYWORDS.has(text)) color = COLORS.keyword
    else if (/^[A-Z]/.test(text)) color = COLORS.tag
    out.push([text, color])
    last = match.index + text.length
  }
  if (last < line.length) out.push([line.slice(last), COLORS.plain])
  return out
}

function Code({ text }: { text: string }) {
  return (
    <div style={{ display: 'flex', minHeight: 0 }}>
      <div
        style={{
          width: 54,
          flexShrink: 0,
          textAlign: 'right',
          padding: '10px 14px 10px 0',
          color: '#858585',
          fontSize: 13,
          lineHeight: '20px',
          fontFamily: '"Liberation Mono", monospace',
          userSelect: 'none',
        }}
      >
        {text.split('\n').map((_, index) => (
          <div key={index}>{index + 1}</div>
        ))}
      </div>
      <div
        style={{
          flex: 1,
          minWidth: 0,
          padding: '10px 0',
          fontFamily: '"Liberation Mono", monospace',
          fontSize: 13,
          lineHeight: '20px',
          whiteSpace: 'pre',
          overflow: 'hidden',
        }}
      >
        {text.split('\n').map((line, index) => (
          <div key={index} style={{ height: 20 }}>
            {tokens(line).map(([part, color], tokenIndex) => (
              <span key={tokenIndex} style={{ color }}>
                {part}
              </span>
            ))}
            {line.length === 0 ? ' ' : null}
          </div>
        ))}
      </div>
      <div style={{ width: 66, flexShrink: 0, background: '#1e1e1e', borderLeft: '1px solid #2a2a2a', padding: '10px 8px' }}>
        {text.split('\n').map((line, index) => (
          <div
            key={index}
            style={{
              height: 3,
              marginBottom: 3,
              width: `${Math.min(100, 16 + line.length * 1.6)}%`,
              background: line.trim().startsWith('//') ? '#3f5f3f' : '#4a4a4a',
            }}
          />
        ))}
      </div>
    </div>
  )
}

export function EditorUI({ backend, startEditing = false }: { backend: EditorBackend; startEditing?: boolean }) {
  const [initial] = useState(() => {
    const buffers: Record<string, string> = {}
    for (const name of backend.initialOpen) {
      try {
        buffers[name] = backend.read(name)
      } catch {
        // keep the tab closed if the file vanished
      }
    }
    const first = backend.tree.find((entry) => !entry.dir)?.path
    const open = backend.initialOpen.length > 0 ? backend.initialOpen : first ? [first] : []
    return { buffers, open, active: open[0] ?? '' }
  })
  const [tree, setTree] = useState(backend.tree)
  const [open, setOpen] = useState(initial.open)
  const [active, setActive] = useState(initial.active)
  const [selected, setSelected] = useState(initial.active)
  const [selectedDir, setSelectedDir] = useState('')
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [editing, setEditing] = useState(startEditing)
  const [buffers, setBuffers] = useState<Record<string, string>>(initial.buffers)
  const [saved, setSaved] = useState<Record<string, string>>(initial.buffers)
  const [saveState, setSaveState] = useState('')
  const [mode, setMode] = useState<'file' | 'dir' | 'rename' | 'delete' | null>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [command, setCommand] = useState('')

  const file = metaFor(active)
  const text = buffers[active] ?? ''
  const dirty = Boolean(active) && text !== saved[active]
  const visible = tree.filter(
    (entry) => !Object.keys(collapsed).some((dir) => collapsed[dir] && entry.path.startsWith(`${dir}/`)),
  )
  const selectedEntry = tree.find((entry) => entry.path === selected)
  const selectedIsDir = selectedEntry?.dir ?? false

  const parentOf = (value: string) => (value.includes('/') ? value.slice(0, value.lastIndexOf('/')) : '')

  const load = (name: string) => {
    if (buffers[name] !== undefined) return true
    try {
      const content = backend.read(name)
      setBuffers({ ...buffers, [name]: content })
      setSaved({ ...saved, [name]: content })
      return true
    } catch {
      return false
    }
  }

  const openFile = (name: string) => {
    if (!load(name)) return
    if (!open.includes(name)) setOpen([...open, name])
    setActive(name)
    setSelected(name)
    setSelectedDir(parentOf(name))
    setEditing(false)
    setSaveState('')
    setMode(null)
    setError('')
  }

  const update = (value: string) => {
    setBuffers({ ...buffers, [active]: value })
    setSaveState('')
  }

  const save = () => {
    if (!active || !dirty) return
    try {
      backend.write(active, text)
      setSaved({ ...saved, [active]: text })
      setSaveState('saved')
    } catch {
      setSaveState('error')
    }
  }

  const refresh = () => setTree(backend.list())

  const startCreate = (kind: 'file' | 'dir') => {
    const base = selectedDir ? `${selectedDir}/` : ''
    setMode(kind)
    setDraft(kind === 'file' ? `${base}untitled.tsx` : `${base}new-folder`)
    setError('')
  }

  const startRename = () => {
    if (!selected) return
    setMode('rename')
    setDraft(selected)
    setError('')
  }

  const startDelete = () => {
    if (!selected) return
    setMode('delete')
    setDraft(selected)
    setError('')
  }

  const cancel = () => {
    setMode(null)
    setDraft('')
    setError('')
  }

  const commit = () => {
    const target = draft.trim().replace(/^\/+|\/+$/g, '')
    if (!target && mode !== 'delete') {
      setError('name required')
      return
    }
    try {
      if (mode === 'file') {
        backend.createFile(target)
        refresh()
        openFile(target)
        setEditing(true)
        setMode(null)
      } else if (mode === 'dir') {
        backend.createDir(target)
        refresh()
        setSelected(target)
        setSelectedDir(target)
        setCollapsed({ ...collapsed, [target]: false })
        setMode(null)
      } else if (mode === 'rename') {
        backend.rename(selected, target)
        const remapPath = (value: string) =>
          value === selected
            ? target
            : selectedIsDir && value.startsWith(`${selected}/`)
              ? `${target}${value.slice(selected.length)}`
              : value
        const remapRecord = (record: Record<string, string>) =>
          Object.fromEntries(Object.entries(record).map(([key, value]) => [remapPath(key), value]))
        setOpen(open.map(remapPath))
        setBuffers(remapRecord(buffers))
        setSaved(remapRecord(saved))
        const nextActive = remapPath(active)
        setActive(nextActive)
        setSelected(nextActive)
        setSelectedDir(selectedIsDir ? target : parentOf(target))
        refresh()
        setMode(null)
      } else if (mode === 'delete') {
        backend.remove(selected)
        const nextTree = backend.list()
        const kept = open.filter((name) => name !== selected && !name.startsWith(`${selected}/`))
        const nextActive = kept.includes(active) ? active : kept[0] ?? nextTree.find((entry) => !entry.dir)?.path ?? ''
        setTree(nextTree)
        setOpen(kept)
        setActive(nextActive)
        setSelected(nextActive)
        setSelectedDir(parentOf(nextActive))
        setEditing(false)
        setMode(null)
      }
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    }
  }

  if (editing) {
    return (
      <main style={{ height: 800, display: 'flex', flexDirection: 'column', background: '#1e1e1e', color: '#d4d4d4' }}>
        <header style={{ height: 36, flexShrink: 0, display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', background: '#323233', borderBottom: '1px solid #252526', fontSize: 12 }}>
          <span style={{ fontWeight: 600 }}>{active}</span>
          <span style={{ color: dirty ? '#e2c08d' : '#8a8a8a' }}>{dirty ? 'unsaved' : 'saved'}</span>
          <button onClick={save} style={{ marginLeft: 'auto', font: '11px sans-serif', padding: '3px 10px', borderRadius: 3, border: '1px solid #3c3c3c', background: saveState === 'saved' ? '#1f6f3f' : '#2d2d2d', color: '#fff' }}>SAVE</button>
          <button onClick={() => setEditing(false)} style={{ font: '11px sans-serif', padding: '3px 10px', borderRadius: 3, border: '1px solid #3c3c3c', background: '#0e639c', color: '#fff' }}>DONE</button>
        </header>
        <textarea
          key={active}
          value={text}
          onChange={(event) => update(event.target.value)}
          wrap="off"
          style={{
            width: 1280,
            height: 760,
            boxSizing: 'border-box',
            margin: 0,
            padding: '12px 16px',
            border: 'none',
            outline: 'none',
            background: '#1e1e1e',
            color: '#d4d4d4',
            fontFamily: '"Liberation Mono", monospace',
            fontSize: 13,
            lineHeight: '20px',
            resize: 'none',
          }}
        />
        {error ? <div style={{ padding: 8, color: '#f48771', fontSize: 12 }}>{error}</div> : null}
      </main>
    )
  }

  const toolStyle = {
    width: 17,
    height: 17,
    borderRadius: 3,
    background: '#2d2d2d',
    border: '1px solid #3c3c3c',
    color: '#cccccc',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 9,
  }

  return (
    <main style={{ height: 800, display: 'flex', flexDirection: 'column', background: '#1e1e1e', color: '#cccccc', font: '13px/1.4 sans-serif' }}>
      <header
        style={{
          height: 34,
          flexShrink: 0,
          background: '#323233',
          display: 'flex',
          alignItems: 'center',
          gap: 18,
          padding: '0 12px',
          fontSize: 12,
          color: '#cccccc',
          borderBottom: '1px solid #252526',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            style={{
              width: 18,
              height: 18,
              borderRadius: 4,
              background: '#007acc',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 10,
              fontWeight: 700,
            }}
          >
            T
          </div>
          <span style={{ fontWeight: 600 }}>tardis-code</span>
        </div>
        {['File', 'Edit', 'Selection', 'View', 'Go', 'Run', 'Terminal', 'Help'].map((item) => (
          <span key={item} style={{ color: '#b8b8b8' }}>{item}</span>
        ))}
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 16, color: '#b8b8b8' }}>
          <span>-</span>
          <span>[]</span>
          <span>x</span>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <div
          style={{
            width: 48,
            flexShrink: 0,
            background: '#333333',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            paddingTop: 10,
            gap: 6,
          }}
        >
          {['F', 'S', 'G', 'D', 'E'].map((item, index) => (
            <div
              key={item}
              style={{
                width: 34,
                height: 34,
                borderRadius: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 12,
                fontWeight: 600,
                color: index === 0 ? '#ffffff' : '#9d9d9d',
                background: index === 0 ? '#ffffff12' : 'transparent',
                borderLeft: `2px solid ${index === 0 ? '#007acc' : 'transparent'}`,
              }}
            >
              {item}
            </div>
          ))}
        </div>

        <aside style={{ width: 236, flexShrink: 0, background: '#252526', borderRight: '1px solid #1e1e1e', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '10px 14px 8px', fontSize: 11, letterSpacing: '0.08em', color: '#bbbbbb' }}>OPEN EDITORS</div>
          {open.map((name) => {
            const meta = metaFor(name)
            const isDirty = buffers[name] !== undefined && buffers[name] !== saved[name]
            return (
              <div
                key={name}
                onClick={() => openFile(name)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: '3px 14px 3px 24px',
                  fontSize: 12,
                  color: name === active ? '#ffffff' : '#a9a9a9',
                  background: name === active ? '#37373d' : 'transparent',
                }}
              >
                <span style={{ width: 16, color: meta.tone, fontSize: 10, fontWeight: 700 }}>{meta.icon}</span>
                {name.split('/').pop()}
                {isDirty ? <span style={{ marginLeft: 2, color: '#e2c08d' }}>●</span> : null}
              </div>
            )
          })}
          <div style={{ display: 'flex', alignItems: 'center', padding: '16px 10px 6px' }}>
            <span style={{ fontSize: 11, letterSpacing: '0.08em', color: '#bbbbbb' }}>EXPLORER</span>
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 3 }}>
              <div onClick={() => startCreate('file')} style={toolStyle}>+</div>
              <div onClick={() => startCreate('dir')} style={toolStyle}>D</div>
              <div onClick={startRename} style={toolStyle}>R</div>
              <div onClick={startDelete} style={toolStyle}>X</div>
            </div>
          </div>
          {mode ? (
            <div style={{ padding: '0 10px 7px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              {mode === 'delete' ? (
                <>
                  <div style={{ fontSize: 10.5, color: '#f48771' }}>Delete {selected}?</div>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <div onClick={commit} style={{ ...toolStyle, width: 'auto', padding: '0 6px', color: '#f48771' }}>DELETE</div>
                    <div onClick={cancel} style={{ ...toolStyle, width: 'auto', padding: '0 6px' }}>CANCEL</div>
                  </div>
                </>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <input
                      value={draft}
                      onChange={(event) => setDraft(event.target.value)}
                      style={{ flex: 1, minWidth: 0, border: '1px solid #3c3c3c', background: '#1e1e1e', color: '#dddddd', font: '11px "Liberation Mono", monospace', padding: '3px 5px' }}
                    />
                    <div onClick={commit} style={toolStyle}>OK</div>
                    <div onClick={cancel} style={toolStyle}>X</div>
                  </div>
                  {error ? <div style={{ fontSize: 10, color: '#f48771' }}>{error}</div> : null}
                </>
              )}
            </div>
          ) : null}
          <div style={{ padding: '2px 10px 5px', fontSize: 12, fontWeight: 600, color: '#dddddd' }}>
            <span style={{ display: 'inline-block', width: 14, color: '#9d9d9d' }}>v</span>
            {backend.workspaceName}
          </div>
          {visible.map((entry) => {
            if (entry.dir) {
              const openDir = !collapsed[entry.path]
              return (
                <div
                  key={entry.path}
                  onClick={() => {
                    setSelected(entry.path)
                    setSelectedDir(entry.path)
                    setCollapsed({ ...collapsed, [entry.path]: !collapsed[entry.path] })
                  }}
                  style={{
                    padding: `2px 10px 2px ${10 + entry.depth * 12}px`,
                    fontSize: 12,
                    color: '#cccccc',
                    background: selected === entry.path ? '#37373d' : 'transparent',
                  }}
                >
                  <span style={{ display: 'inline-block', width: 14, color: '#9d9d9d' }}>{openDir ? 'v' : '>'}</span>
                  {entry.name}
                </div>
              )
            }
            const meta = metaFor(entry.path)
            const isDirty = buffers[entry.path] !== undefined && buffers[entry.path] !== saved[entry.path]
            return (
              <div
                key={entry.path}
                onClick={() => openFile(entry.path)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: `2px 10px 2px ${14 + entry.depth * 14}px`,
                  fontSize: 12,
                  color: entry.path === active || entry.path === selected ? '#ffffff' : '#c4c4c4',
                  background: entry.path === selected ? '#37373d' : 'transparent',
                }}
              >
                <span style={{ width: 16, color: meta.tone, fontSize: 10, fontWeight: 700 }}>{meta.icon}</span>
                {entry.name}
                {isDirty ? <span style={{ marginLeft: 4, color: '#e2c08d' }}>●</span> : null}
              </div>
            )
          })}
          <div style={{ marginTop: 'auto', padding: '10px 14px', fontSize: 11, color: '#8a8a8a', borderTop: '1px solid #333333' }}>
            OUTLINE
            <div style={{ marginTop: 4, color: '#c4c4c4' }}>{active.split('/').pop() || 'workspace'}</div>
            <div style={{ marginLeft: 10, color: dirty ? '#e2c08d' : '#9d9d9d' }}>{dirty ? 'modified' : 'saved on disk'}</div>
          </div>
        </aside>

        <section style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 35, flexShrink: 0, background: '#252526', display: 'flex', alignItems: 'stretch', overflow: 'hidden' }}>
            {open.map((name) => {
              const selected = name === active
              const meta = metaFor(name)
              return (
                <div
                  key={name}
                  onClick={() => openFile(name)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '0 14px',
                    fontSize: 12,
                    color: selected ? '#ffffff' : '#9d9d9d',
                    background: selected ? '#1e1e1e' : '#2d2d2d',
                    borderTop: `1px solid ${selected ? '#007acc' : 'transparent'}`,
                    borderRight: '1px solid #1e1e1e',
                  }}
                >
                  <span style={{ color: meta.tone, fontSize: 10, fontWeight: 700 }}>{meta.icon}</span>
                  {name.split('/').pop()}
                  {buffers[name] !== undefined && buffers[name] !== saved[name] ? <span style={{ color: '#e2c08d' }}>●</span> : null}
                </div>
              )
            })}
            <div style={{ flex: 1, background: '#252526' }} />
          </div>

          <div style={{ height: 24, flexShrink: 0, background: '#1e1e1e', borderBottom: '1px solid #2a2a2a', display: 'flex', alignItems: 'center', gap: 6, padding: '0 14px', fontSize: 12, color: '#969696' }}>
            <span>tardis-code</span>
            <span>/</span>
            <span>{active.split('/').slice(0, -1).join('/') || '.'}</span>
            <span>/</span>
            <span style={{ color: '#cccccc' }}>{active.split('/').pop()}</span>
            <button
              onClick={save}
              style={{ marginLeft: 'auto', font: '11px sans-serif', padding: '2px 8px', borderRadius: 3, border: '1px solid #3c3c3c', background: saveState === 'saved' ? '#1f6f3f' : '#2d2d2d', color: '#ffffff', opacity: dirty ? 1 : 0.7 }}
            >
              {saveState === 'error' ? 'RETRY' : dirty ? 'SAVE' : 'SAVED'}
            </button>
            <button
              onClick={() => setEditing(!editing)}
              style={{ marginLeft: 8, font: '11px sans-serif', padding: '2px 8px', borderRadius: 3, border: '1px solid #3c3c3c', background: editing ? '#0e639c' : '#2d2d2d', color: '#ffffff' }}
            >
              {editing ? 'DONE' : 'EDIT'}
            </button>
          </div>

          <div style={{ flex: 1, minHeight: 0, display: 'flex', background: '#1e1e1e' }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              <Code text={text} />
            </div>
          </div>

          <div style={{ height: 148, flexShrink: 0, borderTop: '1px solid #333333', background: '#1e1e1e', display: 'flex', flexDirection: 'column' }}>
            <div style={{ height: 30, background: '#252526', display: 'flex', alignItems: 'center', gap: 18, padding: '0 14px', fontSize: 11, letterSpacing: '0.06em', color: '#9d9d9d' }}>
              <span>PROBLEMS <span style={{ color: '#cccccc' }}>0</span></span>
              <span>OUTPUT</span>
              <span style={{ color: '#ffffff', borderBottom: '1px solid #007acc', paddingBottom: 7 }}>TERMINAL</span>
              <span style={{ marginLeft: 'auto' }}>bash</span>
            </div>
            <div style={{ flex: 1, padding: '8px 14px', fontFamily: '"Liberation Mono", monospace', fontSize: 12, lineHeight: '18px', color: '#cccccc' }}>
              <div><span style={{ color: '#6a9955' }}>tardis-code</span> <span style={{ color: '#569cd6' }}>~</span> npm run dev</div>
              <div style={{ color: '#9d9d9d' }}>  native window · 1280×800 · react 19.3</div>
              <div style={{ color: '#6a9955' }}>  ready in 0.37 s</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                <span style={{ color: '#569cd6' }}>$</span>
                <input
                  value={command}
                  onChange={(event) => setCommand(event.target.value)}
                  style={{ flex: 1, border: 'none', outline: 'none', background: 'transparent', color: '#d4d4d4', font: 'inherit' }}
                />
              </div>
            </div>
          </div>

        </section>
      </div>

      <footer style={{ height: 22, flexShrink: 0, background: '#007acc', color: '#ffffff', display: 'flex', alignItems: 'center', gap: 16, padding: '0 10px', fontSize: 11 }}>
        <span>main*</span>
        <span>0 errors</span>
        <span>0 warnings</span>
        <span>{text.length} chars</span>
        <span style={{ marginLeft: 'auto' }}>Ln 1, Col 1</span>
        <span>Spaces: 2</span>
        <span>UTF-8</span>
        <span>{file.language}</span>
        <span>Tardis</span>
      </footer>
    </main>
  )
}

export default EditorUI
