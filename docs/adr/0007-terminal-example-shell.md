# 0007 — Terminal material for the starter examples

Status: accepted, 2026-12-07.

## Context

The starter and todo examples used the shared office shell: a light Fluent-like
chrome designed for spreadsheet/word/slides demos. For a developer-tool starter
it read as a dated desktop suite: tiny toolbar labels, weak hierarchy, cards on
an empty gray canvas.

## Decision

- Add `examples/shared/terminal.tsx`: a green-black ground, three lightness
  steps, Liberation Mono everywhere, square panels, 1px phosphor rules and one
  phosphor accent. No radius, no shadows, no gradients, no second hue.
- Use it for `examples/native-counter` and `examples/react-todo`; the office apps
  keep their existing shell because their content is document-shaped.
- Keep the layout 800×600 so the native screenshot and the default window match.
- Fix compiled `children` arrays to stay static. A dynamic wrapper around
  `props.children` produced a zero-sized fragment and made nested buttons dead
  to hit testing.

## Consequences

- The starter reads as a developer tool rather than an office clone.
- The material is deliberately narrow: it fits counters, queues, logs and
  telemetry; it is not a default for forms or spreadsheets.
- The office shell remains for document apps; the product has two example
  materials, not a global redesign.
