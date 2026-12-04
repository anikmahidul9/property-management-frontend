import type {
  MonthlyRentReport,
  RentInvoice,
  RentPayment,
  RentalAgreement,
  RentalNotice,
} from '@/types'
import { agreementStatusLabel, invoiceStatusLabel, noticeTypeLabel, periodLabel } from '@/lib/rentals'
import { formatDate } from '@/lib/utils'

type Doc = {
  setFont: (family: string, style?: string) => void
  setFontSize: (size: number) => void
  setTextColor: (r?: number, g?: number, b?: number) => void
  setFillColor: (r?: number, g?: number, b?: number) => void
  setDrawColor: (r?: number, g?: number, b?: number) => void
  setLineWidth: (width: number) => void
  text: (text: string | string[], x: number, y: number, options?: { align?: string }) => void
  splitTextToSize: (text: string, size: number) => string[]
  line: (x1: number, y1: number, x2: number, y2: number) => void
  addPage: () => void
  save: (filename: string) => void
  internal: { pageSize: { getWidth: () => number; getHeight: () => number } }
}

const MARGIN = 16
const GREEN: [number, number, number] = [22, 163, 74]
const DARK: [number, number, number] = [17, 24, 39]
const MUTED: [number, number, number] = [107, 114, 128]

function money(value: number) {
  return `BDT ${new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(value)}`
}

function safeFile(value: string) {
  return value.replace(/[^a-z0-9-_]+/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '')
}

class Writer {
  doc: Doc
  y = MARGIN
  width: number

  constructor(doc: Doc) {
    this.doc = doc
    this.width = doc.internal.pageSize.getWidth()
  }

  header(title: string, subtitle?: string) {
    const { doc } = this
    doc.setFillColor(...GREEN)
    doc.text('Nibash', MARGIN, this.y + 4)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(16)
    doc.setTextColor(...DARK)
    doc.text(title, MARGIN, this.y + 14)
    if (subtitle) {
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(9)
      doc.setTextColor(...MUTED)
      doc.text(subtitle, MARGIN, this.y + 20)
      this.y += 26
    } else {
      this.y += 20
    }
    doc.setDrawColor(229, 231, 235)
    doc.setLineWidth(0.3)
    doc.line(MARGIN, this.y, this.width - MARGIN, this.y)
    this.y += 8
  }

  section(title: string) {
    this.ensure(12)
    this.doc.setFont('helvetica', 'bold')
    this.doc.setFontSize(10)
    this.doc.setTextColor(...DARK)
    this.doc.text(title.toUpperCase(), MARGIN, this.y)
    this.y += 5
  }

  line(label: string, value: string) {
    this.ensure(7)
    const { doc } = this
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...MUTED)
    doc.text(label, MARGIN, this.y)
    doc.setTextColor(...DARK)
    doc.text(value, MARGIN + 62, this.y)
    this.y += 5.5
  }

  paragraph(text: string) {
    this.ensure(10)
    const { doc } = this
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor(...DARK)
    const lines = doc.splitTextToSize(text, this.width - MARGIN * 2)
    lines.forEach((line: string) => {
      this.ensure(6)
      doc.text(line, MARGIN, this.y)
      this.y += 4.8
    })
    this.y += 2
  }

  note(text: string) {
    this.ensure(14)
    const { doc } = this
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    const lines = doc.splitTextToSize(text, this.width - MARGIN * 2)
    lines.forEach((line: string) => {
      this.ensure(6)
      doc.text(line, MARGIN, this.y)
      this.y += 4.2
    })
  }

  table(headers: string[], rows: string[][], widths?: number[]) {
    const usable = this.width - MARGIN * 2
    const colWidths = widths ?? headers.map(() => usable / headers.length)
    this.ensure(10)
    const { doc } = this
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    let x = MARGIN
    headers.forEach((header, index) => {
      doc.text(header, x, this.y)
      x += colWidths[index]
    })
    this.y += 4
    doc.setDrawColor(229, 231, 235)
    doc.line(MARGIN, this.y, this.width - MARGIN, this.y)
    this.y += 4

    rows.forEach((row) => {
      this.ensure(7)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8)
      doc.setTextColor(...DARK)
      x = MARGIN
      row.forEach((cell, index) => {
        const lines = doc.splitTextToSize(String(cell), colWidths[index] - 2)
        doc.text(lines[0] ?? '', x, this.y)
        x += colWidths[index]
      })
      this.y += 5.4
    })
    this.y += 2
  }

  ensure(space: number) {
    const height = this.doc.internal.pageSize.getHeight()
    if (this.y + space > height - MARGIN) {
      this.doc.addPage()
      this.y = MARGIN
    }
  }
}

