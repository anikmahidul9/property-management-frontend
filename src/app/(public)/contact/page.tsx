import type { Metadata } from 'next'
import { Clock, Mail, MapPin, Phone } from 'lucide-react'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { ContactForm } from '@/components/forms/contact-form'
import { SITE } from '@/lib/constants'

export const metadata: Metadata = {
  title: 'Contact Us',
  description:
    'Get in touch with the Nibash team. Ask about renting, listing a property, verifying an account or anything else.',
}

const contactItems = [
  {
    icon: Phone,
    label: 'Call us',
    value: SITE.phone,
    href: `tel:${SITE.phone.replace(/\s/g, '')}`,
    description: 'Sunday to Thursday, 9am – 6pm',
  },
  {
    icon: Mail,
    label: 'Email us',
    value: SITE.email,
    href: `mailto:${SITE.email}`,
    description: 'We reply within one business day',
  },
  {
    icon: MapPin,
    label: 'Visit our office',
    value: SITE.address,
    description: 'Appointments recommended',
  },
  {
    icon: Clock,
    label: 'Office hours',
    value: SITE.hours,
    description: 'Closed on Friday and Saturday',
  },
]

export default function ContactPage() {
  return (
    <>
      <section className="border-b border-border bg-white">
        <div className="container-page py-9 sm:py-12">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Contact us' }]} />
          <div className="mt-5 max-w-3xl">
            <p className="eyebrow">We are here to help</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-[1.1] tracking-tight text-foreground sm:text-5xl">
              Let’s talk about your next home.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground">
              Whether you are searching for a rental, listing a property or need help with your
              account, send us a message and a real person will get back to you.
            </p>
          </div>
        </div>
      </section>

      <div className="container-page py-12 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,0.55fr)]">
          <ContactForm />

          <div className="space-y-4">
            {contactItems.map(({ icon: Icon, label, value, href, description }) => (
              <div key={label} className="rounded-2xl border border-border bg-white p-5 shadow-soft">
                <span className="flex size-10 items-center justify-center rounded-xl bg-green-50 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <p className="mt-3.5 text-xs font-bold uppercase tracking-[0.08em] text-muted-foreground">
                  {label}
                </p>
                {href ? (
                  <a
                    href={href}
                    className="mt-1.5 block text-sm font-semibold leading-6 text-foreground transition-colors hover:text-primary-dark"
                  >
                    {value}
                  </a>
                ) : (
                  <p className="mt-1.5 text-sm font-semibold leading-6 text-foreground">{value}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">{description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <div className="flex flex-col gap-2 border-b border-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">Our office</h2>
              <p className="mt-0.5 text-sm text-muted-foreground">{SITE.address}</p>
            </div>
            <a
              href="https://www.google.com/maps/search/?api=1&query=23.7806,90.4155"
              target="_blank"
              rel="noreferrer noopener"
              className="text-sm font-semibold text-primary-dark hover:underline"
            >
              Open in Google Maps
            </a>
          </div>
          <iframe
            title="Map showing the Nibash office in Gulshan, Dhaka"
            src="https://www.openstreetmap.org/export/embed.html?bbox=90.4010%2C23.7706%2C90.4300%2C23.7906&layer=mapnik&marker=23.7806%2C90.4155"
            className="h-[340px] w-full"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </>
  )
}
