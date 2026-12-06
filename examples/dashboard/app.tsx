import { useState } from 'react'

const NAV = ['Overview', 'Projects', 'Activity', 'Settings']

const PROJECTS = [
  { name: 'tardis-runtime', owner: 'core', status: 'active', updated: '2m ago', tone: '#0f766e' },
  { name: 'blitz-paint', owner: 'render', status: 'active', updated: '18m ago', tone: '#0f766e' },
  { name: 'napi-host', owner: 'node', status: 'review', updated: '1h ago', tone: '#a16207' },
  { name: 'docs-site', owner: 'web', status: 'active', updated: '3h ago', tone: '#0f766e' },
  { name: 'vscode-shell', owner: 'desktop', status: 'paused', updated: '6h ago', tone: '#71717a' },
]

const ACTIVITY = [
  { who: 'Ada', what: 'merged the AppImage builder', when: '4m', color: '#0f766e' },
  { who: 'Linus', what: 'opened a Tauri parity issue', when: '22m', color: '#a16207' },
  { who: 'Grace', what: 'published the desktop benchmark', when: '1h', color: '#1d4ed8' },
  { who: 'Alan', what: 'reduced the 1k-row paint time', when: '3h', color: '#0f766e' },
]

function Pill({ status, tone }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '2px 8px',
        borderRadius: 999,
        fontSize: 11,
        fontWeight: 600,
        color: tone,
        background: `${tone}14`,
        border: `1px solid ${tone}33`,
      }}
    >
      {status}
    </span>
  )
}

function Stat({ label, value, delta, positive }) {
  return (
    <div
      style={{
        background: '#fff',
        border: '1px solid #e2e1da',
        borderRadius: 10,
        padding: '16px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <span style={{ fontSize: 11, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#7a7a72' }}>
        {label}
      </span>
      <span style={{ fontSize: 30, lineHeight: '34px', fontWeight: 700, letterSpacing: '-0.02em' }}>{value}</span>
      <span style={{ fontSize: 12, color: positive ? '#0f766e' : '#b91c1c' }}>{delta}</span>
    </div>
  )
}

