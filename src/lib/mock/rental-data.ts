import type {
  AgreementParty,
  AgreementSignature,
  AgreementTerms,
  AgreementVersion,
  AppNotification,
  AuditLogEntry,
  Property,
  RentalAgreement,
  RentalApplication,
  RentalNotice,
  RentInvoice,
  RentPayment,
  User,
} from '@/types'
import { LANDLORDS, PROPERTIES, USERS } from './data'
import { SITE } from '@/lib/constants'
import { buildDocumentHash, dueDateFor, monthLabel } from '@/lib/rentals'

const NOW = new Date()
const CURRENT_YEAR = NOW.getFullYear()
const CURRENT_MONTH = NOW.getMonth() + 1

function iso(date: Date) {
  return date.toISOString()
}

function monthOffsetDate(offset: number, day = 1) {
  return new Date(CURRENT_YEAR, CURRENT_MONTH - 1 + offset, day, 9, 0, 0, 0)
}

function daysAgo(days: number, hour = 10) {
  const date = new Date(NOW)
  date.setDate(date.getDate() - days)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

function userById(id: string): User {
  const user = USERS.find((item) => item.id === id)
  if (!user) throw new Error(`Missing seed user ${id}`)
  return user
}

function propertyById(id: string): Property {
  const property = PROPERTIES.find((item) => item.id === id)
  if (!property) throw new Error(`Missing seed property ${id}`)
  return property
}

function landlordParty(id: string): AgreementParty {
  const user = userById(id)
  return {
    id,
    fullName: `${user.firstName} ${user.lastName}`,
    address: LANDLORDS[id]?.name ? SITE.address : SITE.address,
    phone: user.phone,
    email: user.email,
  }
}

export function tenantParty(id: string, address: string): AgreementParty {
  const user = userById(id)
  return {
    id,
    fullName: `${user.firstName} ${user.lastName}`,
    address,
    phone: user.phone,
    email: user.email,
  }
}

export function propertySnapshot(propertyId: string) {
  const property = propertyById(propertyId)
  return {
    id: property.id,
    title: property.title,
    address: property.location.fullAddress,
    propertyType: property.propertyType,
    areaSqft: property.areaSqft,
    image: property.featuredImage,
  }
}

function makeTerms(propertyId: string, overrides: Partial<AgreementTerms>): AgreementTerms {
  const property = propertyById(propertyId)
  const start = overrides.startDate ? new Date(overrides.startDate) : new Date()
  const end = overrides.endDate
    ? new Date(overrides.endDate)
    : new Date(start.getFullYear() + 1, start.getMonth(), start.getDate() - 1)

  return {
    monthlyRent: property.rent,
    securityDeposit: property.rent * 2,
    advancePayment: property.advancePayment,
    serviceCharge: property.serviceCharge,
    utilityResponsibility: 'Tenant pays electricity, gas and water usage based on meter readings.',
    startDate: overrides.startDate ?? iso(start),
    endDate: overrides.endDate ?? iso(end),
    rentDueDay: 5,
    minimumRentalMonths: 12,
    noticePeriodDays: 60,
    lateFeePolicy: 'A flat late fee applies after the grace period stated in this agreement.',
    lateFeeAmount: 1000,
    gracePeriodDays: 5,
    allowPartialPayments: false,
    specialConditions:
      'The property must be used for residential purposes only. Subletting requires written consent from the landlord.',
    ...overrides,
  }
}

function versionFor(
  agreementId: string,
  versionNumber: number,
  terms: AgreementTerms,
  landlord: AgreementParty,
  tenant: AgreementParty,
  property: ReturnType<typeof propertySnapshot>,
  createdBy: string,
  createdAt: string,
  status: AgreementVersion['status'],
): AgreementVersion {
  return {
    id: `${agreementId}-v${versionNumber}`,
    agreementId,
    versionNumber,
    documentHash: buildDocumentHash({ agreementId, versionNumber, terms, landlord, tenant, property }),
    termsSnapshot: JSON.parse(JSON.stringify(terms)) as AgreementTerms,
    landlordSnapshot: { ...landlord },
    tenantSnapshot: { ...tenant },
    propertySnapshot: { ...property },
    createdBy,
    createdAt,
    status,
  }
}

function signatureFor(
  agreementId: string,
  version: AgreementVersion,
  signer: AgreementParty,
  role: 'landlord' | 'tenant',
  signedAt: string,
): AgreementSignature {
  return {
    id: `${agreementId}-${role}-signature`,
    agreementId,
    agreementVersionId: version.id,
    versionNumber: version.versionNumber,
    signerId: signer.id,
    signerRole: role,
    signerName: signer.fullName,
    signatureType: 'typed',
    signatureReference: `typed:${signer.fullName}:${version.documentHash}`,
    consentAt: signedAt,
    signedAt,
    signerIp: '127.0.0.1 (seed)',
    documentHash: version.documentHash,
    status: 'signed',
  }
}

/* -------------------------------------------------------------------------- */
/*                                  Agreements                                */
/* -------------------------------------------------------------------------- */

const activeStart = monthOffsetDate(-4, 1)
const activeEnd = new Date(activeStart.getFullYear() + 1, activeStart.getMonth(), 0)
const golshanTerms = makeTerms('gulshan-sunlit-3-bedroom', {
  startDate: iso(activeStart),
  endDate: iso(activeEnd),
  rentDueDay: 5,
  monthlyRent: 65000,
  serviceCharge: 4500,
  securityDeposit: 130000,
  advancePayment: 3,
  allowPartialPayments: true,
})

const golshanLandlord = landlordParty('user-landlord-1')
const golshanTenant = tenantParty('user-tenant-1', 'Flat 5B, House 18, Road 6, Dhanmondi, Dhaka 1209')
const golshanProperty = propertySnapshot('gulshan-sunlit-3-bedroom')

const golshanV1Terms = { ...golshanTerms, monthlyRent: 63000 }
const golshanV1 = versionFor(
  'agreement-gulshan-1',
  1,
  golshanV1Terms,
  golshanLandlord,
  golshanTenant,
  golshanProperty,
  'user-landlord-1',
  daysAgo(14),
  'superseded',
)
const golshanV2 = versionFor(
  'agreement-gulshan-1',
  2,
  golshanTerms,
  golshanLandlord,
  golshanTenant,
  golshanProperty,
  'user-landlord-1',
  daysAgo(10),
  'signed',
)

const golshanAgreement: RentalAgreement = {
  id: 'agreement-gulshan-1',
  propertyId: 'gulshan-sunlit-3-bedroom',
  tenantId: 'user-tenant-1',
  landlordId: 'user-landlord-1',
  landlord: golshanLandlord,
  tenant: golshanTenant,
  property: golshanProperty,
  terms: golshanTerms,
  status: 'active',
  currentVersion: 2,
  versions: [golshanV1, golshanV2],
  signatures: [
    signatureFor('agreement-gulshan-1', golshanV2, golshanTenant, 'tenant', daysAgo(9, 12)),
    signatureFor('agreement-gulshan-1', golshanV2, golshanLandlord, 'landlord', daysAgo(9, 15)),
  ],
  createdAt: daysAgo(14),
  updatedAt: daysAgo(9),
  sentAt: daysAgo(11),
  activatedAt: daysAgo(9),
}

const uttaraStart = new Date(CURRENT_YEAR, CURRENT_MONTH, 1, 0, 0, 0, 0)
const uttaraEnd = new Date(CURRENT_YEAR + 1, CURRENT_MONTH - 1, 0)
const uttaraTerms = makeTerms('uttara-family-duplex', {
  startDate: iso(uttaraStart),
  endDate: iso(uttaraEnd),
  monthlyRent: 48000,
  serviceCharge: 3000,
  securityDeposit: 96000,
  advancePayment: 2,
  rentDueDay: 5,
  specialConditions:
    'The garden is included. The tenant is responsible for routine gardening and must keep the boundary secure.',
})
const uttaraLandlord = landlordParty('user-landlord-1')
const uttaraTenant = tenantParty('user-tenant-1', 'Flat 5B, House 18, Road 6, Dhanmondi, Dhaka 1209')
const uttaraProperty = propertySnapshot('uttara-family-duplex')
const uttaraV1 = versionFor(
  'agreement-uttara-1',
  1,
  uttaraTerms,
  uttaraLandlord,
  uttaraTenant,
  uttaraProperty,
  'user-landlord-1',
  daysAgo(3),
  'sent',
)

const uttaraAgreement: RentalAgreement = {
  id: 'agreement-uttara-1',
  applicationId: 'application-3',
  propertyId: 'uttara-family-duplex',
  tenantId: 'user-tenant-1',
  landlordId: 'user-landlord-1',
  landlord: uttaraLandlord,
  tenant: uttaraTenant,
  property: uttaraProperty,
  terms: uttaraTerms,
  status: 'sent',
  currentVersion: 1,
  versions: [uttaraV1],
  signatures: [],
  createdAt: daysAgo(3),
  updatedAt: daysAgo(3),
  sentAt: daysAgo(3),
}

const bananiStart = monthOffsetDate(-2, 1)
const bananiEnd = new Date(bananiStart.getFullYear() + 1, bananiStart.getMonth(), 0)
const bananiTerms = makeTerms('banani-corporate-office', {
  startDate: iso(bananiStart),
  endDate: iso(bananiEnd),
  monthlyRent: 85000,
  serviceCharge: 8000,
  securityDeposit: 170000,
  advancePayment: 2,
  rentDueDay: 7,
  minimumRentalMonths: 24,
  noticePeriodDays: 90,
  lateFeeAmount: 2000,
})
const bananiLandlord = landlordParty('user-landlord-1')
const bananiTenant = tenantParty('user-tenant-3', 'House 9, Road 3, Banani, Dhaka 1213')
const bananiProperty = propertySnapshot('banani-corporate-office')
const bananiV1 = versionFor(
  'agreement-banani-1',
  1,
  bananiTerms,
  bananiLandlord,
  bananiTenant,
  bananiProperty,
  'user-landlord-1',
  daysAgo(70),
  'signed',
)

const bananiAgreement: RentalAgreement = {
  id: 'agreement-banani-1',
  propertyId: 'banani-corporate-office',
  tenantId: 'user-tenant-3',
  landlordId: 'user-landlord-1',
  landlord: bananiLandlord,
  tenant: bananiTenant,
  property: bananiProperty,
  terms: bananiTerms,
  status: 'active',
  currentVersion: 1,
  versions: [bananiV1],
  signatures: [
    signatureFor('agreement-banani-1', bananiV1, bananiTenant, 'tenant', daysAgo(69, 11)),
    signatureFor('agreement-banani-1', bananiV1, bananiLandlord, 'landlord', daysAgo(68, 16)),
  ],
  createdAt: daysAgo(70),
  updatedAt: daysAgo(68),
  sentAt: daysAgo(70),
  activatedAt: daysAgo(68),
}

export const RENTAL_AGREEMENTS: RentalAgreement[] = [
  golshanAgreement,
  bananiAgreement,
  uttaraAgreement,
]

/* -------------------------------------------------------------------------- */
/*                                  Invoices                                  */
/* -------------------------------------------------------------------------- */

function invoiceNumber(year: number, month: number, sequence: number) {
  return `INV-${year}${`${month}`.padStart(2, '0')}-${`${sequence}`.padStart(4, '0')}`
}

function makeInvoice({
  id,
  agreement,
  offset,
  paidAmount,
  lateFee = 0,
  createdAt,
  sequence,
}: {
  id: string
  agreement: RentalAgreement
  offset: number
  paidAmount: number
  lateFee?: number
  createdAt: string
  sequence: number
}): RentInvoice {
  const date = monthOffsetDate(offset, 1)
  const month = date.getMonth() + 1
  const year = date.getFullYear()
  const total = agreement.terms.monthlyRent + agreement.terms.serviceCharge + lateFee

  return {
    id,
    invoiceNumber: invoiceNumber(year, month, sequence),
    agreementId: agreement.id,
    propertyId: agreement.propertyId,
    propertyTitle: agreement.property.title,
    tenantId: agreement.tenantId,
    landlordId: agreement.landlordId,
    billingMonth: month,
    billingYear: year,
    rentAmount: agreement.terms.monthlyRent,
    serviceCharge: agreement.terms.serviceCharge,
    utilityCharge: 0,
    lateFee,
    totalAmount: total,
    paidAmount,
    dueDate: iso(dueDateFor(year, month, agreement.terms.rentDueDay)),
    status: 'upcoming',
    createdAt,
    updatedAt: createdAt,
  }
}

const golshanRent = golshanTerms.monthlyRent + golshanTerms.serviceCharge
const bananiRent = bananiTerms.monthlyRent + bananiTerms.serviceCharge

export const RENT_INVOICES: RentInvoice[] = [
  makeInvoice({
    id: 'invoice-gulshan-3',
    agreement: golshanAgreement,
    offset: -4,
    paidAmount: golshanRent,
    createdAt: iso(monthOffsetDate(-4, 1)),
    sequence: 1,
  }),
  makeInvoice({
    id: 'invoice-gulshan-2',
    agreement: golshanAgreement,
    offset: -3,
    paidAmount: golshanRent,
    createdAt: iso(monthOffsetDate(-3, 1)),
    sequence: 2,
  }),
  makeInvoice({
    id: 'invoice-gulshan-1',
    agreement: golshanAgreement,
    offset: -2,
    paidAmount: 50000,
    lateFee: 1000,
    createdAt: iso(monthOffsetDate(-2, 1)),
    sequence: 3,
  }),
  makeInvoice({
    id: 'invoice-gulshan-0',
    agreement: golshanAgreement,
    offset: -1,
    paidAmount: golshanRent,
    createdAt: iso(monthOffsetDate(-1, 1)),
    sequence: 4,
  }),
  makeInvoice({
    id: 'invoice-gulshan-current',
    agreement: golshanAgreement,
    offset: 0,
    paidAmount: 0,
    createdAt: iso(monthOffsetDate(0, 1)),
    sequence: 5,
  }),
  makeInvoice({
    id: 'invoice-banani-1',
    agreement: bananiAgreement,
    offset: -2,
    paidAmount: bananiRent,
    createdAt: iso(monthOffsetDate(-2, 1)),
    sequence: 1,
  }),
  makeInvoice({
    id: 'invoice-banani-0',
    agreement: bananiAgreement,
    offset: -1,
    paidAmount: bananiRent,
    createdAt: iso(monthOffsetDate(-1, 1)),
    sequence: 2,
  }),
  makeInvoice({
    id: 'invoice-banani-current',
    agreement: bananiAgreement,
    offset: 0,
    paidAmount: bananiRent,
    createdAt: iso(monthOffsetDate(0, 1)),
    sequence: 3,
  }),
]

/* -------------------------------------------------------------------------- */
/*                                  Payments                                  */
/* -------------------------------------------------------------------------- */

function makePayment({
  id,
  invoice,
  amount,
  paidAt,
  method = 'bkash',
  sequence,
}: {
  id: string
  invoice: RentInvoice
  amount: number
  paidAt: string
  method?: RentPayment['method']
  sequence: number
}): RentPayment {
  return {
    id,
    receiptNumber: `RCPT-${invoice.billingYear}${`${invoice.billingMonth}`.padStart(2, '0')}-${`${sequence}`.padStart(4, '0')}`,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    agreementId: invoice.agreementId,
    propertyId: invoice.propertyId,
    propertyTitle: invoice.propertyTitle,
    tenantId: invoice.tenantId,
    landlordId: invoice.landlordId,
    amount,
    currency: 'BDT',
    method,
    gateway: 'sslcommerz',
    gatewayTransactionId: `SEED-TXN-${id.toUpperCase()}`,
    gatewayReference: `SEED-REF-${id.toUpperCase()}`,
    status: 'successful',
    idempotencyKey: `seed-${id}`,
    paidAt,
    createdAt: paidAt,
    updatedAt: paidAt,
  }
}

export const RENT_PAYMENTS: RentPayment[] = [
  makePayment({
    id: 'payment-gulshan-1',
    invoice: RENT_INVOICES[0],
    amount: golshanRent,
    paidAt: iso(monthOffsetDate(-4, 4)),
    sequence: 1,
  }),
  makePayment({
    id: 'payment-gulshan-2',
    invoice: RENT_INVOICES[1],
    amount: golshanRent,
    paidAt: iso(monthOffsetDate(-3, 3)),
    method: 'bank_transfer',
    sequence: 2,
  }),
  makePayment({
    id: 'payment-gulshan-3',
    invoice: RENT_INVOICES[2],
    amount: 50000,
    paidAt: iso(monthOffsetDate(-2, 5)),
    method: 'nagad',
    sequence: 3,
  }),
  makePayment({
    id: 'payment-gulshan-4',
    invoice: RENT_INVOICES[3],
    amount: golshanRent,
    paidAt: iso(monthOffsetDate(-1, 2)),
    sequence: 4,
  }),
  makePayment({
    id: 'payment-banani-1',
    invoice: RENT_INVOICES[5],
    amount: bananiRent,
    paidAt: iso(monthOffsetDate(-2, 6)),
    method: 'rocket',
    sequence: 1,
  }),
  makePayment({
    id: 'payment-banani-2',
    invoice: RENT_INVOICES[6],
    amount: bananiRent,
    paidAt: iso(monthOffsetDate(-1, 5)),
    method: 'card',
    sequence: 2,
  }),
  makePayment({
    id: 'payment-banani-3',
    invoice: RENT_INVOICES[7],
    amount: bananiRent,
    paidAt: daysAgo(1, 11),
    method: 'bkash',
    sequence: 3,
  }),
]

/* -------------------------------------------------------------------------- */
/*                                Applications                                */
/* -------------------------------------------------------------------------- */

function applicationFor({
  id,
  propertyId,
  tenantId,
  status,
  moveInOffset,
  createdAt,
  rejectionReason,
  landlordMessage,
  occupation,
  familyMembers,
  currentAddress,
}: {
  id: string
  propertyId: string
  tenantId: string
  status: RentalApplication['status']
  moveInOffset: number
  createdAt: string
  rejectionReason?: string
  landlordMessage?: string
  occupation: string
  familyMembers: number
  currentAddress: string
}): RentalApplication {
  const property = propertyById(propertyId)
  const tenant = userById(tenantId)
  return {
    id,
    propertyId,
    propertyTitle: property.title,
    propertyImage: property.featuredImage,
    tenantId,
    landlordId: property.landlord.id,
    fullName: `${tenant.firstName} ${tenant.lastName}`,
    phone: tenant.phone,
    email: tenant.email,
    currentAddress,
    occupation,
    familyMembers,
    moveInDate: iso(monthOffsetDate(moveInOffset, 1)),
    message:
      'Assalamu alaikum, we are looking for a long-term home and would like to schedule a viewing. We can provide references and are ready to pay the advance immediately after approval.',
    status,
    rejectionReason,
    landlordMessage,
    createdAt,
    updatedAt: createdAt,
  }
}

export const RENTAL_APPLICATIONS: RentalApplication[] = [
  applicationFor({
    id: 'application-1',
    propertyId: 'uttara-bachelor-flat',
    tenantId: 'user-tenant-1',
    status: 'pending',
    moveInOffset: 1,
    createdAt: daysAgo(1),
    occupation: 'Software engineer',
    familyMembers: 1,
    currentAddress: 'Flat 5B, House 18, Road 6, Dhanmondi, Dhaka 1209',
  }),
  applicationFor({
    id: 'application-2',
    propertyId: 'uttara-bachelor-flat',
    tenantId: 'user-tenant-5',
    status: 'pending',
    moveInOffset: 2,
    createdAt: daysAgo(2),
    occupation: 'University lecturer',
    familyMembers: 1,
    currentAddress: 'House 4, Road 9, Mohammadpur, Dhaka 1207',
  }),
  applicationFor({
    id: 'application-3',
    propertyId: 'uttara-family-duplex',
    tenantId: 'user-tenant-1',
    status: 'approved',
    moveInOffset: 1,
    createdAt: daysAgo(8),
    landlordMessage: 'Your application looks good. I have prepared the agreement for your review.',
    occupation: 'Software engineer',
    familyMembers: 1,
    currentAddress: 'Flat 5B, House 18, Road 6, Dhanmondi, Dhaka 1209',
  }),
  applicationFor({
    id: 'application-4',
    propertyId: 'gulshan-sunlit-3-bedroom',
    tenantId: 'user-tenant-3',
    status: 'rejected',
    moveInOffset: 1,
    createdAt: daysAgo(12),
    rejectionReason:
      'The property has already been rented for this tenancy period. We will contact you if it becomes available again.',
    occupation: 'Marketing manager',
    familyMembers: 3,
    currentAddress: 'House 9, Road 3, Banani, Dhaka 1213',
  }),
]

/* -------------------------------------------------------------------------- */
/*                                   Notices                                  */
/* -------------------------------------------------------------------------- */

export const RENTAL_NOTICES: RentalNotice[] = [
  {
    id: 'notice-1',
    agreementId: 'agreement-gulshan-1',
    propertyId: 'gulshan-sunlit-3-bedroom',
    propertyTitle: 'Sunlit 3-bedroom apartment in Gulshan 1',
    senderId: 'user-landlord-1',
    receiverId: 'user-tenant-1',
    tenantId: 'user-tenant-1',
    landlordId: 'user-landlord-1',
    noticeType: 'rent_reminder',
    title: 'Rent payment reminder for the current month',
    description:
      'This is a friendly reminder that the monthly rent for the current billing period is due on the 5th. Please settle the outstanding balance through the Nibash payments page. If you have already paid, kindly ignore this notice.',
    issueDate: daysAgo(3),
    effectiveDate: daysAgo(3),
    responseDeadline: iso(new Date(NOW.getFullYear(), NOW.getMonth(), 8, 23, 59, 59)),
    status: 'read',
    attachments: [],
    readAt: daysAgo(2),
    createdAt: daysAgo(3),
  },
  {
    id: 'notice-2',
    agreementId: 'agreement-gulshan-1',
    propertyId: 'gulshan-sunlit-3-bedroom',
    propertyTitle: 'Sunlit 3-bedroom apartment in Gulshan 1',
    senderId: 'user-landlord-1',
    receiverId: 'user-tenant-1',
    tenantId: 'user-tenant-1',
    landlordId: 'user-landlord-1',
    noticeType: 'maintenance',
    title: 'Scheduled water tank cleaning',
    description:
      'The building water tanks will be cleaned on the 15th between 9:00 AM and 1:00 PM. Water supply may be interrupted during this window. Please store enough water for your household.',
    issueDate: daysAgo(9),
    effectiveDate: iso(new Date(NOW.getFullYear(), NOW.getMonth(), 15, 9, 0, 0)),
    status: 'acknowledged',
    attachments: [],
    readAt: daysAgo(8),
    acknowledgedAt: daysAgo(7),
    createdAt: daysAgo(9),
  },
  {
    id: 'notice-3',
    agreementId: 'agreement-banani-1',
    propertyId: 'banani-corporate-office',
    propertyTitle: 'Ready corporate office in Banani',
    senderId: 'user-landlord-1',
    receiverId: 'user-tenant-3',
    tenantId: 'user-tenant-3',
    landlordId: 'user-landlord-1',
    noticeType: 'inspection',
    title: 'Quarterly property inspection',
    description:
      'We will conduct the quarterly inspection of the office floor next week. Please confirm a suitable time with the building manager.',
    issueDate: daysAgo(5),
    effectiveDate: iso(new Date(NOW.getFullYear(), NOW.getMonth(), 20, 11, 0, 0)),
    status: 'delivered',
    attachments: [],
    createdAt: daysAgo(5),
  },
]

/* -------------------------------------------------------------------------- */
/*                                Notifications                               */
/* -------------------------------------------------------------------------- */

export const APP_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notification-1',
    userId: 'user-tenant-1',
    title: 'New rental agreement to review',
    message: 'Rafiul Hasan sent you a rental agreement for Peaceful family duplex in Uttara Sector 4.',
    notificationType: 'agreement_received',
    referenceId: 'agreement-uttara-1',
    href: '/tenant/rentals/agreement-uttara-1',
    isRead: false,
    createdAt: daysAgo(3),
  },
  {
    id: 'notification-2',
    userId: 'user-tenant-1',
    title: 'Rent due soon',
    message: 'Your rent for this month is due on the 5th. Review the invoice and pay online.',
    notificationType: 'rent_due',
    referenceId: 'invoice-gulshan-current',
    href: '/tenant/rentals/agreement-gulshan-1',
    isRead: false,
    createdAt: daysAgo(2),
  },
  {
    id: 'notification-3',
    userId: 'user-tenant-1',
    title: 'New notice from your landlord',
    message: 'Rent payment reminder for the current month.',
    notificationType: 'notice_received',
    referenceId: 'notice-1',
    href: '/tenant/rentals/agreement-gulshan-1?tab=notices',
    isRead: true,
    createdAt: daysAgo(3),
  },
  {
    id: 'notification-4',
    userId: 'user-tenant-1',
    title: 'Payment received',
    message: 'Your payment of ৳69,500 was confirmed. Your receipt is ready to download.',
    notificationType: 'payment_successful',
    referenceId: 'payment-gulshan-4',
    href: '/tenant/rentals/agreement-gulshan-1?tab=payments',
    isRead: true,
    createdAt: daysAgo(30),
  },
  {
    id: 'notification-5',
    userId: 'user-landlord-1',
    title: 'New rental application',
    message: 'Shihab Islam applied for Compact bachelor flat in Uttara Sector 7.',
    notificationType: 'application_received',
    referenceId: 'application-1',
    href: '/dashboard/applications',
    isRead: false,
    createdAt: daysAgo(1),
  },
  {
    id: 'notification-6',
    userId: 'user-landlord-1',
    title: 'Rent payment received',
    message: 'Mim Akter paid ৳93,000 for Ready corporate office in Banani.',
    notificationType: 'payment_successful',
    referenceId: 'payment-banani-3',
    href: '/dashboard/payments',
    isRead: false,
    createdAt: daysAgo(1),
  },
  {
    id: 'notification-7',
    userId: 'user-landlord-1',
    title: 'Agreement signed by tenant',
    message: 'Shihab Islam signed the agreement for Sunlit 3-bedroom apartment in Gulshan 1.',
    notificationType: 'agreement_signed',
    referenceId: 'agreement-gulshan-1',
    href: '/dashboard/agreements/agreement-gulshan-1',
    isRead: true,
    createdAt: daysAgo(9),
  },
  {
    id: 'notification-8',
    userId: 'user-tenant-3',
    title: 'New notice from your landlord',
    message: 'Quarterly property inspection for Ready corporate office in Banani.',
    notificationType: 'notice_received',
    referenceId: 'notice-3',
    href: '/tenant/rentals/agreement-banani-1?tab=notices',
    isRead: false,
    createdAt: daysAgo(5),
  },
]

