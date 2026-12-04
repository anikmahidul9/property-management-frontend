import type { Metadata } from 'next'
import { propertiesApi } from '@/lib/api/properties.api'
import { HomeHero } from '@/components/home/hero'
import { FeaturedProperties } from '@/components/home/featured-properties'
import { PropertyTypeGrid } from '@/components/home/property-type-grid'
import { PopularLocations } from '@/components/home/popular-locations'
import { WhyChooseUs } from '@/components/home/why-choose-us'
import { LandlordCta } from '@/components/home/landlord-cta'

export const metadata: Metadata = {
  title: 'Nibash — Find your perfect place to call home',
  description:
    'Browse verified rental apartments, family houses, bachelor rooms and commercial spaces across Bangladesh. Honest listings, real photos and direct landlord contact.',
}

export default async function HomePage() {
  const [featured, typeSummary] = await Promise.all([
    propertiesApi.featured(6),
    propertiesApi.typeSummary(),
  ])

  const properties =
    featured.length > 0
      ? featured
      : (await propertiesApi.list({ status: 'approved', pageSize: 6 })).items

  return (
    <>
      <HomeHero />
      <FeaturedProperties properties={properties} />
      <PropertyTypeGrid summary={typeSummary} />
      <PopularLocations />
      <WhyChooseUs />
      <LandlordCta />
    </>
  )
}
