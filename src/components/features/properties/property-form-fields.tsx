'use client'

import { useEffect } from 'react'
import { useFormContext, useWatch } from 'react-hook-form'
import {
  Check,
  Droplets,
  Flame,
  PlugZap,
  ShieldCheck,
  Wifi,
  Car,
  ArrowUpDown,
  Zap,
  type LucideIcon,
} from 'lucide-react'
import type { Amenity } from '@/types'
import {
  AMENITIES,
  FURNISHING_STATUSES,
  PREFERRED_TENANTS,
  PROPERTY_TYPES,
  RENTAL_DURATIONS,
  RENTAL_PURPOSES,
} from '@/types'
import { BATHROOM_OPTIONS, BEDROOM_OPTIONS, DISTRICTS_BY_DIVISION, DIVISIONS } from '@/lib/constants'
import type { PropertyFormValues } from '@/lib/validation'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { PropertyImageUploader } from './property-image-uploader'
import { cn } from '@/lib/utils'

export function FormSection({
  id,
  title,
  description,
  children,
}: {
  id: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="scroll-mt-24 rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6"
    >
      <div className="border-b border-border pb-4">
        <h2 id={`${id}-heading`} className="text-lg font-bold tracking-tight text-foreground">
          {title}
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
      </div>
      <div className="mt-5">{children}</div>
    </section>
  )
}

const amenityIcons: Record<Amenity, LucideIcon> = {
  Lift: ArrowUpDown,
  Parking: Car,
  Gas: Flame,
  Electricity: Zap,
  'Water supply': Droplets,
  Security: ShieldCheck,
  'Wi-Fi': Wifi,
  Generator: PlugZap,
}

