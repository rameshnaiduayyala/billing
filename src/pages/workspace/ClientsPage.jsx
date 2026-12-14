import React, { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import Icon from '../../components/Icon'
import ModalDialog from '../../components/ui/ModalDialog'
import Field from '../../components/Field'
import { deleteClient, saveClient } from '../../saasStore'

export default function ClientsPage() {
  const { workspace, clients, usage, refreshAll } = useOutletContext()
  const [clientModal, setClientModal] = useState(null)
  const [error, setError] = useState('')

  const handleSave = async (e) => {
    e.preventDefault()
    if (!clientModal.name.trim()) {
      setError('Client name is required.')
      return
    }
    const res = await saveClient(workspace.id, clientModal)
    if (res.error) {
      setError(res.error)
      return
    }
    setError('')
    setClientModal(null)
    await refreshAll()
  }

  const handleDelete = async (clientId) => {
    await deleteClient(workspace.id, clientId)
    await refreshAll()
  }

  return (
    <>
      <section className="editor-card saas-table-card">
        <div className="saas-toolbar">
          <span className="saas-count">
            Saved Clients ({clients.length} / {usage.plan.maxClients === Infinity ? '∞' : usage.plan.maxClients})
          </span>
          <button
            className="action-btn primary"
            onClick={() => {
              setError('')
              setClientModal({ name: '', email: '', address: '' })
            }}
          >
            <Icon name="plus" size={14} /> Add Client
          </button>
        </div>
        <div className="saas-table-wrap">
          <table className="saas-table">
            <thead>
              <tr>
                <th>Client Name</th>
                <th>Email</th>
                <th>Address</th>
                <th className="actions-col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 ? (
                <tr><td colSpan="4" className="saas-empty">No clients added yet.</td></tr>
              ) : (
                clients.map((c) => (
                  <tr key={c.id}>
                    <td><strong>{c.name}</strong></td>
                    <td>{c.email || '—'}</td>
                    <td><small>{c.address || '—'}</small></td>
                    <td className="actions-col">
                      <div className="row-actions">
                        <button className="action-btn subtle" onClick={() => { setError(''); setClientModal({ ...c }) }}>Edit</button>
                        <button className="action-btn danger icon-only" onClick={() => handleDelete(c.id)} title="Delete client">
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

      {clientModal && (
        <ModalDialog
          eyebrow="CLIENT DIRECTORY"
          title={clientModal.id ? 'Edit Client' : 'Add Client'}
          subtitle="Save client billing details to Supabase for quick reuse."
          onClose={() => setClientModal(null)}
          onSubmit={handleSave}
          footer={
            <>
              <span>Saved in Supabase `clients` table.</span>
              <div className="modal-actions">
                <button type="button" className="modal-cancel" onClick={() => setClientModal(null)}>Cancel</button>
                <button type="submit" className="modal-done">Save Client</button>
              </div>
            </>
          }
        >
          <div className="form-grid">
            <Field label="Client name" placeholder="e.g. Avery & Co." value={clientModal.name} onChange={(v) => setClientModal((c) => ({ ...c, name: v }))} />
            <Field label="Email" type="email" placeholder="accounts@client.com" value={clientModal.email} onChange={(v) => setClientModal((c) => ({ ...c, email: v }))} />
            <Field label="Billing address" placeholder="Street, City, State, PIN" value={clientModal.address} onChange={(v) => setClientModal((c) => ({ ...c, address: v }))} className="span-2" />
          </div>
          {error && <p className="login-error" style={{ marginTop: 12 }}>{error}</p>}
        </ModalDialog>
      )}
    </>
  )
}
