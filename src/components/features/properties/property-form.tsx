'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { FormProvider, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Circle,
  FileText,
  Loader2,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Property, PropertyInput, PropertyStatus } from '@/types'
import { propertyFormSchema, type PropertyFormValues } from '@/lib/validation'
import { getApproximateCoordinates } from '@/lib/location'
import { getErrorMessage } from '@/lib/api/errors'
import { useAuth } from '@/hooks/use-auth'
import { useCreateProperty, useUpdateProperty } from '@/hooks/use-landlord'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PropertyStatusBadge } from '@/components/features/properties/status-badge'
import {
  AmenitiesSection,
  BasicInfoSection,
  DetailsSection,
  ImagesSection,
  LocationSection,
  RentalInfoSection,
} from './property-form-fields'
import { cn } from '@/lib/utils'

interface PropertyFormProps {
  mode: 'create' | 'edit'
  property?: Property
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

const emptyValues: PropertyFormValues = {
  title: '',
  description: '',
  propertyType: 'Apartment',
  rentalPurpose: 'Family',
  division: 'Dhaka',
  district: 'Dhaka',
  city: 'Dhaka',
  area: '',
  fullAddress: '',
  bedrooms: 2,
  bathrooms: 1,
  balconies: 1,
  floorNumber: 1,
  totalFloors: 6,
  areaSqft: 900,
  furnishing: 'Semi-furnished',
  rent: 25000,
  advancePayment: 2,
  serviceCharge: 2000,
  availableFrom: today(),
  preferredTenant: 'Family',
  minRentalDuration: '1 year',
  availability: 'available',
  amenities: ['Lift', 'Gas', 'Water supply', 'Security'],
  images: [],
  featuredImage: '',
}

function toFormValues(property?: Property): PropertyFormValues {
  if (!property) return emptyValues

  return {
    title: property.title,
    description: property.description,
    propertyType: property.propertyType,
    rentalPurpose: property.rentalPurpose,
    division: property.location.division,
    district: property.location.district,
    city: property.location.city,
    area: property.location.area,
    fullAddress: property.location.fullAddress,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    balconies: property.balconies,
    floorNumber: property.floorNumber,
    totalFloors: property.totalFloors,
    areaSqft: property.areaSqft,
    furnishing: property.furnishing,
    rent: property.rent,
    advancePayment: property.advancePayment,
    serviceCharge: property.serviceCharge,
    availableFrom: property.availableFrom.slice(0, 10),
    preferredTenant: property.preferredTenant,
    minRentalDuration: property.minRentalDuration,
    availability: property.availability,
    amenities: property.amenities,
    images: property.images,
    featuredImage: property.featuredImage || property.images[0] || '',
  }
}

function safeNumber(value: number, fallback = 0) {
  return Number.isFinite(value) ? value : fallback
}

function buildPropertyInput(
  values: PropertyFormValues,
  property: Property | undefined,
  status: PropertyStatus,
): PropertyInput {
  const coordinates =
    property?.location.latitude && property?.location.longitude
      ? { latitude: property.location.latitude, longitude: property.location.longitude }
      : getApproximateCoordinates({
          division: values.division,
          district: values.district,
          city: values.city,
          area: values.area,
        })

  return {
    title: values.title.trim(),
    description: values.description.trim(),
    propertyType: values.propertyType,
    rentalPurpose: values.rentalPurpose,
    location: {
      division: values.division,
      district: values.district,
      city: values.city.trim(),
      area: values.area.trim(),
      fullAddress: values.fullAddress.trim(),
      latitude: coordinates.latitude,
      longitude: coordinates.longitude,
    },
    rent: safeNumber(values.rent),
    advancePayment: safeNumber(values.advancePayment),
    serviceCharge: safeNumber(values.serviceCharge),
    availableFrom: values.availableFrom || today(),
    preferredTenant: values.preferredTenant,
    minRentalDuration: values.minRentalDuration,
    bedrooms: safeNumber(values.bedrooms),
    bathrooms: safeNumber(values.bathrooms),
    balconies: safeNumber(values.balconies),
    floorNumber: safeNumber(values.floorNumber),
    totalFloors: safeNumber(values.totalFloors, 1),
    areaSqft: safeNumber(values.areaSqft),
    furnishing: values.furnishing,
    amenities: values.amenities,
    images: values.images,
    featuredImage: values.featuredImage || values.images[0] || '',
    status,
    availability: values.availability,
    isFeatured: property?.isFeatured ?? false,
    rejectionReason: undefined,
  }
}

interface ChecklistItem {
  label: string
  complete: boolean
}

function ChecklistRow({ label, complete }: ChecklistItem) {
  return (
    <li className="flex items-center gap-2 text-xs">
      {complete ? (
        <CheckCircle2 className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
      ) : (
        <Circle className="size-3.5 shrink-0 text-gray-300" aria-hidden="true" />
      )}
      <span className={complete ? 'text-gray-600' : 'text-gray-400'}>{label}</span>
    </li>
  )
}

export function PropertyForm({ mode, property }: PropertyFormProps) {
  const router = useRouter()
  const { user } = useAuth()
  const createMutation = useCreateProperty(user?.id)
  const updateMutation = useUpdateProperty(user?.id)
  const [saving, setSaving] = useState<'draft' | 'pending' | null>(null)

  const methods = useForm<PropertyFormValues>({
    resolver: zodResolver(propertyFormSchema),
    defaultValues: useMemo(() => toFormValues(property), [property]),
    mode: 'onBlur',
  })

  const {
    handleSubmit,
    getValues,
    watch,
    setError,
    formState: { errors },
  } = methods

  const title = watch('title') ?? ''
  const description = watch('description') ?? ''
  const area = watch('area') ?? ''
  const images = watch('images') ?? []
  const amenities = watch('amenities') ?? []

  const checklist: ChecklistItem[] = [
    { label: 'Descriptive title', complete: title.trim().length >= 10 },
    { label: 'Detailed description', complete: description.trim().length >= 40 },
    { label: 'Location and area', complete: Boolean(area.trim()) },
    { label: 'At least one photo', complete: images.length > 0 },
    { label: 'At least one amenity', complete: amenities.length > 0 },
  ]
  const completedCount = checklist.filter((item) => item.complete).length

  const isBusy = saving !== null || createMutation.isPending || updateMutation.isPending

  const save = async (values: PropertyFormValues, status: PropertyStatus) => {
    if (isBusy) return
    setSaving(status === 'draft' ? 'draft' : 'pending')

    try {
      const input = buildPropertyInput(values, property, status)

      if (mode === 'edit' && property) {
        await updateMutation.mutateAsync({ id: property.id, input })
      } else {
        await createMutation.mutateAsync(input)
      }

      toast.success(
        status === 'draft'
          ? 'Draft saved. You can finish and publish it later.'
          : 'Your property has been submitted for review.',
      )
      router.push('/dashboard/properties')
      router.refresh()
    } catch (error) {
      toast.error(
        getErrorMessage(error, 'We could not save your property. Please check the form and try again.'),
      )
      setSaving(null)
    }
  }

  const submitForReview = handleSubmit(
    async (values) => save(values, 'pending'),
    () => {
      toast.error('Please fix the highlighted fields before submitting for review.')
    },
  )

  const saveDraft = () => {
    if (isBusy) return
    const values = getValues()
    if (values.title.trim().length < 5) {
      setError('title', { message: 'Add a short title before saving a draft.' })
      toast.error('Add a short title before saving a draft.')
      return
    }
    void save(values, 'draft')
  }

  return (
    <FormProvider {...methods}>
      <form onSubmit={submitForReview} noValidate>
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              href="/dashboard/properties"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary-dark"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to my properties
            </Link>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              {mode === 'edit' ? 'Edit property' : 'Create a new listing'}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Complete the details below. You can save a draft at any time and submit it for review
              when it is ready.
            </p>
          </div>
          {property && <PropertyStatusBadge status={property.status} />}
        </div>

        {property?.status === 'rejected' && property.rejectionReason && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-4">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-600" aria-hidden="true" />
            <div>
              <p className="text-sm font-bold text-red-800">This listing needs changes</p>
              <p className="mt-1 text-sm leading-6 text-red-700">{property.rejectionReason}</p>
              <p className="mt-1.5 text-xs text-red-600">
                Update the listing and submit it for review again when you are ready.
              </p>
            </div>
          </div>
        )}

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="space-y-6">
            <BasicInfoSection />
            <LocationSection />
            <DetailsSection />
            <RentalInfoSection />
            <AmenitiesSection />
            <ImagesSection />

            {errors.root?.message && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{errors.root.message}</p>
            )}
          </div>

