import type { PropertyType } from '@/types'

export const SITE = {
  name: 'Nibash',
  tagline: 'Find your perfect place to call home.',
  description:
    'Nibash is a trusted rental marketplace connecting tenants with verified landlords across Bangladesh. Browse real homes, compare honestly and move with confidence.',
  phone: '+880 1712 345 678',
  email: 'hello@nibash.com',
  address: 'House 12, Road 7, Gulshan 1, Dhaka 1212, Bangladesh',
  hours: 'Sunday – Thursday, 9:00 AM – 6:00 PM',
  social: {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    linkedin: 'https://linkedin.com',
  },
} as const

export const PROPERTY_TYPE_OPTIONS: Array<{
  value: PropertyType
  title: string
  description: string
}> = [
  { value: 'Apartment', title: 'Apartment', description: 'Modern flats in city neighbourhoods' },
  { value: 'Family House', title: 'Family House', description: 'Independent homes for families' },
  { value: 'Bachelor Room', title: 'Bachelor Room', description: 'Practical rooms for solo living' },
  { value: 'Sublet', title: 'Sublet', description: 'Shared flats with flexible terms' },
  { value: 'Studio Apartment', title: 'Studio Apartment', description: 'Compact, self-contained spaces' },
  { value: 'Commercial Space', title: 'Commercial Space', description: 'Offices and retail-ready units' },
]

export const POPULAR_LOCATIONS: Array<{
  name: string
  sublabel: string
  image: string
}> = [
  {
    name: 'Dhaka',
    sublabel: 'The capital’s most connected neighbourhoods',
    image:
      'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Uttara',
    sublabel: 'Quiet streets and family-friendly living',
    image:
      'https://images.unsplash.com/photo-1449844908441-8829872d2607?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Mirpur',
    sublabel: 'Well-connected and budget friendly',
    image:
      'https://images.unsplash.com/photo-1518780664697-55e3ad937233?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Mohammadpur',
    sublabel: 'A relaxed residential favourite',
    image:
      'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Bashundhara',
    sublabel: 'Planned blocks and modern apartments',
    image:
      'https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Dhanmondi',
    sublabel: 'Leafy avenues in the heart of Dhaka',
    image:
      'https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Gazipur',
    sublabel: 'Space to grow, close to the city',
    image:
      'https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=900&q=80',
  },
  {
    name: 'Chattogram',
    sublabel: 'Coastal living with city convenience',
    image:
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',
  },
]

export const DIVISIONS = [
  'Dhaka',
  'Chattogram',
  'Khulna',
  'Rajshahi',
  'Sylhet',
  'Barishal',
  'Rangpur',
  'Mymensingh',
] as const

export const DISTRICTS_BY_DIVISION: Record<string, string[]> = {
  Dhaka: ['Dhaka', 'Gazipur', 'Narayanganj', 'Tangail'],
  Chattogram: ['Chattogram', 'Cox’s Bazar', 'Cumilla'],
  Khulna: ['Khulna', 'Jessore'],
  Rajshahi: ['Rajshahi', 'Bogura'],
  Sylhet: ['Sylhet', 'Moulvibazar'],
  Barishal: ['Barishal', 'Patuakhali'],
  Rangpur: ['Rangpur', 'Dinajpur'],
  Mymensingh: ['Mymensingh', 'Netrokona'],
}

export const RENT_RANGES = [
  { label: 'Any rent', min: undefined, max: undefined },
  { label: 'Up to ৳15,000', min: undefined, max: 15000 },
  { label: '৳15,000 – ৳25,000', min: 15000, max: 25000 },
  { label: '৳25,000 – ৳40,000', min: 25000, max: 40000 },
  { label: '৳40,000 – ৳60,000', min: 40000, max: 60000 },
  { label: 'Above ৳60,000', min: 60000, max: undefined },
]

export const BEDROOM_OPTIONS = [1, 2, 3, 4, 5]
export const BATHROOM_OPTIONS = [1, 2, 3, 4]
export const PAGE_SIZE = 6

export const DEMO_ACCOUNTS = [
  {
    label: 'Landlord',
    email: 'landlord@nibash.com',
    password: 'demo1234',
    role: 'landlord' as const,
  },
  {
    label: 'Tenant',
    email: 'tenant@nibash.com',
    password: 'demo1234',
    role: 'tenant' as const,
  },
  {
    label: 'Admin',
    email: 'admin@nibash.com',
    password: 'demo1234',
    role: 'admin' as const,
  },
]
