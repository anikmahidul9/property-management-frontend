export const PROPERTY_TYPES = [
  'Apartment',
  'Family House',
  'Bachelor Room',
  'Sublet',
  'Studio Apartment',
  'Commercial Space',
] as const

export type PropertyType = (typeof PROPERTY_TYPES)[number]

export const RENTAL_PURPOSES = ['Family', 'Bachelor', 'Sublet', 'Commercial'] as const
export type RentalPurpose = (typeof RENTAL_PURPOSES)[number]

export const FURNISHING_STATUSES = ['Unfurnished', 'Semi-furnished', 'Fully furnished'] as const
export type FurnishingStatus = (typeof FURNISHING_STATUSES)[number]

export const AVAILABILITY_STATUSES = ['available', 'upcoming', 'rented'] as const
export type AvailabilityStatus = (typeof AVAILABILITY_STATUSES)[number]

export const PROPERTY_STATUSES = ['draft', 'pending', 'approved', 'rejected', 'unpublished'] as const
export type PropertyStatus = (typeof PROPERTY_STATUSES)[number]

export const PREFERRED_TENANTS = ['Family', 'Bachelor', 'Any', 'Company'] as const
export type PreferredTenant = (typeof PREFERRED_TENANTS)[number]

export const RENTAL_DURATIONS = ['3 months', '6 months', '1 year', '2 years'] as const
export type RentalDuration = (typeof RENTAL_DURATIONS)[number]

export const AMENITIES = [
  'Lift',
  'Parking',
  'Gas',
  'Electricity',
  'Water supply',
  'Security',
  'Wi-Fi',
  'Generator',
] as const
export type Amenity = (typeof AMENITIES)[number]

export type UserRole = 'tenant' | 'landlord' | 'admin'
export type UserStatus = 'active' | 'suspended'

export interface User {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string
  role: UserRole
  avatarUrl?: string
  status: UserStatus
  verified: boolean
  createdAt: string
}

export interface ContactVisibility {
  phone: boolean
  email: boolean
  whatsapp: boolean
}

export interface LandlordProfile {
  id: string
  name: string
  email?: string
  phone?: string
  whatsapp?: string
  avatarUrl?: string
  verified: boolean
  memberSince: string
  contactVisibility: ContactVisibility
}

export interface PropertyLocation {
  division: string
  district: string
  city: string
  area: string
  fullAddress: string
  latitude: number
  longitude: number
}

export interface Property {
  id: string
  title: string
  description: string
  propertyType: PropertyType
  rentalPurpose: RentalPurpose
  location: PropertyLocation
  rent: number
  advancePayment: number
  serviceCharge: number
  availableFrom: string
  preferredTenant: PreferredTenant
  minRentalDuration: RentalDuration
  bedrooms: number
  bathrooms: number
  balconies: number
  floorNumber: number
  totalFloors: number
  areaSqft: number
  furnishing: FurnishingStatus
  amenities: Amenity[]
  images: string[]
  featuredImage: string
  status: PropertyStatus
  availability: AvailabilityStatus
  isFeatured: boolean
  landlord: LandlordProfile
  views: number
  createdAt: string
  updatedAt: string
  rejectionReason?: string
}

export type PropertyInput = Omit<Property, 'id' | 'landlord' | 'views' | 'createdAt' | 'updatedAt'>

export interface PropertyFilters {
  q?: string
  location?: string
  propertyType?: PropertyType | 'All'
  minRent?: number
  maxRent?: number
  bedrooms?: number
  bathrooms?: number
  availability?: AvailabilityStatus | 'all'
  status?: PropertyStatus | 'all'
  sort?: 'newest' | 'price-asc' | 'price-desc'
  page?: number
  pageSize?: number
  featured?: boolean
  landlordId?: string
}

