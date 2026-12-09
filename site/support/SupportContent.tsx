import { CodeBlock } from '../shared/CodeBlock'
import { SitePage } from '../shared/SitePage'
import {
  BENCHMARKS,
  FAQ,
  GAPS,
  GITHUB,
  HOW_IT_WORKS,
  STEPS,
  TESTS,
} from '../landing/lib/content'

const FLOW = [
  'TSX source',
  '  → compiler        JSX becomes _tjsx(...) and _tdynamic(() => ...)',
  '  → esbuild         one IIFE bundle per target',
  '  → scene runtime   signals, events, forms, router, lists',
  '  → patch JSON',
  '      ├ native   Rust core → taffy → cosmic-text → tiny-skia → window',
  '      ├ web      DOM host → CSS flex → browser text',
  '      └ server   StringHost → HTML',
]

const RULE = `// Works
return <div>{open() ? <Panel /> : <Closed />}</div>

// Runs once, never updates
if (open()) return <Panel />`

const LAYOUT = `app.tsx               entry
pages/<name>/main.tsx one folder per page
components/           shared UI
lib/                  logic, no UI`

export function HowItWorksPage() {
  return (
    <SitePage base="../">
      <section className="support">
        <p className="support-kicker">How it works</p>
        <h1 className="support-title">From TSX to pixels.</h1>
        <p className="support-lede">
          Tardis TS has four layers, and each one does a single job.
        </p>

        <div className="article">
          <div className="diagram">
            {FLOW.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </div>

          <h2>Compiler</h2>
          <p>
            A TypeScript transformer turns JSX into function calls. Expressions
            in JSX become small reactive functions. There is no custom grammar
            and no new file type.
          </p>

          <h2>Runtime</h2>
          <p>
            Signals form a push-pull graph. A write marks dependents dirty and
            queues effects, which flush once per batch. Every component and
            dynamic region owns its effects, so nothing outlives its node.
          </p>

          <h2>Patches</h2>
          <p>
            Each node has a u32 id that is never reused. A patch applies whole or
            not at all. JS keeps one patch in flight, and the host's frame event
            says when to send the next.
          </p>

          <h2>Native</h2>
          <p>
            The Rust core is about 2,200 lines and knows nothing about your app.
            It decodes patches, lays out with taffy, shapes text with
            cosmic-text and rasterizes with tiny-skia. QuickJS runs your bundle.
            In v0, everything runs on the UI thread.
          </p>

          <h2>Web</h2>
          <p>
            The DOM host maps views to divs, text to pre-wrap text and images to
            img. Semantic tags like button, h1 and label stay semantic. Styles
            become CSS with border-box sizing, so web layout matches native.
          </p>

          <h2>Server</h2>
          <p>
            StringHost consumes the same patches and writes HTML. hydrate renders
            into a staging host, checks that the text matches, then moves the
            live tree in.
          </p>

          <h2>One rule to learn</h2>
          <p>
            Components run once, so put reactive branches in JSX, not in an if in
            the function body.
          </p>
          <CodeBlock source={RULE} filename="app.tsx" />

          <p>
            The source for every layer lives in the repository. See the{' '}
            <a href={`${GITHUB}/blob/main/docs/native/architecture.md`}>
              architecture document
            </a>
            .
          </p>
        </div>
      </section>
    </SitePage>
  )
}

export function BenchmarksPage() {
  return (
    <SitePage base="../">
      <section className="support">
        <p className="support-kicker">Benchmarks</p>
        <h1 className="support-title">Three workloads, including one we lose.</h1>
        <p className="support-lede">We publish the losses too.</p>

        <div className="article">
          <div className="table benchmark-table">
            <div className="table-row table-head">
              <span>Workload</span>
              <span>Tardis TS</span>
              <span>Dioxus</span>
              <span>Result</span>
            </div>
            {BENCHMARKS.map((item) => (
              <div className="table-row" key={item.name}>
                <span className="table-key">{item.name}</span>
                <span className="number">{item.tardis}</span>
                <span className="number table-muted">{item.dioxus}</span>
                <span>
                  <span className={`result result-${item.result.toLowerCase()}`}>
                    {item.result}
                  </span>
                </span>
              </div>
            ))}
          </div>

          <h2>100k-row sheet</h2>
          <p>
            Scrolling a virtualized 100k-row grid. Tardis 60.2 fps against Dioxus
            60.3 fps. A tie within measurement noise.
          </p>

          <h2>Native startup</h2>
          <p>
            Time from launch to first frame. Tardis 451 ms against Dioxus 625 ms.
            The comparison measures startup and binary size only; the UIs and
            renderers differ.
          </p>

          <h2>10k mounted rows, web</h2>
          <p>
            Every row in the DOM at once, updated each frame. Tardis 8.3 fps
            against Dioxus 12.3 fps. 60 fps is the target. Keyed reconciliation
            and the layout work are meant to address this case.
          </p>

          <h2>Method</h2>
          <p>
            Machine: AMD Ryzen AI 7 350, 16 threads, 30 GB RAM, Linux X11/Mesa.
            Chrome 155 headless at 1000×800 for web. Xvfb for native. Three to
            five runs per case.
          </p>
          <p>
            Raw data and commands: <a href={`${GITHUB}/blob/main/docs/BENCHMARKS.md`}>docs/BENCHMARKS.md</a>{' '}
            and <a href={`${GITHUB}/blob/main/docs/SHEETS.md`}>docs/SHEETS.md</a>.
            Scripts: <a href={`${GITHUB}/tree/main/bench`}>bench/</a>.
          </p>
          <p>
            <a href={HOW_IT_WORKS}>How the renderer works →</a>
          </p>
        </div>
      </section>
    </SitePage>
  )
}

export function StatusPage() {
  return (
    <SitePage base="../">
      <section className="support">
        <p className="support-kicker">Status</p>
        <h1 className="support-title">What works, what does not, what is next.</h1>
        <p className="support-lede">
          Tardis TS is at 2.0.0-alpha.0. The full list lives in{' '}
          <a href={`${GITHUB}/blob/main/docs/AUDIT.md`}>docs/AUDIT.md</a>.
        </p>

        <div className="article">
          <div className="table status-table">
            <div className="table-row table-head">
              <span>Area</span>
              <span>Gap</span>
              <span>What it means for you</span>
            </div>
            {GAPS.map(([area, gap, effect]) => (
              <div className="table-row" key={area}>
                <span className="table-key">{area}</span>
                <span>{gap}</span>
                <span className="table-muted">{effect}</span>
              </div>
            ))}
          </div>

          <h2>Tested</h2>
          <ul>
            {TESTS.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>

          <h2>Next</h2>
          <p>
            Keyed reconciliation, layout measurement feedback, and one shared
            text controller. Tardis Code comes after those.
          </p>
        </div>
      </section>
    </SitePage>
  )
}

export function GetStartedPage() {
  return (
    <SitePage base="../">
      <section className="support">
        <p className="support-kicker">Get started</p>
        <h1 className="support-title">Your first app.</h1>
        <p className="support-lede">Create a project, run it, then build it.</p>

        <div className="article">
          {STEPS.map(([title, command]) => (
            <div className="step" key={title}>
              <h2>{title}</h2>
              <CodeBlock
                source={command}
                filename="terminal"
                language={command.startsWith('counter') ? 'text' : 'sh'}
              />
            </div>
          ))}

          <h2>Project layout</h2>
          <CodeBlock source={LAYOUT} filename="project" language="text" />

          <p>
            The scaffolder uses the same layout as the examples. The default
            template is a counter. The form template adds a page, a component and
            validation. The sheet template adds a 100k-row VirtualList.
          </p>
          <p>
            <a href={HOW_IT_WORKS}>How it works →</a>
          </p>
        </div>
      </section>
    </SitePage>
  )
}

export function FaqPage() {
  return (
    <SitePage base="../">
      <section className="support">
        <p className="support-kicker">FAQ</p>
        <h1 className="support-title">Common questions.</h1>
        <p className="support-lede">Short answers, with the limits stated.</p>

        <div className="article">
          {FAQ.map(([question, answer]) => (
            <div className="faq-item" key={question}>
              <h2>{question}</h2>
              <p>{answer}</p>
            </div>
          ))}
        </div>
      </section>
    </SitePage>
  )
}
