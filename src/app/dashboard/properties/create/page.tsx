import type { Metadata } from 'next'
import { PropertyForm } from '@/components/features/properties/property-form'

export const metadata: Metadata = {
  title: 'Create Property',
  robots: { index: false, follow: false },
}

export default function CreatePropertyPage() {
  return <PropertyForm mode="create" />
}
