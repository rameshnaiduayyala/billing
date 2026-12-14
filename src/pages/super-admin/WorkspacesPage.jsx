import React, { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import SearchToolbar from '../../components/ui/SearchToolbar'
import Icon from '../../components/Icon'
import WorkspaceFormModal from './WorkspaceFormModal'
import { deleteWorkspaceAsSuperAdmin } from '../../saasStore'

export default function WorkspacesPage() {
  const { workspaces, setWorkspaces, plans, loading, refresh, setNotice, createTrigger, onOpenWorkspace } = useOutletContext()
  const [search, setSearch] = useState('')
  const [modalTarget, setModalTarget] = useState(undefined) // undefined = closed, null = new, obj = edit

  useEffect(() => {
    if (createTrigger > 0) setModalTarget(null)
  }, [createTrigger])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return workspaces
    return workspaces.filter(
      (ws) =>
        ws.name.toLowerCase().includes(q) ||
        ws.adminName.toLowerCase().includes(q) ||
        ws.adminEmail.toLowerCase().includes(q)
    )
  }, [workspaces, search])

  const handleDelete = async (ws) => {
    if (!window.confirm(`Delete workspace "${ws.name}" and all its invoices? This cannot be undone.`)) return
    const res = await deleteWorkspaceAsSuperAdmin(ws.id)
    if (res.error) {
      window.alert(res.error)
      return
    }
    setWorkspaces(res.workspaces)
  }

  return (
    <>
      <section className="editor-card saas-table-card">
        <SearchToolbar
          value={search}
          onChange={setSearch}
          placeholder="Search by workspace, contact name, or email..."
          rightSlot={<span className="saas-count">{filtered.length} workspace{filtered.length === 1 ? '' : 's'}</span>}
        />
        <div className="saas-table-wrap">
          <table className="saas-table">
            <thead>
              <tr>
                <th>Workspace</th>
                <th>Contact</th>
                <th>Plan</th>
                <th>Status</th>
                <th className="num">Invoice Quota</th>
                <th>Created</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" className="saas-empty">Loading workspaces from Supabase…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan="7" className="saas-empty">No workspaces found.</td></tr>
              ) : (
                filtered.map((ws) => (
                  <tr key={ws.id}>
                    <td>
                      <div className="ws-cell">
                        <strong>{ws.name}</strong>
                        <small>{ws.id}</small>
                      </div>
                    </td>
                    <td>
                      <div className="ws-cell">
                        <strong>{ws.adminName}</strong>
                        <small>{ws.adminEmail}</small>
                      </div>
                    </td>
                    <td><span className="role-pill">{(ws.plan || 'free').toUpperCase()}</span></td>
                    <td>
                      <span className={`status-pill ${ws.status === 'active' ? 'active' : 'suspended'}`}>{ws.status}</span>
                    </td>
                    <td className="num">
                      <div className="quota-cell">
                        <strong>
                          {ws.invoiceCount} / {ws.invoiceLimit === null || ws.invoiceLimit === undefined ? '∞' : ws.invoiceLimit}
                        </strong>
                        {ws.invoiceLimit > 0 && (
                          <div className="quota-bar">
                            <i style={{ width: `${Math.min(100, Math.round((ws.invoiceCount / ws.invoiceLimit) * 100))}%` }} />
                          </div>
                        )}
                      </div>
                    </td>
                    <td>{new Date(ws.createdAt).toLocaleDateString()}</td>
                    <td className="actions-col">
                      <div className="row-actions">
                        <button className="action-btn primary" onClick={() => onOpenWorkspace(ws.id)}>
                          <Icon name="externalLink" size={14} /> Access
                        </button>
                        <button className="action-btn subtle" onClick={() => setModalTarget(ws)}>Edit</button>
                        <button className="action-btn danger icon-only" onClick={() => handleDelete(ws)} title={`Delete ${ws.name}`}>
                          <Icon name="trash" size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalTarget !== undefined && (
        <WorkspaceFormModal
          editingWorkspace={modalTarget}
          plans={plans}
          onClose={() => setModalTarget(undefined)}
          onSaved={async (msg) => {
            if (msg) setNotice(msg)
            setModalTarget(undefined)
            await refresh()
          }}
        />
      )}
    </>
  )
}
