'use client'

import { useMemo, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  AlertCircle,
  Building2,
  ExternalLink,
  Eye,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Property, PropertyStatus } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import { useDeleteProperty, useLandlordProperties } from '@/hooks/use-landlord'
import { getErrorMessage } from '@/lib/api/errors'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError, ListSkeleton } from '@/components/features/dashboard/query-state'
import { PropertyStatusBadge } from '@/components/features/properties/status-badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Modal } from '@/components/ui/modal'
import { cn, formatRelativeDate, formatRent } from '@/lib/utils'

type StatusFilter = 'all' | PropertyStatus

const statusTabs: Array<{ value: StatusFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'approved', label: 'Published' },
  { value: 'pending', label: 'Pending' },
  { value: 'draft', label: 'Drafts' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'unpublished', label: 'Unpublished' },
]

export default function DashboardPropertiesPage() {
  const { user } = useAuth()
  const propertiesQuery = useLandlordProperties(user?.id)
  const deleteMutation = useDeleteProperty(user?.id)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all')
  const [propertyToDelete, setPropertyToDelete] = useState<Property | null>(null)

  const properties = useMemo(() => propertiesQuery.data?.items ?? [], [propertiesQuery.data])

  const counts = useMemo(() => {
    const base: Record<StatusFilter, number> = {
      all: properties.length,
      approved: 0,
      pending: 0,
      draft: 0,
      rejected: 0,
      unpublished: 0,
    }
    properties.forEach((property) => {
      base[property.status] += 1
    })
    return base
  }, [properties])

  const filtered =
    statusFilter === 'all' ? properties : properties.filter((property) => property.status === statusFilter)

  const handleDelete = async () => {
    if (!propertyToDelete) return
    try {
      await deleteMutation.mutateAsync(propertyToDelete.id)
      toast.success('Property deleted.')
      setPropertyToDelete(null)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not delete this property. Please try again.'))
    }
  }

  return (
    <div>
      <DashboardPageIntro
        title="My properties"
        description="Manage every listing you have created, from drafts to published homes."
        actions={
          <Link href="/dashboard/properties/create" className={buttonVariants()}>
            <Plus className="size-4" aria-hidden="true" />
            Post a property
          </Link>
        }
      />

      {propertiesQuery.isError ? (
        <DashboardError
          title="Could not load your properties"
          onRetry={() => void propertiesQuery.refetch()}
        />
      ) : (
        <>
          <div className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto pb-1">
            {statusTabs.map((tab) => (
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

          {propertiesQuery.isLoading ? (
            <ListSkeleton rows={4} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Building2}
              title={
                statusFilter === 'all'
                  ? 'No properties yet'
                  : `No ${statusTabs.find((tab) => tab.value === statusFilter)?.label.toLowerCase()} listings`
              }
              description={
                statusFilter === 'all'
                  ? 'Create your first listing and start reaching tenants across Bangladesh.'
                  : 'Try a different filter, or create a new listing to get started.'
              }
              action={
                <Link href="/dashboard/properties/create" className={buttonVariants({ size: 'sm' })}>
                  <Plus className="size-4" aria-hidden="true" />
                  Create a listing
                </Link>
              }
            />
          ) : (
            <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
              <div className="hidden grid-cols-[minmax(0,1fr)_120px_110px_130px_150px] gap-4 border-b border-border bg-gray-50/60 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-gray-400 lg:grid">
                <span>Property</span>
                <span>Status</span>
                <span>Views</span>
                <span>Updated</span>
                <span className="text-right">Actions</span>
              </div>

              <ul className="divide-y divide-border">
                {filtered.map((property) => (
                  <li key={property.id} className="px-4 py-4 sm:px-5">
                    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_120px_110px_130px_150px] lg:items-center lg:gap-4">
                      <div className="flex min-w-0 items-start gap-3.5">
                        <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                          <Image
                            src={property.featuredImage}
                            alt=""
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/dashboard/properties/${property.id}/edit`}
                            className="line-clamp-1 text-sm font-semibold text-foreground hover:text-primary-dark"
                          >
                            {property.title}
                          </Link>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {property.location.area}, {property.location.city}
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-foreground">
                            {formatRent(property.rent)}
                            <span className="ml-1 text-[11px] font-medium text-muted-foreground">/month</span>
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 lg:hidden">
                            <PropertyStatusBadge status={property.status} />
                            <span className="text-[11px] text-gray-400">
                              {property.views} views · updated {formatRelativeDate(property.updatedAt)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="hidden lg:block">
                        <PropertyStatusBadge status={property.status} />
                      </div>
                      <div className="hidden text-sm text-gray-600 lg:block">
                        <span className="inline-flex items-center gap-1.5">
                          <Eye className="size-3.5 text-gray-400" aria-hidden="true" />
                          {property.views.toLocaleString()}
                        </span>
                      </div>
                      <div className="hidden text-xs text-muted-foreground lg:block">
                        {formatRelativeDate(property.updatedAt)}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                        <Link
                          href={`/dashboard/properties/${property.id}/edit`}
                          className={buttonVariants({ variant: 'outline', size: 'sm' })}
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </Link>
                        {property.status === 'approved' && (
                          <Link
                            href={`/properties/${property.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className={buttonVariants({ variant: 'ghost', size: 'sm' })}
                          >
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                            View
                          </Link>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setPropertyToDelete(property)}
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          <span className="sr-only lg:not-sr-only">Delete</span>
                        </Button>
                      </div>
                    </div>

                    {property.status === 'rejected' && property.rejectionReason && (
                      <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-5 text-red-700">
                        <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          <span className="font-semibold">Rejection reason:</span>{' '}
                          {property.rejectionReason}
                        </span>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}

      <Modal
        open={Boolean(propertyToDelete)}
        onClose={() => {
          if (!deleteMutation.isPending) setPropertyToDelete(null)
        }}
        title="Delete this property?"
        description={
          propertyToDelete
            ? `“${propertyToDelete.title}” and its inquiries will be permanently removed. This cannot be undone.`
            : undefined
        }
      >
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            variant="outline"
            onClick={() => setPropertyToDelete(null)}
            disabled={deleteMutation.isPending}
          >
            Keep property
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteMutation.isPending}
          >
            <Trash2 className="size-4" aria-hidden="true" />
            {deleteMutation.isPending ? 'Deleting…' : 'Delete property'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
