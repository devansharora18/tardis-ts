import '@devansharora18/tardis-ts/web'
import { jsx, render, type SceneNode } from '@devansharora18/tardis-ts/scene'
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
} from './content'
import { highlight } from './highlight'

// A 1:1 port of site/landing-next (the Next.js reference). Both pages share
// site/landing/content.ts, site/landing/highlight.ts and the stylesheet that
// build-site.mjs copies out of the Next app. scripts/e2e/parity.mjs compares
// the two renders pixel by pixel; keep them in step.

function SectionHead(props: { index: string; title: string; note: string }): SceneNode {
  return jsx(
    'div',
    { className: 'section-head' },
    jsx('span', { className: 'section-index' }, props.index),
    jsx('h2', { className: 'section-title' }, props.title),
    jsx('span', { className: 'section-note' }, props.note)
  )
}

function Code(): SceneNode {
  return jsx(
    'div',
    { className: 'code', 'aria-label': 'Example source' },
    ...highlight(QUICKSTART).map((tokens, index) =>
      jsx(
        'div',
        { className: 'cl', key: index },
        jsx('span', { className: 'cl-num' }, String(index + 1).padStart(2, ' ')),
        ...tokens.map((token, tokenIndex) =>
          jsx(
            'span',
            { className: `tok-${token.kind}`, key: tokenIndex },
            token.text
          )
        )
      )
    )
  )
}

