import Image from 'next/image'
import { CheckCircle2, ShieldCheck } from 'lucide-react'
import { SearchBar } from '@/components/properties/search-bar'
import { HERO_IMAGE } from '@/lib/mock/data'

const promises = ['Verified listings', 'Direct landlord contact', 'Transparent pricing']

export function HomeHero() {
  return (
    <section className="relative">
      <div className="container-page pt-5 sm:pt-7">
        <div className="relative min-h-[520px] overflow-hidden rounded-[28px] bg-gray-900 sm:min-h-[560px]">
          <Image
            src={HERO_IMAGE}
            alt="A bright, modern home with large windows and a landscaped entrance"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 hero-scrim" aria-hidden="true" />

          <div className="relative flex min-h-[520px] flex-col justify-center px-6 pb-24 pt-14 sm:min-h-[560px] sm:px-10 sm:pb-28 lg:px-16">
            <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
              <ShieldCheck className="size-3.5 text-green-300" aria-hidden="true" />
              Verified rental homes across Bangladesh
            </span>

            <h1 className="mt-6 max-w-3xl text-[2.5rem] font-extrabold leading-[1.06] tracking-[-0.035em] text-white sm:text-5xl lg:text-[4rem]">
              Find Your Perfect Place
              <br className="hidden sm:block" /> to Call <span className="text-green-300">Home.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-7 text-gray-100/90 sm:text-lg sm:leading-8">
              Browse verified apartments, family houses and bachelor rooms across Dhaka and
              beyond — with honest details, real photos and direct access to landlords.
            </p>

            <div className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5">
              {promises.map((item) => (
                <span key={item} className="inline-flex items-center gap-2 text-sm font-medium text-white/90">
                  <CheckCircle2 className="size-4 text-green-300" aria-hidden="true" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>

        <SearchBar className="relative z-10 -mt-12 rounded-2xl border border-border bg-white p-4 shadow-lift sm:-mt-14 sm:p-5 lg:mx-8" />
      </div>
    </section>
  )
}
