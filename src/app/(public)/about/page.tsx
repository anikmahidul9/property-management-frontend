import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  HeartHandshake,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
  UserRoundCheck,
} from 'lucide-react'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { buttonVariants } from '@/components/ui/button'
import { ABOUT_IMAGE, ABOUT_SECONDARY_IMAGE } from '@/lib/mock/data'

export const metadata: Metadata = {
  title: 'About Us',
  description:
    'Learn how Nibash makes renting in Bangladesh simpler — verified listings, transparent rental information and direct conversations between tenants and landlords.',
}

const steps = [
  {
    icon: Search,
    title: 'Discover',
    description:
      'Search by location, rent and property type. Filter down to homes that genuinely fit your budget and daily life.',
  },
  {
    icon: MessageSquareText,
    title: 'Connect',
    description:
      'Message or call the landlord directly from the listing. Ask the practical questions before you visit.',
  },
  {
    icon: UserRoundCheck,
    title: 'Move in',
    description:
      'Understand the rent, advance and terms upfront, then arrange a viewing and move in with confidence.',
  },
]

const values = [
  {
    icon: ShieldCheck,
    title: 'Verified first',
    description: 'Listings are reviewed before publication, so renters spend less time filtering out noise.',
  },
  {
    icon: HeartHandshake,
    title: 'Human by design',
    description: 'Clear language, useful details and real conversations — not pushy sales tactics.',
  },
  {
    icon: Sparkles,
    title: 'Simple by default',
    description: 'A calm, uncluttered experience that works just as well on a phone as it does on a laptop.',
  },
]

export default function AboutPage() {
  return (
    <>
      <section className="border-b border-border bg-white">
        <div className="container-page py-9 sm:py-12">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'About us' }]} />
          <div className="mt-5 max-w-3xl">
            <p className="eyebrow">About Nibash</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
              A better way to find a rental home.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
              Nibash means “home”. We built this platform to make the search for one feel calmer,
              clearer and more human — for tenants and landlords alike.
            </p>
          </div>
        </div>
      </section>

      <section className="container-page py-16 lg:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="grid grid-cols-2 gap-4">
            <div className="relative col-span-2 aspect-[16/10] overflow-hidden rounded-2xl">
              <Image
                src={ABOUT_IMAGE}
                alt="A bright and welcoming rental living room"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
              <Image
                src={ABOUT_SECONDARY_IMAGE}
                alt="A modern family home with a landscaped entrance"
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover"
              />
            </div>
            <div className="flex flex-col justify-center rounded-2xl bg-primary p-6 text-white">
              <Building2 className="size-7 text-green-200" aria-hidden="true" />
              <p className="mt-4 text-3xl font-extrabold">8</p>
              <p className="mt-1 text-sm text-green-50/85">divisions covered across Bangladesh</p>
            </div>
          </div>

          <div>
            <p className="eyebrow">Our purpose</p>
            <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
              Renting should not feel like guesswork.
            </h2>
            <div className="mt-4 space-y-4 text-sm leading-7 text-muted-foreground sm:text-base">
              <p>
                House hunting in Bangladesh often means scattered Facebook posts, inconsistent
                prices and phone calls that lead nowhere. Renters repeat the same questions, while
                good landlords struggle to reach serious tenants.
              </p>
              <p>
                Nibash brings both sides into one calm, well-organised space. Listings are reviewed,
                important rental details are shown together, and conversations happen directly
                between the people who matter.
              </p>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/properties" className={buttonVariants()}>
                Browse properties
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <Link href="/contact" className={buttonVariants({ variant: 'outline' })}>
                Talk to our team
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-border bg-white py-16 lg:py-20">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
            <div>
              <p className="eyebrow">Our mission</p>
              <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
                Make the right home easier to find, and easier to trust.
              </h2>
            </div>
            <div>
              <p className="text-sm leading-7 text-muted-foreground sm:text-base">
                We want every renter to walk into a viewing already knowing what to expect, and
                every landlord to spend less time repeating basic information. That means accurate
                listings, transparent terms and a direct line between both sides.
              </p>
              <div className="mt-7 grid gap-4 sm:grid-cols-3">
                {values.map(({ icon: Icon, title, description }) => (
                  <div key={title}>
                    <span className="flex size-10 items-center justify-center rounded-xl bg-green-50 text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <h3 className="mt-3 text-sm font-bold text-foreground">{title}</h3>
                    <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{description}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16 lg:py-20" id="how-it-works">
        <div className="max-w-2xl">
          <p className="eyebrow">How it works</p>
          <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Three simple steps from search to move-in.
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted-foreground sm:text-base">
            No account is needed to browse. Sign in only when you are ready to contact a landlord or
            list a property.
          </p>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {steps.map(({ icon: Icon, title, description }, index) => (
            <div key={title} className="relative rounded-2xl border border-border bg-white p-6 shadow-soft">
              <span className="absolute right-6 top-6 font-display text-4xl font-extrabold text-gray-100">
                0{index + 1}
              </span>
              <span className="flex size-11 items-center justify-center rounded-xl bg-green-50 text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 text-lg font-bold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-border bg-white py-16 lg:py-20">
        <div className="container-page grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-gray-50/60 p-6 sm:p-8">
            <p className="eyebrow">For tenants</p>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-foreground">
              Search with confidence, not compromise.
            </h2>
            <ul className="mt-5 space-y-3.5">
              {[
                'Browse without creating an account.',
                'See rent, advance and service charges in one place.',
                'Contact verified landlords directly.',
                'Compare homes by area, size and amenities.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-gray-600">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-border bg-green-50/50 p-6 sm:p-8">
            <p className="eyebrow">For landlords</p>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-tight text-foreground">
              Present your property properly.
            </h2>
            <ul className="mt-5 space-y-3.5">
              {[
                'Create a complete listing with photos and terms.',
                'Submit once and track approval in your dashboard.',
                'Receive tenant inquiries in a single inbox.',
                'Update availability and details whenever things change.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-gray-600">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/register" className={buttonVariants({ variant: 'secondary', size: 'sm', className: 'mt-6' })}>
              Create a landlord account
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <section className="container-page py-16 lg:py-20">
        <div className="rounded-2xl border border-border bg-white px-6 py-10 text-center shadow-soft sm:px-10">
          <p className="eyebrow justify-center">Start today</p>
          <h2 className="mt-2.5 text-3xl font-extrabold tracking-tight text-foreground">
            Your next chapter starts with a place to call home.
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground">
            Explore verified rentals across the country, or ask us a question — we are happy to help.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/properties" className={buttonVariants()}>
              Find a home
            </Link>
            <Link href="/contact" className={buttonVariants({ variant: 'outline' })}>
              Contact us
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
