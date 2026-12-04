import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const currencyFormatter = new Intl.NumberFormat('en-BD', {
  maximumFractionDigits: 0,
})

export function formatRent(value: number) {
  return `৳${currencyFormatter.format(value)}`
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('en-US').format(value)
}

export function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...options,
  }).format(date)
}

export function formatRelativeDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const diff = Date.now() - date.getTime()
  const days = Math.floor(diff / 86_400_000)

  if (days <= 0) return 'Today'
  if (days === 1) return 'Yesterday'
  if (days < 7) return `${days} days ago`
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago`
  return formatDate(value, { year: undefined })
}

export function getInitials(firstName: string, lastName?: string) {
  return `${firstName.charAt(0)}${lastName?.charAt(0) ?? ''}`.toUpperCase()
}

export function getFullName(firstName: string, lastName: string) {
  return `${firstName} ${lastName}`.trim()
}

export function formatAvailability(status: string) {
  switch (status) {
    case 'available':
      return 'Available now'
    case 'upcoming':
      return 'Available soon'
    case 'rented':
      return 'Rented'
    default:
      return status
  }
}

export function truncate(value: string, length = 120) {
  if (value.length <= length) return value
  return `${value.slice(0, length).trimEnd()}…`
}

export function buildQueryString(params: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value === undefined || value === '' || value === false) return
    search.set(key, String(value))
  })

  const query = search.toString()
  return query ? `?${query}` : ''
}
