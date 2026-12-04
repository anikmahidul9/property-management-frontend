import type { Metadata } from 'next'
import { Breadcrumbs } from '@/components/layout/breadcrumbs'
import { SITE } from '@/lib/constants'

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Nibash collects, uses and protects your personal information.',
}

export default function PrivacyPage() {
  return (
    <>
      <section className="border-b border-border bg-white">
        <div className="container-page py-9">
          <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Privacy policy' }]} />
          <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">Last updated: 1 December 2026</p>
        </div>
      </section>

      <div className="container-page py-10">
        <article className="prose-legal mx-auto max-w-3xl rounded-2xl border border-border bg-white p-6 shadow-soft sm:p-9">
          <p>
            Your personal information deserves care. This policy explains what Nibash collects, why
            we collect it, and how it is handled when you use our rental marketplace.
          </p>

          <h2>1. Information we collect</h2>
          <ul>
            <li>Account details such as your name, email address, phone number and account type.</li>
            <li>Listing information that landlords choose to publish.</li>
            <li>Inquiry content that you send to a landlord or to our support team.</li>
            <li>Basic technical information needed to keep the service secure and working.</li>
          </ul>

          <h2>2. How we use it</h2>
          <p>
            We use your information to operate your account, display listings, deliver inquiries to
            the relevant landlord, respond to support requests, prevent abuse and improve the
            platform. We do not sell personal information.
          </p>

          <h2>3. Contact details and listings</h2>
          <p>
            Landlords choose which contact channels to publish. When you send an inquiry, your name,
            email, phone number and message are shared with that landlord so they can respond.
          </p>

          <h2>4. Cookies and sessions</h2>
          <p>
            We use cookies and similar technologies to keep you signed in and to protect your
            session. Where the backend supports it, authentication tokens are stored in secure,
            HttpOnly cookies so they are not accessible to client-side scripts.
          </p>

          <h2>5. Data retention</h2>
          <p>
            Account, listing and inquiry records are kept for as long as needed to provide the
            service and meet legal or operational obligations. You may request deletion of your
            account by contacting support.
          </p>

          <h2>6. Your choices</h2>
          <p>
            You can update your profile information from your dashboard. You can ask us to correct or
            delete personal information, or to stop contacting you about the platform.
          </p>

          <h2>7. Contact</h2>
          <p>
            For privacy questions, contact{' '}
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
