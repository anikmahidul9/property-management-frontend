'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { ArrowLeft, ShieldAlert } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useLandlordProperty } from '@/hooks/use-landlord'
import { PropertyForm } from '@/components/features/properties/property-form'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { buttonVariants } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

function EditFormSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-8 w-64" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-48 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-80 w-full rounded-2xl" />
      </div>
    </div>
  )
}

export default function EditPropertyPage() {
  const params = useParams<{ id: string }>()
  const id = params?.id ?? ''
  const { user } = useAuth()
  const propertyQuery = useLandlordProperty(id, user?.id)

  if (propertyQuery.isLoading) return <EditFormSkeleton />

  if (propertyQuery.isError || !propertyQuery.data) {
    return (
      <div>
        <Link
          href="/dashboard/properties"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-primary-dark"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to my properties
        </Link>
        <DashboardError
          title="Property not found"
          description="This listing may have been removed, or you may not have access to it."
          onRetry={() => void propertyQuery.refetch()}
        />
        <div className="mt-5 text-center">
          <Link href="/dashboard/properties" className={buttonVariants({ variant: 'outline' })}>
            Go to my properties
          </Link>
        </div>
      </div>
    )
  }

  const property = propertyQuery.data

  if (user && property.landlord.id !== user.id) {
    return (
      <div className="rounded-2xl border border-border bg-white px-6 py-14 text-center shadow-soft">
        <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <ShieldAlert className="size-6" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-lg font-bold text-foreground">You cannot edit this property</h1>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-6 text-muted-foreground">
          This listing belongs to another landlord. If you believe this is a mistake, please contact
          support.
        </p>
        <Link href="/dashboard/properties" className={buttonVariants({ className: 'mt-5' })}>
          Back to my properties
        </Link>
      </div>
    )
  }

  return <PropertyForm mode="edit" property={property} />
}
