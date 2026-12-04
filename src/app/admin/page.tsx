'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  MessageSquareText,
  ShieldAlert,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import { useAdminInquiries, useAdminProperties, useAdminStats, useApproveProperty } from '@/hooks/use-admin'
import { getErrorMessage } from '@/lib/api/errors'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { StatCard } from '@/components/features/dashboard/stat-card'
import {
  DashboardError,
  ListSkeleton,
  StatGridSkeleton,
} from '@/components/features/dashboard/query-state'
import { InquiryStatusBadge } from '@/components/features/properties/status-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { formatRelativeDate, formatRent } from '@/lib/utils'

export default function AdminOverviewPage() {
  const statsQuery = useAdminStats()
  const pendingQuery = useAdminProperties({ status: 'pending', pageSize: 5 })
  const inquiriesQuery = useAdminInquiries()
  const approveMutation = useApproveProperty()

  const stats = statsQuery.data
  const pending = pendingQuery.data?.items ?? []
  const inquiries = inquiriesQuery.data ?? []
  const recentInquiries = inquiries.slice(0, 5)
  const isLoading = statsQuery.isLoading || pendingQuery.isLoading

  const handleApprove = async (id: string, title: string) => {
    try {
      await approveMutation.mutateAsync(id)
      toast.success(`“${title}” is now published.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not approve this property.'))
    }
  }

  if (statsQuery.isError) {
    return (
      <DashboardError
        title="Could not load admin data"
        onRetry={() => void statsQuery.refetch()}
      />
    )
  }

  return (
    <div>
      <DashboardPageIntro
        title="Admin overview"
        description="Review new listings, keep the marketplace healthy and support both tenants and landlords."
        actions={
          <>
            <Link href="/admin/properties?status=pending" className={buttonVariants({ size: 'sm' })}>
              <Clock className="size-4" aria-hidden="true" />
              Review queue
            </Link>
            <Link href="/admin/users" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
              <Users className="size-4" aria-hidden="true" />
              Manage users
            </Link>
          </>
        }
      />

      {isLoading ? (
        <StatGridSkeleton />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total properties"
            value={stats?.totalProperties ?? 0}
            icon={Building2}
            tone="green"
            hint={`${stats?.approvedProperties ?? 0} approved · ${stats?.rejectedProperties ?? 0} rejected`}
            href="/admin/properties"
          />
          <StatCard
            label="Pending review"
            value={stats?.pendingProperties ?? 0}
            icon={Clock}
            tone="amber"
            hint="Awaiting a moderation decision"
            href="/admin/properties?status=pending"
          />
          <StatCard
            label="Registered users"
            value={stats?.totalUsers ?? 0}
            icon={Users}
            tone="blue"
            hint={`${stats?.landlordCount ?? 0} landlords · ${stats?.tenantCount ?? 0} tenants`}
            href="/admin/users"
          />
          <StatCard
            label="New inquiries"
            value={stats?.newInquiries ?? 0}
            icon={MessageSquareText}
            tone="violet"
            hint={`${stats?.totalInquiries ?? 0} total · ${stats?.suspendedUsers ?? 0} suspended users`}
            href="/admin/inquiries"
          />
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <section className="rounded-2xl border border-border bg-white shadow-soft">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-foreground">Pending review</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Newest listings awaiting approval</p>
            </div>
            <Link
              href="/admin/properties?status=pending"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary-dark hover:underline"
            >
              View queue
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {pendingQuery.isLoading ? (
            <div className="p-4">
              <ListSkeleton rows={3} />
            </div>
          ) : pending.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="The queue is clear"
              description="Every submitted listing has been reviewed. New submissions will appear here."
              className="border-0 py-12"
            />
          ) : (
            <ul className="divide-y divide-border">
              {pending.map((property) => (
                <li key={property.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3.5">
                    <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                      <Image src={property.featuredImage} alt="" fill sizes="56px" className="object-cover" />
                    </div>
                    <div className="min-w-0">
                      <Link
                        href={`/admin/properties/${property.id}`}
                        className="line-clamp-1 text-sm font-semibold text-foreground hover:text-primary-dark"
                      >
                        {property.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {property.landlord.name} · {property.location.area}, {property.location.city}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-400">
                        {formatRent(property.rent)}/month · submitted {formatRelativeDate(property.updatedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <Link
                      href={`/admin/properties/${property.id}`}
                      className={buttonVariants({ variant: 'outline', size: 'sm' })}
                    >
                      Review
                    </Link>
                    <Button
                      size="sm"
                      disabled={approveMutation.isPending}
                      onClick={() => void handleApprove(property.id, property.title)}
                    >
                      Approve
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white shadow-soft">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-foreground">Recent inquiries</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Across the whole marketplace</p>
              </div>
              <Link
                href="/admin/inquiries"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary-dark hover:underline"
              >
                All
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {inquiriesQuery.isLoading ? (
              <div className="p-4">
                <ListSkeleton rows={3} />
              </div>
            ) : recentInquiries.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">No inquiries yet.</p>
            ) : (
              <ul className="divide-y divide-border">
                {recentInquiries.map((inquiry) => (
                  <li key={inquiry.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-foreground">{inquiry.name}</p>
                      <InquiryStatusBadge status={inquiry.status} />
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {inquiry.propertyTitle}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">{formatRelativeDate(inquiry.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
            <div className="flex items-center gap-2">
              <ShieldAlert className="size-4 text-primary" aria-hidden="true" />
              <h2 className="text-base font-bold text-foreground">Moderation notes</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Approve complete listings, and reject anything with unclear photos, inaccurate rent or
              missing ownership details. Always include a helpful reason so landlords can fix it.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/admin/properties" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                All properties
              </Link>
              <Link href="/admin/inquiries" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                All inquiries
              </Link>
            </div>
          </section>
        </div>
      </div>

      <div className="mt-6 grid gap-3 rounded-2xl border border-border bg-white px-5 py-4 shadow-soft sm:grid-cols-3">
        {[
          { label: 'Approved listings', value: stats?.approvedProperties ?? 0, tone: 'text-primary' },
          { label: 'Rejected listings', value: stats?.rejectedProperties ?? 0, tone: 'text-red-600' },
          { label: 'Suspended users', value: stats?.suspendedUsers ?? 0, tone: 'text-amber-600' },
        ].map((item) => (
          <div key={item.label} className="flex items-center justify-between gap-3">
            <span className="text-sm text-muted-foreground">{item.label}</span>
            <span className={`text-lg font-bold ${item.tone}`}>{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
