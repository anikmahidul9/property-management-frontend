import type { Metadata } from 'next'
import type { PropertyStatus } from '@/types'
import { AdminPropertiesView } from './properties-view'

export const metadata: Metadata = {
  title: 'Property Moderation',
  robots: { index: false, follow: false },
}

const statuses: PropertyStatus[] = ['pending', 'approved', 'rejected', 'draft', 'unpublished']

export default async function AdminPropertiesPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string | string[] }>
}) {
  const params = await searchParams
  const raw = Array.isArray(params.status) ? params.status[0] : params.status
  const initialStatus = statuses.includes(raw as PropertyStatus) ? (raw as PropertyStatus) : 'all'

  return <AdminPropertiesView initialStatus={initialStatus} />
}
