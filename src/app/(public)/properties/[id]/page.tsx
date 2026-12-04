import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ArrowUpDown,
  Bath,
  BedDouble,
  Building2,
  Car,
  Check,
  Droplets,
  Flame,
  Layers,
  MapPin,
  PlugZap,
  Ruler,
  ShieldCheck,
  Sofa,
  Wifi,
  Zap,
  ExternalLink,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Amenity } from '@/types'
import { propertiesApi } from '@/lib/api/properties.api'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { PropertyGallery } from '@/components/properties/property-gallery'
import { PropertyContactCard } from '@/components/properties/property-contact-card'
import { SharePropertyButton } from '@/components/properties/share-property-button'
import { PropertyCard } from '@/components/properties/property-card'
import { AvailabilityBadge } from '@/components/features/properties/status-badge'
import { formatDate, formatNumber, formatRelativeDate, formatRent, truncate } from '@/lib/utils'

interface PropertyPageProps {
  params: Promise<{ id: string }>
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

const cardClass = 'rounded-2xl border border-border bg-white p-6 shadow-soft sm:p-7'

function DetailSection({
  id,
  title,
  description,
  children,
}: {
  id?: string
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className={cardClass}>
      <h2 className="text-xl font-bold tracking-tight text-foreground">{title}</h2>
      {description && <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  )
}

export async function generateMetadata({ params }: PropertyPageProps): Promise<Metadata> {
  const { id } = await params

  try {
    const property = await propertiesApi.get(id)
    const description = truncate(property.description, 155)

    return {
      title: property.title,
      description,
      openGraph: {
        title: property.title,
        description,
        type: 'article',
        images: [{ url: property.featuredImage, width: 1400, height: 933, alt: property.title }],
      },
    }
  } catch {
    return { title: 'Property not found' }
  }
}

export default async function PropertyDetailsPage({ params }: PropertyPageProps) {
  const { id } = await params

  let property
  try {
    property = await propertiesApi.get(id)
  } catch {
    notFound()
  }

  if (property.status !== 'approved') notFound()

  const related = await propertiesApi.list({
    status: 'approved',
    propertyType: property.propertyType,
    pageSize: 4,
  })
  let similar = related.items.filter((item) => item.id !== property.id).slice(0, 3)

  if (similar.length < 3) {
    const fallback = await propertiesApi.list({ status: 'approved', pageSize: 8 })
    const existingIds = new Set([property.id, ...similar.map((item) => item.id)])
    similar = [
      ...similar,
      ...fallback.items.filter((item) => !existingIds.has(item.id)),
    ].slice(0, 3)
  }

  const lat = property.location.latitude
  const lng = property.location.longitude
  const delta = 0.01
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}&layer=mapnik&marker=${lat}%2C${lng}`
  const mapLink = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`

  const floorLabel =
    property.totalFloors <= 1
      ? 'Single storey'
      : property.floorNumber === 0
        ? `Ground floor of ${property.totalFloors}`
        : `Floor ${property.floorNumber} of ${property.totalFloors}`

  const specifications = [
    { icon: BedDouble, label: 'Bedrooms', value: String(property.bedrooms) },
    { icon: Bath, label: 'Bathrooms', value: String(property.bathrooms) },
    { icon: Building2, label: 'Balconies', value: String(property.balconies) },
    { icon: Layers, label: 'Floor', value: floorLabel },
    { icon: Ruler, label: 'Size', value: `${formatNumber(property.areaSqft)} sqft` },
    { icon: Sofa, label: 'Furnishing', value: property.furnishing },
    { icon: Building2, label: 'Property type', value: property.propertyType },
    { icon: MapPin, label: 'Area', value: property.location.area },
  ]

  return (
    <>
      <div className="container-page py-7">
        <Breadcrumbs
          items={[
            { label: 'Home', href: '/' },
            { label: 'Properties', href: '/properties' },
            { label: property.title },
          ]}
        />
      </div>

      <div className="container-page">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="green">{property.propertyType}</Badge>
              {property.isFeatured && <Badge tone="amber">Featured property</Badge>}
              <AvailabilityBadge availability={property.availability} />
            </div>

            <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
              {property.title}
            </h1>

            <p className="mt-3 flex items-start gap-2 text-sm leading-6 text-muted-foreground sm:text-base">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              {property.location.fullAddress}
            </p>

            <div className="mt-5 flex flex-wrap items-end gap-x-5 gap-y-3">
              <div className="flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold tracking-tight text-foreground">
                  {formatRent(property.rent)}
                </span>
                <span className="text-sm text-muted-foreground">/month</span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-sm text-gray-600">
                <span className="inline-flex items-center gap-1.5">
                  <BedDouble className="size-4 text-primary" aria-hidden="true" />
                  {property.bedrooms} bed{property.bedrooms === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Bath className="size-4 text-primary" aria-hidden="true" />
                  {property.bathrooms} bath{property.bathrooms === 1 ? '' : 's'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Ruler className="size-4 text-primary" aria-hidden="true" />
                  {formatNumber(property.areaSqft)} sqft
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Sofa className="size-4 text-primary" aria-hidden="true" />
                  {property.furnishing}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <SharePropertyButton />
            <Link href="#contact" className={buttonVariants({ size: 'sm' })}>
              Contact landlord
            </Link>
          </div>
        </div>

        <div className="mt-7 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="min-w-0 space-y-6">
            <PropertyGallery images={property.images} title={property.title} />

            <DetailSection title="About this property">
              <p className="whitespace-pre-line text-sm leading-7 text-gray-600 sm:text-[15px]">
                {property.description}
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Badge tone="gray">Rental purpose: {property.rentalPurpose}</Badge>
                <Badge tone="gray">Listed {formatRelativeDate(property.createdAt)}</Badge>
                <Badge tone="gray">{formatNumber(property.views)} views</Badge>
              </div>
            </DetailSection>

            <DetailSection title="Property specifications" description="Everything you need to know about the space.">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">
                {specifications.map(({ icon: Icon, label, value }) => (
                  <div key={label}>
                    <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Icon className="size-3.5 text-primary" aria-hidden="true" />
                      {label}
                    </dt>
                    <dd className="mt-1.5 text-sm font-semibold text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
            </DetailSection>

            <DetailSection title="Amenities" description="Included in the building or the property.">
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {property.amenities.map((amenity) => {
                  const Icon = amenityIcons[amenity] ?? Check
                  return (
                    <li
                      key={amenity}
                      className="flex items-center gap-2.5 rounded-xl border border-border bg-gray-50/70 px-3.5 py-3 text-sm font-medium text-gray-700"
                    >
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
                        <Icon className="size-3.5" aria-hidden="true" />
                      </span>
                      {amenity}
                    </li>
                  )
                })}
              </ul>
            </DetailSection>

            <DetailSection title="Rental information" description="Clear terms, before you commit.">
              <dl className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
                <div>
                  <dt className="text-xs text-muted-foreground">Available from</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-foreground">{formatDate(property.availableFrom)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Advance payment</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-foreground">
                    {property.advancePayment === 0 ? 'No advance' : `${property.advancePayment} month${property.advancePayment === 1 ? '' : 's'}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Service charge</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-foreground">
                    {property.serviceCharge === 0 ? 'Included' : `${formatRent(property.serviceCharge)}/month`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Minimum rental duration</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-foreground">{property.minRentalDuration}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Preferred tenant</dt>
                  <dd className="mt-1.5 text-sm font-semibold text-foreground">{property.preferredTenant}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Availability</dt>
                  <dd className="mt-1.5 text-sm font-semibold capitalize text-foreground">
                    {property.availability === 'available'
                      ? 'Available now'
                      : property.availability === 'upcoming'
                        ? 'Available soon'
                        : 'Currently rented'}
                  </dd>
                </div>
              </dl>
            </DetailSection>

            <DetailSection title="Location" description="The property’s neighbourhood and approximate position.">
              <div className="flex items-start gap-3 rounded-xl bg-gray-50 p-4">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-foreground">{property.location.fullAddress}</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {property.location.area}, {property.location.city}, {property.location.district},{' '}
                    {property.location.division}
                  </p>
                </div>
              </div>

              <div className="mt-4 overflow-hidden rounded-xl border border-border">
                <iframe
                  title={`Map showing approximate location of ${property.title}`}
                  src={mapSrc}
                  className="h-[320px] w-full"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              <a
                href={mapLink}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary-dark hover:underline"
              >
                Open in Google Maps
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </DetailSection>
          </div>

          <aside id="contact" className="scroll-mt-24 lg:sticky lg:top-24">
            <PropertyContactCard property={property} />
          </aside>
        </div>

        {similar.length > 0 && (
          <section className="mt-14 lg:mt-20" aria-labelledby="similar-heading">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="eyebrow">Keep exploring</p>
                <h2 id="similar-heading" className="mt-2 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
                  Similar properties
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  More {property.propertyType.toLowerCase()} rentals worth a look.
                </p>
              </div>
              <Link
                href={`/properties?type=${encodeURIComponent(property.propertyType)}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-dark hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {similar.map((item) => (
                <PropertyCard key={item.id} property={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}