export interface PaginatedResult<T> {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export interface PropertyTypeSummary {
  type: PropertyType
  count: number
}

export interface Inquiry {
  id: string
  propertyId?: string
  propertyTitle?: string
  landlordId?: string
  tenantId?: string
  name: string
  email: string
  phone: string
  message: string
  subject?: string
  source: 'property' | 'contact'
  status: 'new' | 'contacted' | 'closed'
  createdAt: string
}

export interface InquiryInput {
  name: string
  email: string
  phone: string
  message: string
  propertyId?: string
  subject?: string
  tenantId?: string
}

export interface LandlordStats {
  totalProperties: number
  publishedProperties: number
  pendingProperties: number
  rejectedProperties: number
  draftProperties: number
  totalInquiries: number
  newInquiries: number
  totalViews: number
}

export interface AdminStats {
  totalProperties: number
  pendingProperties: number
  approvedProperties: number
  rejectedProperties: number
  totalUsers: number
  tenantCount: number
  landlordCount: number
  suspendedUsers: number
  totalInquiries: number
  newInquiries: number
  totalMonthlyRent: number
}

export interface AuthResponse {
  user: User
  accessToken?: string
}

export interface LoginInput {
  email: string
  password: string
  rememberMe?: boolean
}

export interface RegisterInput {
  firstName: string
  lastName: string
  email: string
  phone: string
  password: string
  role: Extract<UserRole, 'tenant' | 'landlord'>
}

export interface UpdateProfileInput {
  firstName: string
  lastName: string
  phone: string
  email: string
}

export type ApiListResponse<T> = PaginatedResult<T>

/* -------------------------------------------------------------------------- */
/*                            Rental management                               */
/* -------------------------------------------------------------------------- */

export const APPLICATION_STATUSES = ['pending', 'approved', 'rejected', 'cancelled'] as const
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number]

export interface RentalApplication {
  id: string
  propertyId: string
  propertyTitle: string
  propertyImage?: string
  tenantId: string
  landlordId: string
  fullName: string
  phone: string
  email: string
  currentAddress: string
  occupation: string
  familyMembers: number
  moveInDate: string
  message: string
  status: ApplicationStatus
  rejectionReason?: string
  landlordMessage?: string
  createdAt: string
  updatedAt: string
}

export interface RentalApplicationInput {
  propertyId: string
  fullName: string
  phone: string
  email: string
  currentAddress: string
  occupation: string
  familyMembers: number
  moveInDate: string
  message: string
}

export const AGREEMENT_STATUSES = [
  'draft',
  'sent',
  'reviewing',
  'tenant_signed',
  'signed',
  'active',
  'expired',
  'terminated',
  'rejected',
] as const
export type AgreementStatus = (typeof AGREEMENT_STATUSES)[number]

export interface AgreementParty {
  id: string
  fullName: string
  address: string
  phone: string
  email: string
}

export interface AgreementPropertySnapshot {
  id: string
  title: string
  address: string
  propertyType: PropertyType
  areaSqft: number
  image: string
}

export interface AgreementTerms {
  monthlyRent: number
  securityDeposit: number
  advancePayment: number
  serviceCharge: number
  utilityResponsibility: string
  startDate: string
  endDate: string
  rentDueDay: number
  minimumRentalMonths: number
  noticePeriodDays: number
  lateFeePolicy: string
  lateFeeAmount: number
  gracePeriodDays: number
  allowPartialPayments: boolean
  specialConditions: string
}

export interface AgreementVersion {
  id: string
  agreementId: string
  versionNumber: number
  documentHash: string
  termsSnapshot: AgreementTerms
  landlordSnapshot: AgreementParty
  tenantSnapshot: AgreementParty
  propertySnapshot: AgreementPropertySnapshot
  createdBy: string
  createdAt: string
  status: 'draft' | 'sent' | 'signed' | 'superseded'
}

export interface AgreementSignature {
  id: string
  agreementId: string
  agreementVersionId: string
  versionNumber: number
  signerId: string
  signerRole: 'landlord' | 'tenant'
  signerName: string
  signatureType: 'typed' | 'provider'
  signatureReference: string
  consentAt: string
  signedAt: string
  signerIp?: string
  documentHash: string
  status: 'signed' | 'declined'
}

export interface RentalAgreement {
  id: string
  applicationId?: string
  parentAgreementId?: string
  propertyId: string
  tenantId: string
  landlordId: string
  landlord: AgreementParty
  tenant: AgreementParty
  property: AgreementPropertySnapshot
  terms: AgreementTerms
  status: AgreementStatus
  currentVersion: number
  versions: AgreementVersion[]
  signatures: AgreementSignature[]
  createdAt: string
  updatedAt: string
  sentAt?: string
  activatedAt?: string
  terminatedAt?: string
  terminationReason?: string
  rejectionReason?: string
}

export interface AgreementInput {
  applicationId?: string
  propertyId: string
  tenantId: string
  terms: AgreementTerms
  tenantAddress?: string
  landlordAddress?: string
}

export interface AgreementSignatureInput {
  signerId: string
  fullName: string
  consent: boolean
  signatureType?: 'typed' | 'provider'
  signatureReference?: string
}

export const INVOICE_STATUSES = [
  'upcoming',
  'unpaid',
  'partially_paid',
  'paid',
  'overdue',
  'cancelled',
] as const
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number]

