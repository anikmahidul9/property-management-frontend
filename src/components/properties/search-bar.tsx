import { MapPin, Search } from 'lucide-react'
import { BEDROOM_OPTIONS, RENT_RANGES } from '@/lib/constants'
import { PROPERTY_TYPES } from '@/types'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'

interface SearchBarProps {
  className?: string
  idPrefix?: string
}

export function SearchBar({ className, idPrefix = 'search' }: SearchBarProps) {
  return (
    <form
      action="/properties"
      method="get"
      className={className}
      role="search"
      aria-label="Search rental properties"
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_0.8fr_0.8fr_0.7fr_auto] lg:items-end">
        <div>
          <label htmlFor={`${idPrefix}-location`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-gray-500">
            Location
          </label>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
            <input
              id={`${idPrefix}-location`}
              name="location"
              type="search"
              placeholder="City, area or address"
              className="h-11 w-full rounded-xl border border-border bg-white pl-10 pr-3.5 text-sm text-foreground placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
            />
          </div>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-type`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-gray-500">
            Property type
          </label>
          <Select id={`${idPrefix}-type`} name="type" defaultValue="">
            <option value="">Any type</option>
            {PROPERTY_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <label htmlFor={`${idPrefix}-min-rent`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-gray-500">
            Min rent (৳)
          </label>
          <input
            id={`${idPrefix}-min-rent`}
            name="minRent"
            type="number"
            min="0"
            step="1000"
            placeholder="10,000"
            className="h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm text-foreground placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-max-rent`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-gray-500">
            Max rent (৳)
          </label>
          <input
            id={`${idPrefix}-max-rent`}
            name="maxRent"
            type="number"
            min="0"
            step="1000"
            placeholder="60,000"
            className="h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm text-foreground placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15"
          />
        </div>

        <div>
          <label htmlFor={`${idPrefix}-bedrooms`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-gray-500">
            Bedrooms
          </label>
          <Select id={`${idPrefix}-bedrooms`} name="bedrooms" defaultValue="">
            <option value="">Any</option>
            {BEDROOM_OPTIONS.map((count) => (
              <option key={count} value={count}>
                {count}+ beds
              </option>
            ))}
          </Select>
        </div>

        <div className="sm:col-span-2 lg:col-span-1">
          <Button type="submit" size="default" className="h-11 w-full lg:w-auto lg:px-5">
            <Search className="size-4" aria-hidden="true" />
            Search
          </Button>
        </div>
      </div>

      <div className="mt-2.5 hidden flex-wrap items-center gap-2 text-xs text-muted-foreground lg:flex">
        <span className="font-medium text-gray-500">Popular:</span>
        {RENT_RANGES.slice(1, 4).map((range) => (
          <a
            key={range.label}
            href={`/properties?${new URLSearchParams({
              ...(range.min ? { minRent: String(range.min) } : {}),
              ...(range.max ? { maxRent: String(range.max) } : {}),
            }).toString()}`}
            className="rounded-full border border-border px-2.5 py-1 font-medium text-gray-600 transition-colors hover:border-primary/30 hover:bg-green-50 hover:text-primary-dark"
          >
            {range.label}
          </a>
        ))}
      </div>
    </form>
  )
}