export default function Dashboard() {
  const [active, setActive] = useState('Overview')
  const [query, setQuery] = useState('')
  const [created, setCreated] = useState(0)

  const projects = PROJECTS.filter((project) => project.name.includes(query.toLowerCase()))

  return (
    <main style={{ height: 800, display: 'flex', font: '14px/1.45 sans-serif', background: '#f3f2ee', color: '#1a1a19' }}>
      <aside
        style={{
          width: 224,
          flexShrink: 0,
          background: '#15171a',
          color: '#e8e8e4',
          padding: '22px 14px',
          display: 'flex',
          flexDirection: 'column',
          gap: 26,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 8px' }}>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: 8,
              background: '#6ee7b7',
              color: '#0b1f19',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
              fontWeight: 800,
            }}
          >
            T
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <strong style={{ letterSpacing: '0.08em', fontSize: 13 }}>TARDIS</strong>
            <span style={{ fontSize: 10, letterSpacing: '0.14em', color: '#8b8f96' }}>DESKTOP</span>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {NAV.map((item) => {
            const selected = item === active
            return (
              <button
                key={item}
                onClick={() => setActive(item)}
                style={{
                  border: 'none',
                  textAlign: 'left',
                  font: 'inherit',
                  padding: '9px 10px',
                  borderRadius: 7,
                  background: selected ? '#ffffff14' : 'transparent',
                  color: selected ? '#fff' : '#a9adb3',
                  borderLeft: `2px solid ${selected ? '#6ee7b7' : 'transparent'}`,
                }}
              >
                {item}
              </button>
            )
          })}
        </nav>

        <div
          style={{
            marginTop: 'auto',
            border: '1px solid #2c3036',
            borderRadius: 9,
            padding: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <span style={{ fontSize: 11, color: '#8b8f96' }}>Runtime</span>
          <span style={{ fontSize: 13, color: '#e8e8e4' }}>0.0.0 · Linux</span>
          <span style={{ fontSize: 11, color: '#6ee7b7' }}>native · no webview</span>
        </div>
      </aside>

      <section style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
        <header
          style={{
            height: 64,
            flexShrink: 0,
            background: '#fff',
            borderBottom: '1px solid #dcdcd5',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            padding: '0 26px',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: 11, color: '#8b8f96', letterSpacing: '0.06em' }}>WORKSPACE</span>
            <strong style={{ fontSize: 17 }}>{active}</strong>
          </div>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Filter projects"
            style={{
              marginLeft: 'auto',
              width: 220,
              font: 'inherit',
              padding: '8px 11px',
              borderRadius: 7,
              border: '1px solid #d5d5cc',
              background: '#fbfbf8',
            }}
          />
          <button
            onClick={() => setCreated((value) => value + 1)}
            style={{
              font: 'inherit',
              padding: '8px 13px',
              borderRadius: 7,
              border: '1px solid #15171a',
              background: '#15171a',
              color: '#fff',
            }}
          >
            New project{created ? ` · ${created}` : ''}
          </button>
        </header>

        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, overflow: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
            <Stat label="Frame time" value="8.21 ms" delta="122 fps · target met" positive />
            <Stat label="Peak RSS" value="121.8 MB" delta="node baseline 51 MB" positive={false} />
            <Stat label="Startup" value="395 ms" delta="0.9× Tauri, 0.5× Electron" positive />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 14 }}>
            <div style={{ background: '#fff', border: '1px solid #e2e1da', borderRadius: 10, padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
                <strong style={{ fontSize: 15 }}>Projects</strong>
                <span style={{ marginLeft: 'auto', fontSize: 12, color: '#6b6b63' }}>{projects.length} shown</span>
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1.6fr 0.8fr 0.8fr 0.7fr',
                  gap: 8,
                  padding: '0 8px 8px',
                  fontSize: 11,
                  letterSpacing: '0.06em',
                  color: '#8b8f96',
                  borderBottom: '1px solid #ecebe5',
                }}
              >
                <span>NAME</span>
                <span>OWNER</span>
                <span>STATUS</span>
                <span>UPDATED</span>
              </div>
              {projects.map((project) => (
                <div
                  key={project.name}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1.6fr 0.8fr 0.8fr 0.7fr',
                    gap: 8,
                    alignItems: 'center',
                    padding: '11px 8px',
                    borderBottom: '1px solid #f0efe9',
                    fontSize: 13,
                  }}
                >
                  <span style={{ fontWeight: 600 }}>{project.name}</span>
                  <span style={{ color: '#6b6b63' }}>{project.owner}</span>
                  <span>
                    <Pill status={project.status} tone={project.tone} />
                  </span>
                  <span style={{ color: '#8b8f96', fontSize: 12 }}>{project.updated}</span>
                </div>
              ))}
            </div>

            <div style={{ background: '#fff', border: '1px solid #e2e1da', borderRadius: 10, padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', marginBottom: 14 }}>
                <strong style={{ fontSize: 15 }}>Activity</strong>
                <span style={{ marginLeft: 'auto', fontSize: 12, color: '#6b6b63' }}>live</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
                {ACTIVITY.map((item) => (
                  <div key={item.who} style={{ display: 'flex', gap: 10 }}>
                    <div
                      style={{
                        width: 8,
                        height: 8,
                        marginTop: 5,
                        borderRadius: 999,
                        background: item.color,
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: 13 }}>
                        <strong>{item.who}</strong> {item.what}
                      </span>
                      <span style={{ fontSize: 11, color: '#8b8f96' }}>{item.when} ago</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: '#e8f5f0',
              border: '1px solid #bfe3d6',
              borderRadius: 9,
              padding: '10px 14px',
              fontSize: 12,
              color: '#0b5b4b',
            }}
          >
            <strong>Native renderer online.</strong>
            <span>One process · 1,000-row list · no webview</span>
          </div>
        </div>
      </section>
    </main>
  )
}