export interface RentInvoice {
  id: string
  invoiceNumber: string
  agreementId: string
  propertyId: string
  propertyTitle: string
  tenantId: string
  landlordId: string
  billingMonth: number
  billingYear: number
  rentAmount: number
  serviceCharge: number
  utilityCharge: number
  lateFee: number
  totalAmount: number
  paidAmount: number
  dueDate: string
  status: InvoiceStatus
  createdAt: string
  updatedAt: string
}

export const PAYMENT_METHODS = [
  'bkash',
  'nagad',
  'rocket',
  'bank_transfer',
  'card',
] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]

export const PAYMENT_STATUSES = [
  'pending',
  'processing',
  'successful',
  'failed',
  'cancelled',
  'refunded',
] as const
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number]

export interface RentPayment {
  id: string
  receiptNumber?: string
  invoiceId: string
  invoiceNumber: string
  agreementId: string
  propertyId: string
  propertyTitle: string
  tenantId: string
  landlordId: string
  amount: number
  currency: 'BDT'
  method: PaymentMethod
  gateway: 'sslcommerz'
  gatewayTransactionId?: string
  gatewayReference?: string
  status: PaymentStatus
  idempotencyKey: string
  failureReason?: string
  refundedAmount?: number
  paidAt?: string
  createdAt: string
  updatedAt: string
}

export interface PaymentCheckoutInput {
  invoiceId: string
  method: PaymentMethod
  amount?: number
  idempotencyKey: string
}

export interface PaymentCheckoutResult {
  payment: RentPayment
  gatewayUrl: string
  sandbox: boolean
}

export const NOTICE_TYPES = [
  'rent_reminder',
  'rent_increase',
  'renewal',
  'termination',
  'inspection',
  'maintenance',
  'vacate',
  'general',
] as const
export type NoticeType = (typeof NOTICE_TYPES)[number]

export const NOTICE_STATUSES = [
  'draft',
  'sent',
  'delivered',
  'read',
  'acknowledged',
  'disputed',
  'expired',
] as const
export type NoticeStatus = (typeof NOTICE_STATUSES)[number]

export interface RentalNotice {
  id: string
  agreementId: string
  propertyId: string
  propertyTitle: string
  senderId: string
  receiverId: string
  tenantId: string
  landlordId: string
  noticeType: NoticeType
  title: string
  description: string
  issueDate: string
  effectiveDate: string
  responseDeadline?: string
  status: NoticeStatus
  attachments: string[]
  readAt?: string
  acknowledgedAt?: string
  disputedAt?: string
  disputeReason?: string
  createdAt: string
}

export interface NoticeInput {
  agreementId: string
  noticeType: NoticeType
  title: string
  description: string
  issueDate: string
  effectiveDate: string
  responseDeadline?: string
  attachments?: string[]
  sendNow?: boolean
}

export const NOTIFICATION_TYPES = [
  'application_received',
  'application_status',
  'agreement_received',
  'agreement_signed',
  'agreement_active',
  'rent_due',
  'rent_overdue',
  'payment_successful',
  'payment_failed',
  'notice_received',
  'renewal_reminder',
  'expiry_reminder',
  'system',
] as const
export type NotificationType = (typeof NOTIFICATION_TYPES)[number]

export interface AppNotification {
  id: string
  userId: string
  title: string
  message: string
  notificationType: NotificationType
  referenceId?: string
  href?: string
  isRead: boolean
  createdAt: string
}

export interface RentalDocument {
  id: string
  agreementId: string
  uploadedBy: string
  documentType: 'agreement' | 'receipt' | 'notice' | 'other'
  title: string
  referenceId: string
  createdAt: string
}

export interface TenantRental {
  agreement: RentalAgreement
  nextInvoice?: RentInvoice
  outstanding: number
  overdue: number
  nextPaymentDate?: string
  unpaidInvoiceCount: number
}

export interface LandlordRentStats {
  expectedMonthlyRent: number
  collectedThisMonth: number
  outstanding: number
  overdue: number
  activeRentals: number
}

export interface RentReportRow {
  agreementId: string
  propertyId: string
  propertyTitle: string
  tenantName: string
  monthlyRent: number
  dueDate: string
  paidAmount: number
  outstanding: number
  status: InvoiceStatus
}

export interface MonthlyRentReport {
  month: number
  year: number
  expected: number
  collected: number
  outstanding: number
  overdue: number
  rows: RentReportRow[]
  tenants: Array<{
    tenantId: string
    tenantName: string
    properties: number
    expected: number
    collected: number
    outstanding: number
  }>
  monthlySeries: Array<{ month: number; year: number; expected: number; collected: number }>
}

export interface AuditLogEntry {
  id: string
  actorId: string
  actorRole: string
  action: string
  entityType: string
  entityId: string
  description: string
  metadata?: Record<string, string | number | boolean>
  createdAt: string
}
