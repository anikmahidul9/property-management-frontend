'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  Filter,
  ReceiptText,
  Search,
  Wallet,
} from 'lucide-react'
import type { PaymentStatus } from '@/types'
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import { useLandlordAgreements, useLandlordPayments } from '@/hooks/use-rentals'
import { downloadReceiptPdf } from '@/lib/pdf'
import { paymentMethodLabel, paymentStatusLabel, periodLabel } from '@/lib/rentals'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { PaymentStatusBadge } from '@/components/features/rentals/status-badges'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { formatDate, formatRent } from '@/lib/utils'

export default function LandlordPaymentsPage() {
  const { user } = useAuth()
  const paymentsQuery = useLandlordPayments(user?.id)
  const agreementsQuery = useLandlordAgreements(user?.id)

  const [query, setQuery] = useState('')
  const [methodFilter, setMethodFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all')
  const [propertyFilter, setPropertyFilter] = useState('all')

  const payments = useMemo(() => paymentsQuery.data ?? [], [paymentsQuery.data])
  const agreements = useMemo(() => agreementsQuery.data ?? [], [agreementsQuery.data])

  const properties = useMemo(() => {
    const map = new Map<string, string>()
    payments.forEach((payment) => map.set(payment.propertyId, payment.propertyTitle))
    return Array.from(map.entries())
  }, [payments])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return payments
      .filter((payment) => (methodFilter === 'all' ? true : payment.method === methodFilter))
      .filter((payment) => (statusFilter === 'all' ? true : payment.status === statusFilter))
      .filter((payment) => (propertyFilter === 'all' ? true : payment.propertyId === propertyFilter))
      .filter((payment) =>
        term
          ? payment.invoiceNumber.toLowerCase().includes(term) ||
            payment.propertyTitle.toLowerCase().includes(term) ||
            (payment.receiptNumber ?? '').toLowerCase().includes(term)
          : true,
      )
      .slice()
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }, [payments, methodFilter, statusFilter, propertyFilter, query])

  const successful = payments.filter((payment) => payment.status === 'successful')
  const collected = successful.reduce((total, payment) => total + payment.amount, 0)
  const refunded = payments.reduce((total, payment) => total + (payment.refundedAmount ?? 0), 0)
  const pending = payments.filter((payment) => ['pending', 'processing'].includes(payment.status))

  return (
    <div>
      <DashboardPageIntro
        title="Payments"
        description="Every rent payment attempt with its gateway reference, status and receipt. Successful payments are verified server-side."
        actions={
          <Link
            href="/dashboard/rent-management"
            className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-3.5 text-[13px] font-semibold text-white hover:bg-primary-dark"
          >
            <Wallet className="size-3.5" aria-hidden="true" />
            Rent management
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Successful payments" value={successful.length} icon={CheckCircle2} tone="green" hint="Verified by gateway" />
        <StatCard label="Collected" value={formatRent(collected)} icon={ReceiptText} tone="blue" hint="All time" />
        <StatCard label="Pending" value={pending.length} icon={CreditCard} tone={pending.length > 0 ? 'amber' : 'green'} hint="Awaiting confirmation" />
        <StatCard label="Refunded" value={formatRent(refunded)} icon={Download} tone="gray" hint="Processed refunds" />
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Filter className="size-3.5" aria-hidden="true" />
            Filters
          </span>
          <div className="relative ml-auto w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search invoice or receipt"
              aria-label="Search payments"
              className="h-9 pl-9"
            />
          </div>
          <Select aria-label="Filter by method" value={methodFilter} onChange={(event) => setMethodFilter(event.target.value)} className="h-9 w-auto">
            <option value="all">All methods</option>
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {paymentMethodLabel[method]}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | PaymentStatus)}
            className="h-9 w-auto"
          >
            <option value="all">All statuses</option>
            {PAYMENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {paymentStatusLabel[status]}
              </option>
            ))}
          </Select>
          <Select aria-label="Filter by property" value={propertyFilter} onChange={(event) => setPropertyFilter(event.target.value)} className="h-9 w-auto">
            <option value="all">All properties</option>
            {properties.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </Select>
        </div>
      </section>

      {paymentsQuery.isError ? (
        <div className="mt-6">
          <DashboardError title="Could not load payments" onRetry={() => void paymentsQuery.refetch()} />
        </div>
      ) : paymentsQuery.isLoading ? (
        <div className="mt-6 space-y-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={ReceiptText}
            title={payments.length === 0 ? 'No payments yet' : 'No payments match these filters'}
            description={
              payments.length === 0
                ? 'When a tenant pays rent online, the verified payment and receipt appear here.'
                : 'Try clearing a filter or searching for another invoice number.'
            }
            action={
              payments.length > 0 ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setQuery('')
                    setMethodFilter('all')
                    setStatusFilter('all')
                    setPropertyFilter('all')
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Link href="/dashboard/rent-management" className="text-sm font-semibold text-primary-dark hover:underline">
                  View rent management
                </Link>
              )
            }
          />
        </div>
      ) : (
        <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3 font-semibold">Payment</th>
                  <th className="px-3 py-3 font-semibold">Property</th>
                  <th className="px-3 py-3 font-semibold">Invoice</th>
                  <th className="px-3 py-3 font-semibold">Method</th>
                  <th className="px-3 py-3 font-semibold">Date</th>
                  <th className="px-3 py-3 text-right font-semibold">Amount</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((payment) => {
                  const agreement = agreements.find((item) => item.id === payment.agreementId)
                  return (
                    <tr key={payment.id}>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-foreground">{payment.receiptNumber ?? 'Receipt pending'}</p>
                        <p className="truncate font-mono text-[10px] text-gray-400" title={payment.gatewayTransactionId}>
                          {payment.gatewayTransactionId ?? 'No gateway reference'}
                        </p>
                      </td>
                      <td className="px-3 py-3.5 text-muted-foreground">{payment.propertyTitle}</td>
                      <td className="px-3 py-3.5 text-muted-foreground">{payment.invoiceNumber}</td>
                      <td className="px-3 py-3.5 capitalize text-muted-foreground">{paymentMethodLabel[payment.method]}</td>
                      <td className="px-3 py-3.5 text-muted-foreground">{formatDate(payment.paidAt ?? payment.createdAt)}</td>
                      <td className="px-3 py-3.5 text-right font-semibold text-foreground">{formatRent(payment.amount)}</td>
                      <td className="px-3 py-3.5">
                        <PaymentStatusBadge status={payment.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          {payment.status === 'successful' && (
                            <Button variant="outline" size="sm" onClick={() => void downloadReceiptPdf(payment)}>
                              <Download className="size-3.5" aria-hidden="true" />
                              Receipt
                            </Button>
                          )}
                          {agreement && (
                            <Link
                              href={`/dashboard/agreements/${agreement.id}`}
                              className="inline-flex h-9 items-center gap-1 rounded-xl px-2.5 text-[13px] font-semibold text-primary-dark hover:bg-green-50"
                            >
                              Open
                              <ArrowRight className="size-3.5" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
