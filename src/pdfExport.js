export async function exportInvoicePdf(elementId = 'invoice-preview', filename = 'invoice.pdf') {
  const el = document.getElementById(elementId)
  if (!el) throw new Error('Invoice preview unavailable')

  const { default: html2pdf } = await import('html2pdf.js')
  await document.fonts.ready
  await Promise.all(Array.from(el.querySelectorAll('img'), image => image.decode()))
  const paper = el.cloneNode(true)
  paper.style.width = '190mm'
  paper.style.boxShadow = 'none'
  await html2pdf()
      .set({
        margin: 10,
        filename,
        image: { type: 'png' },
        html2canvas: { scale: 2, windowWidth: 1024, useCORS: true, backgroundColor: '#ffffff', scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
        pagebreak: { mode: ['css'], avoid: ['tr', 'thead', '.break-inside-avoid'] },
      })
      .from(paper)
      .save()
}
