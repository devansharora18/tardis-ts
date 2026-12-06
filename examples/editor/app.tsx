import { useState } from 'react'

type FileInfo = {
  language: string
  code: string
  icon: string
  tone: string
}

const FILES: Record<string, FileInfo> = {
  'src/app.tsx': {
    language: 'TypeScript React',
    icon: 'TS',
    tone: '#3178c6',
    code: `import { useState } from 'react'
import { mount } from '@tardis/react'

export default function App() {
  const [count, setCount] = useState(0)

  return (
    <main style={{ font: '14px sans-serif' }}>
      <h1>Tardis editor</h1>
      <button onClick={() => setCount(count + 1)}>
        count {count}
      </button>
    </main>
  )
}

mount(<App />, { width: 1280, height: 800 })`,
  },
  'src/window.rs': {
    language: 'Rust',
    icon: 'RS',
    tone: '#dea584',
    code: `use winit::event::{Event, WindowEvent};
use winit::event_loop::EventLoop;

pub fn run() -> Result<(), String> {
    let event_loop = EventLoop::new()
        .map_err(|err| format!("event loop: {err}"))?;

    event_loop.run(|event, elwt| {
        if let Event::WindowEvent { event, .. } = event {
            if let WindowEvent::CloseRequested = event {
                elwt.exit();
            }
        }
    })
}`,
  },
  'src/lib.rs': {
    language: 'Rust',
    icon: 'RS',
    tone: '#dea584',
    code: `pub mod window;

use blitz_dom::BaseDocument;

pub fn document(html: &str) -> BaseDocument {
    let mut doc = parse(html);
    doc.resolve(0.0);
    doc
}

pub fn paint(doc: &mut BaseDocument) {
    let scene = build_scene(doc);
    render_cpu(scene);
}`,
  },
  'package.json': {
    language: 'JSON',
    icon: '{}',
    tone: '#f1e05a',
    code: `{
  "name": "tardis-code",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tardis app.tsx --dev",
    "build": "tardis-pack app.tsx --out dist"
  },
  "dependencies": {
    "react": "^19.3.1"
  }
}`,
  },
  'README.md': {
    language: 'Markdown',
    icon: 'MD',
    tone: '#519aba',
    code: `# Tardis Code

A VS Code-like shell rendered by the Tardis native runtime.
No Chromium, no webview, one process.

## Run

    npm run dev
    npm run build`,
  },
}

const TREE = [
  { name: 'src', dir: true, depth: 0 },
  { name: 'app.tsx', file: 'src/app.tsx', depth: 1 },
  { name: 'window.rs', file: 'src/window.rs', depth: 1 },
  { name: 'lib.rs', file: 'src/lib.rs', depth: 1 },
  { name: 'package.json', file: 'package.json', depth: 0 },
  { name: 'README.md', file: 'README.md', depth: 0 },
]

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

