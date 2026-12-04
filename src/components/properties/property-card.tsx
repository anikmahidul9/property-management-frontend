import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, Bath, BedDouble, MapPin, Maximize, ShieldCheck } from 'lucide-react'
import type { Property } from '@/types'
import { Badge } from '@/components/ui/badge'
import { AvailabilityBadge } from '@/components/features/properties/status-badge'
import { cn, formatRelativeDate, formatRent } from '@/lib/utils'

interface PropertyCardProps {
  property: Property
  layout?: 'grid' | 'list'
  priority?: boolean
  className?: string
}

export function PropertyCard({ property, layout = 'grid', priority, className }: PropertyCardProps) {
  if (layout === 'list') {
    return (
      <article
        className={cn(
          'group flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-lift sm:flex-row',
          className,
        )}
      >
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-gray-100 sm:aspect-auto sm:w-72">
          <Image
            src={property.featuredImage}
            alt={`${property.title} — ${property.location.area}`}
            fill
            sizes="(max-width: 640px) 100vw, 288px"
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            priority={priority}
          />
          <div className="absolute left-3 top-3 flex flex-wrap gap-2">
            <Badge tone="white">{property.propertyType}</Badge>
            {property.isFeatured && <Badge tone="green">Featured</Badge>}
          </div>
        </div>

        <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-2xl font-extrabold tracking-tight text-foreground">
                {formatRent(property.rent)}
                <span className="ml-1 text-sm font-medium text-muted-foreground">/month</span>
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {property.furnishing} · {property.areaSqft.toLocaleString()} sqft
              </p>
            </div>
            <AvailabilityBadge availability={property.availability} />
          </div>

          <h3 className="mt-3 text-lg font-bold leading-snug text-foreground">
            <Link href={`/properties/${property.id}`} className="transition-colors hover:text-primary-dark">
              {property.title}
            </Link>
          </h3>

          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
            <MapPin className="size-4 shrink-0 text-gray-400" aria-hidden="true" />
            <span className="line-clamp-1">
              {property.location.area}, {property.location.city}
            </span>
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-4 text-sm text-gray-600">
            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="size-4 text-primary" aria-hidden="true" />
              {property.bedrooms} bed{property.bedrooms === 1 ? '' : 's'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Bath className="size-4 text-primary" aria-hidden="true" />
              {property.bathrooms} bath{property.bathrooms === 1 ? '' : 's'}
            </span>
            <Link
              href={`/properties/${property.id}`}
              className="ml-auto inline-flex items-center gap-1 text-sm font-semibold text-primary-dark hover:gap-1.5"
            >
              View details
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    )
  }

  return (
    <article
      className={cn(
        'group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-gray-300 hover:shadow-lift',
        className,
      )}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-gray-100">
        <Image
          src={property.featuredImage}
          alt={`${property.title} — ${property.location.area}`}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          priority={priority}
        />
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          <Badge tone="white">{property.propertyType}</Badge>
          {property.isFeatured && <Badge tone="green">Featured</Badge>}
        </div>
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between gap-2">
          <AvailabilityBadge availability={property.availability} />
          {property.landlord.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-gray-900/55 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
              <ShieldCheck className="size-3" aria-hidden="true" />
              Verified
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-xl font-extrabold tracking-tight text-foreground">
            {formatRent(property.rent)}
            <span className="ml-1 text-xs font-medium text-muted-foreground">/month</span>
          </p>
          <span className="shrink-0 text-[11px] text-gray-400">{formatRelativeDate(property.createdAt)}</span>
        </div>

        <h3 className="mt-2.5 line-clamp-2 min-h-[2.75rem] text-[17px] font-bold leading-snug text-foreground">
          <Link href={`/properties/${property.id}`} className="transition-colors hover:text-primary-dark">
            {property.title}
          </Link>
        </h3>

        <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="size-4 shrink-0 text-gray-400" aria-hidden="true" />
          <span className="truncate">
            {property.location.area}, {property.location.city}
          </span>
        </p>

        <div className="mt-auto pt-4">
          <div className="grid grid-cols-3 gap-2 border-t border-border pt-4 text-[13px] text-gray-600">
            <span className="inline-flex items-center gap-1.5">
              <BedDouble className="size-4 shrink-0 text-primary" aria-hidden="true" />
              {property.bedrooms} beds
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Bath className="size-4 shrink-0 text-primary" aria-hidden="true" />
              {property.bathrooms} baths
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Maximize className="size-4 shrink-0 text-primary" aria-hidden="true" />
              {property.areaSqft.toLocaleString()} sqft
            </span>
          </div>

          <Link
            href={`/properties/${property.id}`}
            className="mt-4 flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-border text-sm font-semibold text-gray-700 transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-white"
          >
            View Details
            <ArrowUpRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  )
}
