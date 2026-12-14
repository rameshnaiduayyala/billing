import React from 'react'
import Icon from '../Icon'

export default function ModalDialog({ eyebrow, title, subtitle, onClose, footer, children, onSubmit }) {
  const content = (
    <>
      <div className="settings-modal-body">
        <div className="modal-section">{children}</div>
      </div>
      {footer && <div className="modal-footer">{footer}</div>}
    </>
  )

  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className="settings-modal" role="dialog" aria-modal="true">
        <div className="modal-header">
          <div>
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close modal">
            <Icon name="x" size={16} />
          </button>
        </div>
        {onSubmit ? <form onSubmit={onSubmit}>{content}</form> : content}
      </section>
    </div>
  )
}
