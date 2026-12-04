import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { SITE } from '@/lib/constants'

export const metadata: Metadata = {
  title: 'Terms & Conditions',
  description: 'The terms that govern the use of the Nibash rental marketplace.',
}

export default function TermsPage() {
  return (
    <>
      <section className="border-b border-border bg-white">
        <div className="container-page py-9">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Terms & conditions' }]} />
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Terms &amp; Conditions
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: 1 December 2026</p>
        </div>
      </section>

      <div className="container-page py-10">
        <article className="prose-legal mx-auto max-w-3xl rounded-2xl border border-border bg-white p-6 shadow-soft sm:p-9">
          <p>
            These terms govern your use of Nibash, a rental property marketplace that connects
            tenants with landlords in Bangladesh. By using the platform, you agree to these terms.
          </p>

          <h2>1. Using Nibash</h2>
          <p>
            You may browse properties without creating an account. To contact a landlord, save
            information or publish a listing, you must create an account and provide accurate
            details. You are responsible for keeping your login information secure.
          </p>

          <h2>2. Property listings</h2>
          <ul>
            <li>Landlords must have the legal right to advertise the property.</li>
            <li>Rent, advance payment, service charges and other material terms must be accurate.</li>
            <li>Photos must represent the property being advertised.</li>
            <li>Listings are reviewed before publication and may be rejected with a reason.</li>
            <li>Nibash may unpublish listings that are inaccurate, misleading or no longer available.</li>
          </ul>

          <h2>3. Viewings and agreements</h2>
          <p>
            Nibash is a discovery platform. Any rental agreement, payment or viewing arrangement is
            made directly between the tenant and the landlord. We recommend inspecting a property in
            person and confirming ownership and terms before making any payment.
          </p>

          <h2>4. Acceptable use</h2>
          <p>
            You agree not to misuse the platform, submit false information, impersonate another
            person, scrape listings at scale, or use the contact details of other users for
            unsolicited marketing.
          </p>

          <h2>5. Account suspension</h2>
          <p>
            We may suspend accounts that breach these terms, receive repeated valid complaints, or
            present a risk to other users. Suspended users will be able to contact support for
            clarification.
          </p>

          <h2>6. Limitation of liability</h2>
          <p>
            While we review listings, Nibash cannot guarantee the accuracy of every statement made
            by a landlord or tenant. To the extent permitted by law, we are not liable for losses
            arising from arrangements made between users.
          </p>

          <h2>7. Contact</h2>
          <p>
            Questions about these terms can be sent to{' '}
            <a href={`mailto:${SITE.email}`} className="font-semibold text-primary-dark hover:underline">
              {SITE.email}
            </a>
            .
          </p>
        </article>
      </div>
    </>
  )
}
