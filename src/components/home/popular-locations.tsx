import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, MapPin } from 'lucide-react'
import { POPULAR_LOCATIONS } from '@/lib/constants'

export function PopularLocations() {
  return (
    <section className="container-page py-16 lg:py-20" aria-labelledby="locations-heading">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <p className="eyebrow">Where people are looking</p>
          <h2 id="locations-heading" className="mt-2.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Popular locations
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            Explore the neighbourhoods renters love — from leafy Dhanmondi to growing Gazipur.
          </p>
        </div>
        <Link
          href="/properties"
          className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary-dark transition-colors hover:text-primary"
        >
          Explore all locations
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {POPULAR_LOCATIONS.map((location) => (
          <Link
            key={location.name}
            href={`/properties?location=${encodeURIComponent(location.name)}`}
            className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-gray-200"
          >
            <Image
              src={location.image}
              alt={`Rental homes in ${location.name}`}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 300px"
              className="object-cover transition-transform duration-500 group-hover:scale-[1.05]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-950/75 via-gray-950/10 to-transparent" aria-hidden="true" />
            <div className="absolute inset-x-4 bottom-4">
              <div className="flex items-center gap-1.5">
                <MapPin className="size-3.5 text-green-300" aria-hidden="true" />
                <h3 className="text-lg font-bold text-white">{location.name}</h3>
              </div>
              <p className="mt-0.5 line-clamp-1 text-xs text-white/75">{location.sublabel}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