/* -------------------------------------------------------------------------- */
/*                                  Audit log                                 */
/* -------------------------------------------------------------------------- */

export const AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'audit-1',
    actorId: 'user-landlord-1',
    actorRole: 'landlord',
    action: 'agreement.activated',
    entityType: 'rental_agreement',
    entityId: 'agreement-gulshan-1',
    description: 'Rental agreement for Sunlit 3-bedroom apartment in Gulshan 1 became active after both signatures.',
    createdAt: daysAgo(9, 15),
  },
  {
    id: 'audit-2',
    actorId: 'user-tenant-1',
    actorRole: 'tenant',
    action: 'agreement.signed',
    entityType: 'rental_agreement',
    entityId: 'agreement-gulshan-1',
    description: 'Tenant signed agreement version 2.',
    metadata: { version: 2 },
    createdAt: daysAgo(9, 12),
  },
  {
    id: 'audit-3',
    actorId: 'user-landlord-1',
    actorRole: 'landlord',
    action: 'notice.sent',
    entityType: 'rental_notice',
    entityId: 'notice-1',
    description: 'Rent payment reminder sent to Shihab Islam.',
    createdAt: daysAgo(3),
  },
  {
    id: 'audit-4',
    actorId: 'user-tenant-1',
    actorRole: 'tenant',
    action: 'payment.successful',
    entityType: 'rent_payment',
    entityId: 'payment-gulshan-4',
    description: `Payment of ${golshanRent} BDT recorded for ${monthLabel(RENT_INVOICES[3].billingMonth)}.`,
    createdAt: daysAgo(30),
  },
]
