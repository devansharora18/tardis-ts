import { useState } from 'react'

export default function App() {
  const [users, setUsers] = useState([
    { name: 'Ada', meta: { age: 36 } },
    { name: 'Linus', meta: { age: 25 } },
    { name: 'Grace', meta: { age: 40 } },
  ])
  return (
    <main style={{ padding: 20, fontFamily: 'sans-serif' }}>
      <button onClick={() => setUsers(users.filter((user) => user.meta.age > 30))}>adults</button>
      <div>{users.map((user) => <span>{user.name}:{user.meta.age} </span>)}</div>
    </main>
  )
}