async function createWriter(title: string, subtitle?: string) {
  const { jsPDF } = await import('jspdf')
  const writer = new Writer(new jsPDF({ unit: 'mm', format: 'a4' }) as unknown as Doc)
  writer.header(title, subtitle)
  return writer
}

export async function downloadInvoicePdf(invoice: RentInvoice, agreement?: RentalAgreement) {
  const writer = await createWriter(
    `Rent invoice ${invoice.invoiceNumber}`,
    `${periodLabel(invoice.billingMonth, invoice.billingYear)} · ${invoice.propertyTitle}`,
  )
  writer.section('Invoice details')
  writer.line('Invoice number', invoice.invoiceNumber)
  writer.line('Billing period', periodLabel(invoice.billingMonth, invoice.billingYear))
  writer.line('Due date', formatDate(invoice.dueDate))
  writer.line('Status', invoiceStatusLabel[invoice.status])
  if (agreement) {
    writer.line('Tenant', agreement.tenant.fullName)
    writer.line('Landlord', agreement.landlord.fullName)
    writer.line('Property', agreement.property.address)
  }
  writer.y += 3
  writer.section('Charges')
  writer.table(
    ['Description', 'Amount'],
    [
      ['Monthly rent', money(invoice.rentAmount)],
      ['Service charge', money(invoice.serviceCharge)],
      ['Utility charge', money(invoice.utilityCharge)],
      ['Late fee', money(invoice.lateFee)],
      ['Total', money(invoice.totalAmount)],
      ['Paid', money(invoice.paidAmount)],
      ['Outstanding', money(Math.max(0, invoice.totalAmount - invoice.paidAmount))],
    ],
    [120, 50],
  )
  writer.note(
    'This invoice was generated by Nibash. Payments are only marked successful after the payment gateway callback is verified by the server.',
  )
  writer.doc.save(`${safeFile(invoice.invoiceNumber)}.pdf`)
}

export async function downloadReceiptPdf(payment: RentPayment, invoice?: RentInvoice) {
  const writer = await createWriter(
    `Payment receipt ${payment.receiptNumber ?? payment.id.slice(-8)}`,
    `${payment.propertyTitle} · ${payment.method.replace('_', ' ')}`,
  )
  writer.section('Receipt')
  writer.line('Receipt number', payment.receiptNumber ?? 'Pending')
  writer.line('Gateway reference', payment.gatewayReference ?? '—')
  writer.line('Transaction ID', payment.gatewayTransactionId ?? '—')
  writer.line('Status', payment.status)
  writer.line('Paid at', payment.paidAt ? formatDate(payment.paidAt) : '—')
  if (invoice) {
    writer.line('Invoice', invoice.invoiceNumber)
    writer.line('Billing period', periodLabel(invoice.billingMonth, invoice.billingYear))
  }
  writer.y += 3
  writer.section('Amount')
  writer.paragraph(money(payment.amount))
  writer.note(
    'Nibash never stores card numbers, PINs or OTPs. Keep this receipt for your records. A refund is only issued by an administrator through the payment provider.',
  )
  writer.doc.save(`${safeFile(payment.receiptNumber ?? `receipt-${payment.id}`)}.pdf`)
}

