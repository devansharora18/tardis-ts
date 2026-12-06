const ACCENT = '#6ee7b7'
const BG = '#07110d'
const PANEL = '#0d1713'
const LINE = '#20302a'
const MUTED = '#9fb3aa'

const METRICS = [
  { label: 'AppImage', value: '10.5 MB', note: 'Node 20+ · no Chromium' },
  { label: 'Startup', value: '369 ms', note: 'vs 450 ms Electron' },
  { label: 'Peak PSS', value: '89 MB', note: 'vs 225 MB Electron' },
]

const FEATURES = [
  {
    icon: 'H',
    title: 'Real HTML and CSS',
    text: 'html5ever, Stylo, Taffy and Parley. Flexbox, grid, transforms and sticky scrollports, verified against Chrome fixtures.',
  },
  {
    icon: '1',
    title: 'One process',
    text: 'Node, the napi bridge and the winit window share one process. No helper browser, no renderer IPC, no Chromium.',
  },
  {
    icon: 'R',
    title: 'React 19, natively',
    text: 'A custom reconciler drives Blitz DOM nodes. State, click handlers and controlled inputs work without React DOM.',
  },
]

const BARS = [
  { name: 'Tardis', ms: 369, pss: '89 MB', width: '72%' },
  { name: 'Tauri', ms: 516, pss: '213 MB', width: '100%' },
  { name: 'Electron', ms: 450, pss: '225 MB', width: '87%' },
]

