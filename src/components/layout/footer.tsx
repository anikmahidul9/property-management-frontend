import Link from 'next/link'
import {
  AtSign,
  Globe,
  Mail,
  MapPin,
  Phone,
  Send,
  ExternalLink
} from 'lucide-react'
import { Logo } from './logo'
import { SITE } from '@/lib/constants'

const columns = [
  {
    title: 'Explore',
    links: [
      { label: 'Browse properties', href: '/properties' },
      { label: 'Apartments', href: '/properties?type=Apartment' },
      { label: 'Family houses', href: '/properties?type=Family+House' },
      { label: 'Bachelor rooms', href: '/properties?type=Bachelor+Room' },
      { label: 'Commercial spaces', href: '/properties?type=Commercial+Space' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About us', href: '/about' },
      { label: 'Contact us', href: '/contact' },
      { label: 'Post your property', href: '/dashboard/properties/create' },
      { label: 'Landlord dashboard', href: '/dashboard' },
    ],
  },
  {
    title: 'Support',
    links: [
      { label: 'Terms & conditions', href: '/terms' },
      { label: 'Privacy policy', href: '/privacy' },
      { label: 'Login', href: '/login' },
      { label: 'Create an account', href: '/register' },
    ],
  },
]

const socials = [
  { label: 'Facebook', href: SITE.social.facebook, Icon: Globe },
  { label: 'Instagram', href: SITE.social.instagram, Icon: AtSign },
  { label: 'LinkedIn', href: SITE.social.linkedin, Icon: Send },
]

export function Footer() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="container-page py-14 lg:py-16">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_2.2fr]">
          <div className="max-w-sm">
            <Logo showTagline />
            <p className="mt-5 text-sm leading-6 text-muted-foreground">
              A simpler, more transparent way to find a rental home in Bangladesh. Verified
              listings, honest information and direct conversations with landlords.
            </p>
            <div className="mt-6 space-y-3 text-sm text-gray-600">
              <a href={`tel:${SITE.phone.replace(/\s/g, '')}`} className="flex items-start gap-2.5 hover:text-primary-dark">
                <Phone className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {SITE.phone}
              </a>
              <a href={`mailto:${SITE.email}`} className="flex items-start gap-2.5 hover:text-primary-dark">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {SITE.email}
              </a>
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                {SITE.address}
              </p>
            </div>
            <div className="mt-6 flex items-center gap-2">
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={label}
                  className="flex size-9 items-center justify-center rounded-full border border-border text-gray-500 transition-colors hover:border-primary/30 hover:bg-green-50 hover:text-primary-dark"
                >
                  <Icon className="size-4" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns.map((column) => (
              <div key={column.title}>
                <h2 className="text-sm font-bold text-foreground">{column.title}</h2>
                <ul className="mt-4 space-y-3">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="text-sm text-muted-foreground transition-colors hover:text-primary-dark"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} Nibash. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <Link href="/terms" className="hover:text-primary-dark">
              Terms
            </Link>
            <Link href="/privacy" className="hover:text-primary-dark">
              Privacy
            </Link>
            <span className="hidden sm:inline text-gray-300">|</span>
            <span>Made for renters in Bangladesh</span>
          </div>
        </div>
      </div>
    </footer>
  )
}
