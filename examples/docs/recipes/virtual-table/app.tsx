import '@devansharora18/tardis-ts/web'
import { render, VirtualList } from '@devansharora18/tardis-ts/scene'

const ROWS = Array.from({ length: 100_000 }, (_, index) => index + 1)

function App() {
  return (
    <main style={{ padding: 24, gap: 8 }}>
      <h1>100,000 rows</h1>
      <VirtualList
        items={ROWS}
        rowHeight={30}
        height={540}
        overscan={6}
        renderRow={(row) => (
          <div style={{ height: 30, flexDirection: "row", alignItems: "center", gap: 16, paddingLeft: 8, backgroundColor: row % 2 === 0 ? "#f4f4f0" : "#ffffff" }}>
            <span style={{ width: 72, color: "#5b616e" }}>{row}</span>
            <span>Row {row}</span>
          </div>
        )}
      />
    </main>
  )
}

render(<App />)