function WindowMock() {
  return (
    <div style={{ width: 452, flexShrink: 0, border: `1px solid ${LINE}`, borderRadius: 12, overflow: 'hidden', background: PANEL }}>
      <div style={{ height: 30, background: '#121f19', borderBottom: `1px solid ${LINE}`, display: 'flex', alignItems: 'center', gap: 6, padding: '0 11px' }}>
        <span style={{ width: 7, height: 7, borderRadius: 99, background: '#ff6b6b' }} />
        <span style={{ width: 7, height: 7, borderRadius: 99, background: '#ffd166' }} />
        <span style={{ width: 7, height: 7, borderRadius: 99, background: ACCENT }} />
        <span style={{ marginLeft: 8, fontSize: 9.5, color: '#81958c' }}>tardis — native window</span>
      </div>
      <div style={{ display: 'flex', height: 306 }}>
        <div style={{ width: 92, flexShrink: 0, background: '#0b1510', borderRight: `1px solid ${LINE}`, padding: '12px 9px', display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <div style={{ width: 18, height: 18, borderRadius: 4, background: ACCENT, color: '#07110d', fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>T</div>
            <span style={{ fontSize: 9, color: '#d7e5df', letterSpacing: '0.08em' }}>TARDIS</span>
          </div>
          {['Overview', 'Projects', 'Activity', 'Settings'].map((item, index) => (
            <div key={item} style={{ fontSize: 9, color: index === 0 ? '#ffffff' : '#71877c', background: index === 0 ? '#1b2a22' : 'transparent', borderRadius: 4, padding: '4px 6px' }}>{item}</div>
          ))}
          <div style={{ marginTop: 'auto', fontSize: 8, color: '#71877c', borderTop: `1px solid ${LINE}`, paddingTop: 7 }}>1 process<br /><span style={{ color: ACCENT }}>no webview</span></div>
        </div>
        <div style={{ flex: 1, minWidth: 0, padding: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 10 }}>
            <div>
              <div style={{ fontSize: 7.5, color: '#71877c', letterSpacing: '0.1em' }}>WORKSPACE</div>
              <div style={{ fontSize: 13, color: '#edf7f2', fontWeight: 600 }}>Overview</div>
            </div>
            <div style={{ marginLeft: 'auto', fontSize: 8, color: ACCENT, border: '1px solid #2f5a48', background: '#12251c', borderRadius: 99, padding: '2px 7px' }}>122 fps</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 7 }}>
            <div style={{ background: '#111d17', border: `1px solid ${LINE}`, borderRadius: 6, padding: 8 }}>
              <div style={{ fontSize: 7, color: '#71877c' }}>FRAME TIME</div>
              <div style={{ fontSize: 16, color: '#ffffff', fontWeight: 700 }}>8.21 ms</div>
              <div style={{ fontSize: 7, color: ACCENT }}>60 fps gate met</div>
            </div>
            <div style={{ background: '#111d17', border: `1px solid ${LINE}`, borderRadius: 6, padding: 8 }}>
              <div style={{ fontSize: 7, color: '#71877c' }}>PEAK RSS</div>
              <div style={{ fontSize: 16, color: '#ffffff', fontWeight: 700 }}>121.8 MB</div>
              <div style={{ fontSize: 7, color: '#e0b06a' }}>node 51 MB baseline</div>
            </div>
          </div>
          <div style={{ marginTop: 9, background: '#0a120e', border: `1px solid ${LINE}`, borderRadius: 6, padding: '8px 10px', fontFamily: '"Liberation Mono", monospace', fontSize: 8, lineHeight: '13px' }}>
            <div><span style={{ color: '#c792ea' }}>import</span> <span style={{ color: '#a5d6a7' }}>{'{ useState }'}</span> <span style={{ color: '#c792ea' }}>from</span> <span style={{ color: '#e0b06a' }}>'react'</span></div>
            <div><span style={{ color: '#82aaff' }}>export default function</span> <span style={{ color: '#ffcb6b' }}>App</span>() {'{'}</div>
            <div style={{ paddingLeft: 12 }}><span style={{ color: '#c792ea' }}>const</span> [count, setCount] = <span style={{ color: '#82aaff' }}>useState</span>(0)</div>
            <div style={{ paddingLeft: 12 }}><span style={{ color: '#c792ea' }}>return</span> {'<'}button onClick={'{'}...{'}'}{'>'}count {'{'}count{'}'}{'</'}button{'>'}</div>
            <div>{'}'}</div>
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ background: ACCENT, color: '#07110d', borderRadius: 4, padding: '4px 9px', fontSize: 8, fontWeight: 700 }}>Run benchmark</div>
            <div style={{ fontSize: 7.5, color: '#71877c' }}>native · 1280×800</div>
          </div>
        </div>
      </div>
      <div style={{ height: 20, background: '#0a6b52', color: '#eafff6', display: 'flex', alignItems: 'center', gap: 10, padding: '0 10px', fontSize: 7.5 }}>
        <span>main</span><span>0 errors</span><span style={{ marginLeft: 'auto' }}>TypeScript React</span><span>Tardis</span>
      </div>
    </div>
  )
}