export async function downloadAgreementPdf(agreement: RentalAgreement) {
  const terms = agreement.terms
  const writer = await createWriter(
    `Rental agreement · ${agreement.property.title}`,
    `Version ${agreement.currentVersion} · ${agreementStatusLabel[agreement.status]}`,
  )
  writer.section('Parties')
  writer.line('Landlord', `${agreement.landlord.fullName} (${agreement.landlord.phone})`)
  writer.line('Landlord address', agreement.landlord.address)
  writer.line('Tenant', `${agreement.tenant.fullName} (${agreement.tenant.phone})`)
  writer.line('Tenant address', agreement.tenant.address)
  writer.line('Property', agreement.property.address)
  writer.y += 3
  writer.section('Terms')
  writer.line('Monthly rent', money(terms.monthlyRent))
  writer.line('Security deposit', money(terms.securityDeposit))
  writer.line('Advance payment', `${terms.advancePayment} month(s)`)
  writer.line('Service charge', money(terms.serviceCharge))
  writer.line('Rent due day', `Day ${terms.rentDueDay} of each month`)
  writer.line('Start date', formatDate(terms.startDate))
  writer.line('End date', formatDate(terms.endDate))
  writer.line('Minimum period', `${terms.minimumRentalMonths} month(s)`)
  writer.line('Notice period', `${terms.noticePeriodDays} day(s)`)
  writer.line('Late fee', `${money(terms.lateFeeAmount)} after ${terms.gracePeriodDays} grace day(s)`)
  writer.line('Partial payments', terms.allowPartialPayments ? 'Allowed' : 'Not allowed')
  writer.y += 3
  writer.section('Responsibilities')
  writer.paragraph(`Utilities: ${terms.utilityResponsibility}`)
  writer.paragraph(`Late payment policy: ${terms.lateFeePolicy}`)
  if (terms.specialConditions.trim()) {
    writer.paragraph(`Special conditions: ${terms.specialConditions}`)
  }
  writer.y += 3
  writer.section('Signatures')
  if (agreement.signatures.length === 0) {
    writer.paragraph('No signatures recorded yet.')
  } else {
    agreement.signatures.forEach((signature) => {
      writer.line(
        `${signature.signerRole === 'landlord' ? 'Landlord' : 'Tenant'} signature`,
        `${signature.signerName} · version ${signature.versionNumber} · ${formatDate(signature.signedAt)}`,
      )
      writer.note(
        `Signature reference: ${signature.signatureReference}. Document hash: ${signature.documentHash}. Consent recorded at ${signature.consentAt}.`,
      )
    })
  }
  writer.note(
    'This PDF is a copy of the agreement snapshot. Electronic signatures record identity, consent, timestamp and document version, but Nibash does not claim that a typed name alone guarantees legal validity. For higher-assurance signing, connect a compliant e-signature provider.',
  )
  writer.doc.save(`agreement-${safeFile(agreement.property.title)}-v${agreement.currentVersion}.pdf`)
}

export async function downloadNoticePdf(notice: RentalNotice) {
  const writer = await createWriter(
    notice.title,
    `${noticeTypeLabel[notice.noticeType]} · ${notice.propertyTitle}`,
  )
  writer.section('Notice details')
  writer.line('Issued', formatDate(notice.issueDate))
  writer.line('Effective', formatDate(notice.effectiveDate))
  if (notice.responseDeadline) writer.line('Response deadline', formatDate(notice.responseDeadline))
  writer.line('Status', notice.status)
  writer.y += 3
  writer.section('Message')
  writer.paragraph(notice.description)
  writer.y += 3
  writer.note(
    'This notice must be read together with the signed rental agreement and applicable law in Bangladesh. Sending a notice does not automatically evict a tenant or terminate an agreement. Landlords should obtain legal review before taking further action.',
  )
  writer.doc.save(`notice-${safeFile(notice.title)}.pdf`)
}

export async function downloadReportPdf(report: MonthlyRentReport) {
  const writer = await createWriter(
    `Monthly rent report · ${periodLabel(report.month, report.year)}`,
    'Expected, collected and outstanding rent by property and tenant',
  )
  writer.section('Summary')
  writer.line('Expected', money(report.expected))
  writer.line('Collected', money(report.collected))
  writer.line('Outstanding', money(report.outstanding))
  writer.line('Overdue', money(report.overdue))
  writer.y += 3
  writer.section('Property-wise collection')
  writer.table(
    ['Property', 'Tenant', 'Due', 'Paid', 'Outstanding', 'Status'],
    report.rows.map((row) => [
      row.propertyTitle,
      row.tenantName,
      money(row.monthlyRent),
      money(row.paidAmount),
      money(row.outstanding),
      invoiceStatusLabel[row.status],
    ]),
    [52, 34, 26, 24, 26, 24],
  )
  writer.note('Generated by Nibash. Amounts are in Bangladeshi Taka (BDT).')
  writer.doc.save(`rent-report-${report.year}-${String(report.month).padStart(2, '0')}.pdf`)
}
