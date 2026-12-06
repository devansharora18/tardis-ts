import { useState } from 'react'
import { PAGES, type Block, type Page } from './content'

const GROUPS = ['Start', 'Runtime', 'Guides']
const ACCENT = '#0f766e'

function Table({ block }: { block: Extract<Block, { kind: 'table' }> }) {
  return (
    <div style={{ border: '1px solid #e6e1d6', borderRadius: 8, overflow: 'hidden', margin: '14px 0 20px', background: '#fff' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${block.head.length}, 1fr)`,
          gap: 10,
          padding: '9px 12px',
          background: '#f6f3ec',
          fontSize: 10.5,
          letterSpacing: '0.08em',
          color: '#7a7468',
        }}
      >
        {block.head.map((cell) => <span key={cell}>{cell.toUpperCase()}</span>)}
      </div>
      {block.rows.map((row, index) => (
        <div
          key={index}
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${block.head.length}, 1fr)`,
            gap: 10,
            padding: '9px 12px',
            borderTop: index === 0 ? 'none' : '1px solid #f0ece3',
            fontSize: 12.5,
            color: '#3f3a32',
          }}
        >
          {row.map((cell, cellIndex) => (
            <span key={cellIndex} style={{ fontWeight: cellIndex === 0 ? 600 : 400, color: cellIndex === 0 ? '#1f1f1c' : '#5f5a50' }}>
              {cell}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

function Code({ block }: { block: Extract<Block, { kind: 'code' }> }) {
  return (
    <div style={{ margin: '14px 0 20px', borderRadius: 8, overflow: 'hidden', background: '#16181a', border: '1px solid #24272a' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 12px', background: '#1d2023', borderBottom: '1px solid #24272a' }}>
        <span style={{ width: 7, height: 7, borderRadius: 99, background: '#f87171' }} />
        <span style={{ width: 7, height: 7, borderRadius: 99, background: '#fbbf24' }} />
        <span style={{ width: 7, height: 7, borderRadius: 99, background: '#34d399' }} />
        <span style={{ marginLeft: 8, fontSize: 10.5, color: '#8b949e' }}>{block.label}</span>
      </div>
      <div
        style={{
          padding: '12px 14px',
          fontFamily: '"Liberation Mono", monospace',
          fontSize: 12.5,
          lineHeight: '20px',
          color: '#d7dde3',
          whiteSpace: 'pre',
          overflow: 'hidden',
        }}
      >
        {block.code}
      </div>
    </div>
  )
}

function Blocks({ page }: { page: Page }) {
  return (
    <>
      {page.blocks.map((block, index) => {
        if (block.kind === 'p') {
          return <p key={index} style={{ margin: '0 0 14px', fontSize: 14.5, lineHeight: 1.7, color: '#3f3a32' }}>{block.text}</p>
        }
        if (block.kind === 'h2') {
          return (
            <h2 key={index} style={{ margin: '28px 0 10px', fontSize: 20, letterSpacing: '-0.01em', color: '#1f1f1c' }}>
              {block.text}
            </h2>
          )
        }
        if (block.kind === 'code') return <Code key={index} block={block} />
        if (block.kind === 'note') {
          return (
            <div key={index} style={{ margin: '16px 0 20px', padding: '11px 14px', background: '#eef8f4', borderLeft: `3px solid ${ACCENT}`, borderRadius: 6 }}>
              <div style={{ fontSize: 11, letterSpacing: '0.08em', color: '#0b5b4b', marginBottom: 3 }}>{block.title.toUpperCase()}</div>
              <div style={{ fontSize: 13, lineHeight: 1.6, color: '#31564d' }}>{block.text}</div>
            </div>
          )
        }
        if (block.kind === 'list') {
          return (
            <div key={index} style={{ display: 'flex', flexDirection: 'column', gap: 7, margin: '0 0 16px' }}>
              {block.items.map((item) => (
                <div key={item} style={{ display: 'flex', gap: 9, fontSize: 13.5, lineHeight: 1.6, color: '#3f3a32' }}>
                  <div style={{ width: 5, height: 5, borderRadius: 99, background: ACCENT, marginTop: 8, flexShrink: 0 }} />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          )
        }
        return <Table key={index} block={block} />
      })}
    </>
  )
}

export default function Docs() {
  const [pageId, setPageId] = useState('overview')
  const [query, setQuery] = useState('')
  const page = PAGES.find((item) => item.id === pageId) ?? PAGES[0]
  const index = PAGES.findIndex((item) => item.id === page.id)
  const filtered = PAGES.filter((item) => {
    const haystack = `${item.title} ${item.summary} ${item.group}`.toLowerCase()
    return haystack.includes(query.toLowerCase())
  })
  const sections = page.blocks.filter((block) => block.kind === 'h2') as Array<Extract<Block, { kind: 'h2' }>>

  return (
    <main style={{ height: 800, display: 'flex', flexDirection: 'column', background: '#fbfaf7', color: '#1f1f1c', font: '14px/1.5 sans-serif' }}>
      <header style={{ height: 54, flexShrink: 0, background: '#ffffff', borderBottom: '1px solid #e6e1d6', display: 'flex', alignItems: 'center', gap: 10, padding: '0 22px' }}>
        <div style={{ width: 26, height: 26, borderRadius: 6, background: ACCENT, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800 }}>T</div>
        <strong style={{ fontSize: 13, letterSpacing: '0.12em' }}>TARDIS</strong>
        <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 99, background: '#eef8f4', color: '#0b5b4b', border: '1px solid #cde9df' }}>docs</span>
        <span style={{ marginLeft: 14, fontSize: 12, color: '#8a8377' }}>Native desktop runtime</span>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14, fontSize: 12, color: '#7a7468' }}>
          <span>Linux · X11</span>
          <span>GitHub</span>
          <span style={{ padding: '2px 7px', borderRadius: 99, background: '#f6f3ec', border: '1px solid #e6e1d6', fontSize: 11 }}>v0.0.0</span>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
        <aside style={{ width: 248, flexShrink: 0, background: '#f6f3ec', borderRight: '1px solid #e6e1d6', display: 'flex', flexDirection: 'column', padding: '18px 14px 14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, border: '1px solid #e0dbcf', borderRadius: 7, background: '#fff', padding: '7px 9px' }}>
            <span style={{ fontSize: 11, color: '#8a8377' }}>Search</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              style={{ flex: 1, minWidth: 0, border: 'none', outline: 'none', background: 'transparent', font: '12px sans-serif', color: '#1f1f1c' }}
            />
          </div>

          <div style={{ marginTop: 16, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
            {GROUPS.map((group) => {
              const pages = filtered.filter((item) => item.group === group)
              if (pages.length === 0) return null
              return (
                <div key={group} style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 10.5, letterSpacing: '0.12em', color: '#9a9285', padding: '0 9px 5px' }}>{group.toUpperCase()}</div>
                  {pages.map((item) => {
                    const selected = item.id === page.id
                    return (
                      <div
                        key={item.id}
                        onClick={() => setPageId(item.id)}
                        style={{
                          padding: '7px 9px',
                          borderRadius: 6,
                          fontSize: 13,
                          fontWeight: selected ? 600 : 400,
                          color: selected ? '#0b5b4b' : '#4f4a40',
                          background: selected ? '#e4f2ec' : 'transparent',
                          borderLeft: `2px solid ${selected ? ACCENT : 'transparent'}`,
                        }}
                      >
                        {item.title}
                      </div>
                    )
                  })}
                </div>
              )
            })}
            {filtered.length === 0 ? <div style={{ fontSize: 12, color: '#8a8377', padding: '4px 9px' }}>No pages match.</div> : null}
          </div>

          <div style={{ marginTop: 'auto', borderTop: '1px solid #e0dbcf', paddingTop: 10, fontSize: 11, color: '#8a8377', lineHeight: 1.6 }}>
            Renders with Tardis.
            <br />
            No webview, one process.
          </div>
        </aside>

        <div key={page.id} style={{ flex: 1, minWidth: 0, overflow: 'auto' }}>
          <div style={{ maxWidth: 720, padding: '32px 42px 56px' }}>
            <div style={{ fontSize: 10.5, letterSpacing: '0.1em', color: '#8a8377', marginBottom: 8 }}>{page.group.toUpperCase()} / {page.title.toUpperCase()}</div>
            <h1 style={{ margin: '0 0 10px', fontSize: 34, lineHeight: '40px', letterSpacing: '-0.025em' }}>{page.title}</h1>
            <p style={{ margin: '0 0 22px', maxWidth: 620, fontSize: 15.5, lineHeight: 1.6, color: '#5f5a50' }}>{page.summary}</p>
            <div style={{ height: 1, background: '#e6e1d6', marginBottom: 22 }} />
            <Blocks page={page} />

            <div style={{ display: 'flex', gap: 12, marginTop: 38, borderTop: '1px solid #e6e1d6', paddingTop: 16 }}>
              {index > 0 ? (
                <div onClick={() => setPageId(PAGES[index - 1].id)} style={{ flex: 1, border: '1px solid #e0dbcf', borderRadius: 8, padding: '10px 12px', background: '#fff' }}>
                  <div style={{ fontSize: 10.5, color: '#8a8377', marginBottom: 2 }}>PREVIOUS</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{PAGES[index - 1].title}</div>
                </div>
              ) : <div style={{ flex: 1 }} />}
              {index < PAGES.length - 1 ? (
                <div onClick={() => setPageId(PAGES[index + 1].id)} style={{ flex: 1, border: '1px solid #e0dbcf', borderRadius: 8, padding: '10px 12px', background: '#fff', textAlign: 'right' }}>
                  <div style={{ fontSize: 10.5, color: '#8a8377', marginBottom: 2 }}>NEXT</div>
                  <div style={{ fontSize: 13, fontWeight: 600 }}>{PAGES[index + 1].title}</div>
                </div>
              ) : <div style={{ flex: 1 }} />}
            </div>
          </div>
        </div>

        <aside style={{ width: 210, flexShrink: 0, borderLeft: '1px solid #eee9de', padding: '36px 20px', background: '#fbfaf7' }}>
          <div style={{ fontSize: 10.5, letterSpacing: '0.1em', color: '#9a9285', marginBottom: 10 }}>ON THIS PAGE</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {sections.map((section, sectionIndex) => (
              <div key={section.text} style={{ display: 'flex', gap: 7, fontSize: 12, lineHeight: 1.4, color: sectionIndex === 0 ? '#0b5b4b' : '#7a7468' }}>
                <div style={{ width: 2, background: sectionIndex === 0 ? ACCENT : '#e0dbcf', flexShrink: 0 }} />
                <span>{section.text}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: 28, padding: '10px 11px', border: '1px solid #e6e1d6', borderRadius: 7, background: '#fff' }}>
            <div style={{ fontSize: 10.5, color: '#9a9285', marginBottom: 3 }}>BUILT WITH</div>
            <div style={{ fontSize: 12, fontWeight: 600 }}>Tardis 0.0.0</div>
            <div style={{ fontSize: 11, color: '#8a8377' }}>React 19 · Vello CPU</div>
          </div>
        </aside>
      </div>
    </main>
  )
}
