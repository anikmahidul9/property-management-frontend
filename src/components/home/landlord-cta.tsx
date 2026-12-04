import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, Plus, ShieldCheck } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'
import { CTA_IMAGE } from '@/lib/mock/data'

export function LandlordCta() {
  return (
    <section className="container-page pb-16 lg:pb-24">
      <div className="relative overflow-hidden rounded-[28px] bg-primary-dark">
        <div
          className="pointer-events-none absolute -left-24 -top-24 size-72 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-32 left-1/3 size-80 rounded-full bg-white/5"
          aria-hidden="true"
        />

        <div className="relative grid items-center gap-10 px-6 py-10 sm:px-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-14 lg:px-14 lg:py-14">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-green-200">
              <ShieldCheck className="size-4" aria-hidden="true" />
              For landlords
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Have a Property to Rent?
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-7 text-green-50/85 sm:text-base">
              Reach serious tenants, present your home properly and manage every inquiry in one
              place. List your property in minutes and get discovered by renters across Bangladesh.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/dashboard/properties/create" className={buttonVariants({ variant: 'white', size: 'lg' })}>
                <Plus className="size-4" aria-hidden="true" />
                Post your property
              </Link>
              <Link
                href="/about"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/25 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Learn how it works
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-xs text-green-100/80">
              <span>Free to list</span>
              <span>•</span>
              <span>Reviewed within 24 hours</span>
              <span>•</span>
              <span>Direct tenant inquiries</span>
            </div>
          </div>

          <div className="relative hidden lg:block">
            <div className="relative aspect-[5/4] overflow-hidden rounded-2xl border border-white/15">
              <Image
                src={CTA_IMAGE}
                alt="A well-presented modern house available for rent"
                fill
                sizes="420px"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-4 -left-4 rounded-xl bg-white px-4 py-3 shadow-xl">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400">Listing status</p>
              <p className="mt-1 flex items-center gap-1.5 text-sm font-bold text-foreground">
                <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
                Approved &amp; live
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
