import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'
import { accents, DesktopApp, office, Toolbar, ToolbarButton } from '../shared/office'

const ACCENT = accents.excel
const HOST =
  typeof document === 'undefined' ? 'Native window · QuickJS' : 'Web browser · DOM host'
const FEATURES = [
  'useState hooks',
  'event handlers',
  'automatic text binding',
  'one TSX entry for both hosts',
]

function App() {
  const [count, setCount] = useState(0)
  const [status, setStatus] = useState('Ready')

  const reset = () => {
    setCount(0)
    setStatus('Reset to zero')
  }

  return (
    <DesktopApp
      app="Tardis Counter"
      initial="C"
      file="Starter.tsx"
      accent={ACCENT}
      toolbar={
        <Toolbar accent={ACCENT}>
          <ToolbarButton icon="plus" label="Increment" accent={ACCENT} onClick={() => setCount(count + 1)} />
          <ToolbarButton icon="minus" label="Decrement" accent={ACCENT} onClick={() => setCount(count - 1)} />
          <ToolbarButton icon="undo" label="Reset" accent={ACCENT} onClick={reset} />
          <div style={{ flexGrow: 1 }} />
          <ToolbarButton
            icon="copy"
            label="Copy value"
            accent={ACCENT}
            onClick={() => {
              setStatus(`Copied ${count}`)
            }}
          />
        </Toolbar>
      }
      statusLeft={<span style={{ color: '#ffffff', fontSize: 10.5 }}>{status}</span>}
      statusCenter={<span style={{ color: '#ffffff', fontSize: 10.5 }}>count = {count}</span>}
      statusRight={<span style={{ color: '#ffffff', fontSize: 10.5 }}>{HOST}</span>}
    >
      <div
        style={{
          flexGrow: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 20,
          backgroundColor: '#e6e6e6',
          minHeight: 0,
        }}
      >
        <div
          style={{
            width: 470,
            padding: 30,
            gap: 14,
            backgroundColor: office.surface,
            borderWidth: 1,
            borderColor: office.border,
            borderRadius: 6,
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 600, color: ACCENT.main }}>TARDIS TS STARTER</span>
          <span style={{ fontSize: 27, fontWeight: 600, color: office.ink }}>One hook. Two hosts.</span>
          <span style={{ fontSize: 12, color: office.muted, lineHeight: 18 }}>
            This is ordinary React-shaped TSX: a component, useState, JSX and event handlers.
            The compiler turns it into a retained scene tree, so only the changed text is patched.
          </span>
          <div
            style={{
              alignItems: 'center',
              gap: 8,
              paddingTop: 8,
              paddingBottom: 8,
              backgroundColor: office.chromeAlt,
              borderWidth: 1,
              borderColor: office.borderSoft,
              borderRadius: 4,
            }}
          >
            <span style={{ fontSize: 72, fontWeight: 600, color: office.ink, lineHeight: 80 }}>{count}</span>
            <span style={{ fontSize: 10, color: office.muted }}>useState value</span>
          </div>
          <div style={{ flexDirection: 'row', gap: 8, justifyContent: 'center' }}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => setCount(count - 1)}
              style={{
                width: 64,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: office.surface,
                borderWidth: 1,
                borderColor: office.borderStrong,
                borderRadius: 3,
              }}
            >
              <span style={{ fontSize: 20, color: office.ink }}>−</span>
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={reset}
              style={{
                width: 120,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: office.chromeAlt,
                borderWidth: 1,
                borderColor: office.borderStrong,
                borderRadius: 3,
              }}
            >
              <span style={{ fontSize: 11, color: office.ink }}>Reset</span>
            </div>
            <div
              role="button"
              tabIndex={0}
              onClick={() => setCount(count + 1)}
              style={{
                width: 64,
                height: 40,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: ACCENT.main,
                borderWidth: 1,
                borderColor: ACCENT.main,
                borderRadius: 3,
              }}
            >
              <span style={{ fontSize: 20, color: '#ffffff' }}>+</span>
            </div>
          </div>
          <span style={{ fontSize: 9.5, color: office.dim, textAlign: 'center' }}>
            Click the buttons or run the same file with --target web.
          </span>
        </div>

        <div
          style={{
            width: 300,
            padding: 16,
            gap: 8,
            backgroundColor: office.chrome,
            borderColor: office.borderSoft,
            borderWidth: 1,
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 600, color: office.muted }}>RUN IT</span>
          <span style={{ fontFamily: 'monospace', fontSize: 10.5, color: office.ink, lineHeight: 17 }}>
            npx @devansharora18/tardis-ts create
          </span>
          <span style={{ fontFamily: 'monospace', fontSize: 10.5, color: office.ink, lineHeight: 17 }}>
            npx tardis-ts dev app.tsx
          </span>
          <span style={{ fontFamily: 'monospace', fontSize: 10.5, color: office.ink, lineHeight: 17 }}>
            npx tardis-ts dev app.tsx --target web
          </span>
          <div style={{ height: 1, backgroundColor: office.borderSoft }} />
          <span style={{ fontSize: 10, fontWeight: 600, color: office.muted }}>THIS FILE SHOWS</span>
          {FEATURES.map((feature) => (
            <div key={feature} style={{ flexDirection: 'row', gap: 6 }}>
              <span style={{ fontSize: 10, color: ACCENT.main }}>•</span>
              <span style={{ fontSize: 10.5, color: office.ink }}>{feature}</span>
            </div>
          ))}
          <div style={{ flexGrow: 1 }} />
          <span style={{ fontSize: 9, color: office.dim, lineHeight: 13 }}>{HOST}</span>
        </div>
      </div>
    </DesktopApp>
  )
}

render(<App />)
