'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Inbox, Mail, MessageSquareText, Phone, Search } from 'lucide-react'
import type { Inquiry } from '@/types'
import { useAdminInquiries } from '@/hooks/use-admin'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError, ListSkeleton } from '@/components/features/dashboard/query-state'
import { InquiryStatusBadge } from '@/components/features/properties/status-badge'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { cn, formatDate, formatRelativeDate } from '@/lib/utils'

type Filter = 'all' | Inquiry['status']

const filters: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
]

export default function AdminInquiriesPage() {
  const inquiriesQuery = useAdminInquiries()
  const [filter, setFilter] = useState<Filter>('all')
  const [search, setSearch] = useState('')

  const inquiries = useMemo(() => inquiriesQuery.data ?? [], [inquiriesQuery.data])

  const counts = useMemo(() => {
    const base: Record<Filter, number> = { all: inquiries.length, new: 0, contacted: 0, closed: 0 }
    inquiries.forEach((inquiry) => {
      base[inquiry.status] += 1
    })
    return base
  }, [inquiries])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return inquiries.filter((inquiry) => {
      if (filter !== 'all' && inquiry.status !== filter) return false
      if (!needle) return true
      return [inquiry.name, inquiry.email, inquiry.phone, inquiry.propertyTitle ?? '', inquiry.message].some(
        (value) => value.toLowerCase().includes(needle),
      )
    })
  }, [inquiries, filter, search])

  return (
    <div>
      <DashboardPageIntro
        title="All inquiries"
        description="Every tenant message across the marketplace. Use this view to spot spam, resolve disputes and monitor response quality."
        actions={
          <Link href="/admin/properties" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Property moderation
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {filters.map((item) => (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              aria-pressed={filter === item.value}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors',
                filter === item.value
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-white text-gray-600 hover:border-gray-300 hover:text-foreground',
              )}
            >
              {item.label}
              <span
                className={cn(
                  'flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  filter === item.value ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500',
                )}
              >
                {counts[item.value]}
              </span>
            </button>
          ))}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tenant, property or message"
            aria-label="Search inquiries"
            className="pl-10"
          />
        </div>
      </div>

      {inquiriesQuery.isError ? (
        <DashboardError title="Could not load inquiries" onRetry={() => void inquiriesQuery.refetch()} />
      ) : inquiriesQuery.isLoading ? (
        <ListSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={search.trim() ? MessageSquareText : Inbox}
          title={search.trim() ? 'No matching inquiries' : 'No inquiries yet'}
          description={
            search.trim()
              ? 'No message matches your search in this view. Try a different term or status.'
              : 'Tenant messages about published properties will appear here.'
          }
          action={
            search.trim() ? (
              <Button variant="outline" size="sm" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((inquiry) => (
            <article key={inquiry.id} className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                  <Avatar name={inquiry.name} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-foreground">{inquiry.name}</h2>
                      <InquiryStatusBadge status={inquiry.status} />
                      <Badge tone={inquiry.source === 'property' ? 'blue' : 'gray'}>
                        {inquiry.source === 'property' ? 'Property' : 'Contact form'}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {inquiry.propertyId ? (
                        <>
                          About{' '}
                          <Link
                            href={`/properties/${inquiry.propertyId}`}
                            className="font-medium text-primary-dark hover:underline"
                          >
                            {inquiry.propertyTitle}
                          </Link>
                        </>
                      ) : (
                        inquiry.propertyTitle ?? 'General inquiry'
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {formatDate(inquiry.createdAt)} · {formatRelativeDate(inquiry.createdAt)}
                    </p>
                  </div>
                </div>
              </div>

              <blockquote className="mt-4 rounded-xl border-l-4 border-primary/30 bg-gray-50/80 px-4 py-3 text-sm leading-6 text-gray-600">
                {inquiry.message}
              </blockquote>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <a href={`mailto:${inquiry.email}`} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                  <Mail className="size-3.5" aria-hidden="true" />
                  {inquiry.email}
                </a>
                <a
                  href={`tel:${inquiry.phone.replace(/\s/g, '')}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
                  <Phone className="size-3.5" aria-hidden="true" />
                  {inquiry.phone}
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
