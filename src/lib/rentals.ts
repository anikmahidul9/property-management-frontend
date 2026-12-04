import type {
  AgreementStatus,
  AgreementTerms,
  ApplicationStatus,
  InvoiceStatus,
  NoticeType,
  PaymentMethod,
  PaymentStatus,
  RentInvoice,
} from '@/types'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export const BDT = '৳'

export function monthLabel(month: number) {
  return MONTHS[Math.min(11, Math.max(0, month - 1))]
}

export function periodLabel(month: number, year: number) {
  return `${monthLabel(month)} ${year}`
}

export function addMonths(date: Date, count: number) {
  const next = new Date(date)
  next.setMonth(next.getMonth() + count)
  return next
}

export function startOfMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), 1)
}

export function toDateInput(value: string | Date) {
  const date = typeof value === 'string' ? new Date(value) : value
  if (Number.isNaN(date.getTime())) return ''
  const month = `${date.getMonth() + 1}`.padStart(2, '0')
  const day = `${date.getDate()}`.padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function dueDateFor(year: number, month: number, dueDay: number) {
  const safeDay = Math.min(Math.max(1, dueDay), 28)
  return new Date(year, month - 1, safeDay, 23, 59, 59, 999)
}

export function invoiceOutstanding(invoice: RentInvoice) {
  return Math.max(0, invoice.totalAmount - invoice.paidAmount)
}

export function calculateLateFee(terms: AgreementTerms, dueDate: string, now = new Date()) {
  if (!terms.lateFeeAmount || terms.lateFeeAmount <= 0) return 0
  const due = new Date(dueDate)
  if (Number.isNaN(due.getTime())) return 0
  const graceEnds = new Date(due.getTime() + Math.max(0, terms.gracePeriodDays) * 86_400_000)
  return now.getTime() > graceEnds.getTime() ? terms.lateFeeAmount : 0
}

export function computeInvoiceStatus(invoice: RentInvoice, now = new Date()): InvoiceStatus {
  if (invoice.status === 'cancelled') return 'cancelled'
  if (invoice.paidAmount >= invoice.totalAmount && invoice.totalAmount > 0) return 'paid'

  const due = new Date(invoice.dueDate)
  if (!Number.isNaN(due.getTime()) && now.getTime() > due.getTime()) return 'overdue'
  if (invoice.paidAmount > 0) return 'partially_paid'
  return 'upcoming'
}

export function nextPaymentDate(terms: AgreementTerms, from = new Date()) {
  const dueDay = Math.min(Math.max(1, terms.rentDueDay), 28)
  const candidate = new Date(from.getFullYear(), from.getMonth(), dueDay, 23, 59, 59, 999)
  if (candidate.getTime() >= new Date(from.getFullYear(), from.getMonth(), from.getDate()).getTime()) {
    return candidate.toISOString()
  }
  return new Date(from.getFullYear(), from.getMonth() + 1, dueDay, 23, 59, 59, 999).toISOString()
}

/** Deterministic paper-trail hash for mock version snapshots. Real backends must hash server-side. */
export function buildDocumentHash(payload: unknown) {
  const text = JSON.stringify(payload)
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return `fnv1a-${(hash >>> 0).toString(16).padStart(8, '0')}`
}

export const applicationStatusLabel: Record<ApplicationStatus, string> = {
  pending: 'Pending review',
  approved: 'Approved',
  rejected: 'Rejected',
  cancelled: 'Cancelled',
}

export const agreementStatusLabel: Record<AgreementStatus, string> = {
  draft: 'Draft',
  sent: 'Sent to tenant',
  reviewing: 'Tenant reviewing',
  tenant_signed: 'Tenant signed',
  signed: 'Signed by both',
  active: 'Active',
  expired: 'Expired',
  terminated: 'Terminated',
  rejected: 'Rejected',
}

export const invoiceStatusLabel: Record<InvoiceStatus, string> = {
  upcoming: 'Upcoming',
  unpaid: 'Unpaid',
  partially_paid: 'Partially paid',
  paid: 'Paid',
  overdue: 'Overdue',
  cancelled: 'Cancelled',
}

export const noticeTypeLabel: Record<NoticeType, string> = {
  rent_reminder: 'Rent payment reminder',
  rent_increase: 'Rent increase notice',
  renewal: 'Agreement renewal notice',
  termination: 'Agreement termination notice',
  inspection: 'Property inspection notice',
  maintenance: 'Maintenance notice',
  vacate: 'Vacate property notice',
  general: 'General notice',
}

export const paymentMethodLabel: Record<PaymentMethod, string> = {
  bkash: 'bKash',
  nagad: 'Nagad',
  rocket: 'Rocket',
  bank_transfer: 'Bank transfer',
  card: 'Debit / credit card',
}

export const paymentStatusLabel: Record<PaymentStatus, string> = {
  pending: 'Pending',
  processing: 'Processing',
  successful: 'Successful',
  failed: 'Failed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
}

export function invoiceTone(status: InvoiceStatus): 'green' | 'amber' | 'red' | 'blue' | 'gray' {
  switch (status) {
    case 'paid':
      return 'green'
    case 'overdue':
      return 'red'
    case 'partially_paid':
      return 'amber'
    case 'upcoming':
      return 'blue'
    case 'cancelled':
      return 'gray'
    default:
      return 'amber'
  }
}

export function isAgreementReadOnly(status: AgreementStatus) {
  return status === 'active' || status === 'expired' || status === 'terminated'
}

export function toCsv(rows: Array<Array<string | number>>) {
  return rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell ?? '')
          return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
        })
        .join(','),
    )
    .join('\n')
}

export function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8') {
  if (typeof window === 'undefined') return
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
