import html2pdf from 'html2pdf.js'

export function exportInvoicePdf(elementId = 'invoice-preview', filename = 'invoice.pdf') {
  const el = document.getElementById(elementId)
  if (!el) return
  html2pdf()
    .set({
      margin: [8, 0, 10, 0],
      filename,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff', scrollY: 0 },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['css', 'legacy'] },
    })
    .from(el)
    .save()
}
