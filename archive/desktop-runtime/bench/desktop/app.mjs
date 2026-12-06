import React from 'react'

const h = React.createElement
const rows = 1000

export default function App() {
  const [count, setCount] = React.useState(0)
  return h(
    'main',
    { style: { margin: 0, font: '14px/1.4 sans-serif', background: '#fff', color: '#1a1a19' } },
    h(
      'header',
      { style: { display: 'flex', gap: 12, padding: 16, alignItems: 'center' } },
      h('strong', { style: { fontSize: 18 } }, 'Tardis benchmark'),
      h('button', { onClick: () => setCount((value) => value + 1) }, `count ${count}`),
      h('input', { placeholder: 'type here', style: { marginLeft: 'auto' } }),
    ),
    h(
      'div',
      { style: { padding: '0 16px' } },
      Array.from({ length: rows }, (_, index) =>
        h(
          'div',
          {
            key: index,
            'data-row': index,
            style: {
              height: 24,
              lineHeight: '24px',
              padding: '0 8px',
              background: index % 2 ? '#f4f4f2' : '#ffffff',
            },
          },
          `row ${index} — the quick brown fox jumps over the lazy dog`,
        ),
      ),
    ),
  )
}
