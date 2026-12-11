
import { useEffect, useState } from 'react'
import {
  Layers, LayoutDashboard, FileText,
  Sparkles, LogOut, Plus, Search,
  RefreshCw, Wallet, Clock, ArrowUpRight,
} from 'lucide-react'
import { api } from '../api'
import ProposalForm from './ProposalForm'
import ProposalDetails from './ProposalDetails'

export default function Dashboard({ onLogout }) {
  const [proposals, setProposals] = useState([])
  const [selected, setSelected] = useState(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [claudeOnly, setClaudeOnly] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  async function load() {
    setLoading(true)
    setError('')

    try {
      setProposals(await api.list())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function openProposal(id) {
    setError('')

    try {
      setSelected(await api.get(id))
    } catch (err) {
      setError(err.message)
    }
  }

  function showAll(onlyClaude = false) {
    setSelected(null)
    setClaudeOnly(onlyClaude)
    setFilter('all')
    setSearch('')
  }

  function newProposal() {
    setEditing(null)
    setFormOpen(true)
  }

  function editProposal() {
    setEditing(selected)
    setFormOpen(true)
  }

  async function saved(proposal) {
    setFormOpen(false)
    setEditing(null)
    setSelected(proposal)
    await load()
  }

  async function changed(proposal) {
    setSelected(proposal)
    await load()
  }

  const approved = proposals.filter(
    p => p.status === 'approved'
  )

  const approvedValues = approved.reduce((totals, p) => {
    totals[p.currency] =
      (totals[p.currency] || 0) + Number(p.budget)
    return totals
  }, {})

  const approvedValue = Object.entries(approvedValues)
    .map(([currency, amount]) =>
      `${currency} ${amount.toLocaleString()}`
    )
    .join(' · ') || '0'

  const claudeCount = proposals.filter(
    p => p.source === 'claude'
  ).length

  const pendingCount = proposals.filter(
    p => p.status === 'published'
  ).length

  const filtered = proposals.filter(p => {
    const matchesSearch = [
      p.title,
      p.client_name,
      p.client_company,
    ].some(value =>
      (value || '').toLowerCase().includes(search.toLowerCase())
    )

    return matchesSearch
      && (filter === 'all' || p.status === filter)
      && (!claudeOnly || p.source === 'claude')
  })

  const stats = [
    {
      label: 'Total proposals',
      value: proposals.length,
      icon: FileText,
    },
    {
      label: 'Approved value',
      value: approvedValue,
      icon: Wallet,
    },
    {
      label: 'Awaiting approval',
      value: pendingCount,
      icon: Clock,
    },
    {
      label: 'Created via Claude',
      value: claudeCount,
      icon: Sparkles,
    },
  ]

  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">
            <Layers size={23} />
          </div>
          <strong>ClientFlow</strong>
        </div>

        <small className="nav-label">WORKSPACE</small>

        <nav>
          <button
            className={!claudeOnly ? 'nav-active' : ''}
            onClick={() => showAll()}
          >
            <LayoutDashboard size={19} /> Overview
          </button>

          <button onClick={() => showAll()}>
            <FileText size={19} /> Proposals
          </button>

          <button
            className={claudeOnly ? 'nav-active' : ''}
            onClick={() => showAll(true)}
          >
            <Sparkles size={19} /> Claude proposals
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="integration-note">
            <Sparkles size={20} />
            <strong>Claude-ready workspace</strong>
            <small>
              Create proposals in Claude. Manage them here.
            </small>
          </div>

          <button className="logout-button" onClick={onLogout}>
            <LogOut size={18} /> Sign out
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <span>ClientFlow / Workspace</span>
          <span className="connection">
            <span className="connection-dot" />
            {error ? 'Check connection' : 'Workspace'}
          </span>
        </header>

        {error && <div className="error">{error}</div>}

        {selected ? (
          <ProposalDetails
            proposal={selected}
            onBack={() => {
              setSelected(null)
              load()
            }}
            onEdit={editProposal}
            onChanged={changed}
            onDeleted={() => {
              setSelected(null)
              load()
            }}
          />
        ) : (
          <>
            <div className="section-header welcome">
              <div>
                <h1>
                  {claudeOnly
                    ? 'Claude proposals'
                    : 'Workspace overview'}
                </h1>
                <p className="muted">
                  Turn client conversations into real commitments.
                </p>
              </div>

              <button
                className="primary-button"
                onClick={newProposal}
              >
                <Plus size={19} /> New proposal
              </button>
            </div>

            <div className="stats-grid">
              {stats.map(stat => (
                <div className="stat-card" key={stat.label}>
                  <div className="section-header">
                    <span className="muted">{stat.label}</span>
                    <stat.icon size={21} />
                  </div>
                  <h2>{stat.value}</h2>
                </div>
              ))}
            </div>

            <section className="panel">
              <div className="section-header">
                <h2>Proposals</h2>
                <button
                  className="secondary-button"
                  onClick={load}
                  disabled={loading}
                >
                  <RefreshCw
                    size={16}
                    className={loading ? 'spin' : ''}
                  />
                  Refresh
                </button>
              </div>

              <div className="toolbar">
                <div className="input-icon grow">
                  <Search size={18} />
                  <input
                    placeholder="Search proposals..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                  />
                </div>

                <select
                  value={filter}
                  onChange={e => setFilter(e.target.value)}
                >
                  <option value="all">All statuses</option>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              {loading ? (
                <div className="empty-state">
                  Loading proposals...
                </div>
              ) : filtered.length === 0 ? (
                <div className="empty-state">
                  <FileText size={36} />
                  <h3>No proposals found</h3>
                  <p>Create one manually or through Claude.</p>
                </div>
              ) : (
                <div className="table-wrapper">
                  <table>
                    <thead>
                      <tr>
                        <th>Proposal</th>
                        <th>Value</th>
                        <th>Status</th>
                        <th>Source</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filtered.map(p => (
                        <tr key={p.id}>
                          <td>
                            <strong>{p.title}</strong>
                            <small>
                              {p.client_company || p.client_name}
                            </small>
                          </td>

                          <td>
                            {p.currency}{' '}
                            {Number(p.budget).toLocaleString()}
                          </td>

                          <td>
                            <span className={`status ${p.status}`}>
                              {p.status}
                            </span>
                          </td>

                          <td>
                            {p.source === 'claude' ? (
                              <span className="claude-label">
                                <Sparkles size={14} /> Claude
                              </span>
                            ) : 'Manual'}
                          </td>

                          <td>
                            <button
                              className="text-button"
                              onClick={() => openProposal(p.id)}
                            >
                              View <ArrowUpRight size={16} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      {formOpen && (
        <ProposalForm
          proposal={editing}
          onClose={() => setFormOpen(false)}
          onSaved={saved}
        />
      )}
    </div>
  )
}
