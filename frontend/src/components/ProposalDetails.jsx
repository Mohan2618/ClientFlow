
import { useState } from 'react'
import {
  ArrowLeft, Pencil, Send, Copy,
  ExternalLink, Plus, Trash2, CheckCircle2,
} from 'lucide-react'
import { api } from '../api'

export default function ProposalDetails({
  proposal,
  onBack,
  onEdit,
  onChanged,
  onDeleted,
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [milestoneTitle, setMilestoneTitle] = useState('')

  const completed = proposal.milestones.filter(
    m => m.status === 'completed'
  ).length

  const progress = proposal.milestones.length
    ? Math.round(completed / proposal.milestones.length * 100)
    : 0

  const shareUrl =
    `${window.location.origin}/share/${proposal.share_token}`

  async function run(action) {
    setBusy(true)
    setError('')
    setMessage('')

    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  async function refresh() {
    onChanged(await api.get(proposal.id))
  }

  function publish() {
    if (!window.confirm('Publish this proposal for your client?')) {
      return
    }

    run(async () => {
      await api.publish(proposal.id)
      await refresh()
      setMessage('Proposal published successfully.')
    })
  }

  function remove() {
    if (!window.confirm('Delete this draft permanently?')) {
      return
    }

    run(async () => {
      await api.remove(proposal.id)
      onDeleted()
    })
  }

  function addMilestone(event) {
    event.preventDefault()

    run(async () => {
      await api.addMilestone(proposal.id, {
        title: milestoneTitle.trim(),
      })

      setMilestoneTitle('')
      await refresh()
    })
  }

  function changeMilestone(id, status) {
    run(async () => {
      await api.updateMilestone(id, status)
      await refresh()
    })
  }

  function copyLink() {
    run(async () => {
      await navigator.clipboard.writeText(shareUrl)
      setMessage('Client link copied.')
    })
  }

  return (
    <div className="details-page">
      <button className="text-button" onClick={onBack}>
        <ArrowLeft size={18} /> Back to proposals
      </button>

      <section className="panel">
        <div className="section-header">
          <div>
            <span className={`status ${proposal.status}`}>
              {proposal.status}
            </span>
            <h1>{proposal.title}</h1>
            <p className="muted">
              {proposal.client_name}
              {proposal.client_company &&
                ` · ${proposal.client_company}`}
            </p>
          </div>

          <div className="actions">
            {proposal.status !== 'approved' && (
              <button
                className="secondary-button"
                onClick={onEdit}
                disabled={busy}
              >
                <Pencil size={16} /> Edit
              </button>
            )}

            {proposal.status === 'draft' && (
              <>
                <button
                  className="primary-button"
                  onClick={publish}
                  disabled={busy}
                >
                  <Send size={16} /> Publish
                </button>

                <button
                  className="icon-button danger"
                  onClick={remove}
                  disabled={busy}
                  aria-label="Delete draft"
                >
                  <Trash2 size={18} />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="detail-grid">
          <div>
            <small>Project value</small>
            <h2>
              {proposal.currency}{' '}
              {Number(proposal.budget).toLocaleString()}
            </h2>
          </div>

          <div>
            <small>Duration</small>
            <h2>{proposal.duration || 'Not specified'}</h2>
          </div>

          <div>
            <small>Created through</small>
            <h2>
              {proposal.source === 'claude'
                ? 'Claude MCP'
                : 'ClientFlow'}
            </h2>
          </div>
        </div>

        <h3>Description</h3>
        <p className="preserve">
          {proposal.description || 'No description'}
        </p>

        <h3>Scope of work</h3>
        <p className="preserve">
          {proposal.scope || 'No scope specified'}
        </p>

        {proposal.client_feedback && (
          <div className="feedback-box">
            <strong>Client feedback</strong>
            <p>{proposal.client_feedback}</p>
          </div>
        )}
      </section>

      {proposal.status !== 'draft' && (
        <section className="panel">
          <h3>Client sharing</h3>
          <p className="muted">
            Your client can access this proposal without
            creating an account.
          </p>

          <input readOnly value={shareUrl} />

          <div className="actions">
            <button
              className="secondary-button"
              onClick={copyLink}
              disabled={busy}
            >
              <Copy size={16} /> Copy link
            </button>

            <a
              className="primary-button"
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink size={16} /> Open client portal
            </a>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="section-header">
          <h3>Project milestones</h3>
          <span>{completed}/{proposal.milestones.length} completed</span>
        </div>

        <div className="progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>

        <p className="muted">{progress}% completed</p>

        {proposal.milestones.map(milestone => (
          <div className="milestone" key={milestone.id}>
            <CheckCircle2
              size={21}
              color={
                milestone.status === 'completed'
                  ? '#16a34a'
                  : '#94a3b8'
              }
            />

            <div className="grow">
              <strong>{milestone.title}</strong>
              <p className="muted">
                {milestone.description}
              </p>
              {milestone.due_date && (
                <small>Due: {milestone.due_date}</small>
              )}
            </div>

            <select
              value={milestone.status}
              disabled={busy || proposal.status !== 'approved'}
              onChange={e =>
                changeMilestone(milestone.id, e.target.value)
              }
            >
              <option value="pending">Pending</option>
              <option value="in_progress">In progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>
        ))}

        {!proposal.milestones.length && (
          <p className="muted">No milestones added yet.</p>
        )}

        {proposal.status === 'draft' && (
          <form
            className="inline-form"
            onSubmit={addMilestone}
          >
            <input
              placeholder="New milestone"
              value={milestoneTitle}
              onChange={e => setMilestoneTitle(e.target.value)}
              required
            />
            <button
              className="secondary-button"
              disabled={busy || !milestoneTitle.trim()}
            >
              <Plus size={17} /> Add
            </button>
          </form>
        )}
      </section>

      {error && <div className="error">{error}</div>}
      {message && <div className="success">{message}</div>}
    </div>
  )
}