function Page(): SceneNode {
  return jsx(
    'main',
    { className: 'pg' },
    jsx(
      'div',
      { className: 'wrap' },
      jsx(
        'header',
        { className: 'mast' },
        jsx(
          'a',
          { className: 'brand', href: DOCS },
          jsx('span', { className: 'brand-mark' }),
          jsx('span', {}, 'tardis-ts')
        ),
        jsx(
          'nav',
          { className: 'nav' },
          jsx('a', { className: 'nav-link', href: DOCS }, 'Docs'),
          jsx('a', { className: 'nav-link', href: '#quickstart' }, 'Quickstart'),
          jsx('a', { className: 'nav-link', href: '#examples' }, 'Examples'),
          jsx('a', { className: 'nav-link', href: '#benchmarks' }, 'Benchmarks'),
          jsx('a', { className: 'nav-link', href: GITHUB }, 'GitHub')
        ),
        jsx(
          'span',
          { className: 'pill' },
          jsx('span', { className: 'pill-dot' }),
          'v2.0 alpha'
        )
      ),
      jsx(
        'section',
        { className: 'lede' },
        jsx(
          'div',
          {},
          jsx('div', { className: 'eyebrow' }, 'TSX-native desktop + web'),
          jsx(
            'h1',
            { className: 'h1' },
            jsx('span', { className: 'l' }, 'Four apps.'),
            jsx('span', { className: 'l' }, 'One TSX ', jsx('em', {}, 'codebase'), '.')
          ),
          jsx(
            'p',
            { className: 'sub' },
            'Word, Sheet, Paint and Todo are real apps on one retained scene tree. A Rust renderer draws them natively; a DOM host applies the same ops in the browser. No virtual DOM, no second codebase.'
          ),
          jsx(
            'div',
            { className: 'actions' },
            jsx('a', { className: 'btn btn-primary', href: DOCS }, 'Read the docs'),
            jsx('a', { className: 'btn', href: GITHUB }, 'Source on GitHub')
          )
        ),
        jsx(
          'div',
          { className: 'install-card' },
          jsx('div', { className: 'install-label' }, 'Start a project'),
          jsx(
            'div',
            { className: 'install-cmd' },
            jsx('span', { className: 'prompt' }, '$'),
            jsx('span', {}, 'npx @devansharora18/tardis-ts create')
          ),
          jsx(
            'div',
            { className: 'install-steps' },
            ...COMMANDS.map(([command, note]) =>
              jsx(
                'div',
                { className: 'install-step', key: command },
                jsx('span', { className: 'code-inline' }, command),
                jsx('span', {}, note)
              )
            )
          )
        )
      ),
      jsx(
        'section',
        { className: 'facts' },
        ...METRICS.map(([value, label]) =>
          jsx(
            'div',
            { className: 'fact', key: value },
            jsx('div', { className: 'fact-n' }, value),
            jsx('div', { className: 'fact-l' }, label)
          )
        )
      ),
      jsx(
        'section',
        { className: 'section', id: 'quickstart' },
        jsx(SectionHead, { index: '01', title: 'Quickstart', note: 'one file, two commands' }),
        jsx(
          'div',
          { className: 'quick' },
          jsx(Code, {}),
          jsx(
            'div',
            { className: 'quick-copy' },
            jsx(
              'p',
              {},
              jsx('span', { className: 'code-inline' }, 'App'),
              ' is an ordinary component. It runs once; the signal reads inside it bind to scene nodes, so updating ',
              jsx('span', { className: 'code-inline' }, 'count'),
              ' patches text without re-running the tree.'
            ),
            jsx(
              'p',
              {},
              'The same file is the entry for both targets. Build it with ',
              jsx('span', { className: 'code-inline' }, '--target web'),
              ' for a static bundle, or run it directly for a native window.'
            ),
            jsx('a', { className: 'btn', href: `${DOCS}#readme` }, 'Install guide')
          )
        )
      ),
      jsx(
        'section',
        { className: 'section', id: 'architecture' },
        jsx(SectionHead, { index: '02', title: 'One tree, two backends', note: 'same ops' }),
        jsx(
          'div',
          { className: 'layer-row' },
          jsx('span', { className: 'layer-k' }, 'Layer'),
          jsx('span', { className: 'layer-n' }, 'Native'),
          jsx('span', { className: 'layer-w' }, 'Web')
        ),
        ...LAYERS.map(([layer, native, web]) =>
          jsx(
            'div',
            { className: 'layer-row', key: layer },
            jsx('span', { className: 'layer-k' }, layer),
            jsx('span', { className: 'layer-n' }, native),
            jsx('span', { className: 'layer-w' }, web)
          )
        )
      ),
      jsx(
        'section',
        { className: 'section', id: 'benchmarks' },
        jsx(SectionHead, { index: '03', title: 'Measured, and published', note: 'Linux, CI hardware' }),
        jsx(
          'div',
          { className: 'bench-row bench-head' },
          jsx('span', { className: 'bench-name' }, 'Workload'),
          jsx('span', { className: 'bench-val' }, 'Tardis'),
          jsx('span', { className: 'bench-base' }, 'Baseline'),
          jsx('span', { className: 'bench-base' }, 'Verdict')
        ),
        ...BENCHMARKS.map(([name, value, base, result]) =>
          jsx(
            'div',
            { className: 'bench-row', key: name },
            jsx('span', { className: 'bench-name' }, name),
            jsx('span', { className: 'bench-val' }, value),
            jsx('span', { className: 'bench-base' }, base),
            jsx('span', { className: `badge badge-${result}` }, result)
          )
        ),
        jsx(
          'p',
          { className: 'bench-note' },
          'The 10k mounted-row stress case is slower than Dioxus and stays on the page. Workloads and hardware are recorded in ',
          jsx('a', { href: `${DOCS}#benchmarks` }, 'the benchmarks document')
        )
      ),
      jsx(
        'section',
        { className: 'section', id: 'examples' },
        jsx(SectionHead, { index: '04', title: 'Four flagship apps', note: '4 live routes' }),
        jsx(
          'div',
          { className: 'examples' },
          ...EXAMPLES.map(([name, what, slug], index) =>
            jsx(
              'a',
              { className: 'ex', key: slug, href: `./${slug}/` },
              jsx('span', { className: 'ex-n' }, String(index + 1).padStart(2, '0')),
              jsx('span', { className: 'ex-name' }, name),
              jsx('span', { className: 'ex-what' }, what),
              jsx('span', { className: 'ex-arrow' }, '→')
            )
          )
        ),
        jsx(
          'p',
          { className: 'bench-note' },
          'Tardis Code — a VS Code-class E2E app — is next.'
        )
      ),
      jsx(
        'section',
        { className: 'section', id: 'docs' },
        jsx(SectionHead, { index: '05', title: 'Documentation', note: 'rendered from the repository' }),
        jsx(
          'div',
          { className: 'docs-list' },
          ...DOCS_LINKS.map(([label, slug]) =>
            jsx(
              'a',
              { className: 'doc-link', key: slug, href: `${DOCS}#${slug}` },
              jsx('span', { className: 'doc-name' }, label),
              jsx('span', {}, 'read')
            )
          )
        )
      ),
      jsx(
        'section',
        { className: 'close' },
        jsx(
          'div',
          { className: 'close-copy' },
          jsx('div', { className: 'close-label' }, 'Start'),
          jsx(
            'div',
            { className: 'close-cmd' },
            jsx('span', { className: 'prompt' }, '$ '),
            'npx @devansharora18/tardis-ts create'
          )
        ),
        jsx(
          'div',
          { className: 'close-actions' },
          jsx('a', { className: 'btn btn-primary', href: DOCS }, 'Read the docs'),
          jsx('a', { className: 'btn', href: GITHUB }, 'Star on GitHub')
        )
      ),
      jsx(
        'footer',
        { className: 'foot' },
        jsx('span', {}, 'MIT · v2.0.0-alpha.0 · pre-alpha, no mobile target'),
        jsx(
          'div',
          { className: 'foot-links' },
          jsx('a', { href: DOCS }, 'Docs'),
          jsx('a', { href: `${DOCS}#benchmarks` }, 'Benchmarks'),
          jsx('a', { href: GITHUB }, 'GitHub')
        )
      )
    )
  )
}

render(() => jsx(Page))
