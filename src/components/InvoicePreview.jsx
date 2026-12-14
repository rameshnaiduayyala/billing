import React from 'react'
import RubberStamp from './RubberStamp'
import { amountInWords, formatCell, lineAmount } from '../calculations'
import { invoiceTemplates } from '../templates'

const label = 'mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-600'

function SummaryRow({ title, children, emphasis = false }) {
  const style = emphasis
    ? 'my-2 rounded-md bg-[var(--ink)] px-4 py-3 text-white font-bold'
    : 'border-b border-slate-200 px-1 py-2'
  return <div className={`flex break-inside-avoid items-baseline justify-between gap-4 ${style}`}>
    <dt>{title}</dt>
    <dd className={`text-right tabular-nums ${emphasis ? 'text-xl' : 'font-semibold'}`}>{children}</dd>
  </div>
}

export default function InvoicePreview({
  business, client, meta, columns, items, logo, charges = [], advances = [], notes = '',
  options = {}, subtotal, grandTotal, tax, taxEnabled, discount, total, money,
  calculationMode = 'automatic', template = 'forest',
}) {
  const theme = invoiceTemplates.find(({ id }) => id === template) || invoiceTemplates[0]
  const contact = [business.contact, business.phone].filter(Boolean)
  const bank = [['Bank', options.bankName], ['Account number', options.accountNumber],
    ['IFSC', options.ifsc], ['Branch', options.branch]].filter(([, value]) => value)
  const align = column => column.type === 'text' ? 'text-left' : 'text-right tabular-nums'

  return <article id="invoice-preview" aria-label={`Invoice ${meta.number}`}
    style={{ '--ink': theme.color, '--wash': theme.color + '10' }}
    className="mx-auto w-full max-w-[210mm] bg-white font-sans text-xs leading-relaxed text-slate-800 shadow-lg [overflow-wrap:anywhere]">
    <header className="flex break-inside-avoid items-start justify-between gap-5 bg-[var(--ink)] px-6 py-7 text-white sm:px-9">
      <div className="min-w-0">
        {logo && <img src={logo} alt="Business logo" className="mb-3 max-h-12 max-w-32 rounded bg-white p-1 object-contain" />}
        <h2 className="text-xl font-bold leading-tight">{business.name || 'Your Business'}</h2>
        {business.address && <p className="mt-2 whitespace-pre-line">{business.address}</p>}
      </div>
      <div className="text-right"><h1 className="text-2xl font-bold uppercase tracking-wider">Invoice</h1><p className="mt-1 font-mono">{meta.number}</p></div>
    </header>
    <div className="px-6 pb-6 sm:px-9">
      <section className="my-5 flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-4">
        {contact.length > 0 && <div className="min-w-0 flex-1"><h3 className={label}>From</h3>
          {contact.map((value, i) => <p key={i}>{value}</p>)}</div>}
        <div className="min-w-0 flex-1"><h3 className={label}>Bill to</h3>
          <p className="font-bold">{client.name}</p><p className="whitespace-pre-line">{client.address}</p></div>
        <dl className="text-right"><dt className={label}>Issued</dt><dd className="font-semibold">{meta.date}</dd>
          <dd>{meta.currency} · Indian Rupee</dd></dl>
      </section>
      <table className="w-full border-collapse text-[11px]">
        <thead className="bg-[var(--ink)] text-white"><tr>
          {columns.map(col => <th scope="col" key={col.id} className={`px-2 py-2.5 ${align(col)}`}>{col.label}</th>)}
          <th scope="col" className="px-2 text-right">Amount</th>
        </tr></thead>
        <tbody>{items.map((row, index) => <tr key={row.id} className={`break-inside-avoid border-b border-slate-200 ${index % 2 ? 'bg-[var(--wash)]' : ''}`}>
          {columns.map(col => <td key={col.id} className={`px-2 py-2.5 align-top ${align(col)}`}>{formatCell(row, col, columns, money, business.tax, calculationMode)}</td>)}
          <td className="px-2 py-2.5 text-right align-top font-semibold tabular-nums">{money(lineAmount(row, columns, calculationMode))}</td>
        </tr>)}</tbody>
      </table>
      <section aria-label="Invoice totals" className="mb-6 ml-auto mt-5 w-full max-w-[22rem]">
        <dl><SummaryRow title="Subtotal">{money(subtotal)}</SummaryRow>
          {charges.map(c => <SummaryRow key={c.id} title={c.label || 'Additional charge'}>{money(c.amount)}</SummaryRow>)}
          {taxEnabled && <SummaryRow title={`Tax (${business.tax || '0%'})`}>{money(tax)}</SummaryRow>}
          {Number(discount) > 0 && <SummaryRow title="Discount">−{money(discount)}</SummaryRow>}
          <SummaryRow emphasis title="GRAND TOTAL">{money(grandTotal)}</SummaryRow>
          {advances.map(a => <SummaryRow key={a.id} title={[a.details || 'Advance received', a.date].filter(Boolean).join(' · ')}>−{money(a.amount)}</SummaryRow>)}
          {advances.length > 0 && <SummaryRow emphasis title={total < 0 ? 'CREDIT BALANCE' : 'BALANCE DUE'}>{money(Math.abs(total))}</SummaryRow>}
        </dl>
        <div className="break-inside-avoid rounded-md border border-slate-200 bg-[var(--wash)] px-4 py-3">
          <h3 className={label}>{advances.length ? 'Balance in words' : 'Amount in words'}</h3>
          <p className="italic">{amountInWords(Math.abs(total))}</p>
        </div>
      </section>
      {notes.trim() && <section className="mb-4 rounded-md border border-amber-200 bg-amber-50 px-4 py-3">
        <h3 className={label}>Notes / Remarks</h3><p className="whitespace-pre-wrap">{notes}</p></section>}
      {options.showBank && bank.length > 0 && <section className="mb-4 break-inside-avoid rounded-md bg-[var(--wash)] px-4 py-3">
        <h3 className={label}>Bank details</h3><dl>{bank.map(([name, value]) => <div key={name} className="flex gap-3"><dt className="w-28 text-slate-600">{name}</dt><dd className="font-semibold">{value}</dd></div>)}</dl></section>}
      {options.terms?.trim() && <section className="mb-4"><h3 className={label}>Terms &amp; conditions</h3><p className="whitespace-pre-wrap">{options.terms}</p></section>}
      {(options.showSignature || options.showStamp) && <div className="my-5 flex break-inside-avoid items-end justify-end gap-6">
        {options.showStamp && <RubberStamp businessName={business.name} number={meta.number} />}
        {options.showSignature && <p className="w-40 border-t border-slate-400 pt-2 text-center text-[10px] uppercase tracking-wider">Authorized signatory</p>}
      </div>}
      <footer className="mt-6 flex justify-between gap-3 border-t border-slate-200 pt-3 text-[10px] text-slate-600"><span>{business.name}</span><span>{meta.number}</span></footer>
    </div>
  </article>
}
