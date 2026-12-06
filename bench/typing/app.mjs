import React from 'react'
import { useState } from 'react'

const h = React.createElement

export default function Typing() {
  const [text, setText] = useState('')
  return h(
    'main',
    { style: { background: '#ffffff', color: '#1a1a19', minHeight: 800, padding: 20, font: '16px/1.5 sans-serif' } },
    h('h1', { style: { margin: '0 0 10px', fontSize: 20 } }, 'Typing latency'),
    h('textarea', {
      value: text,
      onChange: (event) => setText(event.target.value),
      style: {
        width: 640,
        height: 100,
        padding: 8,
        border: '1px solid #999999',
        background: '#ffffff',
        color: '#1a1a19',
        font: '16px/24px "Liberation Mono", monospace',
        resize: 'none',
      },
    }),
    h(
      'div',
      { style: { marginTop: 12, width: 240, height: 24, fontSize: 16, lineHeight: '24px', color: '#0f766e' } },
      `keys ${text.length}`,
    ),
  )
}
