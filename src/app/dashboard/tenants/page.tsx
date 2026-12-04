'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  CalendarClock,
  Mail,
  Megaphone,
  Phone,
  Search,
  UsersRound,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useLandlordActiveRentals } from '@/hooks/use-rentals'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { NoticeComposer } from '@/components/features/rentals/notice-composer'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { formatDate, formatRent } from '@/lib/utils'

export default function ActiveTenantsPage() {
  const { user } = useAuth()
  const rentalsQuery = useLandlordActiveRentals(user?.id)
  const [query, setQuery] = useState('')
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [noticeAgreementId, setNoticeAgreementId] = useState<string | undefined>()

  const rentals = useMemo(() => rentalsQuery.data ?? [], [rentalsQuery.data])
  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    if (!term) return rentals
    return rentals.filter(
      (rental) =>
        rental.agreement.tenant.fullName.toLowerCase().includes(term) ||
        rental.agreement.property.title.toLowerCase().includes(term) ||
        rental.agreement.tenant.email.toLowerCase().includes(term),
    )
  }, [rentals, query])

  const totalRent = rentals.reduce(
    (total, rental) => total + rental.agreement.terms.monthlyRent + rental.agreement.terms.serviceCharge,
    0,
  )
  const totalOutstanding = rentals.reduce((total, rental) => total + rental.outstanding, 0)

  const openNotice = (agreementId: string) => {
    setNoticeAgreementId(agreementId)
    setNoticeOpen(true)
  }

  return (
    <div>
      <DashboardPageIntro
        title="Active tenants"
        description="Every signed, active tenancy with its rent, next payment and outstanding balance."
        actions={
          <Button variant="outline" size="sm" onClick={() => openNotice(rentals[0]?.agreement.id ?? '')}>
            <Megaphone className="size-4" aria-hidden="true" />
            Send notice
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active tenancies" value={rentals.length} icon={UsersRound} tone="green" hint="Signed and running" />
        <StatCard label="Monthly rent roll" value={formatRent(totalRent)} icon={Wallet} tone="blue" hint="Rent + service charge" />
        <StatCard label="Outstanding" value={formatRent(totalOutstanding)} icon={Building2} tone={totalOutstanding > 0 ? 'amber' : 'green'} hint="Across tenants" />
        <StatCard
          label="Awaiting next rent"
          value={rentals.filter((rental) => Boolean(rental.nextInvoice)).length}
          icon={CalendarClock}
          tone="violet"
          hint="Open invoices"
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search tenant, property or email"
            aria-label="Search active tenants"
            className="pl-9"
          />
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} of {rentals.length} tenant(s)</span>
      </div>

      {rentalsQuery.isError ? (
        <div className="mt-6">
          <DashboardError title="Could not load active tenants" onRetry={() => void rentalsQuery.refetch()} />
        </div>
      ) : rentalsQuery.isLoading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="h-40 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={UsersRound}
            title={rentals.length === 0 ? 'No active tenants yet' : 'No matching tenants'}
            description={
              rentals.length === 0
                ? 'Once a rental agreement is signed by both parties and activated, the tenant appears here.'
                : 'Try a different search term.'
            }
            action={
              rentals.length === 0 ? (
                <Link href="/dashboard/agreements" className="text-sm font-semibold text-primary-dark hover:underline">
                  Review agreements
                </Link>
              ) : (
                <Button variant="outline" onClick={() => setQuery('')}>
                  Clear search
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map(({ agreement, nextInvoice, outstanding, overdue }) => (
            <article key={agreement.id} className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                  <Avatar name={agreement.tenant.fullName} />
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-foreground">{agreement.tenant.fullName}</h2>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Building2 className="size-4 text-primary" aria-hidden="true" />
                      {agreement.property.title}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDate(agreement.terms.startDate)} – {formatDate(agreement.terms.endDate)} · due day {agreement.terms.rentDueDay}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Button variant="outline" size="sm" onClick={() => openNotice(agreement.id)}>
                    <Megaphone className="size-3.5" aria-hidden="true" />
                    Notice
                  </Button>
                  <Link
                    href={`/dashboard/agreements/${agreement.id}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-[13px] font-semibold text-white hover:bg-primary-dark"
                  >
                    Rental
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="mt-4 grid gap-3 rounded-xl bg-gray-50/80 p-4 text-sm sm:grid-cols-4">
                <div>
                  <p className="text-[11px] text-muted-foreground">Monthly rent</p>
                  <p className="mt-0.5 font-semibold text-foreground">{formatRent(agreement.terms.monthlyRent)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Outstanding</p>
                  <p className={`mt-0.5 font-semibold ${outstanding > 0 ? 'text-red-600' : 'text-foreground'}`}>{formatRent(outstanding)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Overdue</p>
                  <p className={`mt-0.5 font-semibold ${overdue > 0 ? 'text-red-600' : 'text-foreground'}`}>{formatRent(overdue)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Next due</p>
                  <p className="mt-0.5 font-semibold text-foreground">
                    {nextInvoice ? `${formatDate(nextInvoice.dueDate)} · ${formatRent(nextInvoice.totalAmount - nextInvoice.paidAmount)}` : 'Settled'}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <a
                  href={`mailto:${agreement.tenant.email}`}
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-white px-3.5 text-[13px] font-medium text-gray-700 hover:bg-gray-50"
                >
                  <Mail className="size-3.5" aria-hidden="true" />
                  {agreement.tenant.email}
                </a>
                <a
                  href={`tel:${agreement.tenant.phone.replace(/\s/g, '')}`}
                  className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-white px-3.5 text-[13px] font-medium text-gray-700 hover:bg-gray-50"
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  {agreement.tenant.phone}
                </a>
              </div>
            </article>
          ))}
        </div>
      )}

      <NoticeComposer
        agreements={rentals.map((rental) => rental.agreement)}
        landlordId={user?.id}
        open={noticeOpen}
        onClose={() => setNoticeOpen(false)}
        defaultAgreementId={noticeAgreementId}
      />
    </div>
  )
}
