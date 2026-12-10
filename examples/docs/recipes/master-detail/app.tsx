import '@devansharora18/tardis-ts/web'
import { createRouter, Link, render, Router } from '@devansharora18/tardis-ts/scene'

const PEOPLE = [
  { id: "1", name: "Ada Lovelace", role: "Mathematician" },
  { id: "2", name: "Alan Turing", role: "Computer scientist" },
  { id: "3", name: "Grace Hopper", role: "Rear admiral" },
]

const router = createRouter({ initial: "/people" })

function List() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>People</h1>
      {PEOPLE.map((person) => (
        <Link key={person.id} router={router} to={`/people/${person.id}`}>{person.name}</Link>
      ))}
    </main>
  )
}

function Detail(params: { id: string }) {
  const person = PEOPLE.find((item) => item.id === params.id)
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <Link router={router} to="/people">Back</Link>
      <h1>{person?.name ?? "Unknown"}</h1>
      <p>{person?.role ?? ""}</p>
    </main>
  )
}

function App() {
  return (
    <Router
      router={router}
      routes={{ "/people": List, "/people/:id": (params) => <Detail id={params.id!} /> }}
    />
  )
}

render(<App />)