          <aside className="lg:sticky lg:top-24">
            <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-base font-bold text-foreground">Ready to publish?</h2>
                <Badge tone={completedCount === checklist.length ? 'green' : 'amber'}>
                  {completedCount}/{checklist.length}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-5 text-muted-foreground">
                A complete listing is reviewed faster and performs better in search.
              </p>

              <ul className="mt-4 space-y-2.5">
                {checklist.map((item) => (
                  <ChecklistRow key={item.label} {...item} />
                ))}
              </ul>

              <div className="mt-5 space-y-2.5 border-t border-border pt-5">
                <Button type="submit" className="w-full" disabled={isBusy}>
                  {saving === 'pending' ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Send className="size-4" aria-hidden="true" />
                  )}
                  {saving === 'pending' ? 'Submitting…' : 'Submit for review'}
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  className="w-full"
                  onClick={saveDraft}
                  disabled={isBusy}
                >
                  {saving === 'draft' ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileText className="size-4" aria-hidden="true" />
                  )}
                  {saving === 'draft' ? 'Saving…' : 'Save as draft'}
                </Button>

                <Link
                  href="/dashboard/properties"
                  className={cn(
                    'flex h-11 w-full items-center justify-center rounded-xl text-sm font-semibold text-gray-500 transition-colors hover:bg-gray-50 hover:text-foreground',
                  )}
                >
                  Cancel
                </Link>
              </div>

              <div className="mt-5 flex gap-2.5 rounded-xl bg-green-50 p-3 text-xs leading-5 text-green-800">
                <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                Every listing is reviewed by the Nibash team, usually within 24 hours.
              </div>
            </div>
          </aside>
        </div>
      </form>
    </FormProvider>
  )
}
