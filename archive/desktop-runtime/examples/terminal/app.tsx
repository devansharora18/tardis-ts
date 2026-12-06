import { useState } from 'react'

type Tone = 'plain' | 'muted' | 'green' | 'blue' | 'yellow' | 'magenta' | 'red'
type Span = { text: string; tone?: Tone }
type Line = Span[]
type Session = { id: string; label: string; lines: Line[] }

const DARK = {
  bg: '#0b0e14',
  panel: '#11151d',
  bar: '#0e1219',
  border: '#1f2633',
  text: '#c9d1d9',
  muted: '#7d8590',
  green: '#6ee7b7',
  blue: '#79c0ff',
  yellow: '#e3b341',
  magenta: '#d2a8ff',
  red: '#ff7b72',
  accent: '#2f81f7',
}

const LIGHT = {
  bg: '#f7f6f1',
  panel: '#ffffff',
  bar: '#ecebe5',
  border: '#dcd8cc',
  text: '#1f1f1c',
  muted: '#6f6a5f',
  green: '#0f766e',
  blue: '#1d4ed8',
  yellow: '#a16207',
  magenta: '#7c3aed',
  red: '#b91c1c',
  accent: '#0f766e',
}

const BANNER: Line[] = [
  [{ text: 'TARDIS TERMINAL', tone: 'green' }, { text: '  0.0.0', tone: 'muted' }],
  [{ text: 'native runtime · no webview · 1280×800', tone: 'muted' }],
  [],
  [{ text: 'type ', tone: 'plain' }, { text: 'help', tone: 'blue' }, { text: ' to list commands', tone: 'plain' }],
  [],
]

const HELP: Line[] = [
  [{ text: 'available commands', tone: 'green' }],
  [
    { text: '  help      ', tone: 'muted' },
    { text: 'this list', tone: 'plain' },
  ],
  [
    { text: '  ls        ', tone: 'muted' },
    { text: 'list the workspace', tone: 'plain' },
  ],
  [
    { text: '  cat FILE  ', tone: 'muted' },
    { text: 'print a sample file', tone: 'plain' },
  ],
  [
    { text: '  bench     ', tone: 'muted' },
    { text: 'runtime numbers', tone: 'plain' },
  ],
  [
    { text: '  theme     ', tone: 'muted' },
    { text: 'toggle dark / light', tone: 'plain' },
  ],
  [
    { text: '  echo TEXT ', tone: 'muted' },
    { text: 'repeat text', tone: 'plain' },
  ],
  [
    { text: '  clear     ', tone: 'muted' },
    { text: 'clear this session', tone: 'plain' },
  ],
]

const LS: Line[] = [
  [
    { text: 'README.md    ', tone: 'blue' },
    { text: 'package.json  ', tone: 'yellow' },
    { text: 'src/          ', tone: 'green' },
    { text: 'public/', tone: 'green' },
  ],
]

const BENCH: Line[] = [
  [{ text: 'renderer', tone: 'green' }],
  [
    { text: '  1k scroll      ', tone: 'muted' },
    { text: '8.21 ms · 122 fps', tone: 'plain' },
  ],
  [
    { text: '  full update    ', tone: 'muted' },
    { text: '47.03 ms', tone: 'red' },
  ],
  [
    { text: '  peak RSS       ', tone: 'muted' },
    { text: '131.9 MB', tone: 'yellow' },
  ],
  [],
  [{ text: 'shell parity', tone: 'green' }],
  [
    { text: '  Tardis         ', tone: 'muted' },
    { text: '374 ms · 116 MB', tone: 'plain' },
  ],
  [
    { text: '  Electron       ', tone: 'muted' },
    { text: '530 ms · 481 MB', tone: 'plain' },
  ],
  [
    { text: '  editor typing  ', tone: 'muted' },
    { text: '9.50 vs 6.68 ms', tone: 'plain' },
  ],
]

const README: Line[] = [
  [{ text: '# Tardis terminal', tone: 'green' }],
  [],
  [{ text: 'A fake shell with real React state, rendered by the', tone: 'plain' }],
  [{ text: 'native Tardis runtime. No browser, no webview.', tone: 'plain' }],
]

function span(line: Line, palette: typeof DARK, index: number) {
  return (
    <div key={index} style={{ minHeight: 19 }}>
      {line.length === 0 ? ' ' : line.map((part, partIndex) => (
        <span key={partIndex} style={{ color: palette[part.tone ?? 'plain'] }}>{part.text}</span>
      ))}
    </div>
  )
}

