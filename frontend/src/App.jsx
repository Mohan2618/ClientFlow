
import { useState } from 'react'
import { getToken, clearToken } from './api'
import Login from './components/Login'
import Dashboard from './components/Dashboard'
import ClientPortal from './components/ClientPortal'
import './App.css'

export default function App() {
  const [authenticated, setAuthenticated] = useState(
    Boolean(getToken())
  )

  const shareMatch = window.location.pathname.match(
    /^\/share\/([^/]+)\/?$/
  )

  function logout() {
    clearToken()
    setAuthenticated(false)
  }

  if (shareMatch) {
    return <ClientPortal token={shareMatch[1]} />
  }

  if (!authenticated) {
    return (
      <Login onLogin={() => setAuthenticated(true)} />
    )
  }

  return <Dashboard onLogout={logout} />
}
