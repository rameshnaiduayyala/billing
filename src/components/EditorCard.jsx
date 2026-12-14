import React from 'react'

export default function EditorCard({ title, description, badge, badgeClass = '', action, children, className = '' }) {
  return <section className={`editor-card ${className}`}>
    <div className="card-title"><div><h2>{title}</h2>{description && <p>{description}</p>}</div>{action || (badge && <span className={`soft-badge ${badgeClass}`}>{badge}</span>)}</div>
    {children}
  </section>
}