export function BasicInfoSection() {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<PropertyFormValues>()
  const title = useWatch({ control, name: 'title' }) ?? ''
  const description = useWatch({ control, name: 'description' }) ?? ''

  return (
    <FormSection
      id="basic-info"
      title="Basic information"
      description="Start with a clear title and an honest description of the home."
    >
      <div className="space-y-5">
        <Field
          label="Listing title"
          htmlFor="property-title"
          error={errors.title?.message}
          hint={`${title.trim().length}/120 characters`}
          required
        >
          <Input
            id="property-title"
            placeholder="e.g. Bright 3-bedroom apartment in Gulshan 2"
            aria-invalid={Boolean(errors.title)}
            {...register('title')}
          />
        </Field>

        <Field
          label="Description"
          htmlFor="property-description"
          error={errors.description?.message}
          hint={`${description.trim().length}/2000 characters · Mention nearby landmarks, condition and what makes the home comfortable.`}
          required
        >
          <Textarea
            id="property-description"
            rows={6}
            placeholder="Describe the layout, natural light, recent renovations, nearby schools or transport, and anything a tenant should know."
            aria-invalid={Boolean(errors.description)}
            {...register('description')}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Property type" htmlFor="property-type" error={errors.propertyType?.message} required>
            <Select
              id="property-type"
              aria-invalid={Boolean(errors.propertyType)}
              {...register('propertyType')}
            >
              {PROPERTY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Rental purpose"
            htmlFor="property-rental-purpose"
            error={errors.rentalPurpose?.message}
            required
          >
            <Select
              id="property-rental-purpose"
              aria-invalid={Boolean(errors.rentalPurpose)}
              {...register('rentalPurpose')}
            >
              {RENTAL_PURPOSES.map((purpose) => (
                <option key={purpose} value={purpose}>
                  {purpose}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </div>
    </FormSection>
  )
}

export function LocationSection() {
  const {
    register,
    setValue,
    control,
    formState: { errors },
  } = useFormContext<PropertyFormValues>()
  const division = useWatch({ control, name: 'division' }) ?? 'Dhaka'
  const district = useWatch({ control, name: 'district' }) ?? ''
  const districts = DISTRICTS_BY_DIVISION[division] ?? []

  useEffect(() => {
    if (districts.length > 0 && !districts.includes(district)) {
      setValue('district', districts[0], { shouldValidate: false })
    }
    // Only react to division changes; district is adjusted to stay valid.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [division])

  return (
    <FormSection
      id="location"
      title="Location"
      description="Help tenants understand exactly where the property is and what is nearby."
    >
      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Division" htmlFor="property-division" error={errors.division?.message} required>
            <Select id="property-division" {...register('division')}>
              {DIVISIONS.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="District" htmlFor="property-district" error={errors.district?.message} required>
            <Select id="property-district" {...register('district')}>
              {districts.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="City or town" htmlFor="property-city" error={errors.city?.message} required>
            <Input
              id="property-city"
              placeholder="e.g. Dhaka"
              aria-invalid={Boolean(errors.city)}
              {...register('city')}
            />
          </Field>

          <Field
            label="Area or neighbourhood"
            htmlFor="property-area"
            error={errors.area?.message}
            required
          >
            <Input
              id="property-area"
              placeholder="e.g. Gulshan 2"
              aria-invalid={Boolean(errors.area)}
              {...register('area')}
            />
          </Field>
        </div>

        <Field
          label="Full address"
          htmlFor="property-address"
          error={errors.fullAddress?.message}
          hint="Include house number, road and any useful landmark. The exact address is shown on the listing."
          required
        >
          <Textarea
            id="property-address"
            rows={3}
            placeholder="e.g. House 24, Road 11, Block C, Gulshan 2, Dhaka 1212"
            aria-invalid={Boolean(errors.fullAddress)}
            {...register('fullAddress')}
          />
        </Field>
      </div>
    </FormSection>
  )
}

export function DetailsSection() {
  const {
    register,
    formState: { errors },
  } = useFormContext<PropertyFormValues>()

  const numericFields = [
    {
      name: 'bedrooms' as const,
      label: 'Bedrooms',
      min: 0,
      max: 30,
      placeholder: '3',
    },
    {
      name: 'bathrooms' as const,
      label: 'Bathrooms',
      min: 0,
      max: 30,
      placeholder: '2',
    },
    {
      name: 'balconies' as const,
      label: 'Balconies',
      min: 0,
      max: 20,
      placeholder: '1',
    },
    {
      name: 'floorNumber' as const,
      label: 'Floor number',
      min: 0,
      max: 100,
      placeholder: '4',
    },
    {
      name: 'totalFloors' as const,
      label: 'Total floors',
      min: 1,
      max: 120,
      placeholder: '8',
    },
    {
      name: 'areaSqft' as const,
      label: 'Area (sqft)',
      min: 100,
      max: 100000,
      placeholder: '1250',
    },
  ]

  return (
    <FormSection
      id="details"
      title="Property details"
      description="Give renters a precise picture of the space and the building."
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {numericFields.map(({ name, label, min, max, placeholder }) => (
          <Field
            key={name}
            label={label}
            htmlFor={`property-${name}`}
            error={errors[name]?.message}
            required
          >
            <Input
              id={`property-${name}`}
              type="number"
              inputMode="numeric"
              min={min}
              max={max}
              placeholder={placeholder}
              aria-invalid={Boolean(errors[name])}
              {...register(name, { valueAsNumber: true })}
            />
          </Field>
        ))}

        <Field
          label="Furnishing"
          htmlFor="property-furnishing"
          error={errors.furnishing?.message}
          required
        >
          <Select id="property-furnishing" {...register('furnishing')}>
            {FURNISHING_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {BEDROOM_OPTIONS.map((count) => (
          <span
            key={`hint-bed-${count}`}
            className="rounded-full bg-gray-50 px-2.5 py-1 text-[11px] font-medium text-gray-500"
          >
            {count} bed{count === 1 ? '' : 's'}
          </span>
        ))}
        {BATHROOM_OPTIONS.map((count) => (
          <span
            key={`hint-bath-${count}`}
            className="rounded-full bg-gray-50 px-2.5 py-1 text-[11px] font-medium text-gray-500"
          >
            {count} bath{count === 1 ? '' : 's'}
          </span>
        ))}
      </div>
    </FormSection>
  )
}

export function RentalInfoSection() {
  const {
    register,
    formState: { errors },
  } = useFormContext<PropertyFormValues>()

  return (
    <FormSection
      id="rental-info"
      title="Rental information"
      description="Transparent terms help serious tenants self-qualify before they contact you."
    >
      <div className="space-y-5">
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Monthly rent (৳)" htmlFor="property-rent" error={errors.rent?.message} required>
            <Input
              id="property-rent"
              type="number"
              inputMode="numeric"
              min={1000}
              step={500}
              placeholder="25000"
              aria-invalid={Boolean(errors.rent)}
              {...register('rent', { valueAsNumber: true })}
            />
          </Field>

          <Field
            label="Advance (months)"
            htmlFor="property-advance"
            error={errors.advancePayment?.message}
            required
          >
            <Input
              id="property-advance"
              type="number"
              inputMode="numeric"
              min={0}
              max={24}
              placeholder="2"
              aria-invalid={Boolean(errors.advancePayment)}
              {...register('advancePayment', { valueAsNumber: true })}
            />
          </Field>

          <Field
            label="Service charge (৳/month)"
            htmlFor="property-service-charge"
            error={errors.serviceCharge?.message}
            hint="Enter 0 if it is included in the rent."
            required
          >
            <Input
              id="property-service-charge"
              type="number"
              inputMode="numeric"
              min={0}
              step={500}
              placeholder="2000"
              aria-invalid={Boolean(errors.serviceCharge)}
              {...register('serviceCharge', { valueAsNumber: true })}
            />
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Field
            label="Available from"
            htmlFor="property-available-from"
            error={errors.availableFrom?.message}
            required
          >
            <Input
              id="property-available-from"
              type="date"
              aria-invalid={Boolean(errors.availableFrom)}
              {...register('availableFrom')}
            />
          </Field>

          <Field
            label="Preferred tenant"
            htmlFor="property-preferred-tenant"
            error={errors.preferredTenant?.message}
            required
          >
            <Select id="property-preferred-tenant" {...register('preferredTenant')}>
              {PREFERRED_TENANTS.map((tenant) => (
                <option key={tenant} value={tenant}>
                  {tenant}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Minimum duration"
            htmlFor="property-duration"
            error={errors.minRentalDuration?.message}
            required
          >
            <Select id="property-duration" {...register('minRentalDuration')}>
              {RENTAL_DURATIONS.map((duration) => (
                <option key={duration} value={duration}>
                  {duration}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Availability"
            htmlFor="property-availability"
            error={errors.availability?.message}
            required
          >
            <Select id="property-availability" {...register('availability')}>
              <option value="available">Available now</option>
              <option value="upcoming">Available soon</option>
              <option value="rented">Currently rented</option>
            </Select>
          </Field>
        </div>
      </div>
    </FormSection>
  )
}

export function AmenitiesSection() {
  const {
    setValue,
    control,
    formState: { errors },
  } = useFormContext<PropertyFormValues>()
  const selected = useWatch({ control, name: 'amenities' }) ?? []

  const toggle = (amenity: Amenity) => {
    const next = selected.includes(amenity)
      ? selected.filter((item) => item !== amenity)
      : [...selected, amenity]
    setValue('amenities', next, { shouldValidate: true, shouldDirty: true })
  }

  return (
    <FormSection
      id="amenities"
      title="Amenities"
      description="Select everything that is included with the property or the building."
    >
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {AMENITIES.map((amenity) => {
          const Icon = amenityIcons[amenity] ?? Check
          const isSelected = selected.includes(amenity)
          return (
            <button
              key={amenity}
              type="button"
              role="checkbox"
              aria-checked={isSelected}
              onClick={() => toggle(amenity)}
              className={cn(
                'flex items-center gap-2.5 rounded-xl border px-3.5 py-3 text-left text-sm font-medium transition-colors',
                isSelected
                  ? 'border-primary/40 bg-green-50 text-primary-dark'
                  : 'border-border bg-white text-gray-600 hover:border-gray-300',
              )}
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-lg',
                  isSelected ? 'bg-primary text-white' : 'bg-gray-100 text-gray-500',
                )}
              >
                <Icon className="size-3.5" aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">{amenity}</span>
              {isSelected && <Check className="size-4 shrink-0" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      {errors.amenities?.message && (
        <p className="mt-2 text-xs font-medium text-red-600" role="alert">
          {errors.amenities.message}
        </p>
      )}
    </FormSection>
  )
}

export function ImagesSection() {
  const {
    setValue,
    control,
    formState: { errors },
  } = useFormContext<PropertyFormValues>()
  const images = useWatch({ control, name: 'images' }) ?? []
  const featuredImage = useWatch({ control, name: 'featuredImage' }) ?? ''

  return (
    <FormSection
      id="images"
      title="Property photos"
      description="Add clear photos and choose one as the featured image shown in search results."
    >
      <PropertyImageUploader
        images={images}
        featuredImage={featuredImage}
        onImagesChange={(next) => {
          setValue('images', next, { shouldValidate: true, shouldDirty: true })
          if (!next.includes(featuredImage)) {
            setValue('featuredImage', next[0] ?? '', { shouldValidate: true, shouldDirty: true })
          }
        }}
        onFeaturedChange={(image) =>
          setValue('featuredImage', image, { shouldValidate: true, shouldDirty: true })
        }
      />

      {errors.images?.message && (
        <p className="mt-3 text-xs font-medium text-red-600" role="alert">
          {errors.images.message}
        </p>
      )}
      {errors.featuredImage?.message && (
        <p className="mt-1 text-xs font-medium text-red-600" role="alert">
          {errors.featuredImage.message}
        </p>
      )}
    </FormSection>
  )
}
