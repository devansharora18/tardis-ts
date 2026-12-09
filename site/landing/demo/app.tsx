// Source for the native/web hero screenshots. Not a routed page.
import '@devansharora18/tardis-ts/web'
import { render, useState } from '@devansharora18/tardis-ts/scene'

function App() {
  const [count, setCount] = useState(0)
  return (
    <main
      style={{
        width: 800,
        height: 600,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          width: 560,
          padding: 32,
          gap: 16,
          backgroundColor: '#16181D',
          borderWidth: 1,
          borderColor: '#2A2D35',
          borderRadius: 10,
        }}
      >
        <p style={{ fontSize: 12, color: '#9097A3' }}>Counter</p>
        <h1 style={{ fontSize: 56, lineHeight: 62, fontWeight: 600, color: '#E8E9EC' }}>
          Count: {count}
        </h1>
        <button
          style={{
            width: 160,
            height: 40,
            backgroundColor: '#5B8CFF',
            color: '#0E0F12',
            borderRadius: 6,
            fontWeight: 600,
          }}
          onClick={() => setCount(count + 1)}
        >
          Increment
        </button>
      </div>
    </main>
  )
}

render(<App />)
