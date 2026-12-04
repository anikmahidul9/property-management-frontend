'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  Building2,
  CreditCard,
  Download,
  Landmark,
  LockKeyhole,
  ShieldCheck,
  Smartphone,
  Wallet,
} from 'lucide-react'
import type { RentInvoice } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import { useAgreement, useAgreementInvoices, useTenantPayments } from '@/hooks/use-rentals'
import { downloadInvoicePdf, downloadReceiptPdf } from '@/lib/pdf'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { InvoiceStatusBadge, PaymentStatusBadge } from '@/components/features/rentals/status-badges'
import { PaymentModal } from '@/components/features/rentals/payment-modal'
import { Button } from '@/components/ui/button'
import { formatDate, formatRent } from '@/lib/utils'

export default function TenantPaymentsPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const { user } = useAuth()
  const agreementQuery = useAgreement(id, user?.id)
  const invoicesQuery = useAgreementInvoices(id, user?.id)
  const paymentsQuery = useTenantPayments(user?.id)
  const [selected, setSelected] = useState<RentInvoice | null>(null)

  const invoices = useMemo(
    () => (invoicesQuery.data ?? []).slice().sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()),
    [invoicesQuery.data],
  )
  const payments = useMemo(
    () => (paymentsQuery.data ?? []).filter((payment) => payment.agreementId === id),
    [paymentsQuery.data, id],
  )
  const openInvoices = invoices.filter((invoice) => invoice.status !== 'paid' && invoice.status !== 'cancelled')
  const outstanding = openInvoices.reduce((total, invoice) => total + Math.max(0, invoice.totalAmount - invoice.paidAmount), 0)

  if (agreementQuery.isError) {
    return <DashboardError title="Could not load your payment details" onRetry={() => void agreementQuery.refetch()} />
  }

  if (agreementQuery.isLoading || !agreementQuery.data) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-56 animate-pulse rounded-lg bg-gray-200" />
        <div className="h-80 animate-pulse rounded-2xl bg-gray-100" />
      </div>
    )
  }

  const agreement = agreementQuery.data

  return (
    <div>
      <div className="mb-5">
        <Link href={`/tenant/rentals/${id}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to rental
        </Link>
      </div>

      <div className="mb-6">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">Pay rent</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {agreement.property.title} · landlord {agreement.landlord.fullName}
        </p>
      </div>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
          <p className="text-sm text-muted-foreground">Outstanding balance</p>
          <p className={`mt-2 text-3xl font-extrabold ${outstanding > 0 ? 'text-foreground' : 'text-green-700'}`}>{formatRent(outstanding)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{openInvoices.length} open invoice(s)</p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
          <p className="text-sm text-muted-foreground">Monthly rent</p>
          <p className="mt-2 text-3xl font-extrabold text-foreground">{formatRent(agreement.terms.monthlyRent)}</p>
          <p className="mt-1 text-xs text-muted-foreground">Due day {agreement.terms.rentDueDay} · service charge {formatRent(agreement.terms.serviceCharge)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
          <p className="text-sm text-muted-foreground">Partial payments</p>
          <p className="mt-2 text-3xl font-extrabold text-foreground">{agreement.terms.allowPartialPayments ? 'Allowed' : 'Not allowed'}</p>
          <p className="mt-1 text-xs text-muted-foreground">The server recalculates every amount</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,1fr)]">
        <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-bold text-foreground">Invoices to pay</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Choose an invoice, review the amount, then open the hosted checkout.</p>
          </div>
          {openInvoices.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <ShieldCheck className="mx-auto size-8 text-primary" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-foreground">Nothing due right now</p>
              <p className="mt-1 text-sm text-muted-foreground">Your open invoices are settled. Paid invoices are listed below.</p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {openInvoices.map((invoice) => {
                const due = Math.max(0, invoice.totalAmount - invoice.paidAmount)
                return (
                  <li key={invoice.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-foreground">{invoice.invoiceNumber}</p>
                        <InvoiceStatusBadge status={invoice.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Due {formatDate(invoice.dueDate)} · total {formatRent(invoice.totalAmount)} · paid {formatRent(invoice.paidAmount)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <p className="mr-1 text-sm font-bold text-foreground">{formatRent(due)}</p>
                      <Button variant="outline" size="icon-sm" aria-label={`Download ${invoice.invoiceNumber}`} onClick={() => void downloadInvoicePdf(invoice, agreement)}>
                        <Download className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button size="sm" onClick={() => setSelected(invoice)}>
                        <CreditCard className="size-3.5" aria-hidden="true" />
                        Pay
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}

          <div className="border-t border-border px-5 py-4">
            <h3 className="text-sm font-bold text-foreground">Accepted payment methods</h3>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {[
                { label: 'bKash', icon: Smartphone },
                { label: 'Nagad', icon: Smartphone },
                { label: 'Rocket', icon: Smartphone },
                { label: 'Bank transfer', icon: Landmark },
                { label: 'Debit / credit card', icon: CreditCard },
              ].map(({ label, icon: Icon }) => (
                <div key={label} className="flex items-center gap-2 rounded-xl border border-border px-3.5 py-2.5 text-sm text-gray-700">
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-green-200 bg-green-50 p-5">
            <h2 className="flex items-center gap-2 text-sm font-bold text-green-900">
              <LockKeyhole className="size-4" aria-hidden="true" />
              How your payment is protected
            </h2>
            <ul className="mt-3 space-y-2 text-xs leading-5 text-green-800">
              <li>• Amounts are calculated by the backend, never trusted from the browser.</li>
              <li>• Checkout is hosted by the payment provider.</li>
              <li>• Callbacks and signatures are verified server-to-server.</li>
              <li>• A browser redirect alone never marks an invoice paid.</li>
              <li>• Nibash never stores card numbers, PINs or OTPs.</li>
            </ul>
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
            <h2 className="text-base font-bold text-foreground">Payment history</h2>
            {payments.length === 0 ? (
              <p className="mt-3 rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-muted-foreground">No payments yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {payments.map((payment) => (
                  <li key={payment.id} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">{formatRent(payment.amount)}</p>
                      <PaymentStatusBadge status={payment.status} />
                    </div>
                    <p className="mt-0.5 text-[11px] capitalize text-muted-foreground">
                      {payment.method.replace('_', ' ')} · {payment.paidAt ? formatDate(payment.paidAt) : formatDate(payment.createdAt)}
                    </p>
                    {payment.status === 'successful' && (
                      <button
                        type="button"
                        onClick={() => void downloadReceiptPdf(payment, invoices.find((invoice) => invoice.id === payment.invoiceId))}
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary-dark hover:underline"
                      >
                        <Download className="size-3" aria-hidden="true" />
                        Download receipt
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2 rounded-2xl border border-border bg-white px-5 py-4 text-xs text-muted-foreground shadow-soft">
        <Building2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
        This payment page is for invoice {agreement.property.title}. Rent is only payable after both parties sign the agreement.
        <Wallet className="ml-auto hidden size-4 shrink-0 text-primary sm:block" aria-hidden="true" />
      </div>

      {selected && (
        <PaymentModal
          invoice={selected}
          allowPartial={agreement.terms.allowPartialPayments}
          open={Boolean(selected)}
          onClose={() => setSelected(null)}
        />
      )}
    </div>
  )
}
