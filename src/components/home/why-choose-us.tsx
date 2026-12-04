import Link from 'next/link'
import { ArrowRight, FileCheck2, MessagesSquare, SearchCheck, ShieldCheck } from 'lucide-react'
import { buttonVariants } from '@/components/ui/button'

const features = [
  {
    icon: ShieldCheck,
    title: 'Verified property listings',
    description: 'Every home is reviewed by our team before it appears in search results.',
  },
  {
    icon: SearchCheck,
    title: 'Easy property discovery',
    description: 'Filter by area, rent, bedrooms and amenities to find the right fit quickly.',
  },
  {
    icon: MessagesSquare,
    title: 'Direct landlord contact',
    description: 'Ask questions and arrange a viewing without going through a middleman.',
  },
  {
    icon: FileCheck2,
    title: 'Transparent rental information',
    description: 'Advance payment, service charge and terms are shown clearly upfront.',
  },
]

export function WhyChooseUs() {
  return (
    <section className="border-y border-border bg-white py-16 lg:py-24" aria-labelledby="why-heading">
      <div className="container-page grid items-center gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <p className="eyebrow">The Nibash difference</p>
          <h2 id="why-heading" className="mt-2.5 text-3xl font-extrabold leading-tight tracking-tight text-foreground sm:text-4xl">
            Renting should feel simple, honest and human.
          </h2>
          <p className="mt-4 text-sm leading-7 text-muted-foreground sm:text-base">
            Finding a home is a big decision. We remove the guesswork with verified listings,
            complete rental details and a direct line to the people who own the property.
          </p>

          <div className="mt-7 grid grid-cols-3 gap-4 border-y border-border py-5">
            <div>
              <p className="text-2xl font-extrabold tracking-tight text-foreground">8</p>
              <p className="mt-1 text-xs text-muted-foreground">Divisions covered</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold tracking-tight text-foreground">100%</p>
              <p className="mt-1 text-xs text-muted-foreground">Listings reviewed</p>
            </div>
            <div>
              <p className="text-2xl font-extrabold tracking-tight text-foreground">&lt;24h</p>
              <p className="mt-1 text-xs text-muted-foreground">Typical response</p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/properties" className={buttonVariants()}>
              Browse properties
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/about" className={buttonVariants({ variant: 'outline' })}>
              How it works
            </Link>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {features.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="rounded-2xl border border-border bg-gray-50/60 p-5 transition-colors hover:border-primary/20 hover:bg-green-50/40 sm:p-6"
            >
              <span className="flex size-11 items-center justify-center rounded-xl bg-white text-primary shadow-sm">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-base font-bold text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
