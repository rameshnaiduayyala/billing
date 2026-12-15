import React from 'react'
import { formatCell, lineAmount } from '../calculations'

function alignment(column) {
  return column.type === 'text' ? 'text-left' : 'text-right tabular-nums'
}

export default function InvoiceItemsTable({ columns, items, calculationMode, money, taxRate }) {
  const padding = columns.length > 6 ? 'px-1.5' : 'px-3'
  return (
    <div className="w-full overflow-x-auto">
      <table aria-label="Invoice line items" className="w-full border-separate border-spacing-0 text-[11px] leading-snug">
      <thead className="bg-[var(--ink)] text-[10px] font-bold uppercase tracking-wide text-white">
        <tr>
          {columns.map(column => (
            <th key={column.id} scope="col" className={`py-2.5 first:rounded-tl-md ${padding} ${alignment(column)}`}>{column.label}</th>
          ))}
          <th scope="col" className={`rounded-tr-md py-2.5 text-right ${padding}`}>Amount</th>
        </tr>
      </thead>
      <tbody>
        {items.map((row, index) => (
          <tr key={row.id} className={`break-inside-avoid align-top ${index % 2 ? 'bg-[var(--wash)]' : 'bg-white'}`}>
            {columns.map(column => (
              <td key={column.id} className={`whitespace-pre-line border-b border-slate-200 py-3 first:font-medium ${padding} ${alignment(column)}`}>
                {formatCell(row, column, columns, money, taxRate, calculationMode)}
              </td>
            ))}
            <td className={`border-b border-slate-200 py-3 text-right font-bold tabular-nums text-[var(--ink)] ${padding}`}>
              {money(lineAmount(row, columns, calculationMode))}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  )
}
