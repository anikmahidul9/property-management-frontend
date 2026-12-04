import { PropertyCardSkeleton, Skeleton } from '@/components/ui/skeleton'

export default function PropertiesLoading() {
  return (
    <>
      <div className="border-b border-border bg-white">
        <div className="container-page py-10">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="mt-5 h-9 w-80 max-w-full" />
          <Skeleton className="mt-3 h-4 w-[32rem] max-w-full" />
        </div>
      </div>
      <div className="container-page py-10">
        <div className="grid gap-7 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="hidden lg:block">
            <Skeleton className="h-[570px] w-full rounded-2xl" />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <Skeleton className="h-4 w-56" />
              <Skeleton className="h-10 w-40 rounded-xl" />
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <PropertyCardSkeleton key={index} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
