'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  Download,
  Filter,
  Megaphone,
  Plus,
  Scale,
  Send,
} from 'lucide-react'
import type { NoticeStatus, NoticeType } from '@/types'
import { NOTICE_STATUSES, NOTICE_TYPES } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import { useLandlordAgreements, useLandlordNotices } from '@/hooks/use-rentals'
import { downloadNoticePdf } from '@/lib/pdf'
import { noticeTypeLabel } from '@/lib/rentals'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import {
  NoticeStatusBadge,
  NoticeTypeBadge,
} from '@/components/features/rentals/status-badges'
import { NoticeComposer } from '@/components/features/rentals/notice-composer'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Select } from '@/components/ui/select'
import { formatDate } from '@/lib/utils'

export default function LandlordNoticesPage() {
  const { user } = useAuth()
  const noticesQuery = useLandlordNotices(user?.id)
  const agreementsQuery = useLandlordAgreements(user?.id)

  const [typeFilter, setTypeFilter] = useState<'all' | NoticeType>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | NoticeStatus>('all')
  const [composerOpen, setComposerOpen] = useState(false)

  const notices = useMemo(() => noticesQuery.data ?? [], [noticesQuery.data])
  const agreements = useMemo(() => agreementsQuery.data ?? [], [agreementsQuery.data])

  const filtered = useMemo(
    () =>
      notices
        .filter((notice) => (typeFilter === 'all' ? true : notice.noticeType === typeFilter))
        .filter((notice) => (statusFilter === 'all' ? true : notice.status === statusFilter))
        .slice()
        .sort((a, b) => new Date(b.issueDate).getTime() - new Date(a.issueDate).getTime()),
    [notices, typeFilter, statusFilter],
  )

  const acknowledged = notices.filter((notice) => notice.status === 'acknowledged').length
  const disputed = notices.filter((notice) => notice.status === 'disputed').length
  const awaiting = notices.filter((notice) => ['sent', 'delivered', 'read'].includes(notice.status)).length

  return (
    <div>
      <DashboardPageIntro
        title="Notices"
        description="Send rent reminders, renewals, inspections and other notices. Each notice is stored, delivered in-app and downloadable as a PDF."
        actions={
          <Button size="sm" onClick={() => setComposerOpen(true)}>
            <Plus className="size-4" aria-hidden="true" />
            New notice
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total notices" value={notices.length} icon={Megaphone} tone="green" hint="All time" />
        <StatCard label="Awaiting response" value={awaiting} icon={Send} tone="amber" hint="Sent or read" />
        <StatCard label="Acknowledged" value={acknowledged} icon={Megaphone} tone="blue" hint="Tenant confirmed" />
        <StatCard label="Disputed" value={disputed} icon={AlertTriangle} tone={disputed > 0 ? 'red' : 'green'} hint="Needs review" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-white p-5 shadow-soft">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          <Filter className="size-3.5" aria-hidden="true" />
          Filters
        </span>
        <div className="ml-auto flex flex-wrap gap-2">
          <Select
            aria-label="Filter by notice type"
            value={typeFilter}
            onChange={(event) => setTypeFilter(event.target.value as 'all' | NoticeType)}
            className="h-9 w-auto"
          >
            <option value="all">All types</option>
            {NOTICE_TYPES.map((type) => (
              <option key={type} value={type}>
                {noticeTypeLabel[type]}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Filter by notice status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as 'all' | NoticeStatus)}
            className="h-9 w-auto"
          >
            <option value="all">All statuses</option>
            {NOTICE_STATUSES.map((status) => (
              <option key={status} value={status} className="capitalize">
                {status}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
        <Scale className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Notices must follow the signed agreement and applicable law. Nibash does not automatically evict
          tenants or terminate agreements. Get legal review for termination and rent-increase notices.
        </p>
      </div>

      {noticesQuery.isError ? (
        <div className="mt-6">
          <DashboardError title="Could not load notices" onRetry={() => void noticesQuery.refetch()} />
        </div>
      ) : noticesQuery.isLoading ? (
        <div className="mt-6 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-36 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={Megaphone}
            title={notices.length === 0 ? 'No notices yet' : 'No notices match these filters'}
            description={
              notices.length === 0
                ? 'Create a rent reminder, renewal or general notice. The tenant receives an in-app notification and a PDF copy.'
                : 'Try another type or status.'
            }
            action={
              notices.length === 0 ? (
                <Button onClick={() => setComposerOpen(true)}>
                  <Plus className="size-4" aria-hidden="true" />
                  Create notice
                </Button>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => {
                    setTypeFilter('all')
                    setStatusFilter('all')
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filtered.map((notice) => {
            const agreement = agreements.find((item) => item.id === notice.agreementId)
            return (
              <article key={notice.id} className="rounded-2xl border border-border bg-white p-5 shadow-soft">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-foreground">{notice.title}</h2>
                      <NoticeStatusBadge status={notice.status} />
                      <NoticeTypeBadge type={notice.noticeType} />
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {notice.propertyTitle}
                      {agreement ? ` · ${agreement.tenant.fullName}` : ''}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      Issued {formatDate(notice.issueDate)} · effective {formatDate(notice.effectiveDate)}
                      {notice.responseDeadline ? ` · respond by ${formatDate(notice.responseDeadline)}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={() => void downloadNoticePdf(notice)}>
                      <Download className="size-3.5" aria-hidden="true" />
                      PDF
                    </Button>
                    {agreement && (
                      <Link
                        href={`/dashboard/agreements/${agreement.id}`}
                        className="inline-flex h-9 items-center rounded-xl px-3 text-[13px] font-semibold text-primary-dark hover:bg-green-50"
                      >
                        Rental
                      </Link>
                    )}
                  </div>
                </div>
                <p className="mt-3 whitespace-pre-line rounded-xl bg-gray-50/80 px-4 py-3 text-sm leading-6 text-gray-600">
                  {notice.description}
                </p>
                {notice.disputeReason && (
                  <p className="mt-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <span className="font-semibold">Tenant dispute:</span> {notice.disputeReason}
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}

      <NoticeComposer
        agreements={agreements}
        landlordId={user?.id}
        open={composerOpen}
        onClose={() => setComposerOpen(false)}
      />
    </div>
  )
}
