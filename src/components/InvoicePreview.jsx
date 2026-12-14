import React from 'react'
import RubberStamp from './RubberStamp'
import { amountInWords, formatCell, lineAmount } from '../calculations'

const lines = (text = '') =>
  text.split('\n').map((line, i, arr) => (
    <React.Fragment key={i}>
      {line}
      {i < arr.length - 1 && <br />}
    </React.Fragment>
  ))

export default function InvoicePreview({
  business,
  client,
  meta,
  columns,
  items,
  logo,
  charges = [],
  advances = [],
  notes = '',
  options = {},
  subtotal,
  chargesTotal = 0,
  advancesTotal = 0,
  grandTotal = 0,
  tax,
  taxEnabled = false,
  discount,
  total,
  money,
  calculationMode = 'automatic',
  template = 'forest',
}) {
  return (
    <div className={`invoice-paper template-${template}`} id="invoice-preview">
      <div className="invoice-heading">
        <div className="invoice-brand">
          {logo && <img src={logo} alt="Organization logo" />}
          <div>
            <h3>{business.name || 'Your Organization'}</h3>
            {business.address && <p>{lines(business.address)}</p>}
          </div>
        </div>
        <div className="invoice-title">
          <span>INVOICE</span>
          <strong>{meta.number}</strong>
        </div>
      </div>

      <div className="paper-rule" />

      <div className="invoice-meta">
        <div>
          <span>ISSUED BY</span>
          <p>
            {business.contact && (
              <>
                <strong>{business.contact}</strong>
                <br />
              </>
            )}
            {business.name && (
              <>
                <strong>{business.name}</strong>
                <br />
              </>
            )}
            {business.phone && business.phone}
          </p>
        </div>
        <div>
          <span>BILLED TO</span>
          <p>
            <strong>{client.name || 'Client Name'}</strong>
            {client.address && (
              <>
                <br />
                {lines(client.address)}
              </>
            )}
            {client.email && (
              <>
                <br />
                {client.email}
              </>
            )}
          </p>
        </div>
        <div className="date-meta">
          <span>DOCUMENT DETAILS</span>
          <p>
            <strong>{meta.date}</strong>
            <br />
            {meta.currency} · Indian Rupee
          </p>
        </div>
      </div>

      <table className="invoice-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.id} className={col.width}>
                {col.label}
              </th>
            ))}
            <th className="amount-head">Line Total</th>
          </tr>
        </thead>
        <tbody>
          {items.map((row) => (
            <tr key={row.id}>
              {columns.map((col) => (
                <td key={col.id} className={col.width}>
                  {formatCell(row, col, columns, money, business.tax, calculationMode)}
                </td>
              ))}
              <td className="amount-cell">{money(lineAmount(row, columns, calculationMode))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="invoice-bottom">
        <div className="totals totals-only">
          <div>
            <span>Subtotal</span>
            <b>{money(subtotal)}</b>
          </div>
          {charges.map((charge) => (
            <div key={charge.id}>
              <span>{charge.label || 'Additional charge'}</span>
              <b>{money(charge.amount)}</b>
            </div>
          ))}
          {charges.length > 0 && (
            <div>
              <span>Additional Charges</span>
              <b>{money(chargesTotal)}</b>
            </div>
          )}
          {taxEnabled && (
            <div>
              <span>Tax ({business.tax || '0%'})</span>
              <b>{money(tax)}</b>
            </div>
          )}
          {Number(discount) > 0 && (
            <div>
              <span>Less: Discount</span>
              <b>−{money(discount)}</b>
            </div>
          )}
          <div className="total-row">
            <span>GRAND TOTAL</span>
            <strong>{money(grandTotal)}</strong>
          </div>
          {advances.map((advance) => (
            <div key={advance.id}>
              <span>
                {advance.details || 'Advance received'}
                {advance.date && <small className="advance-date"> · {advance.date}</small>}
              </span>
              <b>−{money(advance.amount)}</b>
            </div>
          ))}
          {advances.length > 0 && (
            <div>
              <span>Less: Advances Received</span>
              <b>−{money(advancesTotal)}</b>
            </div>
          )}
          {advances.length > 0 && (
            <div className="total-row balance-row">
              <span>BALANCE DUE</span>
              <strong>{money(total)}</strong>
            </div>
          )}
          <div className="amount-words">
            <span>Amount in Words</span>
            <p>{amountInWords(total)}</p>
          </div>
        </div>
      </div>

      {notes.trim() && (
        <div className="invoice-notes">
          <span>NOTES & REMARKS</span>
          <p>{notes}</p>
        </div>
      )}

      {options.showBank && (
        <div className="invoice-bank">
          <span>REMITTANCE / BANK DETAILS</span>
          <div className="bank-grid">
            <div>
              <b>Bank Name</b>
              <span>{options.bankName || '—'}</span>
            </div>
            <div>
              <b>Account No.</b>
              <span>{options.accountNumber || '—'}</span>
            </div>
            <div>
              <b>IFSC / Code</b>
              <span>{options.ifsc || '—'}</span>
            </div>
            <div>
              <b>Branch</b>
              <span>{options.branch || '—'}</span>
            </div>
          </div>
        </div>
      )}

      {options.terms?.trim() && (
        <div className="invoice-terms">
          <span>TERMS & CONDITIONS</span>
          <p>{options.terms}</p>
        </div>
      )}

      {(options.showSignature || options.showStamp) && (
        <div className="invoice-signature">
          {options.showSignature && (
            <div>
              <span>AUTHORIZED SIGNATORY</span>
              <div className="signature-line" />
            </div>
          )}
          {options.showStamp && <RubberStamp businessName={business.name} number={meta.number} />}
        </div>
      )}

      <div className="paper-footer">
        <span>{business.name || 'Your Organization'}</span>
        <span>Thank you for your business · Electronically generated invoice</span>
      </div>
    </div>
  )
}
