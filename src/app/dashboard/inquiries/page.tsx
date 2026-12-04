'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Inbox, Mail, MessageSquareText, Phone } from 'lucide-react'
import { toast } from 'sonner'
import type { Inquiry } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import { useLandlordInquiries, useUpdateInquiryStatus } from '@/hooks/use-landlord'
import { getErrorMessage } from '@/lib/api/errors'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { InquiryStatusBadge } from '@/components/features/properties/status-badge'
import { Avatar } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { cn, formatDate, formatRelativeDate } from '@/lib/utils'

type Filter = 'all' | Inquiry['status']

const filters: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'closed', label: 'Closed' },
]

function InquiriesSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="rounded-2xl border border-border bg-white p-5 shadow-soft">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
            <Skeleton className="h-5 w-16 rounded-full" />
          </div>
          <Skeleton className="mt-4 h-16 w-full" />
        </div>
      ))}
    </div>
  )
}

export default function DashboardInquiriesPage() {
  const { user } = useAuth()
  const inquiriesQuery = useLandlordInquiries(user?.id)
  const updateMutation = useUpdateInquiryStatus(user?.id)
  const [filter, setFilter] = useState<Filter>('all')

  const inquiries = useMemo(() => inquiriesQuery.data ?? [], [inquiriesQuery.data])

  const counts = useMemo(() => {
    const base: Record<Filter, number> = { all: inquiries.length, new: 0, contacted: 0, closed: 0 }
    inquiries.forEach((inquiry) => {
      base[inquiry.status] += 1
    })
    return base
  }, [inquiries])

  const filtered = filter === 'all' ? inquiries : inquiries.filter((inquiry) => inquiry.status === filter)

  const handleStatusChange = async (inquiry: Inquiry, status: Inquiry['status']) => {
    if (status === inquiry.status) return
    try {
      await updateMutation.mutateAsync({ id: inquiry.id, status })
      toast.success(`Inquiry marked as ${status}.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not update this inquiry. Please try again.'))
    }
  }

  return (
    <div>
      <DashboardPageIntro
        title="Inquiries"
        description="Tenant messages about your properties. Reply directly, then keep your inbox tidy."
        actions={
          <Link href="/properties" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Browse public site
          </Link>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            aria-pressed={filter === item.value}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors',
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

      {inquiriesQuery.isError ? (
        <DashboardError
          title="Could not load your inquiries"
          onRetry={() => void inquiriesQuery.refetch()}
        />
      ) : inquiriesQuery.isLoading ? (
        <InquiriesSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={inquiries.length === 0 ? Inbox : MessageSquareText}
          title={inquiries.length === 0 ? 'No inquiries yet' : 'Nothing in this view'}
          description={
            inquiries.length === 0
              ? 'When a tenant contacts you about a property, their message will appear here.'
              : 'Try another filter to see the rest of your conversations.'
          }
          action={
            inquiries.length === 0 ? (
              <Link href="/dashboard/properties/create" className={buttonVariants({ size: 'sm' })}>
                Create a listing
              </Link>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setFilter('all')}>
                Show all inquiries
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((inquiry) => (
            <article
              key={inquiry.id}
              className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                  <Avatar name={inquiry.name} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-foreground">{inquiry.name}</h2>
                      <InquiryStatusBadge status={inquiry.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {inquiry.propertyId ? 'About ' : 'General inquiry · '}
                      {inquiry.propertyId ? (
                        <Link
                          href={`/properties/${inquiry.propertyId}`}
                          className="font-medium text-primary-dark hover:underline"
                        >
                          {inquiry.propertyTitle}
                        </Link>
                      ) : (
                        inquiry.propertyTitle
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {formatDate(inquiry.createdAt)} · {formatRelativeDate(inquiry.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Select
                    aria-label={`Update status for inquiry from ${inquiry.name}`}
                    value={inquiry.status}
                    disabled={updateMutation.isPending}
                    onChange={(event) =>
                      void handleStatusChange(inquiry, event.target.value as Inquiry['status'])
                    }
                    className="h-9 w-36 text-[13px]"
                  >
                    <option value="new">New</option>
                    <option value="contacted">Contacted</option>
                    <option value="closed">Closed</option>
                  </Select>
                </div>
              </div>

              <blockquote className="mt-4 rounded-xl border-l-4 border-primary/30 bg-gray-50/80 px-4 py-3 text-sm leading-6 text-gray-600">
                {inquiry.message}
              </blockquote>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <a
                  href={`mailto:${inquiry.email}`}
                  className={buttonVariants({ variant: 'outline', size: 'sm' })}
                >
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
                {inquiry.status !== 'closed' && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-gray-500"
                    disabled={updateMutation.isPending}
                    onClick={() => void handleStatusChange(inquiry, 'closed')}
                  >
                    Close inquiry
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
