import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PaginationProps {
  page: number
  totalPages: number
  basePath: string
  searchParams?: Record<string, string | string[] | undefined>
}

function getPageItems(page: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1)

  const items: Array<number | 'ellipsis'> = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(totalPages - 1, page + 1)

  if (start > 2) items.push('ellipsis')
  for (let current = start; current <= end; current += 1) items.push(current)
  if (end < totalPages - 1) items.push('ellipsis')
  items.push(totalPages)

  return items
}

export function Pagination({ page, totalPages, basePath, searchParams = {} }: PaginationProps) {
  if (totalPages <= 1) return null

  const hrefFor = (targetPage: number) => {
    const params = new URLSearchParams()

    Object.entries(searchParams).forEach(([key, value]) => {
      if (key === 'page' || value === undefined) return
      if (Array.isArray(value)) value.forEach((entry) => params.append(key, entry))
      else params.set(key, value)
    })

    if (targetPage > 1) params.set('page', String(targetPage))
    const query = params.toString()
    return query ? `${basePath}?${query}` : basePath
  }

  const items = getPageItems(page, totalPages)

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1.5">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          aria-label="Previous page"
          className="flex size-10 items-center justify-center rounded-xl border border-border bg-white text-gray-500 transition-colors hover:border-gray-300 hover:text-foreground"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="flex size-10 items-center justify-center rounded-xl border border-border bg-gray-50 text-gray-300"
        >
          <ChevronLeft className="size-4" aria-hidden="true" />
        </span>
      )}

      {items.map((item, index) =>
        item === 'ellipsis' ? (
          <span key={`ellipsis-${index}`} className="px-1.5 text-sm text-gray-400">
            …
          </span>
        ) : (
          <Link
            key={item}
            href={hrefFor(item)}
            aria-current={item === page ? 'page' : undefined}
            className={cn(
              'flex size-10 items-center justify-center rounded-xl border text-sm font-semibold transition-colors',
              item === page
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-white text-gray-600 hover:border-gray-300 hover:text-foreground',
            )}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link
          href={hrefFor(page + 1)}
          aria-label="Next page"
          className="flex size-10 items-center justify-center rounded-xl border border-border bg-white text-gray-500 transition-colors hover:border-gray-300 hover:text-foreground"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </Link>
      ) : (
        <span
          aria-disabled="true"
          className="flex size-10 items-center justify-center rounded-xl border border-border bg-gray-50 text-gray-300"
        >
          <ChevronRight className="size-4" aria-hidden="true" />
        </span>
      )}
    </nav>
  )
}
