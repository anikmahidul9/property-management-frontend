import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'
import { Logo } from '@/components/layout/logo'
import { HERO_IMAGE } from '@/lib/mock/data'

export const metadata: Metadata = {
  robots: { index: false, follow: false },
}

const points = [
  'Verified listings across Bangladesh',
  'Direct conversations with landlords',
  'Clear rent, advance and service charges',
]

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.02fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-gray-950 lg:block">
        <Image
          src={HERO_IMAGE}
          alt="A bright modern home available for rent"
          fill
          priority
          sizes="(max-width: 1024px) 0px, 50vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[#0b2a19]/65" aria-hidden="true" />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo inverted showTagline />

          <div className="max-w-lg">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-green-300">
              A calmer way to rent
            </p>
            <blockquote className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-4xl">
              “Finding a home should feel like possibility, not paperwork.”
            </blockquote>
            <ul className="mt-8 space-y-3">
              {points.map((point) => (
                <li key={point} className="flex items-center gap-2.5 text-sm text-white/85">
                  <CheckCircle2 className="size-4 text-green-300" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-white/50">
            Nibash · Rental marketplace for Bangladesh
          </p>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col px-5 py-6 sm:px-8 sm:py-8">
        <div className="flex items-center justify-between gap-4">
          <div className="lg:hidden">
            <Logo showTagline />
          </div>
          <Link
            href="/"
            className="ml-auto inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition-colors hover:text-primary-dark"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to home
          </Link>
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10 sm:py-12">
          {children}
        </div>
      </div>
    </div>
  )
}
