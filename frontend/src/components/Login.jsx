
import { useState } from 'react'
import { Layers, LockKeyhole, ArrowRight } from 'lucide-react'
import { api, saveToken, clearToken } from '../api'

export default function Login({ onLogin }) {
  const [token, setToken] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      saveToken(token.trim())
      await api.list()
      onLogin()
    } catch (err) {
      clearToken()
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="brand-icon">
          <Layers size={30} />
        </div>

        <h1>ClientFlow</h1>
        <p>From conversations to client commitments.</p>

        <form onSubmit={handleSubmit}>
          <label>Workspace access token</label>

          <div className="input-icon">
            <LockKeyhole size={18} />
            <input
              type="password"
              placeholder="Enter your access token"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              required
            />
          </div>

          {error && <div className="error">{error}</div>}

          <button
            className="primary-button"
            disabled={loading}
          >
            {loading ? 'Verifying...' : 'Access workspace'}
            <ArrowRight size={18} />
          </button>
        </form>

        <small>Secure workspace access</small>
      </section>
    </main>
  )
}
