
import { useEffect, useState } from 'react'
import {
  Layers, CheckCircle2, XCircle,
  CalendarDays, Wallet, FileText,
} from 'lucide-react'
import { api } from '../api'

export default function ClientPortal({ token }) {
  const [proposal, setProposal] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')

  useEffect(() => {
    api.getPublic(token)
      .then(setProposal)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [token])

  async function decide(decision) {
    if (!window.confirm(`Confirm your decision: ${decision}?`)) {
      return
    }

    setBusy(true)
    setError('')

    try {
      const result = await api.decide(token, decision, feedback)

      setProposal(prev => ({
        ...prev,
        status: result.status,
        client_feedback: feedback,
      }))
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="portal-page">
      <header className="portal-header">
        <div className="brand">
          <div className="brand-icon">
            <Layers size={23} />
          </div>
          <strong>ClientFlow</strong>
        </div>
        <span className="muted">Client proposal</span>
      </header>

      {loading ? (
        <div className="empty-state">Loading proposal...</div>
      ) : !proposal ? (
        <section className="panel empty-state">
          <FileText size={40} />
          <h2>Proposal unavailable</h2>
          <p>{error || 'This proposal may not be published.'}</p>
        </section>
      ) : (
        <main className="portal-content">
          <section className="portal-hero">
            <span className={`status ${proposal.status}`}>
              {proposal.status}
            </span>

            <p>Prepared for {proposal.client_name}</p>
            <h1>{proposal.title}</h1>
            <p>{proposal.client_company}</p>
          </section>

          <div className="portal-stats">
            <section className="panel">
              <Wallet size={23} />
              <p className="muted">Project investment</p>
              <h2>
                {proposal.currency}{' '}
                {Number(proposal.budget).toLocaleString()}
              </h2>
            </section>

            <section className="panel">
              <CalendarDays size={23} />
              <p className="muted">Estimated duration</p>
              <h2>{proposal.duration || 'Not specified'}</h2>
            </section>
          </div>

          <section className="panel">
            <h2>Project overview</h2>
            <p className="preserve">{proposal.description}</p>

            <h2>Scope of work</h2>
            <p className="preserve">{proposal.scope}</p>
          </section>

          <section className="panel">
            <h2>Deliverables and milestones</h2>

            {proposal.milestones.map((m, index) => (
              <div className="milestone" key={m.id}>
                <div className="milestone-number">
                  {index + 1}
                </div>

                <div className="grow">
                  <strong>{m.title}</strong>
                  <p className="muted">{m.description}</p>
                  {m.due_date && (
                    <small>Due: {m.due_date}</small>
                  )}
                </div>

                <span className={`status ${m.status}`}>
                  {m.status.replace('_', ' ')}
                </span>
              </div>
            ))}

            {!proposal.milestones.length && (
              <p className="muted">No milestones specified.</p>
            )}
          </section>

          <section className="panel">
            {proposal.status === 'published' ? (
              <>
                <h2>Review this proposal</h2>
                <p className="muted">
                  Let your service provider know your decision.
                </p>

                <label>Feedback (optional)</label>
                <textarea
                  rows={4}
                  value={feedback}
                  onChange={e => setFeedback(e.target.value)}
                  placeholder="Share your feedback..."
                />

                <div className="actions">
                  <button
                    className="secondary-button danger"
                    disabled={busy}
                    onClick={() => decide('rejected')}
                  >
                    <XCircle size={18} /> Decline
                  </button>

                  <button
                    className="approve-button"
                    disabled={busy}
                    onClick={() => decide('approved')}
                  >
                    <CheckCircle2 size={18} /> Approve proposal
                  </button>
                </div>
              </>
            ) : (
              <div className="empty-state">
                {proposal.status === 'approved'
                  ? <CheckCircle2 size={42} color="#16a34a" />
                  : <XCircle size={42} color="#dc2626" />}

                <h2>
                  {proposal.status === 'approved'
                    ? 'Proposal approved'
                    : 'Proposal declined'}
                </h2>

                <p>Your decision has been recorded.</p>
                {proposal.client_feedback && (
                  <p>{proposal.client_feedback}</p>
                )}
              </div>
            )}

            {error && <div className="error">{error}</div>}
          </section>
        </main>
      )}

      <footer className="portal-footer">
        Powered by ClientFlow · Client commitments made simple
      </footer>
    </div>
  )
}
