import React from 'react'
import RubberStamp from './RubberStamp'
import InvoiceItemsTable from './InvoiceItemsTable'
import { amountInWords, lineAmount } from '../calculations'
import { invoiceTemplates } from '../templates'

const label = 'mb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[var(--ink)]'

function SummaryRow({ title, children }) {
  return <div className="flex break-inside-avoid items-baseline justify-between gap-4 border-b border-slate-200 py-1.5">
    <dt className="text-slate-600">{title}</dt>
    <dd className="text-right font-semibold tabular-nums">{children}</dd>
  </div>
}

function InvoiceTotals({ subtotal, charges, taxEnabled, taxRate, tax, discount, grandTotal, advances, total, money }) {
  return <section aria-label="Invoice totals" className="min-w-0">
    <dl>
      <SummaryRow title="Subtotal">{money(subtotal)}</SummaryRow>
      {charges.map(charge => <SummaryRow key={charge.id} title={charge.label || 'Additional charge'}>{money(charge.amount)}</SummaryRow>)}
      {taxEnabled && <SummaryRow title={`Tax (${parseFloat(taxRate) || 0}%)`}>{money(tax)}</SummaryRow>}
      {Number(discount) > 0 && <SummaryRow title="Discount">−{money(discount)}</SummaryRow>}
      <div className="my-2 flex break-inside-avoid items-baseline justify-between gap-3 rounded-md bg-[var(--ink)] px-4 py-3 text-white">
        <dt className="font-display text-[11px] font-extrabold tracking-wide">GRAND TOTAL</dt>
        <dd className="text-right font-display text-[22px] font-extrabold leading-tight tabular-nums">{money(grandTotal)}</dd>
      </div>
      {advances.map(payment => <SummaryRow key={payment.id} title={[payment.details || 'Advance received', payment.date].filter(Boolean).join(' · ')}>−{money(payment.amount)}</SummaryRow>)}
      {advances.length > 0 && <div className="flex break-inside-avoid items-baseline justify-between gap-4 border-b-2 border-[var(--ink)] py-2 text-[var(--ink)]">
        <dt className="font-bold">{total < 0 ? 'Credit balance' : 'Balance due'}</dt>
        <dd className="text-right text-lg font-bold tabular-nums">{money(Math.abs(total))}</dd>
      </div>}
    </dl>
    <div className="mt-2 break-inside-avoid rounded-md bg-[var(--wash)] px-4 py-2.5">
      <h3 className={label}>{advances.length ? 'Balance in words' : 'Amount in words'}</h3>
      <p className="font-medium italic">{amountInWords(Math.abs(total))}</p>
    </div>
  </section>
}

