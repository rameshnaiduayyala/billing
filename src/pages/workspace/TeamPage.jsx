import React from 'react'
import { useOutletContext } from 'react-router-dom'
import Icon from '../../components/Icon'
import { removeMember, updateMemberRole } from '../../saasStore'

export default function TeamPage() {
  const { user, workspace, members, setMembers, usage } = useOutletContext()

  return (
    <section className="editor-card saas-table-card">
      <div className="saas-toolbar">
        <span className="saas-count">
          Workspace Members ({members.length} / {usage.plan.maxMembers === Infinity ? '∞' : usage.plan.maxMembers})
        </span>
      </div>
      <div className="saas-table-wrap">
        <table className="saas-table">
          <thead>
            <tr>
              <th>User ID</th>
              <th>Role</th>
              <th>Joined</th>
              <th className="actions-col">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td>
                  <code>{m.id}</code>
                  {m.id === user.id && <span className="sent-tag">You</span>}
                </td>
                <td>
                  <select
                    className="status-select issued"
                    value={m.role}
                    onChange={async (e) => setMembers(await updateMemberRole(workspace.id, m.id, e.target.value))}
                    aria-label="Member role"
                  >
                    <option value="owner">Owner</option>
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                  </select>
                </td>
                <td>{new Date(m.createdAt).toLocaleDateString()}</td>
                <td className="actions-col">
                  {members.length > 1 && m.id !== user.id && (
                    <button
                      className="action-btn danger icon-only"
                      onClick={async () => setMembers(await removeMember(workspace.id, m.id))}
                      title="Remove member"
                    >
                      <Icon name="trash" size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
