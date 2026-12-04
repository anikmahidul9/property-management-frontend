import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import type { Property } from '@/types'
import { PropertyCard } from '@/components/properties/property-card'

export function FeaturedProperties({ properties }: { properties: Property[] }) {
  return (
    <section className="container-page py-16 lg:py-20" aria-labelledby="featured-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">Handpicked homes</p>
          <h2 id="featured-heading" className="mt-2.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Featured rental properties
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            Recently published homes, chosen for their quality, location and honest listings.
          </p>
        </div>
        <Link
          href="/properties"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary-dark transition-colors hover:text-primary"
        >
          Browse all properties
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {properties.map((property, index) => (
          <PropertyCard key={property.id} property={property} priority={index < 3} />
        ))}
      </div>
    </section>
  )
}
