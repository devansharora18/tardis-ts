import {
  BENCHMARKS,
  COMMANDS,
  DOCS,
  DOCS_LINKS,
  EXAMPLES,
  GITHUB,
  LAYERS,
  METRICS,
  QUICKSTART,
} from '../../landing/content'
import { highlight } from '../../landing/highlight'

function SectionHead(props: { index: string; title: string; note: string }) {
  return (
    <div className="section-head">
      <span className="section-index">{props.index}</span>
      <h2 className="section-title">{props.title}</h2>
      <span className="section-note">{props.note}</span>
    </div>
  )
}

function Code() {
  const lines = highlight(QUICKSTART)
  return (
    <div className="code" aria-label="Example source">
      {lines.map((tokens, index) => (
        <div className="cl" key={index}>
          <span className="cl-num">{String(index + 1).padStart(2, ' ')}</span>
          {tokens.length === 0 ? null : tokens.map((token, tokenIndex) => (
            <span className={`tok-${token.kind}`} key={tokenIndex}>
              {token.text}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

export default function Page() {
  return (
    <main className="pg">
      <div className="wrap">
        <header className="mast">
          <a className="brand" href={DOCS}>
            <span className="brand-mark" />
            <span>tardis-ts</span>
          </a>
          <nav className="nav">
            <a className="nav-link" href={DOCS}>Docs</a>
            <a className="nav-link" href="#quickstart">Quickstart</a>
            <a className="nav-link" href="#examples">Examples</a>
            <a className="nav-link" href="#benchmarks">Benchmarks</a>
            <a className="nav-link" href={GITHUB}>GitHub</a>
          </nav>
          <span className="pill">
            <span className="pill-dot" />
            v2.0 alpha
          </span>
        </header>

        <section className="lede">
          <div>
            <div className="eyebrow">TSX-native desktop + web</div>
            <h1 className="h1">
              <span className="l">Four apps.</span>
              <span className="l">
                One TSX <em>codebase</em>.
              </span>
            </h1>
            <p className="sub">
              Word, Sheet, Paint and Todo are real apps on one retained scene
              tree. A Rust renderer draws them natively; a DOM host applies the
              same ops in the browser. No virtual DOM, no second codebase.
            </p>
            <div className="actions">
              <a className="btn btn-primary" href={DOCS}>
                Read the docs
              </a>
              <a className="btn" href={GITHUB}>
                Source on GitHub
              </a>
            </div>
          </div>
          <div className="install-card">
            <div className="install-label">Start a project</div>
            <div className="install-cmd">
              <span className="prompt">$</span>
              <span>npx @devansharora18/tardis-ts create</span>
            </div>
            <div className="install-steps">
              {COMMANDS.map(([command, note]) => (
                <div className="install-step" key={command}>
                  <span className="code-inline">{command}</span>
                  <span>{note}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="facts">
          {METRICS.map(([value, label]) => (
            <div className="fact" key={value}>
              <div className="fact-n">{value}</div>
              <div className="fact-l">{label}</div>
            </div>
          ))}
        </section>

        <section className="section" id="quickstart">
          <SectionHead index="01" title="Quickstart" note="one file, two commands" />
          <div className="quick">
            <Code />
            <div className="quick-copy">
              <p>
                <span className="code-inline">App</span> is an ordinary component. It runs once; the
                signal reads inside it bind to scene nodes, so updating{' '}
                <span className="code-inline">count</span> patches text without re-running the tree.
              </p>
              <p>
                The same file is the entry for both targets. Build it with{' '}
                <span className="code-inline">--target web</span> for a static bundle, or run it directly
                for a native window.
              </p>
              <a className="btn" href="./docs/index.html#readme">
                Install guide
              </a>
            </div>
          </div>
        </section>

        <section className="section" id="architecture">
          <SectionHead index="02" title="One tree, two backends" note="same ops" />
          <div className="layer-row">
            <span className="layer-k">Layer</span>
            <span className="layer-n">Native</span>
            <span className="layer-w">Web</span>
          </div>
          {LAYERS.map(([layer, native, web]) => (
            <div className="layer-row" key={layer}>
              <span className="layer-k">{layer}</span>
              <span className="layer-n">{native}</span>
              <span className="layer-w">{web}</span>
            </div>
          ))}
        </section>

        <section className="section" id="benchmarks">
          <SectionHead index="03" title="Measured, and published" note="Linux, CI hardware" />
          <div className="bench-row bench-head">
            <span className="bench-name">Workload</span>
            <span className="bench-val">Tardis</span>
            <span className="bench-base">Baseline</span>
            <span className="bench-base">Verdict</span>
          </div>
          {BENCHMARKS.map(([name, value, base, result]) => (
            <div className="bench-row" key={name}>
              <span className="bench-name">{name}</span>
              <span className="bench-val">{value}</span>
              <span className="bench-base">{base}</span>
              <span className={`badge badge-${result}`}>
                {result === 'loss' ? 'loss' : result}
              </span>
            </div>
          ))}
          <p className="bench-note">
            The 10k mounted-row stress case is slower than Dioxus and stays on
            the page. Workloads and hardware are recorded in{' '}
            <a href="./docs/index.html#benchmarks">the benchmarks document</a>.
          </p>
        </section>

        <section className="section" id="examples">
          <SectionHead index="04" title="Four flagship apps" note="4 live routes" />
          <div className="examples">
            {EXAMPLES.map(([name, what, slug], index) => (
              <a
                className="ex"
                key={slug}
                href={`./${slug}/`}
              >
                <span className="ex-n">{String(index + 1).padStart(2, '0')}</span>
                <span className="ex-name">{name}</span>
                <span className="ex-what">{what}</span>
                <span className="ex-arrow">→</span>
              </a>
            ))}
          </div>
          <p className="bench-note">
            Tardis Code — a VS Code-class E2E app — is next.
          </p>
        </section>

        <section className="section" id="docs">
          <SectionHead index="05" title="Documentation" note="rendered from the repository" />
          <div className="docs-list">
            {DOCS_LINKS.map(([label, slug]) => (
              <a className="doc-link" key={slug} href={`${DOCS}#${slug}`}>
                <span className="doc-name">{label}</span>
                <span>read</span>
              </a>
            ))}
          </div>
        </section>

        <section className="close">
          <div className="close-copy">
            <div className="close-label">Start</div>
            <div className="close-cmd">
              <span className="prompt">$ </span>
              npx @devansharora18/tardis-ts create
            </div>
          </div>
          <div className="close-actions">
            <a className="btn btn-primary" href={DOCS}>
              Read the docs
            </a>
            <a className="btn" href={GITHUB}>
              Star on GitHub
            </a>
          </div>
        </section>

        <footer className="foot">
          <span>MIT · v2.0.0-alpha.0 · pre-alpha, no mobile target</span>
          <div className="foot-links">
            <a href={DOCS}>Docs</a>
            <a href="./docs/index.html#benchmarks">Benchmarks</a>
            <a href={GITHUB}>GitHub</a>
          </div>
        </footer>
      </div>
    </main>
  )
}
