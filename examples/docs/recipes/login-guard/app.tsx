import '@devansharora18/tardis-ts/web'
import { createRouter, createSignal, Link, render, Router } from '@devansharora18/tardis-ts/scene'

const [signedIn, setSignedIn] = createSignal(false)
const router = createRouter({ initial: "/login" })

function Login() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Sign in</h1>
      <button onClick={() => { setSignedIn(true); router.navigate("/admin") }}>Sign in</button>
    </main>
  )
}

function Admin() {
  return (
    <main style={{ padding: 32, gap: 12 }}>
      <h1>Admin</h1>
      <button onClick={() => setSignedIn(false)}>Sign out</button>
      <Link router={router} to="/login">Login</Link>
    </main>
  )
}

function App() {
  return (
    <Router
      router={router}
      routes={{ "/login": Login, "/admin": Admin }}
      guards={{ "/admin": () => (signedIn() ? true : "/login") }}
    />
  )
}

render(<App />)
