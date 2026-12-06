import { useState } from 'react'
import { extensionOf, formatSize, listDir, parentOf, type Entry } from './fs'

const PROCESS = (globalThis as { process?: { cwd?: () => string; env?: Record<string, string> } }).process
const ROOT = PROCESS?.env?.TARDIS_FILES_ROOT || `${PROCESS?.cwd?.() ?? '.'}/examples/file-manager/files`

const PLACES = [
  { label: 'Home', path: '' },
  { label: 'Documents', path: 'Documents' },
  { label: 'Projects', path: 'Projects' },
  { label: 'Downloads', path: 'Downloads' },
  { label: 'Pictures', path: 'Pictures' },
  { label: 'Music', path: 'Music' },
]

const TONES: Record<string, string> = {
  md: '#3178c6',
  txt: '#6b7280',
  csv: '#0f766e',
  tsx: '#3178c6',
  ts: '#3178c6',
  svg: '#a16207',
  json: '#b58900',
}

function toneFor(entry: Entry) {
  if (entry.dir) return '#3b82f6'
  return TONES[extensionOf(entry.name)] ?? '#8a8a8a'
}

function labelFor(entry: Entry) {
  if (entry.dir) return 'DIR'
  const ext = extensionOf(entry.name)
  return ext ? ext.slice(0, 3).toUpperCase() : 'FILE'
}

function Icon({ entry, size = 30 }: { entry: Entry; size?: number }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: 7,
        background: `${toneFor(entry)}18`,
        border: `1px solid ${toneFor(entry)}44`,
        color: toneFor(entry),
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size > 40 ? 12 : 9,
        fontWeight: 800,
        flexShrink: 0,
      }}
    >
      {labelFor(entry)}
    </div>
  )
}

