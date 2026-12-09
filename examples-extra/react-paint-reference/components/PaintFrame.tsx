import type { ReactNode } from 'react'
import { term } from '../../../examples/paint/lib/theme'

function Rule() {
  return <div style={{ height: 1, flexShrink: 0, backgroundColor: term.rule }} />
}

export function PaintFrame(props: {
  width: number
  height: number
  toolbar: ReactNode
  status: string
  canvasSize: string
  toolInfo: string
  children: ReactNode
}) {
  return (
    <main
      id="app-root"
      style={{
        width: props.width,
        height: props.height,
        minWidth: 0,
        minHeight: 0,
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
        <span style={{ fontSize: 13, fontWeight: 700, color: term.accent }}>tardis://paint</span>
        <span style={{ fontSize: 11, color: term.dim, marginLeft: 12 }}>examples/paint</span>
        <div style={{ flexGrow: 1 }} />
      </header>
      <Rule />
      <div
        id="paint-toolbar"
        style={{
          height: 34,
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingLeft: 10,
          paddingRight: 10,
          backgroundColor: term.paper2,
        }}
      >
        {props.toolbar}
      </div>
      <Rule />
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
        {props.children}
      </div>
      <Rule />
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
        <span id="status-text" style={{ color: term.ink, fontSize: 10.5 }}>{props.status}</span>
        <div style={{ flexGrow: 1 }} />
        <span id="canvas-size">{props.canvasSize}</span>
        <div style={{ flexGrow: 1 }} />
        <span id="tool-info">{props.toolInfo}</span>
      </footer>
    </main>
  )
}
