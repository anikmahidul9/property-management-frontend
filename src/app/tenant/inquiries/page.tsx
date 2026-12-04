'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ExternalLink, Mail, MessageSquareText, Phone, Search } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useTenantInquiries } from '@/hooks/use-landlord'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError, ListSkeleton } from '@/components/features/dashboard/query-state'
import { Badge } from '@/components/ui/badge'
import { buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { cn, formatDate, formatRelativeDate } from '@/lib/utils'
import type { Inquiry } from '@/types'

const statusTone: Record<Inquiry['status'], 'amber' | 'blue' | 'gray'> = {
  new: 'amber',
  contacted: 'blue',
  closed: 'gray',
}

export default function TenantInquiriesPage() {
  const { user } = useAuth()
  const inquiriesQuery = useTenantInquiries(user?.id, user?.email)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | Inquiry['status']>('all')

  const inquiries = inquiriesQuery.data ?? []

  const counts = useMemo(() => {
    const base = { all: inquiries.length, new: 0, contacted: 0, closed: 0 }
    inquiries.forEach((item) => {
      base[item.status] += 1
    })
    return base
  }, [inquiries])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return inquiries.filter((item) => {
      if (status !== 'all' && item.status !== status) return false
      if (!needle) return true
      return [item.propertyTitle, item.message, item.email, item.phone].some((value) =>
        value?.toLowerCase().includes(needle),
      )
    })
  }, [inquiries, search, status])

  return (
    <div>
      <DashboardPageIntro
        title="My inquiries"
        description="Track messages you've sent to landlords and follow up when needed."
        actions={
          <Link href="/properties" className={buttonVariants()}>
            Browse properties
          </Link>
        }
      />

      <div className="rounded-2xl border border-border bg-white shadow-soft">
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {(['all', 'new', 'contacted', 'closed'] as const).map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setStatus(value)}
                className={cn(
                  'rounded-full border px-3.5 py-2 text-xs font-semibold capitalize transition-colors',
                  status === value
                    ? 'border-primary bg-green-50 text-primary-dark'
                    : 'border-border text-gray-600 hover:bg-gray-50',
                )}
              >
                {value} <span className="ml-0.5 opacity-60">{counts[value]}</span>
              </button>
            ))}
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search property or message"
              className="pl-10"
              aria-label="Search inquiries"
            />
          </div>
        </div>

        {inquiriesQuery.isLoading ? (
          <ListSkeleton rows={4} />
        ) : inquiriesQuery.isError ? (
          <DashboardError
            description="We could not load your inquiries."
            onRetry={() => inquiriesQuery.refetch()}
          />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title={inquiries.length === 0 ? 'No inquiries sent yet' : 'No inquiries match your filters'}
            description={
              inquiries.length === 0
                ? 'When you contact a landlord about a property, your message will appear here.'
                : 'Try a different status or search term.'
            }
            action={
              inquiries.length === 0 ? (
                <Link href="/properties" className={buttonVariants({ size: 'sm' })}>
                  Find a property
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearch('')
                    setStatus('all')
                  }}
                  className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                >
                  Clear filters
                </button>
              )
            }
          />
        ) : (
          <ul className="divide-y divide-border">
            {filtered.map((inquiry) => (
              <li key={inquiry.id} className="p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-foreground">
                        {inquiry.propertyTitle ?? 'General inquiry'}
                      </p>
                      <Badge tone={statusTone[inquiry.status]} className="capitalize">
                        {inquiry.status}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground">
                        {formatRelativeDate(inquiry.createdAt)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-gray-600">{inquiry.message}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="size-3.5" aria-hidden="true" />
                        {inquiry.email}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="size-3.5" aria-hidden="true" />
                        {inquiry.phone}
                      </span>
                      <span>{formatDate(inquiry.createdAt)}</span>
                    </div>
                  </div>

                  {inquiry.propertyId && (
                    <Link
                      href={`/properties/${inquiry.propertyId}`}
                      className={buttonVariants({ variant: 'outline', size: 'sm', className: 'shrink-0' })}
                    >
                      View property
                      <ExternalLink className="size-3.5" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
