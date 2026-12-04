'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Download,
  FileCheck2,
  FileSignature,
  FileText,
  ReceiptText,
  ShieldAlert,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import type { RentInvoice } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import {
  useAcknowledgeNotice,
  useAgreement,
  useAgreementInvoices,
  useDisputeNotice,
  useReadNotice,
  useRejectAgreement,
  useReviewAgreement,
  useTenantNotices,
  useTenantPayments,
} from '@/hooks/use-rentals'
import { getErrorMessage } from '@/lib/api/errors'
import { periodLabel } from '@/lib/rentals'
import {
  downloadAgreementPdf,
  downloadInvoicePdf,
  downloadNoticePdf,
  downloadReceiptPdf,
} from '@/lib/pdf'
import { DashboardError } from '@/components/features/dashboard/query-state'
import {
  AgreementStatusBadge,
  InvoiceStatusBadge,
  NoticeStatusBadge,
  NoticeTypeBadge,
  PaymentStatusBadge,
} from '@/components/features/rentals/status-badges'
import { AgreementDocument } from '@/components/features/rentals/agreement-document'
import { PaymentModal } from '@/components/features/rentals/payment-modal'
import { SignatureModal } from '@/components/features/rentals/signature-modal'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Modal } from '@/components/ui/modal'
import { Textarea } from '@/components/ui/textarea'
import { cn, formatDate, formatRelativeDate, formatRent } from '@/lib/utils'

const tabs = [
  { value: 'overview', label: 'Overview' },
  { value: 'agreement', label: 'Rental Agreement' },
  { value: 'payments', label: 'Rent Payments' },
  { value: 'notices', label: 'Notices' },
  { value: 'documents', label: 'Documents' },
] as const

type Tab = (typeof tabs)[number]['value']

