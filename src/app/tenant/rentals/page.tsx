'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  CalendarClock,
  ClipboardList,
  FileText,
  Search,
  Wallet,
} from 'lucide-react'
import { toast } from 'sonner'
import type { RentalApplication } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import {
  useCancelApplication,
  useTenantApplications,
  useTenantRentals,
} from '@/hooks/use-rentals'
import { getErrorMessage } from '@/lib/api/errors'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { ApplicationStatusBadge, AgreementStatusBadge } from '@/components/features/rentals/status-badges'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { formatDate, formatRent } from '@/lib/utils'

export default function TenantRentalsPage() {
  const { user } = useAuth()
  const rentalsQuery = useTenantRentals(user?.id)
  const applicationsQuery = useTenantApplications(user?.id)
  const cancelApplication = useCancelApplication(user?.id)
  const [cancelTarget, setCancelTarget] = useState<RentalApplication | null>(null)

  const rentals = rentalsQuery.data ?? []
  const applications = applicationsQuery.data ?? []
  const active = rentals.filter((rental) => rental.agreement.status === 'active')
  const awaitingSignature = rentals.filter((rental) =>
    ['sent', 'reviewing', 'tenant_signed', 'signed'].includes(rental.agreement.status),
  )
  const outstanding = rentals.reduce((total, rental) => total + rental.outstanding, 0)
  const nextPayment = rentals
    .map((rental) => rental.nextPaymentDate)
    .filter(Boolean)
    .sort()[0]

  const handleCancel = async () => {
    if (!cancelTarget) return
    try {
      await cancelApplication.mutateAsync(cancelTarget.id)
      toast.success('Rental request cancelled.')
      setCancelTarget(null)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not cancel this request.'))
    }
  }

  return (
    <div>
      <DashboardPageIntro
        title="My rentals"
        description="Track rental requests, review agreements, pay rent and keep every notice and document in one place."
        actions={
          <Link href="/properties" className={buttonVariants({ size: 'sm' })}>
            <Search className="size-4" aria-hidden="true" />
            Find a home
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active rentals" value={active.length} icon={Building2} tone="green" hint="Currently tenanted" />
        <StatCard label="Awaiting signature" value={awaitingSignature.length} icon={FileText} tone="amber" hint="Review and sign" />
        <StatCard label="Outstanding rent" value={formatRent(outstanding)} icon={Wallet} tone={outstanding > 0 ? 'red' : 'green'} hint="Across open invoices" />
        <StatCard label="Next payment" value={nextPayment ? formatDate(nextPayment) : '—'} icon={CalendarClock} tone="blue" hint="Earliest due date" />
      </div>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-foreground">Rentals & agreements</h2>
          <span className="text-xs text-muted-foreground">{rentals.length} total</span>
        </div>

        {rentalsQuery.isError ? (
          <DashboardError title="Could not load your rentals" onRetry={() => void rentalsQuery.refetch()} />
        ) : rentalsQuery.isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="h-44 animate-pulse rounded-2xl bg-gray-100" />
            ))}
          </div>
        ) : rentals.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="No rentals yet"
            description="Browse properties and request to rent. Once a landlord approves and you sign an agreement, your rental will appear here."
            action={
              <Link href="/properties" className={buttonVariants({ size: 'sm' })}>
                Browse properties
              </Link>
            }
          />
        ) : (
          <div className="space-y-4">
            {rentals.map(({ agreement, nextInvoice, outstanding: rentalOutstanding, overdue }) => (
              <article key={agreement.id} className="rounded-2xl border border-border bg-white p-5 shadow-soft">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-foreground">{agreement.property.title}</h3>
                      <AgreementStatusBadge status={agreement.status} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formatRent(agreement.terms.monthlyRent)}/month · {formatDate(agreement.terms.startDate)} –{' '}
                      {formatDate(agreement.terms.endDate)}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Landlord: {agreement.landlord.fullName} · agreement v{agreement.currentVersion}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Link href={`/tenant/rentals/${agreement.id}`} className={buttonVariants({ size: 'sm' })}>
                      Open rental
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                    {nextInvoice && (
                      <Link
                        href={`/tenant/rentals/${agreement.id}/payments`}
                        className={buttonVariants({ variant: 'outline', size: 'sm' })}
                      >
                        Pay rent
                      </Link>
                    )}
                  </div>
                </div>

                <div className="mt-4 grid gap-3 rounded-xl bg-gray-50/80 p-4 text-sm sm:grid-cols-3">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Outstanding</p>
                    <p className="mt-0.5 font-semibold text-foreground">{formatRent(rentalOutstanding)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Overdue</p>
                    <p className={`mt-0.5 font-semibold ${overdue > 0 ? 'text-red-600' : 'text-foreground'}`}>{formatRent(overdue)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Next due</p>
                    <p className="mt-0.5 font-semibold text-foreground">
                      {nextInvoice ? `${formatDate(nextInvoice.dueDate)} · ${formatRent(nextInvoice.totalAmount - nextInvoice.paidAmount)}` : 'All settled'}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-foreground">Rental requests</h2>
          <span className="text-xs text-muted-foreground">{applications.length} total</span>
        </div>

        {applicationsQuery.isLoading ? (
          <div className="h-28 animate-pulse rounded-2xl bg-gray-100" />
        ) : applications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-white px-5 py-8 text-center">
            <ClipboardList className="mx-auto size-7 text-gray-300" aria-hidden="true" />
            <p className="mt-2 text-sm font-semibold text-foreground">No rental requests</p>
            <p className="mt-1 text-xs text-muted-foreground">Open a property and choose “Request to rent” to apply.</p>
          </div>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            {applications.map((application) => (
              <li key={application.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-foreground">{application.propertyTitle}</p>
                    <ApplicationStatusBadge status={application.status} />
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Requested {formatDate(application.createdAt)} · move-in {formatDate(application.moveInDate)} · {application.familyMembers} person(s)
                  </p>
                  {application.rejectionReason && (
                    <p className="mt-1 text-xs text-red-600">Reason: {application.rejectionReason}</p>
                  )}
                  {application.landlordMessage && (
                    <p className="mt-1 text-xs text-green-700">Landlord: {application.landlordMessage}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link href={`/properties/${application.propertyId}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                    View property
                  </Link>
                  {(application.status === 'pending' || application.status === 'approved') && (
                    <Button variant="ghost" size="sm" className="text-red-600" onClick={() => setCancelTarget(application)}>
                      Cancel
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel rental request"
        description={cancelTarget ? `Cancel your request for ${cancelTarget.propertyTitle}?` : undefined}
      >
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setCancelTarget(null)}>
            Keep request
          </Button>
          <Button variant="destructive" onClick={() => void handleCancel()} disabled={cancelApplication.isPending}>
            Cancel request
          </Button>
        </div>
      </Modal>
    </div>
  )
}