export default function InvoicePreview({
  business, client, meta, sections, columns, items, logo, charges = [], advances = [], notes = '',
  options = {}, subtotal, grandTotal, tax, taxEnabled, discount, total, money,
  calculationMode = 'automatic', template = 'forest',
}) {
  const theme = invoiceTemplates.find(({ id }) => id === template) || invoiceTemplates[0]
  const resolvedSections = Array.isArray(sections) && sections.length
    ? sections
    : [{ id: 'sec-default', title: 'Line items', columns: columns || [], items: items || [] }]
  const bank = [['Bank', options.bankName], ['Account number', options.accountNumber],
    ['IFSC', options.ifsc], ['Branch', options.branch]].filter(([, value]) => value)
  const showBank = options.showBank && bank.length > 0
  const hasContact = business.contact || business.phone || business.email
  const hasClient = client.name || client.address || client.email

  return <article id="invoice-preview" aria-label={`Invoice ${meta.number}`}
    style={{ '--ink': theme.ink, '--wash': theme.color + '12', '--accent': theme.color }}
    className="mx-auto w-full max-w-[210mm] bg-white font-sans text-xs leading-relaxed text-slate-800 shadow-paper [overflow-wrap:anywhere]">
    <header className="flex break-inside-avoid items-start justify-between gap-5 border-b-4 border-[var(--accent)] bg-[var(--ink)] px-5 py-6 text-white sm:px-9">
      <div className="min-w-0">
        {logo && <img src={logo} alt="Business logo" className="mb-3 max-h-12 max-w-32 rounded bg-white p-1 object-contain" />}
        <h2 className="font-display text-xl font-extrabold leading-tight tracking-tight">{business.name || 'Your Business'}</h2>
        {business.address && <p className="mt-1.5 whitespace-pre-line text-[11px] leading-snug text-white/90">{business.address}</p>}
      </div>
      <div className="min-w-0 text-right">
        <h1 className="font-display text-3xl font-extrabold uppercase leading-none tracking-tight">Invoice</h1>
        <p className="mt-2 font-mono text-xs tracking-wide text-white/90">{meta.number}</p>
      </div>
    </header>
    <div className="px-5 pb-5 sm:px-9">
      <section aria-label="Billing details" className="mb-5 flex flex-wrap justify-between gap-x-4 gap-y-3 border-b border-slate-200 py-4 text-[11px] leading-snug">
        {hasContact && <div className="min-w-[8rem] flex-1"><h3 className={label}>From</h3>
          {business.contact && <p className="font-bold">{business.contact}</p>}
          {business.phone && <p>{business.phone}</p>}{business.email && <p>{business.email}</p>}</div>}
        {hasClient && <div className="min-w-[8rem] flex-1"><h3 className={label}>Bill to</h3>
          {client.name && <p className="font-bold">{client.name}</p>}
          {client.address && <p className="whitespace-pre-line">{client.address}</p>}{client.email && <p>{client.email}</p>}</div>}
        <dl className="ml-auto text-right"><dt className={label}>Invoice date</dt><dd className="font-semibold">{meta.date}</dd>
          <dt className="sr-only">Currency</dt><dd className="text-slate-600">{meta.currency} · Indian Rupee</dd></dl>
      </section>
      <div className="space-y-5">
        {resolvedSections.map((sec) => {
          const secCols = sec.columns || []
          const secItems = sec.items || []
          const secTotal = secItems.reduce((sum, row) => sum + lineAmount(row, secCols, calculationMode), 0)
          const showHeading = resolvedSections.length > 1 || (sec.title && sec.title !== 'Line items')
          return (
            <div key={sec.id}>
              {showHeading && (
                <div className="mb-1.5 flex items-baseline justify-between px-1">
                  <h3 className={label + ' mb-0 text-[var(--ink)]'}>{sec.title || 'Section'}</h3>
                  <span className="text-[11px] font-semibold tabular-nums text-slate-600">{money(secTotal)}</span>
                </div>
              )}
              <InvoiceItemsTable columns={secCols} items={secItems} calculationMode={calculationMode} money={money} taxRate={business.tax} />
            </div>
          )
        })}
      </div>
      <div className="mt-5 grid items-start gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:gap-x-8">
        {showBank && <section className="break-inside-avoid border-l-2 border-[var(--accent)] bg-[var(--wash)] px-4 py-3">
          <h3 className={label}>Bank details</h3>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 text-[11px]">
            {bank.map(([name, value]) => <React.Fragment key={name}><dt className="text-slate-600">{name}</dt><dd className="font-semibold tabular-nums">{value}</dd></React.Fragment>)}
          </dl></section>}
        <div className="min-w-0 sm:col-start-2">
          <InvoiceTotals {...{ subtotal, charges, taxEnabled, taxRate: business.tax, tax, discount, grandTotal, advances, total, money }} />
        </div>
      </div>
      {notes.trim() && <section className="mt-5 border-l-2 border-[var(--accent)] bg-[var(--wash)] px-4 py-3">
        <h3 className={label}>Notes</h3><p className="whitespace-pre-wrap">{notes}</p></section>}
      {options.terms?.trim() && <section className="mt-4"><h3 className={label}>Terms &amp; conditions</h3><p className="whitespace-pre-wrap text-[11px]">{options.terms}</p></section>}
      {(options.showSignature || options.showStamp) && <div className="mt-8 flex break-inside-avoid items-end justify-end gap-6">
        {options.showStamp && <RubberStamp businessName={business.name} number={meta.number} />}
        {options.showSignature && <p className="w-40 border-t border-slate-400 pt-2 text-center text-[10px] font-medium">Authorized signatory</p>}
      </div>}
      <footer className="mt-6 flex justify-between gap-3 border-t border-slate-200 pt-2.5 text-[10px] text-slate-500"><span>{business.name}</span><span className="font-mono">{meta.number}</span></footer>
    </div>
  </article>
}
