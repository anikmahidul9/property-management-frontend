import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
import { PropertyFilters } from '@/components/properties/property-filters'
import { PropertyResults } from '@/components/properties/property-results'
import { SortSelect } from '@/components/properties/sort-select'
import { propertiesApi } from '@/lib/api/properties.api'
import { PAGE_SIZE } from '@/lib/constants'
import { PROPERTY_TYPES, type AvailabilityStatus, type PropertyFilters as Filters, type PropertyType } from '@/types'
import Link from 'next/link'
import { buttonVariants } from '@/components/ui/button'
import { SearchX } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Browse Rental Properties',
  description:
    'Search verified rental properties across Bangladesh. Filter apartments, family houses, bachelor rooms and commercial spaces by location, rent, bedrooms and availability.',
}

interface PropertiesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value
}

function toNumber(value: string | undefined) {
  if (!value) return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : undefined
}

const sortValues = ['newest', 'price-asc', 'price-desc'] as const
const availabilityValues = ['available', 'upcoming', 'rented'] as const

export default async function PropertiesPage({ searchParams }: PropertiesPageProps) {
  const params = await searchParams
  const location = first(params.location)?.trim() ?? ''
  const typeParam = first(params.type)
  const propertyType = PROPERTY_TYPES.includes(typeParam as PropertyType)
    ? (typeParam as PropertyType)
    : undefined
  const minRent = toNumber(first(params.minRent))
  const maxRent = toNumber(first(params.maxRent))
  const bedrooms = toNumber(first(params.bedrooms))
  const bathrooms = toNumber(first(params.bathrooms))
  const availabilityParam = first(params.availability)
  const availability = availabilityValues.includes(availabilityParam as AvailabilityStatus)
    ? (availabilityParam as AvailabilityStatus)
    : undefined
  const sortParam = first(params.sort)
  const sort = sortValues.includes(sortParam as (typeof sortValues)[number])
    ? (sortParam as (typeof sortValues)[number])
    : 'newest'
  const page = Math.max(1, toNumber(first(params.page)) ?? 1)

  const filters: Filters = {
    status: 'approved',
    location,
    propertyType,
    minRent,
    maxRent,
    bedrooms,
    bathrooms,
    availability,
    sort,
    page,
    pageSize: PAGE_SIZE,
  }

  const result = await propertiesApi.list(filters)

  const initialFilters = {
    location,
    type: propertyType ?? '',
    minRent: minRent ? String(minRent) : '',
    maxRent: maxRent ? String(maxRent) : '',
    bedrooms: bedrooms ? String(bedrooms) : '',
    bathrooms: bathrooms ? String(bathrooms) : '',
    availability: availability ?? '',
  }

  const currentParams: Record<string, string> = {}
  if (location) currentParams.location = location
  if (propertyType) currentParams.type = propertyType
  if (minRent) currentParams.minRent = String(minRent)
  if (maxRent) currentParams.maxRent = String(maxRent)
  if (bedrooms) currentParams.bedrooms = String(bedrooms)
  if (bathrooms) currentParams.bathrooms = String(bathrooms)
  if (availability) currentParams.availability = availability
  if (sort !== 'newest') currentParams.sort = sort

  const start = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1
  const end = Math.min(result.page * result.pageSize, result.total)
  const hasFilters = Object.keys(currentParams).length > 0

  return (
    <>
      <section className="border-b border-border bg-white">
        <div className="container-page py-8 sm:py-10">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Properties' }]} />
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Browse rental properties
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
                {location
                  ? `Verified homes in ${location} and nearby. Refine the results to match your budget and lifestyle.`
                  : 'Verified homes across Bangladesh, with real photos, clear pricing and direct landlord contact.'}
              </p>
            </div>
            <p className="text-sm text-muted-foreground">
              <span className="font-bold text-foreground">{result.total}</span>{' '}
              {result.total === 1 ? 'property' : 'properties'} found
            </p>
          </div>
        </div>
      </section>

      <div className="container-page py-8 lg:py-10">
        <div className="grid items-start gap-7 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div>
            <PropertyFilters initial={initialFilters} sort={sort === 'newest' ? undefined : sort} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {result.total > 0 ? (
                  <>
                    Showing <span className="font-semibold text-foreground">{start}–{end}</span> of{' '}
                    <span className="font-semibold text-foreground">{result.total}</span> available homes
                  </>
                ) : (
                  'No homes match your search'
                )}
              </p>
              <SortSelect value={sort} params={currentParams} />
            </div>

            <div className="mt-4">
              {result.items.length > 0 ? (
                <>
                  <PropertyResults properties={result.items} />
                  <div className="mt-8">
                    <Pagination
                      page={result.page}
                      totalPages={result.totalPages}
                      basePath="/properties"
                      searchParams={currentParams}
                    />
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={SearchX}
                  title="No properties found"
                  description={
                    hasFilters
                      ? 'Try widening your rent range or choosing a nearby area. Your next home may be one filter away.'
                      : 'There are no published rentals at the moment. Please check back soon.'
                  }
                  action={
                    hasFilters ? (
                      <Link href="/properties" className={buttonVariants({ variant: 'outline' })}>
                        Clear all filters
                      </Link>
                    ) : (
                      <Link href="/contact" className={buttonVariants({ variant: 'outline' })}>
                        Contact our team
                      </Link>
                    )
                  }
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