export default function Landing() {
  return (
    <main style={{ minHeight: 2250, background: BG, color: '#eef7f2', font: '14px/1.5 sans-serif' }}>
      <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0 40px' }}>
        <header style={{ height: 66, display: 'flex', alignItems: 'center', gap: 22, borderBottom: `1px solid ${LINE}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{ width: 26, height: 26, borderRadius: 6, background: ACCENT, color: '#07110d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800 }}>T</div>
            <strong style={{ letterSpacing: '0.14em', fontSize: 13 }}>TARDIS</strong>
          </div>
          {['Docs', 'Examples', 'Benchmark', 'GitHub'].map((item) => (
            <span key={item} style={{ fontSize: 12.5, color: MUTED }}>{item}</span>
          ))}
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ fontSize: 11, color: '#71877c' }}>Linux · X11</span>
            <span style={{ background: ACCENT, color: '#07110d', borderRadius: 6, padding: '7px 12px', fontSize: 12, fontWeight: 700 }}>Get started</span>
          </div>
        </header>

        <section style={{ display: 'flex', alignItems: 'center', gap: 52, padding: '48px 0 34px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 10.5, letterSpacing: '0.16em', color: ACCENT, marginBottom: 12 }}>NATIVE DESKTOP RUNTIME</div>
            <h1 style={{ margin: 0, fontSize: 52, lineHeight: '56px', letterSpacing: '-0.035em', fontWeight: 700 }}>
              React desktop apps.
              <br />
              <span style={{ color: ACCENT }}>No webview.</span>
            </h1>
            <p style={{ margin: '18px 0 0', maxWidth: 480, fontSize: 16.5, lineHeight: 1.65, color: MUTED }}>
              Ship the React you already write. Tardis renders real HTML and CSS with Blitz and paints with Vello — one native process instead of a browser engine.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 24 }}>
              <div style={{ background: ACCENT, color: '#07110d', borderRadius: 7, padding: '11px 18px', fontSize: 13, fontWeight: 700 }}>Start building</div>
              <div style={{ border: `1px solid #2c4438`, color: '#d7e5df', borderRadius: 7, padding: '10px 17px', fontSize: 13 }}>Read the benchmark</div>
            </div>
            <div style={{ display: 'flex', gap: 16, marginTop: 18, fontSize: 11, color: '#71877c' }}>
              <span>React 19</span><span>·</span><span>Stylo + Taffy + Parley</span><span>·</span><span>Vello CPU</span>
            </div>
          </div>
          <WindowMock />
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}` }}>
          {METRICS.map((metric, index) => (
            <div key={metric.label} style={{ padding: '16px 22px', borderLeft: index === 0 ? 'none' : `1px solid ${LINE}` }}>
              <div style={{ fontSize: 9.5, letterSpacing: '0.12em', color: '#71877c' }}>{metric.label.toUpperCase()}</div>
              <div style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em', margin: '2px 0' }}>{metric.value}</div>
              <div style={{ fontSize: 10.5, color: '#81958c' }}>{metric.note}</div>
            </div>
          ))}
        </section>

        <section style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, padding: '34px 0 40px' }}>
          {FEATURES.map((feature) => (
            <div key={feature.title} style={{ background: '#0b1510', border: `1px solid ${LINE}`, borderRadius: 10, padding: 18 }}>
              <div style={{ width: 30, height: 30, borderRadius: 7, background: '#16281f', color: ACCENT, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 800, marginBottom: 10 }}>{feature.icon}</div>
              <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 5 }}>{feature.title}</div>
              <div style={{ fontSize: 12, lineHeight: 1.6, color: MUTED }}>{feature.text}</div>
            </div>
          ))}
        </section>
      </div>

      <section style={{ background: '#f4f3ee', color: '#1f1f1c', padding: '54px 0' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 20, marginBottom: 26 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 10.5, letterSpacing: '0.14em', color: '#0f766e', marginBottom: 8 }}>THE HONEST BENCHMARK</div>
              <h2 style={{ margin: 0, fontSize: 32, letterSpacing: '-0.025em' }}>A fifth faster. Less than half the memory.</h2>
              <p style={{ margin: '8px 0 0', maxWidth: 620, fontSize: 13.5, color: '#6f6a5f', lineHeight: 1.6 }}>
                Same 1,000-row React app, same PNG capture, five runs, warm cache, CPU rendering on Xvfb. Tardis is the least compatible host, and this is a simple app.
              </p>
            </div>
            <div style={{ fontSize: 11, color: '#8a8377' }}>capture · peak PSS</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, background: '#fff', border: '1px solid #e2dfd5', borderRadius: 10, padding: '20px 22px' }}>
            {BARS.map((bar) => (
              <div key={bar.name} style={{ display: 'grid', gridTemplateColumns: '85px 1fr 190px', alignItems: 'center', gap: 12 }}>
                <div style={{ fontSize: 12.5, fontWeight: 600 }}>{bar.name}</div>
                <div style={{ height: 10, background: '#eeece4', borderRadius: 99, overflow: 'hidden' }}>
                  <div style={{ width: bar.width, height: 10, background: bar.name === 'Tardis' ? '#0f766e' : bar.name === 'Tauri' ? '#5f8f80' : '#b9b4a8', borderRadius: 99 }} />
                </div>
                <div style={{ fontSize: 11.5, color: '#6f6a5f' }}>{bar.ms} ms · {bar.pss}</div>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 24, marginTop: 16, fontSize: 11, color: '#8a8377' }}>
            <span>1k-row scroll 122 fps</span>
            <span>full React update 47 ms</span>
            <span>AppImage 10.5 MB</span>
            <span>Tauri 11 MB</span>
            <span>Electron 275 MB</span>
          </div>
        </div>
      </section>

      <section style={{ padding: '54px 0' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0 40px', display: 'flex', gap: 60, alignItems: 'center' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 10.5, letterSpacing: '0.14em', color: ACCENT, marginBottom: 8 }}>KEEP YOUR CODE</div>
            <h2 style={{ margin: 0, fontSize: 32, letterSpacing: '-0.025em' }}>The React app you have. A much smaller shell.</h2>
            <p style={{ margin: '10px 0 16px', maxWidth: 460, fontSize: 13.5, color: MUTED, lineHeight: 1.65 }}>
              The runner imports your component, mounts it in the native window and polls real pointer and keyboard events. No bundler requirement in development; Vite handles TSX when you want it.
            </p>
            {['Controlled inputs and click state', 'Vite dev loop with hot re-render', 'Package to a 10.5 MB AppImage'].map((item) => (
              <div key={item} style={{ display: 'flex', gap: 8, fontSize: 12.5, color: '#d7e5df', marginBottom: 7 }}>
                <span style={{ color: ACCENT }}>+</span><span>{item}</span>
              </div>
            ))}
          </div>
          <div style={{ width: 500, flexShrink: 0, border: `1px solid ${LINE}`, borderRadius: 10, overflow: 'hidden', background: '#0a120e' }}>
            <div style={{ height: 28, background: '#111d17', borderBottom: `1px solid ${LINE}`, display: 'flex', alignItems: 'center', gap: 6, padding: '0 11px' }}>
              <span style={{ width: 6, height: 6, borderRadius: 99, background: '#ff6b6b' }} />
              <span style={{ width: 6, height: 6, borderRadius: 99, background: '#ffd166' }} />
              <span style={{ width: 6, height: 6, borderRadius: 99, background: ACCENT }} />
              <span style={{ marginLeft: 8, fontSize: 9, color: '#71877c' }}>app.tsx</span>
            </div>
            <div style={{ padding: '14px 16px', fontFamily: '"Liberation Mono", monospace', fontSize: 11.5, lineHeight: '19px', color: '#d7e5df', whiteSpace: 'pre' }}>
              <div><span style={{ color: '#c792ea' }}>import</span> {'{ useState }'} <span style={{ color: '#c792ea' }}>from</span> <span style={{ color: '#e0b06a' }}>'react'</span></div>
              <div><span style={{ color: '#c792ea' }}>import</span> {'{ mount }'} <span style={{ color: '#c792ea' }}>from</span> <span style={{ color: '#e0b06a' }}>'@tardis/react'</span></div>
              <div>&nbsp;</div>
              <div><span style={{ color: '#82aaff' }}>export default function</span> <span style={{ color: '#ffcb6b' }}>App</span>() {'{'}</div>
              <div>{'  '}<span style={{ color: '#c792ea' }}>const</span> [count, setCount] = <span style={{ color: '#82aaff' }}>useState</span>(0)</div>
              <div>{'  '}<span style={{ color: '#c792ea' }}>return</span> (</div>
              <div>{'    '}{'<'}button onClick={'{'}() ={'>'} setCount(count + 1){'}'}{'>'}</div>
              <div>{'      '}count {'{'}count{'}'}</div>
              <div>{'    '}{'</'}button{'>'}</div>
              <div>{'  '})</div>
              <div>{'}'}</div>
              <div>&nbsp;</div>
              <div><span style={{ color: '#82aaff' }}>mount</span>({'{<'}App /{'>'}, {'{'} width: 1280, height: 800 {'}'})</div>
            </div>
          </div>
        </div>
      </section>

      <section style={{ background: '#0b1510', borderTop: `1px solid ${LINE}`, borderBottom: `1px solid ${LINE}`, padding: '44px 0' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0 40px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', marginBottom: 18 }}>
            <div>
              <div style={{ fontSize: 10.5, letterSpacing: '0.14em', color: ACCENT, marginBottom: 6 }}>DOGFOODED</div>
              <h2 style={{ margin: 0, fontSize: 26 }}>Examples that run on the runtime.</h2>
            </div>
            <div style={{ marginLeft: 'auto', fontSize: 11, color: '#71877c' }}>npm run example:*</div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
            {[
              { title: 'Dashboard', note: 'Grid, table, filters, pills', color: '#0f766e', cmd: 'example:dashboard' },
              { title: 'Editor', note: 'Tabs, minimap, textarea edit mode', color: '#3178c6', cmd: 'example:editor' },
              { title: 'Docs', note: 'Nav, code blocks, benchmark tables', color: '#a16207', cmd: 'example:docs' },
            ].map((example) => (
              <div key={example.title} style={{ border: `1px solid ${LINE}`, borderRadius: 8, overflow: 'hidden', background: '#111d17' }}>
                <div style={{ height: 64, background: '#0a120e', display: 'flex', alignItems: 'center', padding: 12, gap: 5 }}>
                  {[0, 1, 2, 3, 4].map((line) => (
                    <div key={line} style={{ height: 7 + (line % 3) * 5, width: 16, background: line < 3 ? example.color : '#25352e', borderRadius: 2, alignSelf: 'flex-end' }} />
                  ))}
                </div>
                <div style={{ padding: '11px 12px' }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600 }}>{example.title}</div>
                  <div style={{ fontSize: 10.5, color: MUTED, marginTop: 2 }}>{example.note}</div>
                  <div style={{ fontFamily: '"Liberation Mono", monospace', fontSize: 9.5, color: ACCENT, marginTop: 6 }}>{example.cmd}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '54px 0 40px', textAlign: 'center' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', padding: '0 40px' }}>
          <h2 style={{ margin: 0, fontSize: 36, letterSpacing: '-0.03em' }}>Electron's DX. A native shell.</h2>
          <p style={{ margin: '10px auto 20px', maxWidth: 520, fontSize: 14, color: MUTED, lineHeight: 1.65 }}>
            Build a React window, package a tarball or AppImage, and keep the browser out of the box.
          </p>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            <div style={{ background: ACCENT, color: '#07110d', borderRadius: 7, padding: '11px 18px', fontSize: 13, fontWeight: 700 }}>npm run desktop:demo</div>
            <div style={{ border: `1px solid #2c4438`, color: '#d7e5df', borderRadius: 7, padding: '10px 17px', fontSize: 13 }}>npm run example:docs</div>
          </div>
        </div>
      </section>

      <footer style={{ borderTop: `1px solid ${LINE}`, padding: '18px 0' }}>
        <div style={{ maxWidth: 1120, margin: '0 auto', padding: '0 40px', display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: '#71877c' }}>
          <div style={{ width: 18, height: 18, borderRadius: 4, background: ACCENT, color: '#07110d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800 }}>T</div>
          <span>Tardis 0.0.0</span>
          <span>·</span>
          <span>No webview, one process</span>
          <span style={{ marginLeft: 'auto' }}>Linux · React 19 · Vello CPU</span>
        </div>
      </footer>
    </main>
  )
}