export default function Terminal() {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [active, setActive] = useState('local')
  const [command, setCommand] = useState('')
  const [sessions, setSessions] = useState<Record<string, Session>>({
    local: { id: 'local', label: 'local', lines: BANNER },
    build: { id: 'build', label: 'build', lines: BANNER },
  })
  const palette = theme === 'dark' ? DARK : LIGHT
  const session = sessions[active]

  const append = (lines: Line[]) => {
    setSessions((current) => ({
      ...current,
      [active]: {
        ...current[active],
        lines: [...current[active].lines, ...lines].slice(-80),
      },
    }))
  }

  const run = (input = command) => {
    const raw = input.trim()
    if (!raw) return
    const prompt: Line[] = [
      { text: 'tardis@native', tone: 'green' },
      { text: ':', tone: 'muted' },
      { text: '~', tone: 'blue' },
      { text: '$ ', tone: 'muted' },
      { text: raw, tone: 'plain' },
    ]
    const [head, ...rest] = raw.split(/\s+/)
    const name = head.toLowerCase()
    const argument = rest.join(' ')
    let out: Line[] = []
    if (name === 'help') out = HELP
    else if (name === 'ls') out = LS
    else if (name === 'bench') out = BENCH
    else if (name === 'cat') out = argument === 'README.md' || argument === 'readme.md' ? README : [[{ text: `cat: ${argument || 'missing file'}: no such file`, tone: 'red' }]]
    else if (name === 'whoami') out = [[{ text: 'tardis', tone: 'green' }]]
    else if (name === 'date') out = [[{ text: new Date().toISOString(), tone: 'plain' }]]
    else if (name === 'echo') out = [[{ text: argument, tone: 'plain' }]]
    else if (name === 'theme') {
      setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
      out = [[{ text: `theme: ${theme === 'dark' ? 'light' : 'dark'}`, tone: 'magenta' }]]
    } else if (name === 'clear') {
      setSessions((current) => ({ ...current, [active]: { ...current[active], lines: [] } }))
      setCommand('')
      return
    } else {
      out = [[{ text: `${head}: command not found`, tone: 'red' }]]
    }
    append([prompt, ...out, []])
    setCommand('')
  }

  return (
    <main style={{ height: 800, display: 'flex', flexDirection: 'column', background: palette.bg, color: palette.text, font: '13px/1.4 sans-serif' }}>
      <header style={{ height: 32, flexShrink: 0, background: palette.bar, borderBottom: `1px solid ${palette.border}`, display: 'flex', alignItems: 'center', gap: 7, padding: '0 12px' }}>
        <span style={{ width: 8, height: 8, borderRadius: 99, background: '#ff5f57' }} />
        <span style={{ width: 8, height: 8, borderRadius: 99, background: '#febc2e' }} />
        <span style={{ width: 8, height: 8, borderRadius: 99, background: '#28c840' }} />
        <span style={{ marginLeft: 12, fontFamily: '"Liberation Mono", monospace', fontSize: 11, color: palette.muted }}>tardis-term — zsh</span>
        <span style={{ marginLeft: 'auto', fontFamily: '"Liberation Mono", monospace', fontSize: 10, color: palette.muted }}>{theme} · 80×24</span>
      </header>

      <div style={{ height: 34, flexShrink: 0, background: palette.panel, borderBottom: `1px solid ${palette.border}`, display: 'flex', alignItems: 'stretch' }}>
        {Object.values(sessions).map((item) => (
          <div
            key={item.id}
            onClick={() => setActive(item.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              padding: '0 15px',
              fontFamily: '"Liberation Mono", monospace',
              fontSize: 11.5,
              color: item.id === active ? palette.text : palette.muted,
              background: item.id === active ? palette.bg : palette.panel,
              borderTop: `1px solid ${item.id === active ? palette.accent : 'transparent'}`,
              borderRight: `1px solid ${palette.border}`,
            }}
          >
            <span style={{ color: palette.green }}>●</span>
            {item.label}
          </div>
        ))}
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', padding: '0 12px', fontFamily: '"Liberation Mono", monospace', fontSize: 10, color: palette.muted }}>
          {session.lines.length} lines
        </div>
      </div>

      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '16px 18px 10px', fontFamily: '"Liberation Mono", monospace', fontSize: 13, lineHeight: '19px' }}>
        {session.lines.map((line, index) => span(line, palette, index))}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 8 }}>
          <span style={{ color: palette.green }}>tardis@native</span>
          <span style={{ color: palette.muted }}>:</span>
          <span style={{ color: palette.blue }}>~</span>
          <span style={{ color: palette.muted }}>$</span>
          <input
            value={command}
            onChange={(event) => setCommand(event.target.value)}
            style={{
              flex: 1,
              minWidth: 0,
              border: 'none',
              outline: 'none',
              background: 'transparent',
              color: palette.text,
              font: 'inherit',
            }}
          />
          <div onClick={() => run()} style={{ background: palette.accent, color: '#fff', borderRadius: 4, padding: '2px 9px', fontSize: 10 }}>RUN</div>
        </div>
      </div>

      <footer style={{ height: 22, flexShrink: 0, background: palette.accent, color: '#fff', display: 'flex', alignItems: 'center', gap: 16, padding: '0 10px', fontSize: 10.5 }}>
        <span style={{ fontFamily: '"Liberation Mono", monospace' }}>main*</span>
        <span style={{ fontFamily: '"Liberation Mono", monospace' }}>zsh</span>
        <span style={{ marginLeft: 'auto', fontFamily: '"Liberation Mono", monospace' }}>UTF-8</span>
        <span style={{ fontFamily: '"Liberation Mono", monospace' }}>80×24</span>
        <span style={{ fontFamily: '"Liberation Mono", monospace' }}>Tardis</span>
      </footer>
    </main>
  )
}
