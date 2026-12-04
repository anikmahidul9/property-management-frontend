'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CalendarClock,
  Download,
  FileText,
  Filter,
  Megaphone,
  ReceiptText,
  Search,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import type { InvoiceStatus } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import {
  useLandlordAgreements,
  useLandlordInvoices,
  useLandlordRentStats,
  useRemindInvoice,
} from '@/hooks/use-rentals'
import { getErrorMessage } from '@/lib/api/errors'
import { downloadInvoicePdf } from '@/lib/pdf'
import { INVOICE_STATUSES } from '@/types'
import {
  invoiceStatusLabel,
  monthLabel,
  periodLabel,
} from '@/lib/rentals'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { InvoiceStatusBadge } from '@/components/features/rentals/status-badges'
import { NoticeComposer } from '@/components/features/rentals/notice-composer'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Select } from '@/components/ui/select'
import { formatDate, formatRent } from '@/lib/utils'

const now = new Date()

export default function RentManagementPage() {
  const { user } = useAuth()
  const statsQuery = useLandlordRentStats(user?.id)
  const invoicesQuery = useLandlordInvoices(user?.id)
  const agreementsQuery = useLandlordAgreements(user?.id)
  const remindInvoice = useRemindInvoice(user?.id)

  const [propertyFilter, setPropertyFilter] = useState('all')
  const [tenantFilter, setTenantFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all')
  const [monthFilter, setMonthFilter] = useState('all')
  const [yearFilter, setYearFilter] = useState(String(now.getFullYear()))
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [noticeAgreementId, setNoticeAgreementId] = useState<string | undefined>()

  const invoices = useMemo(() => invoicesQuery.data ?? [], [invoicesQuery.data])
  const agreements = useMemo(() => agreementsQuery.data ?? [], [agreementsQuery.data])
  const stats = statsQuery.data

  const properties = useMemo(() => {
    const map = new Map<string, string>()
    agreements.forEach((agreement) => map.set(agreement.propertyId, agreement.property.title))
    return Array.from(map.entries())
  }, [agreements])

  const tenants = useMemo(() => {
    const map = new Map<string, string>()
    agreements.forEach((agreement) => map.set(agreement.tenantId, agreement.tenant.fullName))
    return Array.from(map.entries())
  }, [agreements])

  const years = useMemo(() => {
    const set = new Set<number>(invoices.map((invoice) => invoice.billingYear))
    set.add(now.getFullYear())
    return Array.from(set).sort((a, b) => b - a)
  }, [invoices])

  const filtered = useMemo(
    () =>
      invoices
        .filter((invoice) => (propertyFilter === 'all' ? true : invoice.propertyId === propertyFilter))
        .filter((invoice) => (tenantFilter === 'all' ? true : invoice.tenantId === tenantFilter))
        .filter((invoice) => (statusFilter === 'all' ? true : invoice.status === statusFilter))
        .filter((invoice) => (monthFilter === 'all' ? true : invoice.billingMonth === Number(monthFilter)))
        .filter((invoice) => (yearFilter === 'all' ? true : invoice.billingYear === Number(yearFilter)))
        .slice()
        .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()),
    [invoices, propertyFilter, tenantFilter, statusFilter, monthFilter, yearFilter],
  )

  const propertyRows = useMemo(() => {
    const map = new Map<
      string,
      {
        propertyId: string
        propertyTitle: string
        tenantName: string
        agreementId?: string
        expected: number
        collected: number
        outstanding: number
        overdue: number
        invoices: number
        nextDue?: string
      }
    >()

    filtered.forEach((invoice) => {
      const agreement = agreements.find((item) => item.id === invoice.agreementId)
      const existing = map.get(invoice.propertyId) ?? {
        propertyId: invoice.propertyId,
        propertyTitle: invoice.propertyTitle,
        tenantName: agreement?.tenant.fullName ?? 'Tenant',
        agreementId: invoice.agreementId,
        expected: 0,
        collected: 0,
        outstanding: 0,
        overdue: 0,
        invoices: 0,
      }
      existing.expected += invoice.totalAmount
      existing.collected += invoice.paidAmount
      existing.outstanding += Math.max(0, invoice.totalAmount - invoice.paidAmount)
      if (invoice.status === 'overdue') {
        existing.overdue += Math.max(0, invoice.totalAmount - invoice.paidAmount)
      }
      existing.invoices += 1
      if (
        !existing.nextDue ||
        new Date(invoice.dueDate).getTime() < new Date(existing.nextDue).getTime()
      ) {
        if (invoice.status !== 'paid') existing.nextDue = invoice.dueDate
      }
      map.set(invoice.propertyId, existing)
    })

    return Array.from(map.values()).sort((a, b) => b.outstanding - a.outstanding)
  }, [filtered, agreements])

  const handleRemind = async (invoiceId: string, invoiceNumber: string) => {
    try {
      await remindInvoice.mutateAsync(invoiceId)
      toast.success(`Rent reminder sent for ${invoiceNumber}.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not send the reminder.'))
    }
  }

  const openNotice = (agreementId?: string) => {
    setNoticeAgreementId(agreementId)
    setNoticeOpen(true)
  }

  return (
    <div>
      <DashboardPageIntro
        title="Rent management"
        description="Track expected rent, collections, outstanding balances and overdue payments across every property."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => openNotice()}>
              <Megaphone className="size-4" aria-hidden="true" />
              Send notice
            </Button>
            <Link
              href="/dashboard/reports"
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-3.5 text-[13px] font-semibold text-white hover:bg-primary-dark"
            >
              <ReceiptText className="size-3.5" aria-hidden="true" />
              Monthly report
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Expected this month"
          value={formatRent(stats?.expectedMonthlyRent ?? 0)}
          icon={Wallet}
          tone="green"
          hint="Rent + service charge"
        />
        <StatCard
          label="Collected this month"
          value={formatRent(stats?.collectedThisMonth ?? 0)}
          icon={ReceiptText}
          tone="blue"
          hint="Verified payments"
        />
        <StatCard
          label="Outstanding"
          value={formatRent(stats?.outstanding ?? 0)}
          icon={FileText}
          tone={(stats?.outstanding ?? 0) > 0 ? 'amber' : 'green'}
          hint="Open invoices"
        />
        <StatCard
          label="Overdue"
          value={formatRent(stats?.overdue ?? 0)}
          icon={AlertTriangle}
          tone={(stats?.overdue ?? 0) > 0 ? 'red' : 'green'}
          hint={`${stats?.activeRentals ?? 0} active rental(s)`}
        />
      </div>

      <section className="mt-8 rounded-2xl border border-border bg-white p-5 shadow-soft">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <Filter className="size-3.5" aria-hidden="true" />
            Filters
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            <Select
              aria-label="Filter by property"
              value={propertyFilter}
              onChange={(event) => setPropertyFilter(event.target.value)}
              className="h-9 w-auto min-w-36"
            >
              <option value="all">All properties</option>
              {properties.map(([id, title]) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by tenant"
              value={tenantFilter}
              onChange={(event) => setTenantFilter(event.target.value)}
              className="h-9 w-auto min-w-36"
            >
              <option value="all">All tenants</option>
              {tenants.map(([id, name]) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as 'all' | InvoiceStatus)}
              className="h-9 w-auto min-w-32"
            >
              <option value="all">All statuses</option>
              {INVOICE_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {invoiceStatusLabel[status]}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by month"
              value={monthFilter}
              onChange={(event) => setMonthFilter(event.target.value)}
              className="h-9 w-auto min-w-28"
            >
              <option value="all">All months</option>
              {Array.from({ length: 12 }).map((_, index) => (
                <option key={index} value={index + 1}>
                  {monthLabel(index + 1)}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by year"
              value={yearFilter}
              onChange={(event) => setYearFilter(event.target.value)}
              className="h-9 w-auto min-w-24"
            >
              <option value="all">All years</option>
              {years.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          Showing {filtered.length} invoice(s) · {formatRent(filtered.reduce((total, invoice) => total + Math.max(0, invoice.totalAmount - invoice.paidAmount), 0))} outstanding in this view.
        </p>
      </section>

      {invoicesQuery.isError ? (
        <div className="mt-6">
          <DashboardError title="Could not load rent invoices" onRetry={() => void invoicesQuery.refetch()} />
        </div>
      ) : invoicesQuery.isLoading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-40 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : propertyRows.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Search}
            title="No rent records in this view"
            description={
              invoices.length === 0
                ? 'Invoices appear automatically once a rental agreement becomes active.'
                : 'Try clearing the filters to see the rest of your rent records.'
            }
            action={
              invoices.length > 0 ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setPropertyFilter('all')
                    setTenantFilter('all')
                    setStatusFilter('all')
                    setMonthFilter('all')
                    setYearFilter('all')
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Link href="/dashboard/agreements" className="text-sm font-semibold text-primary-dark hover:underline">
                  Review agreements
                </Link>
              )
            }
          />
        </div>
      ) : (
        <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <div className="border-b border-border px-5 py-4">
            <h2 className="text-base font-bold text-foreground">Property-wise rent</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Collection and outstanding by property for the selected filters.</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3 font-semibold">Property / tenant</th>
                  <th className="px-3 py-3 text-right font-semibold">Expected</th>
                  <th className="px-3 py-3 text-right font-semibold">Collected</th>
                  <th className="px-3 py-3 text-right font-semibold">Outstanding</th>
                  <th className="px-3 py-3 font-semibold">Next due</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {propertyRows.map((row) => (
                  <tr key={row.propertyId}>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-foreground">{row.propertyTitle}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">{row.tenantName} · {row.invoices} invoice(s)</p>
                    </td>
                    <td className="px-3 py-3.5 text-right font-medium">{formatRent(row.expected)}</td>
                    <td className="px-3 py-3.5 text-right font-medium text-green-700">{formatRent(row.collected)}</td>
                    <td className="px-3 py-3.5 text-right font-semibold">
                      <span className={row.outstanding > 0 ? 'text-red-600' : 'text-foreground'}>{formatRent(row.outstanding)}</span>
                      {row.overdue > 0 && (
                        <span className="mt-0.5 block text-[10px] font-medium text-red-500">{formatRent(row.overdue)} overdue</span>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-muted-foreground">{row.nextDue ? formatDate(row.nextDue) : 'Settled'}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" onClick={() => openNotice(row.agreementId)}>
                          <Megaphone className="size-3.5" aria-hidden="true" />
                          Notice
                        </Button>
                        <Link
                          href={row.agreementId ? `/dashboard/agreements/${row.agreementId}` : '/dashboard/agreements'}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary-soft px-3 text-[13px] font-semibold text-primary-dark hover:bg-green-100"
                        >
                          Open
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-foreground">Invoices</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Download, remind or open the rental for each invoice.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <CalendarClock className="size-3.5" aria-hidden="true" />
            {monthFilter === 'all' ? 'All months' : monthLabel(Number(monthFilter))} {yearFilter === 'all' ? '' : yearFilter}
          </span>
        </div>
        {filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">No invoices match these filters.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-3 font-semibold">Invoice</th>
                  <th className="px-3 py-3 font-semibold">Property · tenant</th>
                  <th className="px-3 py-3 font-semibold">Period</th>
                  <th className="px-3 py-3 font-semibold">Due</th>
                  <th className="px-3 py-3 text-right font-semibold">Amount</th>
                  <th className="px-3 py-3 text-right font-semibold">Outstanding</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((invoice) => {
                  const outstanding = Math.max(0, invoice.totalAmount - invoice.paidAmount)
                  const agreement = agreements.find((item) => item.id === invoice.agreementId)
                  return (
                    <tr key={invoice.id}>
                      <td className="px-5 py-3.5 font-medium text-foreground">{invoice.invoiceNumber}</td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-foreground">{invoice.propertyTitle}</p>
                        <p className="text-[11px] text-muted-foreground">{agreement?.tenant.fullName ?? 'Tenant'}</p>
                      </td>
                      <td className="px-3 py-3.5 text-muted-foreground">{periodLabel(invoice.billingMonth, invoice.billingYear)}</td>
                      <td className="px-3 py-3.5 text-muted-foreground">{formatDate(invoice.dueDate)}</td>
                      <td className="px-3 py-3.5 text-right font-medium">{formatRent(invoice.totalAmount)}</td>
                      <td className="px-3 py-3.5 text-right font-semibold">{formatRent(outstanding)}</td>
                      <td className="px-3 py-3.5">
                        <InvoiceStatusBadge status={invoice.status} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Download ${invoice.invoiceNumber}`}
                            onClick={() => void downloadInvoicePdf(invoice, agreement)}
                          >
                            <Download className="size-3.5" aria-hidden="true" />
                          </Button>
                          {invoice.status !== 'paid' && invoice.status !== 'cancelled' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => void handleRemind(invoice.id, invoice.invoiceNumber)}
                              disabled={remindInvoice.isPending}
                            >
                              <BellRing className="size-3.5" aria-hidden="true" />
                              Remind
                            </Button>
                          )}
                          {agreement && (
                            <Link
                              href={`/dashboard/agreements/${agreement.id}`}
                              className="inline-flex h-9 items-center rounded-xl px-2.5 text-[13px] font-semibold text-primary-dark hover:bg-green-50"
                            >
                              View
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
        )}
      </section>

      <NoticeComposer
        agreements={agreements}
        landlordId={user?.id}
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        defaultAgreementId={noticeAgreementId}
      />
    </div>
  )
}
