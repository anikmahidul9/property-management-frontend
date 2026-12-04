import { Badge } from '@/components/ui/badge'
import type { AvailabilityStatus, Inquiry, PropertyStatus, User } from '@/types'

const propertyStatusMap: Record<
  PropertyStatus,
  { label: string; tone: 'green' | 'amber' | 'red' | 'gray' | 'blue' }
> = {
  approved: { label: 'Approved', tone: 'green' },
  pending: { label: 'Pending review', tone: 'amber' },
  rejected: { label: 'Rejected', tone: 'red' },
  draft: { label: 'Draft', tone: 'gray' },
  unpublished: { label: 'Unpublished', tone: 'blue' },
}

export function PropertyStatusBadge({ status }: { status: PropertyStatus }) {
  const item = propertyStatusMap[status]
  return <Badge tone={item.tone}>{item.label}</Badge>
}

export function AvailabilityBadge({ availability }: { availability: AvailabilityStatus }) {
  if (availability === 'available') {
    return (
      <Badge tone="white">
        <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
        Available now
      </Badge>
    )
  }

  if (availability === 'upcoming') {
    return <Badge tone="white">Available soon</Badge>
  }

  return <Badge tone="white">Rented</Badge>
}

const inquiryStatusMap: Record<
  Inquiry['status'],
  { label: string; tone: 'green' | 'amber' | 'red' | 'gray' | 'blue' }
> = {
  new: { label: 'New', tone: 'amber' },
  contacted: { label: 'Contacted', tone: 'blue' },
  closed: { label: 'Closed', tone: 'gray' },
}

export function InquiryStatusBadge({ status }: { status: Inquiry['status'] }) {
  const item = inquiryStatusMap[status]
  return <Badge tone={item.tone}>{item.label}</Badge>
}

export function UserStatusBadge({ status }: { status: User['status'] }) {
  return <Badge tone={status === 'active' ? 'green' : 'red'}>{status === 'active' ? 'Active' : 'Suspended'}</Badge>
}
