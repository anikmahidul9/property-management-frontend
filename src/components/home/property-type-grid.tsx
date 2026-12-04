import Link from 'next/link'
import { ArrowUpRight, BedDouble, Building2, House, Square, Store, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PropertyType, PropertyTypeSummary } from '@/types'

const iconMap: Record<PropertyType, LucideIcon> = {
  Apartment: Building2,
  'Family House': House,
  'Bachelor Room': BedDouble,
  Sublet: Users,
  'Studio Apartment': Square,
  'Commercial Space': Store,
}

export function PropertyTypeGrid({ summary }: { summary: PropertyTypeSummary[] }) {
  return (
    <section className="border-y border-border bg-white py-16 lg:py-20" aria-labelledby="types-heading">
      <div className="container-page">
        <div className="max-w-2xl">
          <p className="eyebrow">Find your fit</p>
          <h2 id="types-heading" className="mt-2.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Browse by property type
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            Whether you need a compact studio or a family home, start with the space that suits
            your life.
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {summary.map(({ type, count }) => {
            const Icon = iconMap[type]
            return (
              <Link
                key={type}
                href={`/properties?type=${encodeURIComponent(type)}`}
                className="group flex items-center gap-4 rounded-2xl border border-border bg-gray-50/70 p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/25 hover:bg-green-50/60"
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-sm transition-colors group-hover:bg-primary group-hover:text-white">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-bold text-foreground">{type}</span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {count} {count === 1 ? 'rental' : 'rentals'} available
                  </span>
                </span>
                <ArrowUpRight className="size-4 text-gray-300 transition-colors group-hover:text-primary-dark" aria-hidden="true" />
              </Link>
            )
          })}
        </div>
      </div>
    </section>
  )
}
