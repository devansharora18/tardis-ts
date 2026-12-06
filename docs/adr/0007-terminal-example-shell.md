# 0007 — Monochrome shell for the starter examples

Status: accepted, 2026-12-07.

## Context

The starter and todo examples used the shared office shell: a light Fluent-like
chrome designed for spreadsheet/word/slides demos. For a developer-tool starter
it read as a dated desktop suite: tiny toolbar labels, weak hierarchy, cards on
an empty gray canvas.

## Decision

- Add `examples/shared/terminal.tsx`: a black ground, three gray steps, system
  sans body with mono labels, 8px panels, 1px `#262626` rules and one white
  accent. No shadows, no gradients, no hue.
- Use it for `examples/native-counter` and `examples/react-todo`; the office apps
  keep their existing shell because their content is document-shaped.
- Keep the layout 800×600 so the native screenshot and the default window match.
- Fix compiled `children` arrays to stay static. A dynamic wrapper around
  `props.children` produced a zero-sized fragment and made nested buttons dead
  to hit testing.
- Let native hit testing pass through the 0×0 layout rect that taffy gives a
  dynamic fragment. Without this, every clickable node inside `{items.map()}`
  was unreachable even though it was laid out and painted.

## Consequences

- The starter reads as a developer tool rather than an office clone.
- The material is deliberately narrow: it fits counters, queues, logs and
  telemetry; it is not a default for forms or spreadsheets.
- The office shell remains for document apps; the product has two example
  materials, not a global redesign.
