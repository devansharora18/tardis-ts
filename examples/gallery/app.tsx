import { useState } from 'react'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const ROOT = path.join((globalThis as { process?: { cwd?: () => string } }).process?.cwd?.() ?? '.', 'docs/screenshots')
const url = (file: string) => pathToFileURL(path.join(ROOT, file)).href

const IMAGES = [
  { file: 'dashboard.png', title: 'Dashboard', group: 'Apps', note: 'Grid, table, filters and pills.' },
  { file: 'editor.png', title: 'Editor', group: 'Apps', note: 'Tardis-native editor with a file tree and tabs.' },
  { file: 'editor-electron.png', title: 'Editor on Electron', group: 'Apps', note: 'The same UI with an IPC filesystem bridge.' },
  { file: 'file-manager.png', title: 'File manager', group: 'Apps', note: 'Real folder tree, grid view and details.' },
  { file: 'terminal.png', title: 'Terminal', group: 'Apps', note: 'Simulated shell with colored spans.' },
  { file: 'chat.png', title: 'Chat', group: 'Apps', note: 'Conversations, bubbles and a composer.' },
  { file: 'docs.png', title: 'Documentation', group: 'Sites', note: 'Searchable docs rendered by Tardis.' },
  { file: 'landing.png', title: 'Landing page', group: 'Sites', note: 'Hero, benchmark bars and example cards.' },
]

const GROUPS = ['All', 'Apps', 'Sites']

export default function Gallery() {
  const [group, setGroup] = useState('All')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const shown = IMAGES.filter((image) => {
    const inGroup = group === 'All' || image.group === group
    const inQuery = `${image.title} ${image.note}`.toLowerCase().includes(query.toLowerCase())
    return inGroup && inQuery
  })
  const active = IMAGES.find((image) => image.file === selected)

  return (
    <main style={{ height: 800, display: 'flex', flexDirection: 'column', background: '#0f1216', color: '#e8e8e4', font: '13px/1.45 sans-serif' }}>
      <header style={{ height: 70, flexShrink: 0, borderBottom: '1px solid #242b34', display: 'flex', alignItems: 'center', gap: 18, padding: '0 28px' }}>
        <div style={{ width: 30, height: 30, borderRadius: 8, background: '#6ee7b7', color: '#07110d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800 }}>G</div>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, letterSpacing: '0.01em' }}>Tardis gallery</div>
          <div style={{ fontSize: 10, color: '#7d8590', letterSpacing: '0.1em' }}>REAL CAPTURES · NATIVE RENDERER</div>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 5 }}>
          {GROUPS.map((item) => (
            <div
              key={item}
              onClick={() => setGroup(item)}
              style={{
                padding: '6px 10px',
                borderRadius: 99,
                fontSize: 10.5,
                color: group === item ? '#07110d' : '#9aa4b2',
                background: group === item ? '#6ee7b7' : '#171c22',
                border: `1px solid ${group === item ? '#6ee7b7' : '#2a323d'}`,
                fontWeight: group === item ? 700 : 400,
              }}
            >
              {item}
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, border: '1px solid #2a323d', background: '#171c22', borderRadius: 7, padding: '7px 9px', width: 220 }}>
          <span style={{ fontSize: 10.5, color: '#7d8590' }}>Search</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', font: '11.5px sans-serif', color: '#e8e8e4' }}
          />
        </div>
      </header>

      <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: '22px 28px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 18 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 26, letterSpacing: '-0.02em' }}>The runtime, in frames.</h1>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: '#8b949e' }}>Eight 1280×800 captures from the examples and benchmark runs.</p>
          </div>
          <div style={{ marginLeft: 'auto', fontSize: 10.5, color: '#7d8590' }}>{shown.length} of {IMAGES.length} images</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
          {shown.map((image) => (
            <div
              key={image.file}
              onClick={() => setSelected(image.file)}
              style={{ background: '#171c22', border: '1px solid #252d37', borderRadius: 10, overflow: 'hidden' }}
            >
              <div style={{ position: 'relative', height: 152, background: '#0a0d10', overflow: 'hidden' }}>
                <img src={url(image.file)} alt={image.title} onClick={() => setSelected(image.file)} style={{ width: '100%', height: 152, objectFit: 'contain', display: 'block' }} />
              </div>
              <div style={{ padding: '11px 13px 13px' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700 }}>{image.title}</span>
                  <span style={{ marginLeft: 'auto', fontSize: 9, color: '#6ee7b7', border: '1px solid #2f5a48', background: '#12251c', borderRadius: 99, padding: '1px 6px' }}>{image.group}</span>
                </div>
                <div style={{ fontSize: 10.5, color: '#8b949e', marginTop: 3, lineHeight: 1.45 }}>{image.note}</div>
              </div>
            </div>
          ))}
        </div>
        {shown.length === 0 ? <div style={{ padding: 30, fontSize: 12, color: '#8b949e' }}>No captures match.</div> : null}
      </div>

      <footer style={{ height: 24, flexShrink: 0, borderTop: '1px solid #242b34', background: '#0b0e12', color: '#8b949e', display: 'flex', alignItems: 'center', gap: 14, padding: '0 14px', fontSize: 10.5 }}>
        <span>{group === 'All' ? 'all captures' : group.toLowerCase()}</span>
        <span>·</span>
        <span>1280×800</span>
        <span style={{ marginLeft: 'auto' }}>{active ? active.file : 'click a title or note to enlarge'}</span>
        <span>Tardis · Vello CPU</span>
      </footer>

      {active ? (
        <div style={{ position: 'fixed', left: 0, top: 0, width: 1280, height: 800, background: 'rgba(3, 6, 9, 0.86)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ width: 820, background: '#171c22', border: '1px solid #34404d', borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '11px 14px', borderBottom: '1px solid #252d37' }}>
              <span style={{ fontSize: 13, fontWeight: 700 }}>{active.title}</span>
              <span style={{ fontSize: 10, color: '#8b949e' }}>{active.note}</span>
              <div onClick={() => setSelected(null)} style={{ marginLeft: 'auto', width: 22, height: 22, borderRadius: 5, border: '1px solid #39434f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: '#c9d1d9' }}>X</div>
            </div>
            <img src={url(active.file)} alt={active.title} style={{ width: 820, height: 512, display: 'block', background: '#0a0d10', objectFit: 'contain' }} />
            <div style={{ display: 'flex', gap: 12, padding: '9px 14px', fontSize: 10.5, color: '#8b949e', borderTop: '1px solid #252d37' }}>
              <span>1280×800</span>
              <span>·</span>
              <span>{active.group}</span>
              <span style={{ marginLeft: 'auto' }}>native image decode · file://</span>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  )
}
