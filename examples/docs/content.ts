export type Block =
  | { kind: 'p'; text: string }
  | { kind: 'h2'; text: string }
  | { kind: 'code'; label: string; code: string }
  | { kind: 'note'; title: string; text: string }
  | { kind: 'list'; items: string[] }
  | { kind: 'table'; head: string[]; rows: string[][] }

export type Page = {
  id: string
  group: string
  title: string
  summary: string
  blocks: Block[]
}

export const PAGES: Page[] = [
  {
    id: 'overview',
    group: 'Start',
    title: 'Tardis documentation',
    summary: 'A Linux desktop runtime that renders HTML/CSS with Blitz, paints with Vello, and runs React without a webview.',
    blocks: [
      {
        kind: 'p',
        text: 'Tardis is a native desktop runtime. It parses real HTML, computes the cascade with Stylo, lays out flexbox and grid with Taffy, shapes text with Parley, and paints with Vello. A custom React reconciler drives the whole document through a small native bridge.',
      },
      {
        kind: 'list',
        items: [
          'No Chromium, no WebKit, no webview.',
          'One process for the Node host, native window and renderer.',
          'A React 19 reconciler instead of React DOM.',
          'Linux first: winit 0.29 + softbuffer on X11.',
        ],
      },
      {
        kind: 'note',
        title: 'Status',
        text: 'The renderer and interactive window work. IME, selection and clipboard are wired; real IME composition still needs a host pass. Images load from file://, data: and HTTP(S); accessibility is missing. The HTML/CSS claim is scoped to what the fixtures and examples exercise.',
      },
      { kind: 'h2', text: 'Try it' },
      { kind: 'code', label: 'shell', code: 'npm install\nnpm run desktop:demo\nnpm run example:dashboard\nnpm run example:editor' },
      { kind: 'h2', text: 'What is measured' },
      {
        kind: 'table',
        head: ['Test', 'Result', 'Gate'],
        rows: [
          ['1k-row scroll', '8.21 ms · 122 fps', 'pass'],
          ['Full React update', '47.03 ms', 'fail'],
          ['Peak RSS', '131.9 MB', 'fail (Node alone 51 MB)'],
        ],
      },
    ],
  },
  {
    id: 'install',
    group: 'Start',
    title: 'Getting started',
    summary: 'Build the native addon, run an example, or scaffold a new app.',
    blocks: [
      { kind: 'h2', text: 'Requirements' },
      {
        kind: 'list',
        items: [
          'Linux with X11. Wayland needs XWayland for now.',
          'Node 20 or newer.',
          'Rust 1.96+ to build the native addon.',
        ],
      },
      { kind: 'h2', text: 'Run the repository' },
      {
        kind: 'code',
        label: 'shell',
        code: 'npm install\nnpm run build:node\nnpm run desktop:demo\nnpm run example:dashboard\nnpm run example:editor',
      },
      { kind: 'h2', text: 'Scaffold an app' },
      {
        kind: 'code',
        label: 'shell',
        code: 'node packages/create-tardis-desktop/index.mjs my-app\ncd my-app\nnpm install\nnpm run dev',
      },
      {
        kind: 'note',
        title: 'Local runtime',
        text: 'The scaffold points at this checkout with a file: dependency until the runtime is published to npm. The measured scaffold → install → first screenshot path is 5.8 seconds on the development host.',
      },
      { kind: 'h2', text: 'Package it' },
      {
        kind: 'code',
        label: 'shell',
        code: 'npm run build      # dist/ + dist.tar.gz\nnpm run preview    # run dist/tardis\nnpm run appimage   # dist.AppImage, needs appimagetool',
      },
    ],
  },
  {
    id: 'architecture',
    group: 'Runtime',
    title: 'Architecture',
    summary: 'One native pipeline from HTML bytes to a presented frame.',
    blocks: [
      { kind: 'p', text: 'The renderer is a Rust crate. The Node addon exposes a document handle and a window handle; React commands mutate the same Blitz document that is laid out and painted on the winit thread.' },
      { kind: 'h2', text: 'Pipeline' },
      {
        kind: 'list',
        items: [
          'html5ever parses markup into Blitz DOM nodes.',
          'Stylo computes styles, selectors, inheritance and the cascade.',
          'Taffy resolves flexbox and grid layout.',
          'Parley shapes and lays out text with bundled Liberation fonts.',
          'Vello CPU paints a pixmap; softbuffer presents it through winit.',
        ],
      },
      {
        kind: 'code',
        label: 'rust',
        code: 'let mut doc = blitz_html::HtmlDocument::from_html(html, config);\ndoc.resolve(0.0);\nlet pixmap = paint_cpu(&mut doc, 1280, 800);\npresent(&mut surface, &pixmap)?;',
      },
      { kind: 'h2', text: 'Current boundaries' },
      {
        kind: 'list',
        items: [
          'The native window requires the main thread on macOS and Windows, so it is Linux-only today.',
          'The Vello GPU window path needs DRI3; the headless GPU image path works.',
          'Sticky positioning is patched in the paint pass because Blitz does not implement it yet.',
        ],
      },
      {
        kind: 'note',
        title: 'Why Blitz',
        text: 'Blitz already joins Stylo, Taffy and Parley. Tardis supplies the paint, window, input bridge and React host rather than rebuilding a CSS engine from scratch.',
      },
    ],
  },
  {
    id: 'react',
    group: 'Runtime',
    title: 'React bridge',
    summary: 'A custom reconciler maps React elements to native DOM commands, then polls input events back.',
    blocks: [
      { kind: 'p', text: 'React 19 runs in Node with react-reconciler. Tardis implements the host config: createElement, createText, setAttribute, appendChild, removeChild and style serialization. The native side owns the document and the event loop.' },
      { kind: 'h2', text: 'Mount an app' },
      {
        kind: 'code',
        label: 'app.tsx',
        code: 'import { useState } from "react"\nimport { mount } from "@tardis/react"\n\nexport default function App() {\n  const [count, setCount] = useState(0)\n  return <button onClick={() => setCount(count + 1)}>\n    count {count}\n  </button>\n}\n\nmount(<App />, { width: 1280, height: 800 })',
      },
      { kind: 'h2', text: 'Events' },
      {
        kind: 'p',
        text: 'Clicks and typed input cross a bounded event channel. The runner polls events on a timer and dispatches them to React handlers. Controlled inputs send their raw editor text back after every keystroke.',
      },
      {
        kind: 'note',
        title: 'Not done yet',
        text: 'IME, selection and clipboard are wired, but rich selection overlays and React selection state are still absent. The editor example uses a textarea for real typing; it is plain text, not a rich code editor.',
      },
    ],
  },
  {
    id: 'performance',
    group: 'Runtime',
    title: 'Performance',
    summary: 'The 1k-row workload, startup, memory and honest losses.',
    blocks: [
      { kind: 'p', text: 'The internal benchmark renders 1,000 text rows with React and scrolls them. The desktop benchmark runs the same app on Tardis, Tauri and Electron, captures a PNG and samples the whole process tree.' },
      { kind: 'h2', text: 'Render loop' },
      {
        kind: 'table',
        head: ['Metric', 'Result', 'Verdict'],
        rows: [
          ['1k scroll', '8.21 ms · 122 fps', 'pass'],
          ['Full React update', '47.03 ms', 'fail'],
          ['Peak RSS', '131.9 MB', 'fail'],
        ],
      },
      { kind: 'h2', text: 'Desktop comparison' },
      {
        kind: 'table',
        head: ['Host', 'Capture', 'Peak PSS', 'Artifact'],
        rows: [
          ['Tardis (packaged)', '369 ms', '89 MB', '10.9 MB'],
          ['Tardis AppImage', '460 ms', '90 MB', '10.9 MB'],
          ['Tardis compiled', '329 ms*', '37 MB', '23 MB'],
          ['Dioxus Native 0.8 alpha', '356 ms*', '40 MB', '23 MB'],
          ['Tauri 2.13', '516 ms', '213 MB', '11.1 MB'],
          ['Electron 45', '450 ms', '225 MB', '275 MB'],
        ],
      },
      {
        kind: 'note',
        title: 'Read the caveats',
        text: 'Xvfb, CPU rendering, warm caches and a deliberately small app. *Dioxus uses an external X11 capture and prints READY at 48 ms. Tardis is the least compatible host. These numbers are not a general web-platform win.',
      },
      {
        kind: 'note',
        title: 'Compiled TSX prototype',
        text: 'A TSX subset now compiles to a native binary with no Node: 42.1 MB RSS on the 1k page, 4.78 ms typing, 29.6 ms ready, 23 MB binary. It is a subset, not full React.',
      },
      { kind: 'h2', text: 'What is slow' },
      {
        kind: 'list',
        items: [
          'A full React update rebuilds 1,000 native rows; it misses 60 fps.',
          'Node alone uses 51 MB, so the original 60 MB RSS gate is unreachable with this host. Dioxus Native on the same renderer is 48 MB / 4.2 ms typing, so the host is the remaining cost.',
          'AppImage mounting adds about 83 ms over the unpacked dist.',
        ],
      },
    ],
  },
  {
    id: 'packaging',
    group: 'Guides',
    title: 'Packaging',
    summary: 'A tarball, an AppImage and a Fedora RPM that run on the system Node, with no bundled browser.',
    blocks: [
      { kind: 'p', text: 'tardis-pack builds the app with Vite, copies the runtime and native addon next to it, and writes a shell launcher. The result runs with Node 20+ and does not need the source tree.' },
      { kind: 'h2', text: 'Build' },
      {
        kind: 'code',
        label: 'shell',
        code: 'tardis-pack app.tsx --out dist\n./dist/tardis\n\ntardis-pack app.tsx --out dist --appimage --name my-app\n./my-app.AppImage\n\ntardis-pack app.tsx --out dist --rpm --name my-app\nsudo rpm -i my-app-0.0.0-1.x86_64.rpm',
      },
      { kind: 'h2', text: 'What is inside' },
      {
        kind: 'list',
        items: [
          'app/app.mjs — the Vite bundle of the React app.',
          'bin/tardis.mjs + packages/react — the runner and reconciler.',
          'node/tardis.node — the 24 MB native addon.',
          'node_modules/react, react-reconciler, scheduler.',
        ],
      },
      {
        kind: 'note',
        title: 'Dependencies',
        text: 'The 10.9 MB tarball/AppImage and 8.3 MB RPM exclude Node and OpenSSL 3. Tauri excludes WebKitGTK in the same way. Electron bundles Chromium and is about 25× larger.',
      },
      { kind: 'h2', text: 'Limits' },
      {
        kind: 'list',
        items: [
          'The Fedora RPM is 8.3 MB and installs to /opt; no .deb yet.',
          'The AppImage needs FUSE, or --appimage-extract-and-run. Nothing is signed.',
          'The scaffold is local until create-tardis-desktop is published.',
        ],
      },
    ],
  },
  {
    id: 'compatibility',
    group: 'Guides',
    title: 'Compatibility',
    summary: 'What the HTML/CSS claim actually covers today.',
    blocks: [
      { kind: 'p', text: 'The renderer targets real CSS, not a Tailwind-like subset. The fixture suite checks eight pages against Chrome at 0.5 px. That is evidence for those pages, not the whole web platform.' },
      { kind: 'h2', text: 'Support' },
      {
        kind: 'table',
        head: ['Area', 'State', 'Notes'],
        rows: [
          ['HTML parsing', 'supported', 'html5ever'],
          ['Flexbox / grid', 'supported', 'Taffy 0.16'],
          ['Transforms / fixed', 'supported', 'fixture-checked'],
          ['Sticky', 'partial', 'patched in paint'],
          ['Forms / input', 'partial', 'placeholder paint; IME/selection wired'],
          ['Images', 'supported', 'file://, data:, HTTP(S)'],
          ['Canvas / video', 'missing', 'not wired'],
          ['Accessibility', 'missing', 'AccessKit not wired'],
        ],
      },
      { kind: 'h2', text: 'Known gaps' },
      {
        kind: 'list',
        items: [
          'Real IME composition still needs a host pass; rich selection overlays are absent.',
          'No system font fallback: Liberation Sans and Mono are bundled.',
          'No macOS or Windows window yet.',
        ],
      },
      {
        kind: 'note',
        title: 'Scope the claim',
        text: 'Say "renders the HTML/CSS in these fixtures and examples", not "renders the web". The latter would be false today.',
      },
    ],
  },
  {
    id: 'roadmap',
    group: 'Guides',
    title: 'Roadmap',
    summary: 'What comes after the shell, the benchmark and the first examples.',
    blocks: [
      { kind: 'h2', text: 'Next' },
      {
        kind: 'list',
        items: [
          'Verify real IME composition and measure editor-specific typing latency.',
          'Measure editor-specific typing latency and verify IME composition on a real input method.',
          'Build the landing page and this docs site as Tardis apps.',
          'A .deb package, true cold boot and installer-to-installer sizes.',
          'Accessibility and a published CSS support table.',
        ],
      },
      { kind: 'h2', text: 'Later' },
      {
        kind: 'list',
        items: [
          'macOS and Windows main-thread window redesign.',
          'Vello GPU presentation on a DRI3 host.',
          'A QuickJS host for sandboxed mode.',
          'A broader examples set: file manager, terminal, chat, media.',
        ],
      },
      {
        kind: 'note',
        title: 'Stop rule',
        text: 'If the 1k-row list misses 60 fps or RSS stays above 60 MB, the HTML/CSS claim comes out of the v1 pitch. The current RSS gate is already unreachable with Node, so this is an open product decision.',
      },
    ],
  },
]
