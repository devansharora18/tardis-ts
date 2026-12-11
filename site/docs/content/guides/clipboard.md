---
title: Clipboard
description: Copy and paste text with writeClipboard and readClipboard.
group: Guides
order: 14
---

# Clipboard

`writeClipboard(text)` and `readClipboard()` work on both targets. Web prefers
`navigator.clipboard`; native hosts can install a bridge. Both fall back to an
in-memory buffer so copy and paste still work inside the app.

```tsx
import '@devansharora18/tardis-ts/web'
import {
  readClipboard,
  render,
  TextField,
  useState,
  writeClipboard,
} from '@devansharora18/tardis-ts/scene'

function App() {
  const [text, setText] = useState("")
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <TextField
        value={text()}
        onChange={setText}
        placeholder="Copy or paste here"
        width={320}
      />
      <button onClick={() => writeClipboard(text())}>Copy</button>
      <button onClick={() => setText(readClipboard())}>Paste</button>
    </main>
  )
}

render(<App />)
```

## Host bridge

A native host can install either hook before the app runs:

```ts
const host = globalThis as unknown as Record<string, unknown>
host['__tardis_ts_clipboard_write'] = (text: string): void => {
  console.log('copy', text)
}
host['__tardis_ts_clipboard_read'] = (): string => 'value from the system'
```

The hooks are optional. Without them the in-memory buffer is the source.

## Behaviour

- `writeClipboard` stores the text in memory first, then calls the native hook,
  then `navigator.clipboard.writeText`.
- A denied permission does not throw. The memory buffer remains.
- `readClipboard` asks the native hook first, then returns the memory buffer. It
  does not read the browser clipboard directly.
- `RichTextEditor` uses the same helpers for its copy and paste commands.

## Limits

- Web reads require a user gesture or permission; the helper cannot prompt.
- Images and rich formats are not transferred, only plain text.

## See also

- [readClipboard](../reference/api/readClipboard.md)
- [writeClipboard](../reference/api/writeClipboard.md)
