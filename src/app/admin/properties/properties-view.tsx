'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  AlertCircle,
  Ban,
  Building2,
  Check,
  ExternalLink,
  Search,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Property, PropertyStatus } from '@/types'
import {
  useAdminProperties,
  useApproveProperty,
  useRejectProperty,
  useUnpublishProperty,
} from '@/hooks/use-admin'
import { getErrorMessage } from '@/lib/api/errors'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError, ListSkeleton } from '@/components/features/dashboard/query-state'
import { PropertyStatusBadge } from '@/components/features/properties/status-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Textarea } from '@/components/ui/textarea'
import { cn, formatRelativeDate, formatRent } from '@/lib/utils'

type StatusFilter = 'all' | PropertyStatus

const tabs: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'unpublished', label: 'Unpublished' },
  { value: 'draft', label: 'Drafts' },
]

export function AdminPropertiesView({ initialStatus }: { initialStatus: StatusFilter }) {
  const propertiesQuery = useAdminProperties({ pageSize: 200 })
  const approveMutation = useApproveProperty()
  const rejectMutation = useRejectProperty()
  const unpublishMutation = useUnpublishProperty()

  const [statusFilter, setStatusFilter] = useState<StatusFilter>(initialStatus)
  const [search, setSearch] = useState('')
  const [rejectTarget, setRejectTarget] = useState<Property | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [rejectError, setRejectError] = useState('')

  const properties = useMemo(() => propertiesQuery.data?.items ?? [], [propertiesQuery.data])

  const counts = useMemo(() => {
    const base: Record<StatusFilter, number> = {
      all: properties.length,
      approved: 0,
      pending: 0,
      rejected: 0,
      draft: 0,
      unpublished: 0,
    }
    properties.forEach((property) => {
      base[property.status] += 1
    })
    return base
  }, [properties])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return properties.filter((property) => {
      if (statusFilter !== 'all' && property.status !== statusFilter) return false
      if (!needle) return true
      return [
        property.title,
        property.landlord.name,
        property.location.area,
        property.location.city,
      ].some((value) => value.toLowerCase().includes(needle))
    })
  }, [properties, statusFilter, search])

  const handleApprove = async (property: Property) => {
    try {
      await approveMutation.mutateAsync(property.id)
      toast.success(`“${property.title}” has been approved and published.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not approve this property.'))
    }
  }

  const handleUnpublish = async (property: Property) => {
    try {
      await unpublishMutation.mutateAsync(property.id)
      toast.success(`“${property.title}” has been unpublished.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not unpublish this property.'))
    }
  }

  const openReject = (property: Property) => {
    setRejectTarget(property)
    setRejectReason(property.rejectionReason ?? '')
    setRejectError('')
  }

  const closeReject = () => {
    if (rejectMutation.isPending) return
    setRejectTarget(null)
    setRejectReason('')
    setRejectError('')
  }

  const handleReject = async () => {
    if (!rejectTarget) return
    if (rejectReason.trim().length < 10) {
      setRejectError('Please give the landlord a clear reason of at least 10 characters.')
      return
    }

    try {
      await rejectMutation.mutateAsync({ id: rejectTarget.id, reason: rejectReason.trim() })
      toast.success(`“${rejectTarget.title}” has been rejected. The landlord can now see the reason.`)
      closeReject()
    } catch (error) {
      setRejectError(getErrorMessage(error, 'We could not reject this property.'))
    }
  }

  const busyId =
    approveMutation.isPending
      ? approveMutation.variables
      : unpublishMutation.isPending
        ? unpublishMutation.variables
        : undefined

  return (
    <div>
      <DashboardPageIntro
        title="Property moderation"
        description="Approve complete listings, request changes with a clear reason, or unpublish properties that should come down."
        actions={
          <Link href="/properties" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <ExternalLink className="size-4" aria-hidden="true" />
            View public site
          </Link>
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {tabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              aria-pressed={statusFilter === tab.value}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors',
                statusFilter === tab.value
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-white text-gray-600 hover:border-gray-300 hover:text-foreground',
              )}
            >
              {tab.label}
              <span
                className={cn(
                  'flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[10px] font-bold',
                  statusFilter === tab.value ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500',
                )}
              >
                {counts[tab.value]}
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
            placeholder="Search title, landlord or area"
            aria-label="Search properties"
            className="pl-10"
          />
        </div>
      </div>

      {propertiesQuery.isError ? (
        <DashboardError
          title="Could not load properties"
          onRetry={() => void propertiesQuery.refetch()}
        />
      ) : propertiesQuery.isLoading ? (
        <ListSkeleton rows={5} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="No properties found"
          description={
            search.trim()
              ? 'No listing matches your search in this view. Try a different term or status.'
              : 'There are no properties in this status right now.'
          }
          action={
            search.trim() ? (
              <Button variant="outline" size="sm" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : (
              <Link href="/admin" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                Back to overview
              </Link>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <div className="hidden grid-cols-[minmax(0,1fr)_150px_110px_110px_190px] gap-4 border-b border-border bg-gray-50/60 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-gray-400 lg:grid">
            <span>Property</span>
            <span>Landlord</span>
            <span>Rent</span>
            <span>Status</span>
            <span className="text-right">Actions</span>
          </div>

          <ul className="divide-y divide-border">
            {filtered.map((property) => (
              <li key={property.id} className="px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_150px_110px_110px_190px] lg:items-center lg:gap-4">
                  <div className="flex min-w-0 items-start gap-3.5">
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
                        {property.propertyType} · {property.location.area}, {property.location.city}
                      </p>
                      <p className="mt-0.5 text-[11px] text-gray-400">
                        Submitted {formatRelativeDate(property.updatedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm text-gray-700">{property.landlord.name}</p>
                    <p className="truncate text-[11px] text-gray-400">{property.landlord.email}</p>
                  </div>

                  <p className="text-sm font-semibold text-foreground">
                    {formatRent(property.rent)}
                    <span className="block text-[10px] font-normal text-muted-foreground">per month</span>
                  </p>

                  <div>
                    <PropertyStatusBadge status={property.status} />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                    <Link
                      href={`/admin/properties/${property.id}`}
                      className={buttonVariants({ variant: 'outline', size: 'sm' })}
                    >
                      Review
                    </Link>
                    {property.status !== 'approved' && (
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={busyId === property.id}
                        onClick={() => void handleApprove(property)}
                      >
                        <Check className="size-3.5" aria-hidden="true" />
                        Approve
                      </Button>
                    )}
                    {property.status === 'approved' && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyId === property.id}
                        onClick={() => void handleUnpublish(property)}
                      >
                        <Ban className="size-3.5" aria-hidden="true" />
                        Unpublish
                      </Button>
                    )}
                    {property.status !== 'rejected' && property.status !== 'draft' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => openReject(property)}
                      >
                        <X className="size-3.5" aria-hidden="true" />
                        Reject
                      </Button>
                    )}
                  </div>
                </div>

                {property.status === 'rejected' && property.rejectionReason && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-5 text-red-700">
                    <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      <span className="font-semibold">Rejected:</span> {property.rejectionReason}
                    </span>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <Modal
        open={Boolean(rejectTarget)}
        onClose={closeReject}
        title="Reject this property"
        description={
          rejectTarget
            ? `Tell the landlord why “${rejectTarget.title}” needs changes. They will see this message in their dashboard.`
            : undefined
        }
      >
        <div className="space-y-4">
          <Field
            label="Reason for rejection"
            htmlFor="reject-reason"
            error={rejectError}
            hint="Be specific: photos, rent accuracy, missing details or ownership information."
            required
          >
            <Textarea
              id="reject-reason"
              rows={4}
              value={rejectReason}
              onChange={(event) => {
                setRejectReason(event.target.value)
                if (rejectError) setRejectError('')
              }}
              placeholder="e.g. The photos do not match the address, and the monthly rent is missing a service charge breakdown."
              aria-invalid={Boolean(rejectError)}
            />
          </Field>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={closeReject} disabled={rejectMutation.isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={rejectMutation.isPending}>
              {rejectMutation.isPending ? 'Rejecting…' : 'Reject property'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
