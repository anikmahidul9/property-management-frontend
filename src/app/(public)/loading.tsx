import { PropertyCardSkeleton } from '@/components/ui/skeleton'

export default function HomeLoading() {
  return (
    <div className="container-page py-10">
      <div className="h-[520px] animate-pulse rounded-[28px] bg-gray-200/70" />
      <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <PropertyCardSkeleton key={index} />
        ))}
      </div>
    </div>
  )
}
