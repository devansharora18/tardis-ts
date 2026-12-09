import '@devansharora18/tardis-ts/web'
import { createResource, render } from '@devansharora18/tardis-ts/scene'

type User = { id: number; name: string }

const USERS: User[] = [
  { id: 1, name: "Ada Lovelace" },
  { id: 2, name: "Alan Turing" },
]

function App() {
  const users = createResource<User[]>((signal) =>
    new Promise((resolve, reject) => {
      if (signal?.aborted) reject(new Error("Aborted"))
      else resolve(USERS)
    }),
  )
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Users</h1>
      <button onClick={() => users.refetch()}>Refetch</button>
      {users.loading() ? <p>Loading...</p> : null}
      {users.error() ? <p>{users.error()?.message}</p> : null}
      {(users.data() ?? []).map((user) => <p key={user.id}>{user.name}</p>)}
    </main>
  )
}

render(<App />)