export default function FileManager() {
  const [cwd, setCwd] = useState('')
  const [selected, setSelected] = useState('')
  const [query, setQuery] = useState('')
  const [view, setView] = useState<'list' | 'grid'>('list')
  const entries = listDir(ROOT, cwd)
  const shown = entries.filter((entry) => entry.name.toLowerCase().includes(query.toLowerCase()))
  const current = entries.find((entry) => entry.path === selected)
  const crumbs = cwd ? cwd.split('/') : []

  const navigate = (path: string) => {
    setCwd(path)
    setSelected('')
    setQuery('')
  }

  const open = (entry: Entry) => {
    if (entry.dir) navigate(entry.path)
    else setSelected(entry.path)
  }

  return (
    <main style={{ height: 800, display: 'flex', flexDirection: 'column', background: '#f6f5f0', color: '#1f1f1c', font: '13px/1.45 sans-serif' }}>
      <header style={{ height: 54, flexShrink: 0, background: '#fff', borderBottom: '1px solid #e6e1d6', display: 'flex', alignItems: 'center', gap: 12, padding: '0 20px' }}>
        <div style={{ width: 28, height: 28, borderRadius: 7, background: '#0f766e', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800 }}>F</div>
        <strong style={{ fontSize: 15 }}>Files</strong>
        <span style={{ fontSize: 11, color: '#8a8377', border: '1px solid #e6e1d6', borderRadius: 99, padding: '2px 7px' }}>native</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, border: '1px solid #e0dbcf', borderRadius: 7, background: '#fbfaf7', padding: '6px 9px', width: 250 }}>
            <span style={{ fontSize: 11, color: '#8a8377' }}>Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', font: '12px sans-serif', color: '#1f1f1c' }}
            />
          </div>
          {(['list', 'grid'] as const).map((mode) => (
            <div
              key={mode}
              onClick={() => setView(mode)}
              style={{
                padding: '5px 9px',
                borderRadius: 6,
                fontSize: 10.5,
                border: '1px solid #e0dbcf',
                background: view === mode ? '#e4f2ec' : '#fff',
                color: view === mode ? '#0b5b4b' : '#6f6a5f',
                fontWeight: view === mode ? 700 : 400,
              }}
            >
              {mode.toUpperCase()}
            </div>
          ))}
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <aside style={{ width: 208, flexShrink: 0, background: '#ecebe5', borderRight: '1px solid #e0dbcf', padding: '18px 12px', display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontSize: 10, letterSpacing: '0.12em', color: '#8a8377', padding: '0 9px 7px' }}>PLACES</div>
          {PLACES.map((place) => {
            const active = cwd === place.path || (place.path === '' && cwd === '')
            return (
              <div
                key={place.label}
                onClick={() => navigate(place.path)}
                style={{
                  padding: '7px 9px',
                  borderRadius: 6,
                  fontSize: 12.5,
                  color: active ? '#0b5b4b' : '#4f4a40',
                  background: active ? '#e4f2ec' : 'transparent',
                  borderLeft: `2px solid ${active ? '#0f766e' : 'transparent'}`,
                  fontWeight: active ? 600 : 400,
                }}
              >
                {place.label}
              </div>
            )
          })}
          <div style={{ marginTop: 'auto', border: '1px solid #dcd6c9', background: '#f6f3ec', borderRadius: 8, padding: 11 }}>
            <div style={{ fontSize: 10, color: '#8a8377', letterSpacing: '0.08em' }}>SAMPLE DRIVE</div>
            <div style={{ fontSize: 12, fontWeight: 600, marginTop: 3 }}>15 items · 42 KB</div>
            <div style={{ height: 5, background: '#ded8ca', borderRadius: 99, marginTop: 9, overflow: 'hidden' }}>
              <div style={{ width: '34%', height: 5, background: '#0f766e' }} />
            </div>
            <div style={{ fontSize: 10, color: '#8a8377', marginTop: 5 }}>34% used · read-only</div>
          </div>
        </aside>

        <section style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div style={{ height: 44, flexShrink: 0, borderBottom: '1px solid #e6e1d6', background: '#fbfaf7', display: 'flex', alignItems: 'center', gap: 8, padding: '0 16px' }}>
            <div
              onClick={() => navigate(parentOf(cwd))}
              style={{ width: 24, height: 24, borderRadius: 5, border: '1px solid #e0dbcf', background: '#fff', color: '#6f6a5f', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12 }}
            >
              {'<'}
            </div>
            <span style={{ color: '#9a9285' }}>/</span>
            <span onClick={() => navigate('')} style={{ fontSize: 12, color: cwd ? '#6f6a5f' : '#1f1f1c', fontWeight: cwd ? 400 : 600 }}>files</span>
            {crumbs.map((crumb, index) => {
              const path = crumbs.slice(0, index + 1).join('/')
              return (
                <span key={path} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ color: '#9a9285' }}>/</span>
                  <span onClick={() => navigate(path)} style={{ fontSize: 12, color: index === crumbs.length - 1 ? '#1f1f1c' : '#6f6a5f', fontWeight: index === crumbs.length - 1 ? 600 : 400 }}>{crumb}</span>
                </span>
              )
            })}
            <span style={{ marginLeft: 'auto', fontSize: 11, color: '#8a8377' }}>{shown.length} items</span>
          </div>

          <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
            <div style={{ flex: 1, minWidth: 0, overflow: 'auto', padding: 16 }}>
              {view === 'list' ? (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px 80px', gap: 10, padding: '0 10px 8px', fontSize: 10, letterSpacing: '0.08em', color: '#9a9285', borderBottom: '1px solid #e6e1d6' }}>
                    <span>NAME</span><span>MODIFIED</span><span>SIZE</span>
                  </div>
                  {shown.map((entry) => (
                    <div
                      key={entry.path}
                      onClick={() => open(entry)}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 110px 80px',
                        gap: 10,
                        alignItems: 'center',
                        padding: '7px 10px',
                        borderRadius: 6,
                        background: entry.path === selected ? '#e4f2ec' : 'transparent',
                        borderBottom: '1px solid #f0ece3',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <Icon entry={entry} />
                        <span style={{ fontSize: 13, fontWeight: entry.dir ? 600 : 400 }}>{entry.name}</span>
                      </div>
                      <span style={{ fontSize: 11, color: '#8a8377' }}>{entry.modified}</span>
                      <span style={{ fontSize: 11, color: '#8a8377' }}>{formatSize(entry.size, entry.dir)}</span>
                    </div>
                  ))}
                  {shown.length === 0 ? <div style={{ padding: 24, fontSize: 12, color: '#8a8377' }}>No files match.</div> : null}
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 12 }}>
                  {shown.map((entry) => (
                    <div
                      key={entry.path}
                      onClick={() => open(entry)}
                      style={{
                        height: 126,
                        border: `1px solid ${entry.path === selected ? '#0f766e' : '#e6e1d6'}`,
                        background: entry.path === selected ? '#eef8f4' : '#fff',
                        borderRadius: 9,
                        padding: 13,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                      }}
                    >
                      <Icon entry={entry} size={38} />
                      <div style={{ fontSize: 12, fontWeight: 600, lineHeight: 1.35 }}>{entry.name}</div>
                      <div style={{ marginTop: 'auto', fontSize: 10, color: '#8a8377' }}>{formatSize(entry.size, entry.dir)} · {entry.modified}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <aside style={{ width: 270, flexShrink: 0, borderLeft: '1px solid #e6e1d6', background: '#fbfaf7', padding: 18 }}>
              <div style={{ fontSize: 10, letterSpacing: '0.1em', color: '#9a9285', marginBottom: 12 }}>DETAILS</div>
              {current ? (
                <>
                  <div style={{ display: 'flex', justifyContent: 'center', padding: '10px 0 16px' }}>
                    <Icon entry={current} size={64} />
                  </div>
                  <div style={{ fontSize: 15, fontWeight: 700, wordBreak: 'break-all' }}>{current.name}</div>
                  <div style={{ fontSize: 11, color: '#8a8377', margin: '3px 0 15px' }}>{current.dir ? 'Folder' : `${extensionOf(current.name).toUpperCase() || 'File'} document`}</div>
                  {[
                    ['Size', formatSize(current.size, current.dir)],
                    ['Modified', current.modified],
                    ['Path', `files/${current.path}`],
                  ].map(([label, value]) => (
                    <div key={label} style={{ marginBottom: 10 }}>
                      <div style={{ fontSize: 10, color: '#9a9285', letterSpacing: '0.06em' }}>{label.toUpperCase()}</div>
                      <div style={{ fontSize: 12, color: '#3f3a32', wordBreak: 'break-all' }}>{value}</div>
                    </div>
                  ))}
                  <div style={{ marginTop: 16, padding: '8px 10px', border: '1px solid #e0dbcf', background: '#fff', borderRadius: 7, fontSize: 11, color: '#8a8377' }}>
                    Read-only sample tree. No rename or delete in this view.
                  </div>
                </>
              ) : (
                <div style={{ padding: '26px 4px', fontSize: 12, color: '#8a8377', lineHeight: 1.7 }}>
                  Select a file to see its size, modified date and path.
                  <br /><br />
                  Folders open on click; the breadcrumb walks back up.
                </div>
              )}
            </aside>
          </div>

        </section>
      </div>

      <footer style={{ height: 24, flexShrink: 0, background: '#0f766e', color: '#fff', display: 'flex', alignItems: 'center', gap: 16, padding: '0 12px', fontSize: 10.5 }}>
            <span>{entries.length} items</span>
            <span>{entries.filter((entry) => entry.dir).length} folders</span>
            <span>{entries.filter((entry) => !entry.dir).length} files</span>
            <span style={{ marginLeft: 'auto' }}>{selected || 'nothing selected'}</span>
            <span>sample drive</span>
            <span>Tardis</span>
      </footer>
    </main>
  )
}
