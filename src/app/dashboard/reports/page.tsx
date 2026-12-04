'use client'

import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Download,
  FileSpreadsheet,
  ReceiptText,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useMonthlyRentReport } from '@/hooks/use-rentals'
import { downloadReportPdf } from '@/lib/pdf'
import {
  monthLabel,
  periodLabel,
  toCsv,
  downloadTextFile,
  invoiceStatusLabel,
} from '@/lib/rentals'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { InvoiceStatusBadge } from '@/components/features/rentals/status-badges'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Select } from '@/components/ui/select'
import { formatDate, formatNumber, formatRent } from '@/lib/utils'
import { cn } from '@/lib/utils'

const now = new Date()

export default function ReportsPage() {
  const { user } = useAuth()
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [year, setYear] = useState(now.getFullYear())
  const reportQuery = useMonthlyRentReport(user?.id, month, year)

  const report = reportQuery.data
  const years = useMemo(() => {
    const base = now.getFullYear()
    return [base, base - 1, base - 2]
  }, [])

  const maxSeries = useMemo(
    () => Math.max(1, ...(report?.monthlySeries.map((item) => Math.max(item.expected, item.collected)) ?? [1])),
    [report],
  )

  const handleCsv = () => {
    if (!report) return
    const rows: Array<Array<string | number>> = [
      ['Nibash monthly rent report', periodLabel(report.month, report.year)],
      [],
      ['Summary'],
      ['Expected', report.expected],
      ['Collected', report.collected],
      ['Outstanding', report.outstanding],
      ['Overdue', report.overdue],
      [],
      ['Property', 'Tenant', 'Due date', 'Rent', 'Paid', 'Outstanding', 'Status'],
      ...report.rows.map((row) => [
        row.propertyTitle,
        row.tenantName,
        formatDate(row.dueDate),
        row.monthlyRent,
        row.paidAmount,
        row.outstanding,
        invoiceStatusLabel[row.status],
      ]),
    ]
    downloadTextFile(`nibash-rent-report-${report.year}-${String(report.month).padStart(2, '0')}.csv`, toCsv(rows))
  }

  return (
    <div>
      <DashboardPageIntro
        title="Reports"
        description="Monthly expected rent, collections, outstanding and overdue balances — per property and per tenant."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleCsv} disabled={!report}>
              <FileSpreadsheet className="size-4" aria-hidden="true" />
              CSV
            </Button>
            <Button size="sm" onClick={() => report && void downloadReportPdf(report)} disabled={!report}>
              <Download className="size-4" aria-hidden="true" />
              PDF
            </Button>
          </>
        }
      />

      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-white p-5 shadow-soft">
        <div>
          <label htmlFor="report-month" className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Month
          </label>
          <Select
            id="report-month"
            value={month}
            onChange={(event) => setMonth(Number(event.target.value))}
            className="mt-1 h-9 w-36"
          >
            {Array.from({ length: 12 }).map((_, index) => (
              <option key={index} value={index + 1}>
                {monthLabel(index + 1)}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="report-year" className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Year
          </label>
          <Select
            id="report-year"
            value={year}
            onChange={(event) => setYear(Number(event.target.value))}
            className="mt-1 h-9 w-28"
          >
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </Select>
        </div>
        <p className="ml-auto inline-flex items-center gap-1.5 text-xs text-muted-foreground">
          <CalendarClock className="size-3.5" aria-hidden="true" />
          Report for {periodLabel(month, year)}
        </p>
      </div>

      {reportQuery.isError ? (
        <DashboardError title="Could not build the report" onRetry={() => void reportQuery.refetch()} />
      ) : reportQuery.isLoading || !report ? (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-28 animate-pulse rounded-2xl bg-gray-100" />
            ))}
          </div>
          <div className="h-80 animate-pulse rounded-2xl bg-gray-100" />
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Expected" value={formatRent(report.expected)} icon={Wallet} tone="green" hint="Rent for the month" />
            <StatCard label="Collected" value={formatRent(report.collected)} icon={ReceiptText} tone="blue" hint="Verified payments" />
            <StatCard label="Outstanding" value={formatRent(report.outstanding)} icon={BarChart3} tone={report.outstanding > 0 ? 'amber' : 'green'} hint="Still to collect" />
            <StatCard label="Overdue" value={formatRent(report.overdue)} icon={AlertTriangle} tone={report.overdue > 0 ? 'red' : 'green'} hint="Past due date" />
          </div>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-foreground">Collection trend</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Expected vs collected over the last six months.</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-green-200" /> Expected</span>
                <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" /> Collected</span>
              </div>
            </div>
            <ul className="mt-5 grid grid-cols-6 items-end gap-2 sm:gap-4">
              {report.monthlySeries.map((item) => {
                const expectedHeight = Math.max(4, Math.round((item.expected / maxSeries) * 160))
                const collectedHeight = Math.max(4, Math.round((item.collected / maxSeries) * 160))
                return (
                  <li key={`${item.year}-${item.month}`} className="flex flex-col items-center gap-2">
                    <div className="flex h-40 w-full items-end justify-center gap-1">
                      <div
                        className="w-1/2 max-w-3 rounded-t bg-green-200"
                        style={{ height: expectedHeight }}
                        title={`Expected ${formatRent(item.expected)}`}
                      />
                      <div
                        className="w-1/2 max-w-3 rounded-t bg-primary"
                        style={{ height: collectedHeight }}
                        title={`Collected ${formatRent(item.collected)}`}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-muted-foreground">{monthLabel(item.month)}</span>
                    <span className="text-[10px] text-gray-400">{formatNumber(item.collected)}</span>
                  </li>
                )
              })}
            </ul>
          </section>

          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            <div className="border-b border-border px-5 py-4">
              <h2 className="text-base font-bold text-foreground">Property-wise collection</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Invoices generated for {periodLabel(report.month, report.year)}.</p>
            </div>
            {report.rows.length === 0 ? (
              <EmptyState
                icon={BarChart3}
                title="No rent activity this month"
                description="There are no invoices for the selected period. Invoices are generated automatically for active agreements."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                      <th className="px-5 py-3 font-semibold">Property</th>
                      <th className="px-3 py-3 font-semibold">Tenant</th>
                      <th className="px-3 py-3 font-semibold">Due date</th>
                      <th className="px-3 py-3 text-right font-semibold">Rent</th>
                      <th className="px-3 py-3 text-right font-semibold">Paid</th>
                      <th className="px-3 py-3 text-right font-semibold">Outstanding</th>
                      <th className="px-5 py-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {report.rows.map((row) => (
                      <tr key={`${row.agreementId}-${row.dueDate}`}>
                        <td className="px-5 py-3.5 font-medium text-foreground">{row.propertyTitle}</td>
                        <td className="px-3 py-3.5 text-muted-foreground">{row.tenantName}</td>
                        <td className="px-3 py-3.5 text-muted-foreground">{formatDate(row.dueDate)}</td>
                        <td className="px-3 py-3.5 text-right">{formatRent(row.monthlyRent)}</td>
                        <td className="px-3 py-3.5 text-right text-green-700">{formatRent(row.paidAmount)}</td>
                        <td className="px-3 py-3.5 text-right font-semibold">{formatRent(row.outstanding)}</td>
                        <td className="px-5 py-3.5"><InvoiceStatusBadge status={row.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            <div className="border-b border-border px-5 py-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                <UsersRound className="size-4 text-primary" aria-hidden="true" />
                Tenant-wise payments
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Grouped by tenant for the selected month.</p>
            </div>
            {report.tenants.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-muted-foreground">No tenant payments this month.</p>
            ) : (
              <ul className="divide-y divide-border">
                {report.tenants.map((tenant) => {
                  const ratio = tenant.expected > 0 ? Math.round((tenant.collected / tenant.expected) * 100) : 0
                  return (
                    <li key={tenant.tenantId} className="px-5 py-4">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{tenant.tenantName}</p>
                          <p className="text-[11px] text-muted-foreground">{tenant.properties} invoice(s)</p>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-right text-sm">
                          <div>
                            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Expected</p>
                            <p className="font-medium">{formatRent(tenant.expected)}</p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Collected</p>
                            <p className="font-medium text-green-700">{formatRent(tenant.collected)}</p>
                          </div>
                          <div>
                            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Outstanding</p>
                            <p className={cn('font-medium', tenant.outstanding > 0 ? 'text-red-600' : 'text-foreground')}>
                              {formatRent(tenant.outstanding)}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-gray-100">
                        <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, ratio)}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
