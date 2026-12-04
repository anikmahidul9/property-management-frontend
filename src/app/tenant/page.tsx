'use client'

import Link from 'next/link'
import { ArrowRight, Building2, Clock3, Heart, MessageSquareText, Search } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useTenantInquiries } from '@/hooks/use-landlord'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { cn, formatRelativeDate } from '@/lib/utils'

const statusTone = {
  new: 'amber',
  contacted: 'blue',
  closed: 'gray',
} as const

export default function TenantOverviewPage() {
  const { user } = useAuth()
  const inquiriesQuery = useTenantInquiries(user?.id, user?.email)
  const inquiries = inquiriesQuery.data ?? []
  const recent = inquiries.slice(0, 5)

  return (
    <div>
      <DashboardPageIntro
        title={`Welcome back, ${user?.firstName ?? 'there'}`}
        description="Track your inquiries, revisit properties, and keep your account details up to date."
        actions={
          <>
            <Link href="/properties" className={buttonVariants()}>
              <Search className="size-4" aria-hidden="true" />
              Browse properties
            </Link>
            <Link href="/tenant/inquiries" className={buttonVariants({ variant: 'secondary' })}>
              View inquiries
            </Link>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Inquiries sent"
          value={inquiries.length}
          icon={MessageSquareText}
          tone="green"
          hint="Messages you've sent to landlords"
        />
        <StatCard
          label="Awaiting response"
          value={inquiries.filter((inquiry) => inquiry.status === 'new').length}
          icon={Clock3}
          tone="amber"
          hint="New inquiries"
        />
        <StatCard
          label="Contacted"
          value={inquiries.filter((inquiry) => inquiry.status === 'contacted').length}
          icon={Building2}
          tone="blue"
          hint="Landlords have responded"
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-border bg-white shadow-soft">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-foreground">Recent inquiries</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">Your latest messages to landlords</p>
            </div>
            <Link
              href="/tenant/inquiries"
              className="inline-flex items-center gap-1 text-sm font-semibold text-primary-dark hover:underline"
            >
              All <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>

          {inquiriesQuery.isLoading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="h-20 animate-pulse rounded-xl bg-gray-100" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <MessageSquareText className="mx-auto size-9 text-gray-300" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-foreground">No inquiries yet</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Browse properties and contact landlords to start your search.
              </p>
              <Link href="/properties" className={cn(buttonVariants({ size: 'sm' }), 'mt-4')}>
                Find a home
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map((inquiry) => (
                <li key={inquiry.id} className="px-5 py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground">
                        {inquiry.propertyTitle ?? 'General inquiry'}
                      </p>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">
                        {inquiry.message}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <Badge tone={statusTone[inquiry.status]} className="capitalize">
                        {inquiry.status}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelativeDate(inquiry.createdAt)}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
          <h2 className="text-base font-bold text-foreground">Quick actions</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">Common things tenants do</p>
          <div className="mt-4 space-y-2">
            <Link href="/properties" className="flex items-center gap-3 rounded-xl border border-border px-4 py-3.5 text-sm font-medium text-gray-700 transition-colors hover:border-primary/30 hover:bg-green-50/40">
              <Search className="size-4 text-primary" aria-hidden="true" />
              <span className="flex-1">Search rental properties</span>
              <ArrowRight className="size-4 text-gray-300" aria-hidden="true" />
            </Link>
            <Link href="/tenant/inquiries" className="flex items-center gap-3 rounded-xl border border-border px-4 py-3.5 text-sm font-medium text-gray-700 transition-colors hover:border-primary/30 hover:bg-green-50/40">
              <MessageSquareText className="size-4 text-primary" aria-hidden="true" />
              <span className="flex-1">Check inquiry status</span>
              <ArrowRight className="size-4 text-gray-300" aria-hidden="true" />
            </Link>
            <Link href="/tenant/profile" className="flex items-center gap-3 rounded-xl border border-border px-4 py-3.5 text-sm font-medium text-gray-700 transition-colors hover:border-primary/30 hover:bg-green-50/40">
              <Heart className="size-4 text-primary" aria-hidden="true" />
              <span className="flex-1">Update your profile</span>
              <ArrowRight className="size-4 text-gray-300" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  )
}
