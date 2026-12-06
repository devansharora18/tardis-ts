import React from 'react'

const h = React.createElement

export default function App() {
  const [count, setCount] = React.useState(0)
  const [name, setName] = React.useState('')
  return h(
    'main',
    { style: { font: '16px/1.5 sans-serif', padding: 24, background: '#fff', minHeight: 800 } },
    h('h1', { style: { margin: '0 0 16px', fontSize: 28 } }, 'Tardis desktop'),
    h(
      'button',
      {
        onClick: () => setCount((value) => value + 1),
        style: { font: 'inherit', padding: '8px 14px', marginRight: 12 },
      },
      `count ${count}`,
    ),
    h('input', {
      value: name,
      onChange: (event) => setName(event.target.value),
      placeholder: 'type here',
      style: { font: 'inherit', padding: '8px 10px', width: 220 },
    }),
  )
}
