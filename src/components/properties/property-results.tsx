'use client'

import { useState } from 'react'
import { LayoutGrid, List } from 'lucide-react'
import type { Property } from '@/types'
import { PropertyCard } from './property-card'
import { cn } from '@/lib/utils'

export function PropertyResults({ properties }: { properties: Property[] }) {
  const [view, setView] = useState<'grid' | 'list'>('grid')

  return (
    <div>
      <div className="mb-4 flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setView('grid')}
          aria-label="Grid view"
          aria-pressed={view === 'grid'}
          className={cn(
            'flex size-9 items-center justify-center rounded-lg border transition-colors',
            view === 'grid'
              ? 'border-primary/30 bg-green-50 text-primary-dark'
              : 'border-border bg-white text-gray-400 hover:text-gray-700',
          )}
        >
          <LayoutGrid className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => setView('list')}
          aria-label="List view"
          aria-pressed={view === 'list'}
          className={cn(
            'flex size-9 items-center justify-center rounded-lg border transition-colors',
            view === 'list'
              ? 'border-primary/30 bg-green-50 text-primary-dark'
              : 'border-border bg-white text-gray-400 hover:text-gray-700',
          )}
        >
          <List className="size-4" aria-hidden="true" />
        </button>
      </div>

      <div
        className={cn(
          view === 'grid' ? 'grid gap-5 sm:grid-cols-2' : 'flex flex-col gap-5',
        )}
      >
        {properties.map((property, index) => (
          <PropertyCard
            key={property.id}
            property={property}
            layout={view}
            priority={index < 2}
          />
        ))}
      </div>
    </div>
  )
}