export default function Editor() {
  const startEditing =
    (globalThis as { process?: { env?: Record<string, string> } }).process?.env?.TARDIS_EDITOR_EDIT === '1'
  const [open, setOpen] = useState(['src/app.tsx', 'src/window.rs'])
  const [active, setActive] = useState('src/app.tsx')
  const [expanded, setExpanded] = useState(true)
  const [editing, setEditing] = useState(startEditing)
  const [buffers, setBuffers] = useState<Record<string, string>>(
    Object.fromEntries(Object.entries(FILES).map(([name, file]) => [name, file.code])),
  )
  const [command, setCommand] = useState('')

  const file = FILES[active]
  const text = buffers[active]
  const dirty = text !== file.code

  const openFile = (name: string) => {
    if (!open.includes(name)) setOpen([...open, name])
    setActive(name)
    setEditing(false)
  }

  const update = (value: string) => {
    setBuffers({ ...buffers, [active]: value })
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
          {open.map((name) => (
            <div
              key={name}
              onClick={() => { setActive(name); setEditing(false) }}
              style={{
                padding: '3px 14px 3px 24px',
                fontSize: 12,
                color: name === active ? '#ffffff' : '#a9a9a9',
                background: name === active ? '#37373d' : 'transparent',
              }}
            >
              {name.split('/').pop()}
            </div>
          ))}
          <div style={{ padding: '16px 14px 8px', fontSize: 11, letterSpacing: '0.08em', color: '#bbbbbb' }}>EXPLORER</div>
          <div style={{ padding: '2px 10px 5px', fontSize: 12, fontWeight: 600, color: '#dddddd' }}>
            <span onClick={() => setExpanded(!expanded)} style={{ display: 'inline-block', width: 14, color: '#9d9d9d' }}>
              {expanded ? 'v' : '>'}
            </span>
            TARDIS-DESKTOP
          </div>
          {expanded && TREE.map((item) =>
            item.dir ? (
              <div key={item.name} onClick={() => setExpanded(!expanded)} style={{ padding: '2px 10px 2px 24px', fontSize: 12, color: '#cccccc' }}>
                <span style={{ display: 'inline-block', width: 14, color: '#9d9d9d' }}>{expanded ? 'v' : '>'}</span>
                {item.name}
              </div>
            ) : (
              <div
                key={item.file}
                onClick={() => openFile(item.file!)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  padding: `2px 10px 2px ${14 + item.depth * 14}px`,
                  fontSize: 12,
                  color: item.file === active ? '#ffffff' : '#c4c4c4',
                  background: item.file === active ? '#37373d' : 'transparent',
                }}
              >
                <span style={{ width: 16, color: FILES[item.file!].tone, fontSize: 10, fontWeight: 700 }}>{FILES[item.file!].icon}</span>
                {item.name}
                {buffers[item.file!] !== FILES[item.file!].code ? <span style={{ marginLeft: 4, color: '#e2c08d' }}>●</span> : null}
              </div>
            ),
          )}
          <div style={{ marginTop: 'auto', padding: '10px 14px', fontSize: 11, color: '#8a8a8a', borderTop: '1px solid #333333' }}>
            OUTLINE
            <div style={{ marginTop: 4, color: '#c4c4c4' }}>App</div>
            <div style={{ marginLeft: 10, color: '#9d9d9d' }}>useState</div>
          </div>
        </aside>

        <section style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 35, flexShrink: 0, background: '#252526', display: 'flex', alignItems: 'stretch', overflow: 'hidden' }}>
            {open.map((name) => {
              const selected = name === active
              return (
                <div
                  key={name}
                  onClick={() => { setActive(name); setEditing(false) }}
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
                  <span style={{ color: FILES[name].tone, fontSize: 10, fontWeight: 700 }}>{FILES[name].icon}</span>
                  {name.split('/').pop()}
                  {buffers[name] !== FILES[name].code ? <span style={{ color: '#e2c08d' }}>●</span> : null}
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
              onClick={() => setEditing(!editing)}
              style={{ marginLeft: 'auto', font: '11px sans-serif', padding: '2px 8px', borderRadius: 3, border: '1px solid #3c3c3c', background: editing ? '#0e639c' : '#2d2d2d', color: '#ffffff' }}
            >
              {editing ? 'DONE' : 'EDIT'}
            </button>
          </div>

          <div style={{ flex: 1, minHeight: 0, display: 'flex', background: '#1e1e1e' }}>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
              {editing ? (
                <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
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
                    }}
                  >
                    {text.split('\n').map((_, index) => (
                      <div key={index}>{index + 1}</div>
                    ))}
                  </div>
                  <textarea
                    key={active}
                    onChange={(event) => update(event.target.value)}
                    wrap="off"
                    style={{
                      flex: 1,
                      minWidth: 0,
                      margin: 0,
                      padding: '10px 0',
                      border: 'none',
                      outline: 'none',
                      background: '#1e1e1e',
                      color: '#d4d4d4',
                      fontFamily: '"Liberation Mono", monospace',
                      fontSize: 13,
                      lineHeight: '20px',
                      resize: 'none',
                    }}
                  >
                    {text}
                  </textarea>
                </div>
              ) : (
                <Code text={text} />
              )}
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
        <span style={{ marginLeft: 'auto' }}>Ln 1, Col 1</span>
        <span>Spaces: 2</span>
        <span>UTF-8</span>
        <span>{file.language}</span>
        <span>Tardis</span>
      </footer>
    </main>
  )
}
