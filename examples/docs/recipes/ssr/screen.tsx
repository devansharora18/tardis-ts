import { useState } from '@devansharora18/tardis-ts/scene'

export function Screen() {
  const [name] = useState('Ada')
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Server-rendered</h1>
      <p>Hello {name}</p>
    </main>
  )
}
