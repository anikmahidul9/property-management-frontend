import { z } from 'zod'
import {
  AMENITIES,
  AVAILABILITY_STATUSES,
  FURNISHING_STATUSES,
  PREFERRED_TENANTS,
  PROPERTY_TYPES,
  RENTAL_DURATIONS,
  RENTAL_PURPOSES,
} from '@/types'

const bdPhone = /^(?:\+88|88)?01[3-9]\d{8}$/

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
  rememberMe: z.boolean().optional(),
})

export type LoginFormValues = z.infer<typeof loginSchema>

export const registerSchema = z
  .object({
    firstName: z.string().trim().min(2, 'First name must be at least 2 characters.'),
    lastName: z.string().trim().min(2, 'Last name must be at least 2 characters.'),
    email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
    phone: z
      .string()
      .trim()
      .regex(bdPhone, 'Enter a valid Bangladeshi phone number, e.g. 01712345678.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/\d/, 'Include at least one number.'),
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
    role: z.enum(['tenant', 'landlord']),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

export type RegisterFormValues = z.infer<typeof registerSchema>

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.'),
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .regex(bdPhone, 'Enter a valid phone number, e.g. 01712345678.')
    .or(z.literal('')),
  subject: z.string().trim().min(3, 'Please add a short subject.'),
  message: z.string().trim().min(20, 'Please share at least 20 characters so we can help properly.'),
})

export type ContactFormValues = z.infer<typeof contactSchema>

export const inquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.'),
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  phone: z.string().trim().regex(bdPhone, 'Enter a valid phone number, e.g. 01712345678.'),
  message: z.string().trim().min(15, 'Tell the landlord a little about what you need.'),
})

export type InquiryFormValues = z.infer<typeof inquirySchema>

export const profileSchema = z.object({
  firstName: z.string().trim().min(2, 'First name must be at least 2 characters.'),
  lastName: z.string().trim().min(2, 'Last name must be at least 2 characters.'),
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .regex(bdPhone, 'Enter a valid Bangladeshi phone number, e.g. 01712345678.'),
})

export type ProfileFormValues = z.infer<typeof profileSchema>

export const propertyFormSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(10, 'Give the listing a descriptive title of at least 10 characters.')
      .max(120, 'Keep the title under 120 characters.'),
    description: z
      .string()
      .trim()
      .min(40, 'Please write at least 40 characters so tenants know what to expect.')
      .max(2000, 'Keep the description under 2,000 characters.'),
    propertyType: z.enum(PROPERTY_TYPES),
    rentalPurpose: z.enum(RENTAL_PURPOSES),
    division: z.string().trim().min(1, 'Select a division.'),
    district: z.string().trim().min(1, 'Select a district.'),
    city: z.string().trim().min(1, 'Enter the city.'),
    area: z.string().trim().min(1, 'Enter the area or neighbourhood.'),
    fullAddress: z.string().trim().min(10, 'Enter the full address including house and road.'),
    bedrooms: z.number().int('Enter a whole number.').min(0, 'Bedrooms cannot be negative.').max(30),
    bathrooms: z.number().int('Enter a whole number.').min(0, 'Bathrooms cannot be negative.').max(30),
    balconies: z.number().int('Enter a whole number.').min(0, 'Balconies cannot be negative.').max(20),
    floorNumber: z.number().int('Enter a whole number.').min(0, 'Floor cannot be negative.').max(100),
    totalFloors: z.number().int('Enter a whole number.').min(1, 'Total floors must be at least 1.').max(120),
    areaSqft: z.number().min(100, 'Area must be at least 100 sqft.').max(100000),
    furnishing: z.enum(FURNISHING_STATUSES),
    rent: z.number().min(1000, 'Monthly rent must be at least ৳1,000.').max(10000000),
    advancePayment: z.number().int().min(0, 'Advance cannot be negative.').max(24),
    serviceCharge: z.number().min(0, 'Service charge cannot be negative.').max(1000000),
    availableFrom: z.string().min(1, 'Choose an availability date.'),
    preferredTenant: z.enum(PREFERRED_TENANTS),
    minRentalDuration: z.enum(RENTAL_DURATIONS),
    availability: z.enum(AVAILABILITY_STATUSES),
    amenities: z.array(z.enum(AMENITIES)).min(1, 'Select at least one amenity.'),
    images: z.array(z.string().min(1)).min(1, 'Add at least one property image.').max(12),
    featuredImage: z.string().min(1, 'Choose a featured image.'),
  })
  .refine((values) => values.floorNumber <= values.totalFloors, {
    message: 'Floor number cannot be greater than the total number of floors.',
    path: ['floorNumber'],
  })
  .refine((values) => values.images.includes(values.featuredImage), {
    message: 'The featured image must be one of the uploaded images.',
    path: ['featuredImage'],
  })

