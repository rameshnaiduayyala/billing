export function numericColumns(columns) {
  return columns.filter((column) => column.type === 'number')
}

export function calculationColumns(columns) {
  return columns.filter((column) => column.type === 'calculation')
}

export function evaluateExpression(value) {
  const expression = String(value ?? '').replace(/,/g, '').replace(/[x×]/gi, '*').trim()
  if (!expression || !/^[0-9+\-*/().\s]+$/.test(expression)) return 0
  try {
    const result = Function(`"use strict"; return (${expression})`)()
    return Number.isFinite(result) ? result : 0
  } catch {
    return 0
  }
}

export function rowAmount(row, columns) {
  const formulas = calculationColumns(columns)
  const numeric = numericColumns(columns)
  let total = formulas.reduce((sum, column) => sum + evaluateExpression(row[column.id]), 0)
  for (let index = 0; index < numeric.length - 1; index += 2) {
    total += Number(row[numeric[index].id] || 0) * Number(row[numeric[index + 1].id] || 0)
  }
  return total
}

export function lineAmount(row, columns, mode = 'automatic') {
  return mode === 'manual' ? Number(row.amount || 0) : rowAmount(row, columns)
}

export function formatCell(row, column, columns, money, taxRate = 0, mode = 'automatic') {
  if (column.type === 'tax') return money(lineAmount(row, columns, mode) * (Number.parseFloat(taxRate || 0) / 100))
  if (column.type === 'calculation') return row[column.id] || '—'
  if (column.type !== 'number') return row[column.id] || '—'
  const numericIndex = numericColumns(columns).findIndex((item) => item.id === column.id)
  return numericIndex % 2 === 1 ? money(row[column.id]) : (row[column.id] || '0')
}

const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen']
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety']
function twoDigits(number) { return number < 20 ? ones[number] : `${tens[Math.floor(number / 10)]}${number % 10 ? ` ${ones[number % 10]}` : ''}` }
function underThousand(number) { return `${number >= 100 ? `${ones[Math.floor(number / 100)]} Hundred${number % 100 ? ' ' : ''}` : ''}${number % 100 ? twoDigits(number % 100) : ''}`.trim() }
export function amountInWords(value) {
  const amount = Math.max(0, Number(value || 0))
  const rupees = Math.floor(amount)
  const paise = Math.round((amount - rupees) * 100)
  if (!rupees && !paise) return 'Rupees Zero Only'
  const parts = []
  const crore = Math.floor(rupees / 10000000); const lakh = Math.floor((rupees % 10000000) / 100000); const thousand = Math.floor((rupees % 100000) / 1000); const remainder = rupees % 1000
  if (crore) parts.push(`${underThousand(crore)} Crore`)
  if (lakh) parts.push(`${underThousand(lakh)} Lakh`)
  if (thousand) parts.push(`${underThousand(thousand)} Thousand`)
  if (remainder) parts.push(underThousand(remainder))
  return `Rupees ${parts.join(' ')}${paise ? ` and ${twoDigits(paise)} Paise` : ''} Only`
}
