import type {
  AgreementStatus,
  ApplicationStatus,
  InvoiceStatus,
  NoticeStatus,
  PaymentStatus,
} from '@/types'
import { Badge } from '@/components/ui/badge'
import {
  agreementStatusLabel,
  applicationStatusLabel,
  invoiceStatusLabel,
  noticeTypeLabel,
  paymentStatusLabel,
} from '@/lib/rentals'
import type { NoticeType } from '@/types'

type Tone = 'green' | 'amber' | 'red' | 'gray' | 'blue'

const applicationTone: Record<ApplicationStatus, Tone> = {
  pending: 'amber',
  approved: 'green',
  rejected: 'red',
  cancelled: 'gray',
}

const agreementTone: Record<AgreementStatus, Tone> = {
  draft: 'gray',
  sent: 'blue',
  reviewing: 'blue',
  tenant_signed: 'amber',
  signed: 'blue',
  active: 'green',
  expired: 'gray',
  terminated: 'red',
  rejected: 'red',
}

const invoiceTone: Record<InvoiceStatus, Tone> = {
  upcoming: 'blue',
  unpaid: 'amber',
  partially_paid: 'amber',
  paid: 'green',
  overdue: 'red',
  cancelled: 'gray',
}

const paymentTone: Record<PaymentStatus, Tone> = {
  pending: 'amber',
  processing: 'blue',
  successful: 'green',
  failed: 'red',
  cancelled: 'gray',
  refunded: 'gray',
}

const noticeTone: Record<NoticeStatus, Tone> = {
  draft: 'gray',
  sent: 'blue',
  delivered: 'blue',
  read: 'blue',
  acknowledged: 'green',
  disputed: 'red',
  expired: 'gray',
}

export function ApplicationStatusBadge({ status }: { status: ApplicationStatus }) {
  return <Badge tone={applicationTone[status]}>{applicationStatusLabel[status]}</Badge>
}

export function AgreementStatusBadge({ status }: { status: AgreementStatus }) {
  return <Badge tone={agreementTone[status]}>{agreementStatusLabel[status]}</Badge>
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return <Badge tone={invoiceTone[status]}>{invoiceStatusLabel[status]}</Badge>
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={paymentTone[status]}>{paymentStatusLabel[status]}</Badge>
}

export function NoticeStatusBadge({ status }: { status: NoticeStatus }) {
  return <Badge tone={noticeTone[status]} className="capitalize">{status}</Badge>
}

export function NoticeTypeBadge({ type }: { type: NoticeType }) {
  return <Badge tone="gray">{noticeTypeLabel[type]}</Badge>
}
