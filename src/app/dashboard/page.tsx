'use client'

import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  MessageSquareText,
  Plus,
  ShieldCheck,
  UserRound,
  Wallet,
} from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import {
  useLandlordInquiries,
  useLandlordProperties,
  useLandlordStats,
} from '@/hooks/use-landlord'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { StatCard } from '@/components/features/dashboard/stat-card'
import {
  DashboardError,
  ListSkeleton,
  StatGridSkeleton,
} from '@/components/features/dashboard/query-state'
import {
  InquiryStatusBadge,
  PropertyStatusBadge,
} from '@/components/features/properties/status-badge'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatRent, formatRelativeDate } from '@/lib/utils'

export default function DashboardOverviewPage() {
  const { user } = useAuth()
  const statsQuery = useLandlordStats(user?.id)
  const propertiesQuery = useLandlordProperties(user?.id)
  const inquiriesQuery = useLandlordInquiries(user?.id)

  const stats = statsQuery.data
  const properties = propertiesQuery.data?.items ?? []
  const inquiries = inquiriesQuery.data ?? []

  const recentProperties = properties.slice(0, 4)
  const recentInquiries = inquiries.slice(0, 4)
  const isLoading = statsQuery.isLoading || propertiesQuery.isLoading || inquiriesQuery.isLoading
  const hasError = statsQuery.isError && propertiesQuery.isError && inquiriesQuery.isError

  if (hasError) {
    return (
      <DashboardError
        title="We could not load your dashboard"
        onRetry={() => {
          void statsQuery.refetch()
          void propertiesQuery.refetch()
          void inquiriesQuery.refetch()
        }}
      />
    )
  }

  return (
    <div>
      <DashboardPageIntro
        title={`Welcome back${user ? `, ${user.firstName}` : ''}`}
        description="Here is what is happening with your listings and tenant inquiries."
        actions={
          <>
            <Link href="/dashboard/properties/create" className={buttonVariants({ size: 'sm' })}>
              <Plus className="size-4" aria-hidden="true" />
              Post a property
            </Link>
            <Link
              href="/dashboard/inquiries"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              View inquiries
            </Link>
          </>
        }
      />

      {user && !user.verified && (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3.5">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-amber-900">Your landlord account is being verified</p>
            <p className="mt-0.5 text-xs leading-5 text-amber-700">
              You can create listings now. Verification usually completes within 24 hours and adds a
              trusted badge to your profile.
            </p>
          </div>
        </div>
      )}

      {isLoading ? (
        <StatGridSkeleton />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label="Total listings"
            value={stats?.totalProperties ?? 0}
            icon={Building2}
            tone="green"
            hint={`${stats?.draftProperties ?? 0} draft${stats?.draftProperties === 1 ? '' : 's'}`}
            href="/dashboard/properties"
          />
          <StatCard
            label="Published"
            value={stats?.publishedProperties ?? 0}
            icon={CheckCircle2}
            tone="blue"
            hint={`${stats?.pendingProperties ?? 0} awaiting review`}
            href="/dashboard/properties"
          />
          <StatCard
            label="New inquiries"
            value={stats?.newInquiries ?? 0}
            icon={MessageSquareText}
            tone="amber"
            hint={`${stats?.totalInquiries ?? 0} total conversations`}
            href="/dashboard/inquiries"
          />
          <StatCard
            label="Listing views"
            value={(stats?.totalViews ?? 0).toLocaleString()}
            icon={Eye}
            tone="violet"
            hint="Across all your listings"
          />
        </div>
      )}

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(300px,1fr)]">
        <section className="rounded-2xl border border-border bg-white shadow-soft">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-foreground">Your recent listings</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Latest properties in your account</p>
            </div>
            <Link
              href="/dashboard/properties"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary-dark hover:underline"
            >
              View all
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {propertiesQuery.isLoading ? (
            <div className="p-4">
              <ListSkeleton rows={3} />
            </div>
          ) : recentProperties.length === 0 ? (
            <div className="p-5">
              <EmptyState
                icon={Building2}
                title="No listings yet"
                description="Create your first listing to start receiving inquiries from tenants."
                action={
                  <Link href="/dashboard/properties/create" className={buttonVariants({ size: 'sm' })}>
                    <Plus className="size-4" aria-hidden="true" />
                    Create a listing
                  </Link>
                }
                className="border-0 py-10"
              />
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recentProperties.map((property) => (
                <li key={property.id} className="flex items-center gap-4 px-5 py-4">
                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                    <Image
                      src={property.featuredImage}
                      alt=""
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/dashboard/properties/${property.id}/edit`}
                      className="line-clamp-1 text-sm font-semibold text-foreground hover:text-primary-dark"
                    >
                      {property.title}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      <span>{formatRent(property.rent)}/month</span>
                      <span className="text-gray-300">•</span>
                      <span>{property.location.area}</span>
                      <span className="text-gray-300">•</span>
                      <span>{formatRelativeDate(property.updatedAt)}</span>
                    </p>
                  </div>
                  <PropertyStatusBadge status={property.status} />
                </li>
              ))}
            </ul>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white shadow-soft">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <h2 className="text-base font-bold text-foreground">Latest inquiries</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Messages from interested tenants</p>
              </div>
              <Link
                href="/dashboard/inquiries"
                className="inline-flex items-center gap-1 text-sm font-semibold text-primary-dark hover:underline"
              >
                All
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {inquiriesQuery.isLoading ? (
              <div className="p-4">
                <ListSkeleton rows={2} />
              </div>
            ) : recentInquiries.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm font-medium text-foreground">No inquiries yet</p>
                <p className="mt-1 text-xs leading-5 text-muted-foreground">
                  Once your listing is live, tenant messages will appear here.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {recentInquiries.map((inquiry) => (
                  <li key={inquiry.id} className="px-5 py-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-semibold text-foreground">{inquiry.name}</p>
                      <InquiryStatusBadge status={inquiry.status} />
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {inquiry.propertyTitle}
                    </p>
                    <p className="mt-1 line-clamp-2 text-xs leading-5 text-gray-500">{inquiry.message}</p>
                    <p className="mt-1 text-[11px] text-gray-400">{formatRelativeDate(inquiry.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
            <h2 className="text-base font-bold text-foreground">Quick actions</h2>
            <div className="mt-3 space-y-1.5">
              {[
                { label: 'Create a new listing', href: '/dashboard/properties/create', icon: Plus },
                { label: 'Manage inquiries', href: '/dashboard/inquiries', icon: MessageSquareText },
                { label: 'Update your profile', href: '/dashboard/profile', icon: UserRound },
                { label: 'Browse the public site', href: '/properties', icon: Wallet },
              ].map(({ label, href, icon: Icon }) => (
                <Link
                  key={label}
                  href={href}
                  className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-foreground"
                >
                  <Icon className="size-4 text-primary" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  <ArrowRight className="size-3.5 text-gray-300" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>

      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-border bg-white px-5 py-4 shadow-soft sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Badge tone="green">Pro tip</Badge>
          <p className="text-sm text-muted-foreground">
            Keep your availability up to date — updated listings rank higher in search.
          </p>
        </div>
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-primary" aria-hidden="true" />
          Last checked {formatDate(new Date().toISOString(), { year: undefined })}
        </p>
      </div>
    </div>
  )
}
