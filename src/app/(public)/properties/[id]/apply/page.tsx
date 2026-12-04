import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, BedDouble, MapPin, Ruler } from 'lucide-react'
import { propertiesApi } from '@/lib/api/properties.api'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { RentalApplicationForm } from '@/components/properties/rental-application-form'
import { Badge } from '@/components/ui/badge'
import { formatDate, formatRent } from '@/lib/utils'

interface ApplyPageProps {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: ApplyPageProps): Promise<Metadata> {
  const { id } = await params
  try {
    const property = await propertiesApi.get(id)
    return {
      title: `Request to rent · ${property.title}`,
      description: `Submit a rental application for ${property.title} in ${property.location.area}.`,
      robots: { index: false, follow: false },
    }
  } catch {
    return { title: 'Request to rent' }
  }
}

export default async function ApplyPage({ params }: ApplyPageProps) {
  const { id } = await params
  const property = await propertiesApi.get(id).catch(() => null)
  if (!property) notFound()

  return (
    <div className="container-page py-8 sm:py-10">
      <Breadcrumbs
        items={[
          { label: 'Properties', href: '/properties' },
          { label: property.title, href: `/properties/${property.id}` },
          { label: 'Request to rent' },
        ]}
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <div>
          <div className="mb-6">
            <Link
              href={`/properties/${property.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Back to property
            </Link>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
              Request to rent
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Tell the landlord about yourself and your move-in plans. If approved, you will review and
              sign a rental agreement online before any rent invoice is issued.
            </p>
          </div>
          <RentalApplicationForm property={property} />
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
            <div className="relative aspect-[4/3] bg-gray-100">
              <Image
                src={property.featuredImage}
                alt={property.title}
                fill
                sizes="(min-width: 1024px) 360px, 100vw"
                className="object-cover"
              />
            </div>
            <div className="p-5">
              <Badge tone="green">{property.propertyType}</Badge>
              <h2 className="mt-2 text-lg font-bold text-foreground">{property.title}</h2>
              <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                <MapPin className="size-4 text-primary" aria-hidden="true" />
                {property.location.area}, {property.location.city}
              </p>
              <p className="mt-3 text-2xl font-extrabold text-foreground">
                {formatRent(property.rent)}
                <span className="text-sm font-medium text-muted-foreground"> /month</span>
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-3.5 text-sm">
                <div>
                  <dt className="text-[11px] text-muted-foreground">Bedrooms</dt>
                  <dd className="mt-0.5 flex items-center gap-1 font-semibold text-foreground">
                    <BedDouble className="size-3.5 text-primary" aria-hidden="true" />
                    {property.bedrooms}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Area</dt>
                  <dd className="mt-0.5 flex items-center gap-1 font-semibold text-foreground">
                    <Ruler className="size-3.5 text-primary" aria-hidden="true" />
                    {property.areaSqft.toLocaleString()} sqft
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Advance</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">
                    {property.advancePayment === 0 ? 'None' : `${property.advancePayment} month(s)`}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-muted-foreground">Available</dt>
                  <dd className="mt-0.5 font-semibold text-foreground">{formatDate(property.availableFrom)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-[11px] leading-5 text-muted-foreground">
                The final rent, deposit, service charge and notice period are confirmed in the signed
                agreement, not in this request.
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
