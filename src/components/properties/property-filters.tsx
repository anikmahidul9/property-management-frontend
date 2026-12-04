'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { RotateCcw, SlidersHorizontal, X } from 'lucide-react'
import { AVAILABILITY_STATUSES, type AvailabilityStatus } from '@/types'
import { BATHROOM_OPTIONS, BEDROOM_OPTIONS } from '@/lib/constants'
import { PROPERTY_TYPES } from '@/types'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { cn } from '@/lib/utils'

export interface FilterValues {
  location: string
  type: string
  minRent: string
  maxRent: string
  bedrooms: string
  bathrooms: string
  availability: string
}

const emptyFilters: FilterValues = {
  location: '',
  type: '',
  minRent: '',
  maxRent: '',
  bedrooms: '',
  bathrooms: '',
  availability: '',
}

interface PropertyFiltersProps {
  initial: Partial<FilterValues>
  sort?: string
}

const availabilityLabels: Record<AvailabilityStatus, string> = {
  available: 'Available now',
  upcoming: 'Available soon',
  rented: 'Rented',
}

export function PropertyFilters({ initial, sort }: PropertyFiltersProps) {
  const router = useRouter()
  const [filters, setFilters] = useState<FilterValues>({ ...emptyFilters, ...initial })
  const [mobileOpen, setMobileOpen] = useState(false)
  const [isPending, setIsPending] = useState(false)

  useEffect(() => {
    setFilters({ ...emptyFilters, ...initial })
  }, [initial])

  useEffect(() => {
    if (!mobileOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [mobileOpen])

  const activeCount = useMemo(
    () => Object.values(filters).filter((value) => value.trim() !== '').length,
    [filters],
  )

  const update = (key: keyof FilterValues, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  const applyFilters = () => {
    const params = new URLSearchParams()
    Object.entries(filters).forEach(([key, value]) => {
      if (value.trim()) params.set(key, value.trim())
    })
    if (sort) params.set('sort', sort)

    setIsPending(true)
    setMobileOpen(false)
    const query = params.toString()
    router.push(query ? `/properties?${query}` : '/properties')
    window.setTimeout(() => setIsPending(false), 700)
  }

  const clearFilters = () => {
    setFilters({ ...emptyFilters })
    setIsPending(true)
    setMobileOpen(false)
    router.push('/properties')
    window.setTimeout(() => setIsPending(false), 700)
  }

  const panel = (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        applyFilters()
      }}
      aria-label="Filter properties"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
          <h2 className="text-base font-bold text-foreground">Filters</h2>
          {activeCount > 0 && (
            <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
              {activeCount}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={clearFilters}
          className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 transition-colors hover:text-primary-dark"
        >
          <RotateCcw className="size-3" aria-hidden="true" />
          Clear all
        </button>
      </div>

      <div className="space-y-5 pt-5">
        <div>
          <label htmlFor="filter-location" className="mb-1.5 block text-sm font-medium text-gray-700">
            Location
          </label>
          <Input
            id="filter-location"
            value={filters.location}
            onChange={(event) => update('location', event.target.value)}
            placeholder="Area, city or address"
          />
        </div>

        <div>
          <label htmlFor="filter-type" className="mb-1.5 block text-sm font-medium text-gray-700">
            Property type
          </label>
          <Select id="filter-type" value={filters.type} onChange={(event) => update('type', event.target.value)}>
            <option value="">All types</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </div>

        <fieldset>
          <legend className="mb-1.5 block text-sm font-medium text-gray-700">Monthly rent (৳)</legend>
          <div className="grid grid-cols-2 gap-2">
            <Input
              aria-label="Minimum rent"
              type="number"
              min="0"
              step="1000"
              value={filters.minRent}
              onChange={(event) => update('minRent', event.target.value)}
              placeholder="Min"
            />
            <Input
              aria-label="Maximum rent"
              type="number"
              min="0"
              step="1000"
              value={filters.maxRent}
              onChange={(event) => update('maxRent', event.target.value)}
              placeholder="Max"
            />
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="filter-bedrooms" className="mb-1.5 block text-sm font-medium text-gray-700">
              Bedrooms
            </label>
            <Select
              id="filter-bedrooms"
              value={filters.bedrooms}
              onChange={(event) => update('bedrooms', event.target.value)}
            >
              <option value="">Any</option>
              {BEDROOM_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {count}+
                </option>
              ))}
            </Select>
          </div>
          <div>
            <label htmlFor="filter-bathrooms" className="mb-1.5 block text-sm font-medium text-gray-700">
              Bathrooms
            </label>
            <Select
              id="filter-bathrooms"
              value={filters.bathrooms}
              onChange={(event) => update('bathrooms', event.target.value)}
            >
              <option value="">Any</option>
              {BATHROOM_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {count}+
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div>
          <label htmlFor="filter-availability" className="mb-1.5 block text-sm font-medium text-gray-700">
            Availability
          </label>
          <Select
            id="filter-availability"
            value={filters.availability}
            onChange={(event) => update('availability', event.target.value)}
          >
            <option value="">Any availability</option>
            {AVAILABILITY_STATUSES.map((status) => (
              <option key={status} value={status}>
                {availabilityLabels[status]}
              </option>
            ))}
          </Select>
        </div>

        <Button type="submit" className="w-full" disabled={isPending}>
          {isPending ? 'Applying…' : 'Apply filters'}
        </Button>
      </div>
    </form>
  )

  return (
    <>
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className={cn(
          'inline-flex h-10 items-center gap-2 rounded-xl border border-border bg-white px-3.5 text-sm font-semibold text-gray-700 shadow-sm lg:hidden',
        )}
      >
        <SlidersHorizontal className="size-4 text-primary" aria-hidden="true" />
        Filters
        {activeCount > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
            {activeCount}
          </span>
        )}
      </button>

      <aside className="hidden lg:block">
        <div className="sticky top-24 rounded-2xl border border-border bg-white p-5 shadow-soft">{panel}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex items-end bg-gray-900/50 p-0 backdrop-blur-[2px] lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            className="absolute inset-0 cursor-default"
            onClick={() => setMobileOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filter properties"
            className="relative max-h-[88vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 pb-8 shadow-2xl"
          >
            <div className="mb-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close filters"
                className="flex size-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            {panel}
          </div>
        </div>
      )}
    </>
  )
}
