'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Select } from '@/components/ui/select'

interface SortSelectProps {
  value: string
  params: Record<string, string>
}

export function SortSelect({ value, params }: SortSelectProps) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  const handleChange = (nextSort: string) => {
    const search = new URLSearchParams(params)
    search.delete('page')
    if (nextSort) search.set('sort', nextSort)
    else search.delete('sort')

    startTransition(() => {
      const query = search.toString()
      router.push(query ? `/properties?${query}` : '/properties')
    })
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort-properties" className="hidden text-sm text-muted-foreground sm:block">
        Sort by
      </label>
      <Select
        id="sort-properties"
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        disabled={isPending}
        aria-label="Sort properties"
        className="h-10 min-w-40 rounded-xl text-sm"
      >
        <option value="newest">Newest first</option>
        <option value="price-asc">Lowest price</option>
        <option value="price-desc">Highest price</option>
      </Select>
    </div>
  )
}
