'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  CheckCircle2,
  ClipboardList,
  Clock3,
  Mail,
  MessageSquareText,
  Phone,
  UserRound,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import type { RentalApplication } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import {
  useApproveApplication,
  useLandlordApplications,
  useMessageApplicant,
  useRejectApplication,
} from '@/hooks/use-rentals'
import { getErrorMessage } from '@/lib/api/errors'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { ApplicationStatusBadge } from '@/components/features/rentals/status-badges'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Field } from '@/components/ui/field'
import { Modal } from '@/components/ui/modal'
import { Textarea } from '@/components/ui/textarea'
import { cn, formatDate, formatRelativeDate } from '@/lib/utils'

type Filter = 'all' | RentalApplication['status']

const filters: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'cancelled', label: 'Cancelled' },
]

export default function LandlordApplicationsPage() {
  const { user } = useAuth()
  const applicationsQuery = useLandlordApplications(user?.id)
  const approve = useApproveApplication(user?.id)
  const reject = useRejectApplication(user?.id)
  const message = useMessageApplicant(user?.id)

  const [filter, setFilter] = useState<Filter>('all')
  const [active, setActive] = useState<RentalApplication | null>(null)
  const [mode, setMode] = useState<'approve' | 'reject' | 'message' | null>(null)
  const [text, setText] = useState('')

  const applications = useMemo(() => applicationsQuery.data ?? [], [applicationsQuery.data])
  const filtered = filter === 'all' ? applications : applications.filter((item) => item.status === filter)
  const counts = useMemo(() => {
    const base: Record<Filter, number> = {
      all: applications.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      cancelled: 0,
    }
    applications.forEach((item) => {
      base[item.status] += 1
    })
    return base
  }, [applications])

  const openModal = (application: RentalApplication, nextMode: typeof mode) => {
    setActive(application)
    setMode(nextMode)
    setText(
      nextMode === 'approve'
        ? 'Your application looks good. I have prepared the rental agreement for your review.'
        : nextMode === 'message'
          ? application.landlordMessage ?? ''
          : '',
    )
  }

  const closeModal = () => {
    setActive(null)
    setMode(null)
    setText('')
  }

  const submit = async () => {
    if (!active) return
    try {
      if (mode === 'approve') {
        await approve.mutateAsync({ id: active.id, message: text })
        toast.success('Application approved. You can now prepare the agreement.')
      } else if (mode === 'reject') {
        if (text.trim().length < 8) {
          toast.error('Please provide a clear rejection reason.')
          return
        }
        await reject.mutateAsync({ id: active.id, reason: text })
        toast.success('Application rejected. The tenant can see your reason.')
      } else if (mode === 'message') {
        if (!text.trim()) {
          toast.error('Write a message first.')
          return
        }
        await message.mutateAsync({ id: active.id, message: text })
        toast.success('Message sent to the applicant.')
      }
      closeModal()
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not update this application.'))
    }
  }

  return (
    <div>
      <DashboardPageIntro
        title="Rental applications"
        description="Review tenant requests, ask questions, then approve to prepare an agreement or reject with a clear reason."
        actions={
          <Link href="/dashboard/agreements" className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">
            <ClipboardList className="size-4" aria-hidden="true" />
            Rental agreements
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Pending review" value={counts.pending} icon={Clock3} tone="amber" hint="Awaiting your decision" />
        <StatCard label="Approved" value={counts.approved} icon={CheckCircle2} tone="green" hint="Ready for an agreement" />
        <StatCard label="Rejected" value={counts.rejected} icon={XCircle} tone="red" hint="Closed with a reason" />
      </div>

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
                : 'border-border bg-white text-gray-600 hover:border-gray-300',
            )}
          >
            {item.label}
            <span className={cn('flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold', filter === item.value ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500')}>
              {counts[item.value]}
            </span>
          </button>
        ))}
      </div>

      {applicationsQuery.isError ? (
        <DashboardError title="Could not load rental applications" onRetry={() => void applicationsQuery.refetch()} />
      ) : applicationsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-48 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={applications.length === 0 ? 'No rental applications yet' : 'Nothing in this view'}
          description={
            applications.length === 0
              ? 'When a tenant requests one of your properties, their application will appear here.'
              : 'Try another filter to see the rest of your applications.'
          }
          action={
            applications.length > 0 ? (
              <Button variant="outline" onClick={() => setFilter('all')}>
                Show all applications
              </Button>
            ) : (
              <Link href="/dashboard/properties" className="text-sm font-semibold text-primary-dark hover:underline">
                Review your properties
              </Link>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {filtered.map((application) => (
            <article key={application.id} className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex min-w-0 items-start gap-3.5">
                  <Avatar name={application.fullName} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-foreground">{application.fullName}</h2>
                      <ApplicationStatusBadge status={application.status} />
                    </div>
                    <p className="mt-0.5 text-sm text-muted-foreground">
                      Applied for{' '}
                      <Link href={`/properties/${application.propertyId}`} className="font-medium text-primary-dark hover:underline">
                        {application.propertyTitle}
                      </Link>
                    </p>
                    <p className="mt-0.5 text-[11px] text-gray-400">
                      {formatDate(application.createdAt)} · {formatRelativeDate(application.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {application.status === 'pending' && (
                    <>
                      <Button size="sm" onClick={() => openModal(application, 'approve')}>
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        Approve
                      </Button>
                      <Button variant="outline" size="sm" className="text-red-600" onClick={() => openModal(application, 'reject')}>
                        <XCircle className="size-3.5" aria-hidden="true" />
                        Reject
                      </Button>
                    </>
                  )}
                  <Button variant="outline" size="sm" onClick={() => openModal(application, 'message')}>
                    <MessageSquareText className="size-3.5" aria-hidden="true" />
                    Message
                  </Button>
                  {application.status === 'approved' && (
                    <Link href={`/dashboard/agreements?application=${application.id}`} className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary-soft px-3.5 text-[13px] font-semibold text-primary-dark hover:bg-green-100">
                      Create agreement
                    </Link>
                  )}
                </div>
              </div>

              <dl className="mt-4 grid gap-3 rounded-xl bg-gray-50/80 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Occupation</dt>
                  <dd className="mt-0.5 font-medium text-foreground">{application.occupation}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Household</dt>
                  <dd className="mt-0.5 font-medium text-foreground">{application.familyMembers} person(s)</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Preferred move-in</dt>
                  <dd className="mt-0.5 font-medium text-foreground">{formatDate(application.moveInDate)}</dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Current address</dt>
                  <dd className="mt-0.5 line-clamp-1 font-medium text-foreground" title={application.currentAddress}>
                    {application.currentAddress}
                  </dd>
                </div>
              </dl>

              <blockquote className="mt-3 rounded-xl border-l-4 border-primary/30 bg-gray-50/80 px-4 py-3 text-sm leading-6 text-gray-600">
                {application.message}
              </blockquote>

              {application.rejectionReason && (
                <p className="mt-3 rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
                  <span className="font-semibold">Rejection reason:</span> {application.rejectionReason}
                </p>
              )}
              {application.landlordMessage && application.status !== 'rejected' && (
                <p className="mt-3 rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-800">
                  <span className="font-semibold">Your message:</span> {application.landlordMessage}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4">
                <a href={`mailto:${application.email}`} className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-white px-3.5 text-[13px] font-medium text-gray-700 hover:bg-gray-50">
                  <Mail className="size-3.5" aria-hidden="true" />
                  {application.email}
                </a>
                <a href={`tel:${application.phone.replace(/\s/g, '')}`} className="inline-flex h-9 items-center gap-2 rounded-xl border border-border bg-white px-3.5 text-[13px] font-medium text-gray-700 hover:bg-gray-50">
                  <Phone className="size-3.5" aria-hidden="true" />
                  {application.phone}
                </a>
                <span className="ml-auto inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <UserRound className="size-3.5" aria-hidden="true" />
                  Tenant account
                </span>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(active && mode)}
        onClose={closeModal}
        title={
          mode === 'approve'
            ? 'Approve rental application'
            : mode === 'reject'
              ? 'Reject rental application'
              : 'Message the applicant'
        }
        description={
          active
            ? `${active.fullName} · ${active.propertyTitle}`
            : undefined
        }
      >
        <div className="space-y-4">
          <Field
            label={mode === 'reject' ? 'Rejection reason' : mode === 'approve' ? 'Message to tenant (optional)' : 'Message'}
            htmlFor="application-response"
            hint={
              mode === 'reject'
                ? 'Be specific and respectful. The tenant will see this reason.'
                : mode === 'approve'
                  ? 'This is included in the approval notification.'
                  : undefined
            }
            required={mode !== 'approve'}
          >
            <Textarea
              id="application-response"
              rows={4}
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={
                mode === 'reject'
                  ? 'Explain why this application was not approved.'
                  : 'Write a message…'
              }
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button
              variant={mode === 'reject' ? 'destructive' : 'default'}
              onClick={() => void submit()}
              disabled={approve.isPending || reject.isPending || message.isPending}
            >
              {mode === 'approve' ? 'Approve application' : mode === 'reject' ? 'Reject application' : 'Send message'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