export default function TenantRentalDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { user } = useAuth()
  const agreementQuery = useAgreement(id, user?.id)
  const invoicesQuery = useAgreementInvoices(id, user?.id)
  const paymentsQuery = useTenantPayments(user?.id)
  const noticesQuery = useTenantNotices(user?.id)
  const reviewAgreement = useReviewAgreement(user?.id)
  const rejectAgreement = useRejectAgreement(user?.id)
  const readNotice = useReadNotice(user?.id)
  const acknowledgeNotice = useAcknowledgeNotice(user?.id)
  const disputeNotice = useDisputeNotice(user?.id)

  const [tab, setTab] = useState<Tab>('overview')
  const [signOpen, setSignOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [paymentInvoice, setPaymentInvoice] = useState<RentInvoice | null>(null)
  const [disputeNoticeId, setDisputeNoticeId] = useState<string | null>(null)
  const [disputeReason, setDisputeReason] = useState('')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const requested = new URLSearchParams(window.location.search).get('tab')
    if (requested && tabs.some((item) => item.value === requested)) {
      setTab(requested as Tab)
    }
  }, [id])

  const agreement = agreementQuery.data
  const invoices = useMemo(
    () => (invoicesQuery.data ?? []).slice().sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()),
    [invoicesQuery.data],
  )
  const payments = useMemo(
    () => (paymentsQuery.data ?? []).filter((payment) => payment.agreementId === id),
    [paymentsQuery.data, id],
  )
  const notices = useMemo(
    () => (noticesQuery.data ?? []).filter((notice) => notice.agreementId === id),
    [noticesQuery.data, id],
  )

  if (agreementQuery.isError) {
    return <DashboardError title="Could not load this rental" onRetry={() => void agreementQuery.refetch()} />
  }

  if (agreementQuery.isLoading || !agreement) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-52 animate-pulse rounded-lg bg-gray-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-gray-100" />
      </div>
    )
  }

  const openInvoices = invoices.filter((invoice) => invoice.status !== 'paid' && invoice.status !== 'cancelled')
  const outstanding = openInvoices.reduce((total, invoice) => total + Math.max(0, invoice.totalAmount - invoice.paidAmount), 0)
  const nextInvoice = openInvoices.slice().sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())[0]
  const tenantSigned = agreement.signatures.some(
    (signature) => signature.signerRole === 'tenant' && signature.versionNumber === agreement.currentVersion,
  )
  const canReview = agreement.status === 'sent'
  const canSign = tenantSigned === false && ['sent', 'reviewing'].includes(agreement.status)
  const canDecline = ['sent', 'reviewing'].includes(agreement.status)

  const handleReview = async () => {
    try {
      await reviewAgreement.mutateAsync(id)
      toast.success('Agreement marked as under review. Sign when you are ready.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not update the agreement.'))
    }
  }

  const handleReject = async () => {
    if (rejectReason.trim().length < 8) {
      toast.error('Explain why you are declining the agreement.')
      return
    }
    try {
      await rejectAgreement.mutateAsync({ id, reason: rejectReason })
      toast.success('Agreement declined. The landlord can contact you to discuss changes.')
      setRejectOpen(false)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not decline the agreement.'))
    }
  }

  const handleDispute = async () => {
    if (!disputeNoticeId || disputeReason.trim().length < 8) {
      toast.error('Explain why you are disputing this notice.')
      return
    }
    try {
      await disputeNotice.mutateAsync({ id: disputeNoticeId, reason: disputeReason })
      toast.success('Dispute recorded. The landlord can see your reason.')
      setDisputeNoticeId(null)
      setDisputeReason('')
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not record the dispute.'))
    }
  }

  const documentRows = [
    {
      key: `agreement-${agreement.id}`,
      title: `Rental agreement · ${agreement.property.title}`,
      type: 'Agreement',
      date: agreement.updatedAt,
      action: () => void downloadAgreementPdf(agreement),
    },
    ...invoices.map((invoice) => ({
      key: `invoice-${invoice.id}`,
      title: `Invoice ${invoice.invoiceNumber}`,
      type: 'Invoice',
      date: invoice.createdAt,
      action: () => void downloadInvoicePdf(invoice, agreement),
    })),
    ...payments
      .filter((payment) => payment.status === 'successful')
      .map((payment) => ({
        key: `payment-${payment.id}`,
        title: `Receipt ${payment.receiptNumber ?? payment.id.slice(-8)}`,
        type: 'Receipt',
        date: payment.paidAt ?? payment.createdAt,
        action: () => void downloadReceiptPdf(payment, invoices.find((invoice) => invoice.id === payment.invoiceId)),
      })),
    ...notices.map((notice) => ({
      key: `notice-${notice.id}`,
      title: notice.title,
      type: 'Notice',
      date: notice.issueDate,
      action: () => void downloadNoticePdf(notice),
    })),
  ]

  return (
    <div>
      <div className="mb-5">
        <Link href="/tenant/rentals" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          My rentals
        </Link>
      </div>

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{agreement.property.title}</h1>
            <AgreementStatusBadge status={agreement.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {agreement.property.address} · landlord {agreement.landlord.fullName}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canReview && (
            <Button variant="outline" size="sm" onClick={() => void handleReview()} disabled={reviewAgreement.isPending}>
              Start review
            </Button>
          )}
          {canSign && (
            <Button size="sm" onClick={() => setSignOpen(true)}>
              <FileSignature className="size-3.5" aria-hidden="true" />
              Sign agreement
            </Button>
          )}
          {nextInvoice && (
            <Button variant="outline" size="sm" onClick={() => setPaymentInvoice(nextInvoice)}>
              <Wallet className="size-3.5" aria-hidden="true" />
              Pay rent
            </Button>
          )}
        </div>
      </div>

      <div className="mb-6 flex gap-1 overflow-x-auto border-b border-border pb-px">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setTab(item.value)}
            aria-selected={tab === item.value}
            className={cn(
              'shrink-0 border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors',
              tab === item.value
                ? 'border-primary text-primary-dark'
                : 'border-transparent text-gray-500 hover:text-foreground',
            )}
          >
            {item.label}
            {item.value === 'notices' && notices.some((notice) => notice.status === 'sent' || notice.status === 'delivered') && (
              <span className="ml-1.5 inline-flex size-2 rounded-full bg-primary" />
            )}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Monthly rent" value={formatRent(agreement.terms.monthlyRent)} hint={`+ ${formatRent(agreement.terms.serviceCharge)} service charge`} icon={Wallet} />
            <SummaryCard label="Outstanding" value={formatRent(outstanding)} hint={`${openInvoices.length} open invoice(s)`} icon={ReceiptText} tone={outstanding > 0 ? 'red' : 'green'} />
            <SummaryCard label="Next due" value={nextInvoice ? formatDate(nextInvoice.dueDate) : 'All settled'} hint={nextInvoice ? formatRent(nextInvoice.totalAmount - nextInvoice.paidAmount) : 'No open invoices'} icon={CalendarClock} />
            <SummaryCard label="Outstanding since" value={formatDate(agreement.terms.startDate)} hint={`Ends ${formatDate(agreement.terms.endDate)}`} icon={FileCheck2} />
          </div>

          {agreement.status === 'sent' || agreement.status === 'reviewing' ? (
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-amber-900">Your signature is needed</p>
                  <p className="mt-0.5 text-xs leading-5 text-amber-700">
                    Review every term in the Rental Agreement tab. Sign only when you agree. You can decline and ask the landlord to revise.
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button size="sm" onClick={() => setSignOpen(true)}>Review & sign</Button>
                {canDecline && (
                  <Button size="sm" variant="outline" onClick={() => setRejectOpen(true)}>Decline</Button>
                )}
              </div>
            </div>
          ) : null}

          <div className="grid gap-6 xl:grid-cols-2">
            <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-foreground">Recent invoices</h2>
                <button type="button" onClick={() => setTab('payments')} className="text-xs font-semibold text-primary-dark hover:underline">
                  View all
                </button>
              </div>
              {invoices.length === 0 ? (
                <p className="mt-4 rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-muted-foreground">No invoices yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {invoices.slice(0, 4).map((invoice) => (
                    <li key={invoice.id} className="flex items-center justify-between gap-2 py-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{invoice.invoiceNumber}</p>
                        <p className="text-[11px] text-muted-foreground">Due {formatDate(invoice.dueDate)}</p>
                      </div>
                      <InvoiceStatusBadge status={invoice.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-foreground">Latest notices</h2>
                <button type="button" onClick={() => setTab('notices')} className="text-xs font-semibold text-primary-dark hover:underline">
                  View all
                </button>
              </div>
              {notices.length === 0 ? (
                <p className="mt-4 rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-muted-foreground">No notices yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-border">
                  {notices.slice(0, 4).map((notice) => (
                    <li key={notice.id} className="flex items-center justify-between gap-2 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">{notice.title}</p>
                        <p className="text-[11px] text-muted-foreground">{formatRelativeDate(notice.createdAt)}</p>
                      </div>
                      <NoticeStatusBadge status={notice.status} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}

      {tab === 'agreement' && (
        <div className="space-y-4">
          {canSign && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4">
              <p className="text-sm font-medium text-amber-900">
                Sign version {agreement.currentVersion} when you accept these terms.
              </p>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => setSignOpen(true)}>Sign</Button>
                {canDecline && (
                  <Button size="sm" variant="outline" onClick={() => setRejectOpen(true)}>Decline</Button>
                )}
              </div>
            </div>
          )}
          <AgreementDocument agreement={agreement} />
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <SummaryCard label="Outstanding" value={formatRent(outstanding)} hint="Open invoices" icon={Wallet} tone={outstanding > 0 ? 'red' : 'green'} />
            <SummaryCard label="Paid to date" value={formatRent(payments.filter((payment) => payment.status === 'successful').reduce((total, payment) => total + payment.amount, 0))} hint="Verified payments" icon={ReceiptText} />
            <SummaryCard label="Next due" value={nextInvoice ? formatDate(nextInvoice.dueDate) : 'All settled'} hint={nextInvoice ? formatRent(nextInvoice.totalAmount - nextInvoice.paidAmount) : 'No open balance'} icon={CalendarClock} />
          </div>

          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-bold text-foreground">Invoices</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Amounts are calculated by the server. Gateway-verified payments only.</p>
            </div>
            {invoices.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No invoices yet. They appear once the agreement is active.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-5 py-3 font-semibold">Invoice</th>
                      <th className="px-3 py-3 font-semibold">Period</th>
                      <th className="px-3 py-3 font-semibold">Due</th>
                      <th className="px-3 py-3 text-right font-semibold">Amount</th>
                      <th className="px-3 py-3 text-right font-semibold">Outstanding</th>
                      <th className="px-3 py-3 font-semibold">Status</th>
                      <th className="px-5 py-3 text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {invoices.map((invoice) => {
                      const due = Math.max(0, invoice.totalAmount - invoice.paidAmount)
                      return (
                        <tr key={invoice.id}>
                          <td className="px-5 py-3.5 font-medium text-foreground">{invoice.invoiceNumber}</td>
                          <td className="px-3 py-3.5 text-muted-foreground">{periodLabel(invoice.billingMonth, invoice.billingYear)}</td>
                          <td className="px-3 py-3.5 text-muted-foreground">{formatDate(invoice.dueDate)}</td>
                          <td className="px-3 py-3.5 text-right font-medium">{formatRent(invoice.totalAmount)}</td>
                          <td className="px-3 py-3.5 text-right font-semibold">{formatRent(due)}</td>
                          <td className="px-3 py-3.5"><InvoiceStatusBadge status={invoice.status} /></td>
                          <td className="px-5 py-3.5">
                            <div className="flex justify-end gap-1.5">
                              <Button variant="ghost" size="icon-sm" aria-label={`Download ${invoice.invoiceNumber}`} onClick={() => void downloadInvoicePdf(invoice, agreement)}>
                                <Download className="size-3.5" aria-hidden="true" />
                              </Button>
                              {invoice.status !== 'paid' && invoice.status !== 'cancelled' && (
                                <Button size="sm" onClick={() => setPaymentInvoice(invoice)}>Pay</Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-bold text-foreground">Payment history</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Successful, pending and failed attempts</p>
            </div>
            {payments.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No payments yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {payments.map((payment) => (
                  <li key={payment.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{formatRent(payment.amount)} · {payment.invoiceNumber}</p>
                      <p className="mt-0.5 text-[11px] capitalize text-muted-foreground">
                        {payment.method.replace('_', ' ')} · {payment.receiptNumber ?? 'Receipt pending'} · {payment.paidAt ? formatDate(payment.paidAt) : formatDate(payment.createdAt)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PaymentStatusBadge status={payment.status} />
                      {payment.status === 'successful' && (
                        <Button variant="outline" size="sm" onClick={() => void downloadReceiptPdf(payment, invoices.find((invoice) => invoice.id === payment.invoiceId))}>
                          <Download className="size-3.5" aria-hidden="true" />
                          Receipt
                        </Button>
                      )}
                      {['pending', 'processing'].includes(payment.status) && (
                        <Link href={`/payments/sandbox/${payment.id}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                          Resume
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {tab === 'notices' && (
        <div className="space-y-4">
          {notices.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-white px-6 py-14 text-center">
              <BellRing className="mx-auto size-8 text-gray-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-foreground">No notices</p>
              <p className="mt-1 text-sm text-muted-foreground">Rent reminders, maintenance and legal notices from your landlord appear here.</p>
            </div>
          ) : (
            notices.map((notice) => (
              <article key={notice.id} className="rounded-2xl border border-border bg-white p-5 shadow-soft">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-foreground">{notice.title}</h2>
                      <NoticeStatusBadge status={notice.status} />
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      <NoticeTypeBadge type={notice.noticeType} />
                      <span>Issued {formatDate(notice.issueDate)}</span>
                      <span>· Effective {formatDate(notice.effectiveDate)}</span>
                      {notice.responseDeadline && <span>· Respond by {formatDate(notice.responseDeadline)}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => void downloadNoticePdf(notice)}>
                      <Download className="size-3.5" aria-hidden="true" />
                      PDF
                    </Button>
                    {(notice.status === 'sent' || notice.status === 'delivered') && (
                      <Button variant="outline" size="sm" onClick={() => readNotice.mutate(notice.id)} disabled={readNotice.isPending}>
                        Mark read
                      </Button>
                    )}
                    {notice.status !== 'acknowledged' && notice.status !== 'expired' && (
                      <Button size="sm" onClick={() => acknowledgeNotice.mutate(notice.id)} disabled={acknowledgeNotice.isPending}>
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        Acknowledge
                      </Button>
                    )}
                    {notice.status !== 'disputed' && notice.status !== 'expired' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600"
                        onClick={() => {
                          setDisputeNoticeId(notice.id)
                          setDisputeReason('')
                        }}
                      >
                        Dispute
                      </Button>
                    )}
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-line rounded-xl bg-gray-50/80 px-4 py-3 text-sm leading-6 text-gray-600">
                  {notice.description}
                </p>
                {notice.disputeReason && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">Dispute: {notice.disputeReason}</p>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {tab === 'documents' && (
        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-bold text-foreground">Documents</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Your agreement, invoices, receipts and notices. Private to you and your landlord.</p>
          </div>
          {documentRows.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">No documents yet.</p>
          ) : (
            <ul className="divide-y divide-border">
              {documentRows.map((row) => (
                <li key={row.key} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-green-50 text-primary">
                      <FileText className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">{row.title}</p>
                      <p className="text-[11px] text-muted-foreground">{row.type} · {formatDate(row.date)}</p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={row.action}>
                    <Download className="size-3.5" aria-hidden="true" />
                    Download
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <Modal
        open={rejectOpen}
        onClose={() => setRejectOpen(false)}
        title="Decline rental agreement"
        description="Tell the landlord what needs to change. Declining does not create any payment obligation."
      >
        <div className="space-y-4">
          <Field label="Reason" htmlFor="decline-reason" required>
            <Textarea
              id="decline-reason"
              rows={4}
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="e.g. The proposed rent increase and 60-day notice period are not acceptable."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRejectOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={() => void handleReject()} disabled={rejectAgreement.isPending}>
              Decline agreement
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(disputeNoticeId)}
        onClose={() => setDisputeNoticeId(null)}
        title="Dispute notice"
        description="Record why you disagree with this notice. The landlord will see your reason and can respond."
      >
        <div className="space-y-4">
          <Field label="Reason" htmlFor="dispute-reason" required>
            <Textarea
              id="dispute-reason"
              rows={4}
              value={disputeReason}
              onChange={(event) => setDisputeReason(event.target.value)}
              placeholder="Explain the facts and any agreement terms or law you believe apply."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDisputeNoticeId(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => void handleDispute()} disabled={disputeNotice.isPending}>
              Record dispute
            </Button>
          </div>
        </div>
      </Modal>

      {paymentInvoice && (
        <PaymentModal
          invoice={paymentInvoice}
          allowPartial={agreement.terms.allowPartialPayments}
          open={Boolean(paymentInvoice)}
          onClose={() => setPaymentInvoice(null)}
        />
      )}

      <SignatureModal agreement={agreement} role="tenant" open={signOpen} onClose={() => setSignOpen(false)} />
    </div>
  )
}

function SummaryCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'green',
}: {
  label: string
  value: string
  hint: string
  icon: typeof Wallet
  tone?: 'green' | 'red' | 'blue'
}) {
  const tones = {
    green: 'bg-green-50 text-green-700',
    red: 'bg-red-50 text-red-700',
    blue: 'bg-blue-50 text-blue-700',
  }
  return (
    <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn('flex size-9 items-center justify-center rounded-xl', tones[tone])}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-extrabold tracking-tight text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  )
}
