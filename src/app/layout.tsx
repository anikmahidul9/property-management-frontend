import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Inter, Plus_Jakarta_Sans } from 'next/font/google'
import { AppProviders } from '@/providers/app-providers'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Nibash — Find your perfect place to call home',
    template: '%s | Nibash',
  },
  description:
    'Nibash is Bangladesh’s trusted home rental marketplace. Browse verified apartments, family houses, bachelor rooms and commercial spaces, and connect directly with landlords.',
  keywords: [
    'rental properties in Dhaka',
    'apartment for rent',
    'family house for rent',
    'bachelor room',
    'Nibash',
    'Bangladesh real estate',
  ],
  openGraph: {
    type: 'website',
    title: 'Nibash — Find your perfect place to call home',
    description:
      'Browse verified rental properties across Dhaka, Chattogram and beyond. Connect directly with verified landlords.',
    siteName: 'Nibash',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Nibash — Find your perfect place to call home',
    description: 'Verified rental homes across Bangladesh, with direct landlord contact.',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${jakarta.variable}`}>
      <body>
        <AppProviders>{children}</AppProviders>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
