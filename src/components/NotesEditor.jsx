import React from 'react'

export default function NotesEditor({ value, onChange }) {
  return <label className="notes-editor"><span>Notes for your client</span><textarea value={value} onChange={(e) => onChange(e.target.value)} placeholder="Thank you for your business. Add delivery instructions, care notes, or payment details..." rows="4" /></label>
}
