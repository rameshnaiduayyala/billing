import React, { useState } from 'react'
import Icon from './Icon'
import Field from './Field'

export default function SendEmailModal({ invoice, business, onSend, onClose }) {
  const publicUrl = `${window.location.origin}/public/invoice/${invoice.publicId}`
  const [to, setTo] = useState(invoice.client?.email || '')
  const [subject, setSubject] = useState(`Invoice ${invoice.meta?.number || ''} from ${business?.name || 'Us'}`)
  const [message, setMessage] = useState(
    `Hello ${invoice.client?.name || ''},\n\nPlease find your invoice ${invoice.meta?.number || ''} at the link below:\n${publicUrl}\n\nThank you for your business.`
  )
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!to.trim()) {
      setError('Recipient email is required.')
      return
    }
    setError('')
    onSend({ to: to.trim(), subject: subject.trim(), message })
    setSent(true)
  }

  const mailtoHref = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="settings-modal" role="dialog" aria-modal="true" aria-labelledby="send-email-title">
        <div className="modal-header">
          <div>
            <p className="eyebrow">EMAIL DELIVERY</p>
            <h2 id="send-email-title">Send Invoice {invoice.meta?.number}</h2>
            <p>Deliver invoice link to your client and mark invoice as issued.</p>
          </div>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            <Icon name="x" size={16} />
          </button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-section">
            <div className="form-grid">
              <Field label="Recipient email" type="email" placeholder="client@company.com" value={to} onChange={setTo} className="span-2" />
              <Field label="Subject" value={subject} onChange={setSubject} className="span-2" />
            </div>
            <label className="notes-editor" style={{ marginTop: 14 }}>
              <span>Message</span>
              <textarea rows="5" value={message} onChange={(e) => setMessage(e.target.value)} />
            </label>
            {error && <p className="login-error" style={{ marginTop: 12 }}>{error}</p>}
            {sent && (
              <p className="email-sent-banner">
                <Icon name="checkCircle" size={15} /> Invoice marked as <strong>Issued</strong> and email logged to history.
              </p>
            )}
          </div>
          <div className="modal-footer">
            <a className="modal-cancel" href={mailtoHref} style={{ textDecoration: 'none' }}>
              Open Mail App
            </a>
            <div className="modal-actions">
              <button type="button" className="modal-cancel" onClick={onClose}>Close</button>
              <button type="submit" className="modal-done" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Icon name="send" size={14} /> {sent ? 'Resend' : 'Send Invoice'}
              </button>
            </div>
          </div>
        </form>
      </section>
    </div>
  )
}
