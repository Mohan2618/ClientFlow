
import { useState } from 'react'
import { X, Save } from 'lucide-react'
import { api } from '../api'

export default function ProposalForm({
  proposal,
  onClose,
  onSaved,
}) {
  const [form, setForm] = useState({
    client_name: proposal?.client_name || '',
    client_email: proposal?.client_email || '',
    client_company: proposal?.client_company || '',
    title: proposal?.title || '',
    description: proposal?.description || '',
    scope: proposal?.scope || '',
    budget: proposal?.budget || '',
    currency: proposal?.currency || 'USD',
    duration: proposal?.duration || '',
  })

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function change(event) {
    const { name, value } = event.target
    setForm(prev => ({ ...prev, [name]: value }))
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    try {
      const details = {
        title: form.title,
        description: form.description,
        scope: form.scope,
        budget: Number(form.budget),
        currency: form.currency,
        duration: form.duration,
      }

      const result = proposal
        ? await api.update(proposal.id, details)
        : await api.create({
            ...details,
            client_name: form.client_name,
            client_email: form.client_email || null,
            client_company: form.client_company || null,
          })

      onSaved(result)
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="modal-overlay">
      <section className="modal">
        <div className="section-header">
          <h2>
            {proposal ? 'Edit proposal' : 'New proposal'}
          </h2>
          <button className="icon-button" onClick={onClose}>
            <X />
          </button>
        </div>

        <form onSubmit={submit}>
          {!proposal && (
            <>
              <label>Client name</label>
              <input
                name="client_name"
                value={form.client_name}
                onChange={change}
                required
              />

              <div className="form-grid">
                <div>
                  <label>Company</label>
                  <input
                    name="client_company"
                    value={form.client_company}
                    onChange={change}
                  />
                </div>

                <div>
                  <label>Email</label>
                  <input
                    type="email"
                    name="client_email"
                    value={form.client_email}
                    onChange={change}
                  />
                </div>
              </div>
            </>
          )}

          <label>Proposal title</label>
          <input
            name="title"
            value={form.title}
            onChange={change}
            required
          />

          <label>Description</label>
          <textarea
            name="description"
            value={form.description}
            onChange={change}
            rows={3}
          />

          <label>Scope of work</label>
          <textarea
            name="scope"
            value={form.scope}
            onChange={change}
            rows={5}
          />

          <div className="form-grid">
            <div>
              <label>Budget</label>
              <input
                type="number"
                name="budget"
                min="0"
                step="0.01"
                value={form.budget}
                onChange={change}
                required
              />
            </div>

            <div>
              <label>Currency</label>
              <select
                name="currency"
                value={form.currency}
                onChange={change}
              >
                <option value="USD">USD</option>
                <option value="INR">INR</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>

          <label>Project duration</label>
          <input
            name="duration"
            value={form.duration}
            onChange={change}
            placeholder="e.g. 4 weeks"
          />

          {error && <div className="error">{error}</div>}

          <div className="actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
            >
              Cancel
            </button>

            <button
              className="primary-button"
              disabled={saving}
            >
              <Save size={17} />
              {saving ? 'Saving...' : 'Save proposal'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
