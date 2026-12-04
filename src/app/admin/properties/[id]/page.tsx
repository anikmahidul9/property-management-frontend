'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  BadgeCheck,
  Bath,
  BedDouble,
  Building2,
  Check,
  ExternalLink,
  Layers,
  Mail,
  MapPin,
  Phone,
  Ruler,
  Sofa,
  X,
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import type { Property } from '@/types'
import {
  useAdminProperty,
  useApproveProperty,
  useRejectProperty,
  useUnpublishProperty,
} from '@/hooks/use-admin'
import { getErrorMessage } from '@/lib/api/errors'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { PropertyGallery } from '@/components/properties/property-gallery'
import { PropertyStatusBadge } from '@/components/features/properties/status-badge'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Modal } from '@/components/ui/modal'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { formatDate, formatNumber, formatRent } from '@/lib/utils'

function DetailCard({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
      <h2 className="text-base font-bold tracking-tight text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export default function AdminPropertyDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id ?? ''
  const propertyQuery = useAdminProperty(id)
  const approveMutation = useApproveProperty()
  const rejectMutation = useRejectProperty()
  const unpublishMutation = useUnpublishProperty()

  const [rejectOpen, setRejectOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState('')

  if (propertyQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-9 w-2/3" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="space-y-6">
            <Skeleton className="aspect-[16/10] w-full rounded-2xl" />
            <Skeleton className="h-48 w-full rounded-2xl" />
          </div>
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    )
  }

  if (propertyQuery.isError || !propertyQuery.data) {
    return (
      <div>
        <Link
          href="/admin/properties"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary-dark"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to properties
        </Link>
        <DashboardError
          title="Property not found"
          description="This listing may have been deleted. Return to the moderation queue to continue."
          onRetry={() => void propertyQuery.refetch()}
        />
      </div>
    )
  }

  const property = propertyQuery.data

  const handleApprove = async () => {
    try {
      await approveMutation.mutateAsync(property.id)
      toast.success('Property approved and published.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not approve this property.'))
    }
  }

  const handleUnpublish = async () => {
    try {
      await unpublishMutation.mutateAsync(property.id)
      toast.success('Property unpublished.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not unpublish this property.'))
    }
  }

  const openReject = () => {
    setReason(property.rejectionReason ?? '')
    setReasonError('')
    setRejectOpen(true)
  }

  const handleReject = async () => {
    if (reason.trim().length < 10) {
      setReasonError('Please give a clear reason of at least 10 characters.')
      return
    }
    try {
      await rejectMutation.mutateAsync({ id: property.id, reason: reason.trim() })
      toast.success('Property rejected. The landlord can now see your reason.')
      setRejectOpen(false)
    } catch (error) {
      setReasonError(getErrorMessage(error, 'We could not reject this property.'))
    }
  }

  const lat = property.location.latitude
  const lng = property.location.longitude
  const delta = 0.01
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}&layer=mapnik&marker=${lat}%2C${lng}`

  return (
    <div>
      <Link
        href="/admin/properties"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary-dark"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to moderation
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <PropertyStatusBadge status={property.status} />
            <Badge tone="gray">{property.propertyType}</Badge>
            <Badge tone="gray">{property.rentalPurpose}</Badge>
          </div>
          <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {property.title}
          </h1>
          <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            {property.location.fullAddress}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Submitted by {property.landlord.name} · updated {formatDate(property.updatedAt)}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {property.status === 'approved' && (
            <Link
              href={`/properties/${property.id}`}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              <ExternalLink className="size-4" aria-hidden="true" />
              Public page
            </Link>
          )}
          {property.status !== 'approved' && (
            <Button size="sm" disabled={approveMutation.isPending} onClick={() => void handleApprove()}>
              <Check className="size-4" aria-hidden="true" />
              {approveMutation.isPending ? 'Approving…' : 'Approve'}
            </Button>
          )}
          {property.status === 'approved' && (
            <Button
              size="sm"
              variant="outline"
              disabled={unpublishMutation.isPending}
              onClick={() => void handleUnpublish()}
            >
              <Ban className="size-4" aria-hidden="true" />
              Unpublish
            </Button>
          )}
          {property.status !== 'rejected' && property.status !== 'draft' && (
            <Button size="sm" variant="destructive" onClick={openReject}>
              <X className="size-4" aria-hidden="true" />
              Reject
            </Button>
          )}
        </div>
      </div>

      {property.status === 'rejected' && property.rejectionReason && (
        <div className="mt-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
          <div>
            <p className="text-sm font-semibold text-red-800">Rejection reason on record</p>
            <p className="mt-0.5 text-sm leading-6 text-red-700">{property.rejectionReason}</p>
          </div>
        </div>
      )}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-6">
          <PropertyGallery images={property.images} title={property.title} />

          <DetailCard title="Description">
            <p className="whitespace-pre-line text-sm leading-7 text-gray-600">{property.description}</p>
          </DetailCard>

          <DetailCard title="Specifications">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
              {[
                { icon: BedDouble, label: 'Bedrooms', value: String(property.bedrooms) },
                { icon: Bath, label: 'Bathrooms', value: String(property.bathrooms) },
                { icon: Building2, label: 'Balconies', value: String(property.balconies) },
                {
                  icon: Layers,
                  label: 'Floor',
                  value: `${property.floorNumber} of ${property.totalFloors}`,
                },
                { icon: Ruler, label: 'Size', value: `${formatNumber(property.areaSqft)} sqft` },
                { icon: Sofa, label: 'Furnishing', value: property.furnishing },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label}>
                  <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Icon className="size-3.5 text-primary" aria-hidden="true" />
                    {label}
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">{value}</dd>
                </div>
              ))}
            </dl>
          </DetailCard>

          <DetailCard title="Rental information">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-muted-foreground">Monthly rent</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">{formatRent(property.rent)}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Advance payment</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {property.advancePayment === 0 ? 'None' : `${property.advancePayment} month(s)`}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Service charge</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {property.serviceCharge === 0 ? 'Included' : formatRent(property.serviceCharge)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Available from</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">
                  {formatDate(property.availableFrom)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Preferred tenant</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">{property.preferredTenant}</dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">Minimum duration</dt>
                <dd className="mt-1 text-sm font-semibold text-foreground">{property.minRentalDuration}</dd>
              </div>
            </dl>
          </DetailCard>

          <DetailCard title="Amenities">
            <div className="flex flex-wrap gap-2">
              {property.amenities.map((amenity) => (
                <Badge key={amenity} tone="gray">
                  {amenity}
                </Badge>
              ))}
            </div>
          </DetailCard>

          <DetailCard title="Approximate location">
            <div className="overflow-hidden rounded-xl border border-border">
              <iframe
                title={`Map showing approximate location of ${property.title}`}
                src={mapSrc}
                className="h-[280px] w-full"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                Coordinates: {lat.toFixed(4)}, {lng.toFixed(4)}
              </p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary-dark hover:underline"
              >
                Open in Google Maps
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            </div>
          </DetailCard>
        </div>

        <div className="space-y-6 lg:sticky lg:top-24">
          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
            <div className="flex items-center gap-3">
              <Avatar name={property.landlord.name} className="size-11" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-bold text-foreground">{property.landlord.name}</p>
                  {property.landlord.verified && (
                    <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified landlord" />
                  )}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Member since {formatDate(property.landlord.memberSince, { day: undefined, month: undefined })}
                </p>
              </div>
            </div>

            <div className="mt-4 space-y-2 text-sm">
              {property.landlord.email && (
                <a
                  href={`mailto:${property.landlord.email}`}
                  className="flex items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <Mail className="size-4 text-primary" aria-hidden="true" />
                  <span className="min-w-0 truncate">{property.landlord.email}</span>
                </a>
              )}
              {property.landlord.phone && (
                <a
                  href={`tel:${property.landlord.phone.replace(/\s/g, '')}`}
                  className="flex items-center gap-2.5 rounded-xl border border-border px-3 py-2.5 text-gray-700 transition-colors hover:bg-gray-50"
                >
                  <Phone className="size-4 text-primary" aria-hidden="true" />
                  {property.landlord.phone}
                </a>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
            <h2 className="text-base font-bold text-foreground">Moderation checklist</h2>
            <ul className="mt-3 space-y-2.5 text-sm text-gray-600">
              {[
                `${property.images.length} photo${property.images.length === 1 ? '' : 's'} provided`,
                'Rent, advance and service charge are filled in',
                'Full address and area are present',
                `${property.amenities.length} amenities listed`,
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <Modal
        open={rejectOpen}
        onClose={() => {
          if (!rejectMutation.isPending) setRejectOpen(false)
        }}
        title="Reject this property"
        description="The landlord will see this reason in their dashboard and can resubmit after making changes."
      >
        <div className="space-y-4">
          <Field
            label="Reason for rejection"
            htmlFor="admin-reject-reason"
            error={reasonError}
            hint="At least 10 characters. Be specific and actionable."
            required
          >
            <Textarea
              id="admin-reject-reason"
              rows={4}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value)
                if (reasonError) setReasonError('')
              }}
              placeholder="e.g. Please add clearer photos of the bathroom and confirm whether the service charge is included."
              aria-invalid={Boolean(reasonError)}
            />
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setRejectOpen(false)}
              disabled={rejectMutation.isPending}
            >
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