export type PropertyFormValues = z.infer<typeof propertyFormSchema>

/* -------------------------------------------------------------------------- */
/*                             Rental management                              */
/* -------------------------------------------------------------------------- */

export const rentalApplicationSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.'),
  phone: z
    .string()
    .trim()
    .regex(bdPhone, 'Enter a valid Bangladeshi phone number, e.g. 01712345678.'),
  email: z.string().trim().min(1, 'Email is required.').email('Enter a valid email address.'),
  currentAddress: z.string().trim().min(10, 'Enter your current address.'),
  occupation: z.string().trim().min(2, 'Enter your occupation.'),
  familyMembers: z
    .number({ error: 'Enter the number of people moving in.' })
    .int('Enter a whole number.')
    .min(1, 'At least one person must move in.')
    .max(30, 'That seems too high.'),
  moveInDate: z.string().min(1, 'Choose a move-in date.'),
  message: z
    .string()
    .trim()
    .min(20, 'Tell the landlord a little about yourself (at least 20 characters).')
    .max(1200, 'Keep the message under 1,200 characters.'),
})

export type RentalApplicationFormValues = z.infer<typeof rentalApplicationSchema>

export const agreementTermsSchema = z
  .object({
    monthlyRent: z.number().min(1000, 'Monthly rent must be at least ৳1,000.').max(10_000_000),
    securityDeposit: z.number().min(0, 'Security deposit cannot be negative.').max(10_000_000),
    advancePayment: z.number().int().min(0).max(24),
    serviceCharge: z.number().min(0, 'Service charge cannot be negative.').max(1_000_000),
    utilityResponsibility: z.string().trim().min(10, 'Describe who pays which utilities.'),
    startDate: z.string().min(1, 'Choose a start date.'),
    endDate: z.string().min(1, 'Choose an end date.'),
    rentDueDay: z.number().int().min(1, 'Due day must be 1–28.').max(28, 'Due day must be 1–28.'),
    minimumRentalMonths: z.number().int().min(1, 'Minimum period must be at least 1 month.').max(120),
    noticePeriodDays: z.number().int().min(0).max(365),
    lateFeePolicy: z.string().trim().min(10, 'Describe the late payment policy.'),
    lateFeeAmount: z.number().min(0).max(1_000_000),
    gracePeriodDays: z.number().int().min(0).max(60),
    allowPartialPayments: z.boolean(),
    specialConditions: z.string().trim().max(2000).optional(),
  })
  .refine((values) => new Date(values.endDate) > new Date(values.startDate), {
    message: 'The end date must be after the start date.',
    path: ['endDate'],
  })

export type AgreementTermsFormValues = z.infer<typeof agreementTermsSchema>

export const signatureSchema = z.object({
  fullName: z.string().trim().min(2, 'Type your full name exactly as it appears above.'),
  consent: z.boolean().refine((value) => value === true, {
    message: 'You must confirm consent before signing.',
  }),
  signatureType: z.enum(['typed', 'provider']).optional(),
})

export type SignatureFormValues = z.infer<typeof signatureSchema>

export const noticeSchema = z.object({
  agreementId: z.string().min(1, 'Choose a rental agreement.'),
  noticeType: z.enum([
    'rent_reminder',
    'rent_increase',
    'renewal',
    'termination',
    'inspection',
    'maintenance',
    'vacate',
    'general',
  ]),
  title: z.string().trim().min(5, 'Add a clear title.').max(140, 'Keep the title under 140 characters.'),
  description: z.string().trim().min(20, 'Write at least 20 characters so the notice is clear.').max(4000),
  issueDate: z.string().min(1, 'Choose an issue date.'),
  effectiveDate: z.string().min(1, 'Choose an effective date.'),
  responseDeadline: z.string().optional(),
  sendNow: z.boolean(),
})

export type NoticeFormValues = z.infer<typeof noticeSchema>

export const paymentCheckoutSchema = z.object({
  method: z.enum(['bkash', 'nagad', 'rocket', 'bank_transfer', 'card']),
  amount: z.number().min(1, 'Enter the amount you want to pay.'),
})

export type PaymentCheckoutFormValues = z.infer<typeof paymentCheckoutSchema>
