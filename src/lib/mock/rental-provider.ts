import type {
  AgreementParty,
  AgreementSignature,
  AgreementSignatureInput,
  AgreementTerms,
  AgreementVersion,
  AppNotification,
  AuditLogEntry,
  LandlordRentStats,
  MonthlyRentReport,
  NoticeInput,
  PaymentCheckoutInput,
  PaymentCheckoutResult,
  Property,
  RentInvoice,
  RentPayment,
  RentalAgreement,
  RentalApplication,
  RentalApplicationInput,
  RentalNotice,
  TenantRental,
  User,
} from '@/types'
import { ApiError } from '@/lib/api/errors'
import { SITE } from '@/lib/constants'
import {
  buildDocumentHash,
  calculateLateFee,
  computeInvoiceStatus,
  dueDateFor,
  invoiceOutstanding,
} from '@/lib/rentals'
import { createId, getDatabase, nowIso, persistDatabase } from './store'
import { LANDLORDS } from './data'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function findUser(userId: string): User {
  const user = getDatabase().users.find((item) => item.id === userId)
  if (!user) throw new ApiError('Account not found.', 404)
  return user
}

function findProperty(propertyId: string): Property {
  const property = getDatabase().properties.find((item) => item.id === propertyId)
  if (!property) throw new ApiError('Property not found.', 404)
  return property
}

function findAgreement(agreementId: string): RentalAgreement {
  const agreement = getDatabase().agreements.find((item) => item.id === agreementId)
  if (!agreement) throw new ApiError('Rental agreement not found.', 404)
  agreement.signatures = agreement.signatures ?? []
  agreement.versions = agreement.versions ?? []
  return agreement
}

function isParticipant(agreement: RentalAgreement, userId: string) {
  const user = getDatabase().users.find((item) => item.id === userId)
  if (user?.role === 'admin') return true
  return agreement.tenantId === userId || agreement.landlordId === userId
}

function requireParticipant(agreement: RentalAgreement, userId: string) {
  if (!isParticipant(agreement, userId)) {
    throw new ApiError('You do not have access to this rental agreement.', 403)
  }
}

function requireLandlord(userId: string) {
  const user = findUser(userId)
  if (user.role !== 'landlord' && user.role !== 'admin') {
    throw new ApiError('Only landlord accounts can perform this action.', 403)
  }
  return user
}

function landlordPartyFor(user: User, address?: string): AgreementParty {
  return {
    id: user.id,
    fullName: `${user.firstName} ${user.lastName}`.trim(),
    address: address?.trim() || LANDLORDS[user.id]?.name ? address?.trim() || SITE.address : SITE.address,
    phone: user.phone,
    email: user.email,
  }
}

function tenantPartyFor(user: User, address?: string): AgreementParty {
  return {
    id: user.id,
    fullName: `${user.firstName} ${user.lastName}`.trim(),
    address: address?.trim() || 'Address not provided',
    phone: user.phone,
    email: user.email,
  }
}

function propertySnapshotFor(property: Property) {
  return {
    id: property.id,
    title: property.title,
    address: property.location.fullAddress,
    propertyType: property.propertyType,
    areaSqft: property.areaSqft,
    image: property.featuredImage,
  }
}

function notify(
  userId: string,
  title: string,
  message: string,
  notificationType: AppNotification['notificationType'],
  referenceId?: string,
  href?: string,
) {
  const notification: AppNotification = {
    id: createId('notification'),
    userId,
    title,
    message,
    notificationType,
    referenceId,
    href,
    isRead: false,
    createdAt: nowIso(),
  }
  getDatabase().notifications.unshift(notification)
  return notification
}

function audit(
  actorId: string,
  actorRole: string,
  action: string,
  entityType: string,
  entityId: string,
  description: string,
  metadata?: AuditLogEntry['metadata'],
) {
  const entry: AuditLogEntry = {
    id: createId('audit'),
    actorId,
    actorRole,
    action,
    entityType,
    entityId,
    description,
    metadata,
    createdAt: nowIso(),
  }
  getDatabase().auditLogs.unshift(entry)
  return entry
}

/* -------------------------------------------------------------------------- */
/*                              Invoice lifecycle                             */
/* -------------------------------------------------------------------------- */

function baseAmount(invoice: RentInvoice) {
  return invoice.rentAmount + invoice.serviceCharge + invoice.utilityCharge
}

function refreshInvoice(invoice: RentInvoice, now: Date) {
  if (invoice.status === 'cancelled') return
  const database = getDatabase()
  const agreement = database.agreements.find((item) => item.id === invoice.agreementId)
  const successful = database.payments.filter(
    (payment) => payment.invoiceId === invoice.id && payment.status === 'successful',
  )
  const paidAmount = successful.reduce((total, payment) => total + payment.amount, 0)
  const base = baseAmount(invoice)

  // Late fees are charged once the grace period has elapsed on an unsettled invoice.
  let lateFee = 0
  if (agreement && now.getTime() > new Date(invoice.dueDate).getTime()) {
    const graceMs = Math.max(0, agreement.terms.gracePeriodDays) * 86_400_000
    const graceEnds = new Date(invoice.dueDate).getTime() + graceMs
    if (now.getTime() > graceEnds && paidAmount < base) {
      lateFee = calculateLateFee(agreement.terms, invoice.dueDate, now)
    }
  }

  invoice.paidAmount = Math.min(paidAmount, base + lateFee)
  invoice.lateFee = lateFee
  invoice.totalAmount = base + lateFee
  const derived = computeInvoiceStatus(invoice, now)
  invoice.status = derived === 'upcoming' && paidAmount > 0 ? 'partially_paid' : derived
  invoice.updatedAt = now.toISOString()
}

function nextInvoiceNumber(landlordId: string, year: number, month: number) {
  const count = getDatabase().invoices.filter(
    (invoice) =>
      invoice.landlordId === landlordId &&
      invoice.billingYear === year &&
      invoice.billingMonth === month,
  ).length
  return `INV-${year}${`${month}`.padStart(2, '0')}-${`${count + 1}`.padStart(4, '0')}`
}

/**
 * Generates one invoice per rental month from the agreement start to the current
 * month. The uniqueness check on agreement + billing period makes this safe to
 * run repeatedly, so missed months are caught up after downtime.
 */
function syncInvoicesForAgreement(agreement: RentalAgreement, now: Date) {
  if (agreement.status !== 'active') return

  const database = getDatabase()
  const start = new Date(agreement.terms.startDate)
  const end = new Date(agreement.terms.endDate)
  if (Number.isNaN(start.getTime())) return

  const first = new Date(start.getFullYear(), start.getMonth(), 1)
  const last = new Date(Math.min(now.getTime(), end.getTime()))
  const lastMonth = new Date(last.getFullYear(), last.getMonth(), 1)

  const cursor = new Date(first)
  while (cursor.getTime() <= lastMonth.getTime()) {
    const month = cursor.getMonth() + 1
    const year = cursor.getFullYear()
    const exists = database.invoices.some(
      (invoice) =>
        invoice.agreementId === agreement.id &&
        invoice.billingMonth === month &&
        invoice.billingYear === year,
    )

    if (!exists) {
      const total = agreement.terms.monthlyRent + agreement.terms.serviceCharge
      const createdAt = now.toISOString()
      database.invoices.push({
        id: createId('invoice'),
        invoiceNumber: nextInvoiceNumber(agreement.landlordId, year, month),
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
        lateFee: 0,
        totalAmount: total,
        paidAmount: 0,
        dueDate: dueDateFor(year, month, agreement.terms.rentDueDay).toISOString(),
        status: 'upcoming',
        createdAt,
        updatedAt: createdAt,
      })
    }

    cursor.setMonth(cursor.getMonth() + 1)
  }
}

function ensureRentals(now = new Date()) {
  const database = getDatabase()
  let changed = false

  database.agreements.forEach((agreement) => {
    agreement.signatures = agreement.signatures ?? []
    agreement.versions = agreement.versions ?? []

    if (agreement.status === 'active' && new Date(agreement.terms.endDate).getTime() < now.getTime()) {
      agreement.status = 'expired'
      agreement.updatedAt = now.toISOString()
      changed = true
      audit(
        'system',
        'system',
        'agreement.expired',
        'rental_agreement',
        agreement.id,
        `Agreement for ${agreement.property.title} expired on ${agreement.terms.endDate.slice(0, 10)}.`,
      )
      notify(
        agreement.tenantId,
        'Rental agreement expired',
        `Your agreement for ${agreement.property.title} has reached its end date. Contact your landlord to renew.`,
        'expiry_reminder',
        agreement.id,
        `/tenant/rentals/${agreement.id}`,
      )
      notify(
        agreement.landlordId,
        'Rental agreement expired',
        `The agreement for ${agreement.property.title} has expired. You can create a renewal from the agreements page.`,
        'expiry_reminder',
        agreement.id,
        `/dashboard/agreements/${agreement.id}`,
      )
    }

    if (agreement.status === 'active') {
      const before = database.invoices.length
      syncInvoicesForAgreement(agreement, now)
      if (database.invoices.length !== before) changed = true
    }
  })

  database.invoices.forEach((invoice) => {
    const previousStatus = invoice.status
    const previousTotal = invoice.totalAmount
    refreshInvoice(invoice, now)
    if (previousStatus !== invoice.status || previousTotal !== invoice.totalAmount) changed = true
  })

  if (changed) persistDatabase()
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function makeVersion(
  agreementId: string,
  versionNumber: number,
  terms: AgreementTerms,
  landlord: AgreementParty,
  tenant: AgreementParty,
  property: RentalAgreement['property'],
  createdBy: string,
): AgreementVersion {
  return {
    id: createId('agreement-version'),
    agreementId,
    versionNumber,
    documentHash: buildDocumentHash({ agreementId, versionNumber, terms, landlord, tenant, property }),
    termsSnapshot: clone(terms),
    landlordSnapshot: clone(landlord),
    tenantSnapshot: clone(tenant),
    propertySnapshot: clone(property),
    createdBy,
    createdAt: nowIso(),
    status: 'draft',
  }
}

function currentVersion(agreement: RentalAgreement) {
  const version = agreement.versions.find((item) => item.versionNumber === agreement.currentVersion)
  if (!version) throw new ApiError('The agreement document version is missing.', 409)
  return version
}

function hasSigned(agreement: RentalAgreement, role: 'landlord' | 'tenant') {
  return agreement.signatures.some(
    (signature) =>
      signature.signerRole === role &&
      signature.versionNumber === agreement.currentVersion &&
      signature.status === 'signed',
  )
}

function buildAgreement(input: {
  property: Property
  landlord: User
  tenant: User
  terms: AgreementTerms
  landlordAddress?: string
  tenantAddress?: string
  applicationId?: string
  parentAgreementId?: string
  status?: RentalAgreement['status']
}): RentalAgreement {
  const id = createId('agreement')
  const landlord = landlordPartyFor(input.landlord, input.landlordAddress)
  const tenant = tenantPartyFor(input.tenant, input.tenantAddress)
  const property = propertySnapshotFor(input.property)
  const version = makeVersion(id, 1, input.terms, landlord, tenant, property, input.landlord.id)
  const now = nowIso()

  return {
    id,
    applicationId: input.applicationId,
    parentAgreementId: input.parentAgreementId,
    propertyId: input.property.id,
    tenantId: input.tenant.id,
    landlordId: input.landlord.id,
    landlord,
    tenant,
    property,
    terms: clone(input.terms),
    status: input.status ?? 'draft',
    currentVersion: 1,
    versions: [version],
    signatures: [],
    createdAt: now,
    updatedAt: now,
  }
}

function buildTenantRental(agreement: RentalAgreement, now: Date): TenantRental {
  const invoices = getDatabase().invoices.filter((invoice) => invoice.agreementId === agreement.id)
  const open = invoices
    .filter((invoice) => invoice.status !== 'paid' && invoice.status !== 'cancelled')
    .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime())
  const nextInvoice = open[0]
  const outstanding = open.reduce((total, invoice) => total + invoiceOutstanding(invoice), 0)
  const overdue = open
    .filter((invoice) => invoice.status === 'overdue')
    .reduce((total, invoice) => total + invoiceOutstanding(invoice), 0)

  return {
    agreement,
    nextInvoice,
    outstanding,
    overdue,
    nextPaymentDate: nextInvoice?.dueDate,
    unpaidInvoiceCount: open.length,
  }
}

function assertAgreementDates(terms: AgreementTerms) {
  const start = new Date(terms.startDate)
  const end = new Date(terms.endDate)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new ApiError('Enter valid agreement start and end dates.', 422)
  }
  if (end.getTime() <= start.getTime()) {
    throw new ApiError('The agreement end date must be after the start date.', 422)
  }
  if (terms.rentDueDay < 1 || terms.rentDueDay > 28) {
    throw new ApiError('Rent due day must be between 1 and 28.', 422)
  }
  if (terms.monthlyRent <= 0) throw new ApiError('Monthly rent must be greater than zero.', 422)
}

/* -------------------------------------------------------------------------- */
/*                                Public mock API                             */
/* -------------------------------------------------------------------------- */

export const rentalMockApi = {
  applications: {
    submit: (input: RentalApplicationInput, tenantId: string) => {
      const tenant = findUser(tenantId)
      if (tenant.role !== 'tenant') throw new ApiError('Only tenant accounts can apply for a property.', 403)
      const property = findProperty(input.propertyId)
      if (property.status !== 'approved') throw new ApiError('This property is not accepting applications.', 400)
      if (property.landlord.id === tenantId) throw new ApiError('You cannot apply for your own property.', 400)

      const duplicate = getDatabase().applications.find(
        (application) =>
          application.propertyId === input.propertyId &&
          application.tenantId === tenantId &&
          (application.status === 'pending' || application.status === 'approved'),
      )
      if (duplicate) throw new ApiError('You already have an active application for this property.', 409)

      const now = nowIso()
      const application: RentalApplication = {
        id: createId('application'),
        propertyId: property.id,
        propertyTitle: property.title,
        propertyImage: property.featuredImage,
        tenantId,
        landlordId: property.landlord.id,
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        email: input.email.trim().toLowerCase(),
        currentAddress: input.currentAddress.trim(),
        occupation: input.occupation.trim(),
        familyMembers: input.familyMembers,
        moveInDate: input.moveInDate,
        message: input.message.trim(),
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      }

      getDatabase().applications.unshift(application)
      notify(
        property.landlord.id,
        'New rental application',
        `${application.fullName} applied for ${property.title}.`,
        'application_received',
        application.id,
        '/dashboard/applications',
      )
      audit(tenantId, 'tenant', 'application.submitted', 'rental_application', application.id, `Application submitted for ${property.title}.`)
      persistDatabase()
      return Promise.resolve(clone(application))
    },

    forTenant: (tenantId: string) => {
      const items = getDatabase()
        .applications.filter((application) => application.tenantId === tenantId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    forLandlord: (landlordId: string) => {
      const items = getDatabase()
        .applications.filter((application) => application.landlordId === landlordId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    get: (id: string, userId: string) => {
      const application = getDatabase().applications.find((item) => item.id === id)
      if (!application) throw new ApiError('Rental application not found.', 404)
      const user = findUser(userId)
      if (
        user.role !== 'admin' &&
        application.tenantId !== userId &&
        application.landlordId !== userId
      ) {
        throw new ApiError('You do not have access to this application.', 403)
      }
      return Promise.resolve(clone(application))
    },

    approve: (id: string, landlordId: string, message?: string) => {
      requireLandlord(landlordId)
      const application = getDatabase().applications.find((item) => item.id === id)
      if (!application) throw new ApiError('Rental application not found.', 404)
      if (application.landlordId !== landlordId) throw new ApiError('You do not own this application.', 403)
      if (application.status !== 'pending') throw new ApiError('Only pending applications can be approved.', 409)

      application.status = 'approved'
      application.rejectionReason = undefined
      if (message?.trim()) application.landlordMessage = message.trim()
      application.updatedAt = nowIso()
      notify(
        application.tenantId,
        'Rental application approved',
        `Your application for ${application.propertyTitle} was approved. Your landlord can now prepare the agreement.`,
        'application_status',
        application.id,
        '/tenant/rentals',
      )
      audit(landlordId, 'landlord', 'application.approved', 'rental_application', application.id, `Approved application for ${application.propertyTitle}.`)
      persistDatabase()
      return Promise.resolve(clone(application))
    },

    reject: (id: string, landlordId: string, reason: string) => {
      requireLandlord(landlordId)
      if (!reason.trim()) throw new ApiError('Provide a rejection reason.', 422)
      const application = getDatabase().applications.find((item) => item.id === id)
      if (!application) throw new ApiError('Rental application not found.', 404)
      if (application.landlordId !== landlordId) throw new ApiError('You do not own this application.', 403)
      if (application.status === 'cancelled') throw new ApiError('This application was cancelled.', 409)

      application.status = 'rejected'
      application.rejectionReason = reason.trim()
      application.updatedAt = nowIso()
      notify(
        application.tenantId,
        'Rental application update',
        `Your application for ${application.propertyTitle} was not approved.`,
        'application_status',
        application.id,
        '/tenant/rentals',
      )
      audit(landlordId, 'landlord', 'application.rejected', 'rental_application', application.id, `Rejected application for ${application.propertyTitle}.`)
      persistDatabase()
      return Promise.resolve(clone(application))
    },

    cancel: (id: string, tenantId: string) => {
      const application = getDatabase().applications.find((item) => item.id === id)
      if (!application) throw new ApiError('Rental application not found.', 404)
      if (application.tenantId !== tenantId) throw new ApiError('You do not own this application.', 403)
      if (application.status !== 'pending' && application.status !== 'approved') {
        throw new ApiError('This application can no longer be cancelled.', 409)
      }
      application.status = 'cancelled'
      application.updatedAt = nowIso()
      notify(
        application.landlordId,
        'Rental application cancelled',
        `${application.fullName} cancelled their application for ${application.propertyTitle}.`,
        'application_status',
        application.id,
        '/dashboard/applications',
      )
      audit(tenantId, 'tenant', 'application.cancelled', 'rental_application', application.id, 'Application cancelled by tenant.')
      persistDatabase()
      return Promise.resolve(clone(application))
    },

    message: (id: string, landlordId: string, message: string) => {
      requireLandlord(landlordId)
      if (!message.trim()) throw new ApiError('Write a message first.', 422)
      const application = getDatabase().applications.find((item) => item.id === id)
      if (!application) throw new ApiError('Rental application not found.', 404)
      if (application.landlordId !== landlordId) throw new ApiError('You do not own this application.', 403)
      application.landlordMessage = message.trim()
      application.updatedAt = nowIso()
      notify(
        application.tenantId,
        'Message from your landlord',
        message.trim(),
        'application_status',
        application.id,
        '/tenant/rentals',
      )
      persistDatabase()
      return Promise.resolve(clone(application))
    },
  },

  agreements: {
    forLandlord: (landlordId: string) => {
      ensureRentals()
      const items = getDatabase()
        .agreements.filter((agreement) => agreement.landlordId === landlordId)
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      return Promise.resolve(clone(items))
    },

    forTenant: (tenantId: string) => {
      ensureRentals()
      const items = getDatabase()
        .agreements.filter(
          (agreement) => agreement.tenantId === tenantId && agreement.status !== 'draft',
        )
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      return Promise.resolve(clone(items))
    },

    get: (id: string, userId: string) => {
      ensureRentals()
      const agreement = findAgreement(id)
      requireParticipant(agreement, userId)
      return Promise.resolve(clone(agreement))
    },

    create: (input: { applicationId?: string; propertyId: string; tenantId: string; terms: AgreementTerms }, landlordId: string) => {
      const landlord = requireLandlord(landlordId)
      const property = findProperty(input.propertyId)
      if (property.landlord.id !== landlordId) {
        throw new ApiError('You can only create agreements for your own properties.', 403)
      }
      const tenant = findUser(input.tenantId)
      if (tenant.role !== 'tenant') throw new ApiError('Select a tenant account.', 422)
      assertAgreementDates(input.terms)

      const existing = getDatabase().agreements.find(
        (agreement) =>
          agreement.propertyId === property.id &&
          ['draft', 'sent', 'reviewing', 'tenant_signed', 'signed', 'active'].includes(agreement.status),
      )
      if (existing) {
        throw new ApiError('This property already has an open rental agreement.', 409)
      }

      const application = input.applicationId
        ? getDatabase().applications.find((item) => item.id === input.applicationId)
        : undefined

      if (application) {
        if (application.landlordId !== landlordId) throw new ApiError('You do not own this application.', 403)
        if (application.tenantId !== tenant.id) throw new ApiError('The application tenant does not match.', 422)
      }

      const agreement = buildAgreement({
        property,
        landlord,
        tenant,
        terms: input.terms,
        applicationId: input.applicationId,
        tenantAddress: application?.currentAddress,
      })

      getDatabase().agreements.unshift(agreement)
      if (application && application.status === 'pending') {
        application.status = 'approved'
        application.updatedAt = nowIso()
      }
      audit(landlordId, 'landlord', 'agreement.created', 'rental_agreement', agreement.id, `Draft agreement created for ${property.title}.`)
      persistDatabase()
      return Promise.resolve(clone(agreement))
    },

    update: (id: string, input: { terms: AgreementTerms; tenantAddress?: string }, landlordId: string) => {
      requireLandlord(landlordId)
      const agreement = findAgreement(id)
      if (agreement.landlordId !== landlordId) throw new ApiError('You do not own this agreement.', 403)
      if (agreement.status !== 'draft') {
        throw new ApiError('Signed or sent agreements cannot be edited. Create an amendment instead.', 409)
      }
      assertAgreementDates(input.terms)

      const previous = currentVersion(agreement)
      previous.status = 'superseded'
      agreement.currentVersion += 1
      agreement.terms = clone(input.terms)
      if (input.tenantAddress?.trim()) agreement.tenant.address = input.tenantAddress.trim()
      const next = makeVersion(
        agreement.id,
        agreement.currentVersion,
        agreement.terms,
        agreement.landlord,
        agreement.tenant,
        agreement.property,
        landlordId,
      )
      agreement.versions.push(next)
      agreement.updatedAt = nowIso()
      audit(landlordId, 'landlord', 'agreement.versioned', 'rental_agreement', agreement.id, `Agreement updated to version ${agreement.currentVersion}.`, { version: agreement.currentVersion })
      persistDatabase()
      return Promise.resolve(clone(agreement))
    },

    send: (id: string, landlordId: string) => {
      requireLandlord(landlordId)
      const agreement = findAgreement(id)
      if (agreement.landlordId !== landlordId) throw new ApiError('You do not own this agreement.', 403)
      if (agreement.status !== 'draft') throw new ApiError('Only draft agreements can be sent.', 409)

      agreement.status = 'sent'
      agreement.sentAt = nowIso()
      agreement.updatedAt = agreement.sentAt
      currentVersion(agreement).status = 'sent'
      notify(
        agreement.tenantId,
        'New rental agreement to review',
        `${agreement.landlord.fullName} sent you a rental agreement for ${agreement.property.title}.`,
        'agreement_received',
        agreement.id,
        `/tenant/rentals/${agreement.id}`,
      )
      audit(landlordId, 'landlord', 'agreement.sent', 'rental_agreement', agreement.id, `Agreement sent to ${agreement.tenant.fullName}.`)
      persistDatabase()
      return Promise.resolve(clone(agreement))
    },

    review: (id: string, tenantId: string) => {
      const agreement = findAgreement(id)
      if (agreement.tenantId !== tenantId) throw new ApiError('You do not own this agreement.', 403)
      if (agreement.status !== 'sent') throw new ApiError('This agreement is not awaiting review.', 409)
      agreement.status = 'reviewing'
      agreement.updatedAt = nowIso()
      persistDatabase()
      return Promise.resolve(clone(agreement))
    },

    sign: (id: string, input: AgreementSignatureInput) => {
      const agreement = findAgreement(id)
      const user = findUser(input.signerId)
      const role =
        agreement.tenantId === input.signerId
          ? 'tenant'
          : agreement.landlordId === input.signerId
            ? 'landlord'
            : undefined
      if (!role) throw new ApiError('You are not a party to this agreement.', 403)
      if (!input.consent) throw new ApiError('Consent is required before signing.', 422)
      if (input.fullName.trim().toLowerCase() !== (role === 'tenant' ? agreement.tenant.fullName : agreement.landlord.fullName).trim().toLowerCase()) {
        throw new ApiError('The typed name must match the name on the agreement.', 422)
      }
      if (role === 'tenant' && !['sent', 'reviewing'].includes(agreement.status)) {
        throw new ApiError('This agreement is not awaiting your signature.', 409)
      }
      if (role === 'landlord' && !['sent', 'reviewing', 'tenant_signed'].includes(agreement.status)) {
        throw new ApiError('This agreement is not awaiting your signature.', 409)
      }
      if (hasSigned(agreement, role)) throw new ApiError('You have already signed this version.', 409)

      const version = currentVersion(agreement)
      const now = nowIso()
      const signature: AgreementSignature = {
        id: createId('signature'),
        agreementId: agreement.id,
        agreementVersionId: version.id,
        versionNumber: version.versionNumber,
        signerId: user.id,
        signerRole: role,
        signerName: input.fullName.trim(),
        signatureType: input.signatureType ?? 'typed',
        signatureReference:
          input.signatureReference ??
          `typed:${input.fullName.trim()}:${version.documentHash}`,
        consentAt: now,
        signedAt: now,
        signerIp: 'client-side mock (not a trusted source)',
        documentHash: version.documentHash,
        status: 'signed',
      }

      agreement.signatures.push(signature)
      agreement.updatedAt = now

      const bothSigned = hasSigned(agreement, 'landlord') && hasSigned(agreement, 'tenant')
      if (bothSigned) {
        agreement.status = 'active'
        agreement.activatedAt = now
        version.status = 'signed'
        syncInvoicesForAgreement(agreement, new Date(now))
        notify(
          agreement.tenantId,
          'Rental agreement activated',
          `The agreement for ${agreement.property.title} is now active. Your rent schedule has been created.`,
          'agreement_active',
          agreement.id,
          `/tenant/rentals/${agreement.id}`,
        )
        notify(
          agreement.landlordId,
          'Rental agreement activated',
          `The agreement for ${agreement.property.title} is now active.`,
          'agreement_active',
          agreement.id,
          `/dashboard/agreements/${agreement.id}`,
        )
        audit(input.signerId, role, 'agreement.activated', 'rental_agreement', agreement.id, 'Both parties signed; agreement activated.', { version: version.versionNumber })
      } else {
        if (role === 'tenant') agreement.status = 'tenant_signed'
        notify(
          role === 'tenant' ? agreement.landlordId : agreement.tenantId,
          role === 'tenant' ? 'Agreement signed by tenant' : 'Agreement signed by landlord',
          `${input.fullName.trim()} signed the agreement for ${agreement.property.title}.`,
          'agreement_signed',
          agreement.id,
          role === 'tenant'
            ? `/dashboard/agreements/${agreement.id}`
            : `/tenant/rentals/${agreement.id}`,
        )
        audit(input.signerId, role, 'agreement.signed', 'rental_agreement', agreement.id, `Signed agreement version ${version.versionNumber}.`, { version: version.versionNumber })
      }

      persistDatabase()
      return Promise.resolve(clone(agreement))
    },

    activate: (id: string, landlordId: string) => {
      requireLandlord(landlordId)
      const agreement = findAgreement(id)
      if (agreement.landlordId !== landlordId) throw new ApiError('You do not own this agreement.', 403)
      if (agreement.status === 'active') return Promise.resolve(clone(agreement))
      if (!hasSigned(agreement, 'landlord') || !hasSigned(agreement, 'tenant')) {
        throw new ApiError('Both parties must sign before activation.', 409)
      }
      agreement.status = 'active'
      agreement.activatedAt = nowIso()
      agreement.updatedAt = agreement.activatedAt
      currentVersion(agreement).status = 'signed'
      syncInvoicesForAgreement(agreement, new Date())
      notify(agreement.tenantId, 'Rental agreement activated', `Your rental for ${agreement.property.title} is now active.`, 'agreement_active', agreement.id, `/tenant/rentals/${agreement.id}`)
      audit(landlordId, 'landlord', 'agreement.activated', 'rental_agreement', agreement.id, 'Agreement activated.')
      persistDatabase()
      return Promise.resolve(clone(agreement))
    },

    reject: (id: string, tenantId: string, reason: string) => {
      if (!reason.trim()) throw new ApiError('Provide a reason for declining.', 422)
      const agreement = findAgreement(id)
      if (agreement.tenantId !== tenantId) throw new ApiError('You do not own this agreement.', 403)
      if (!['sent', 'reviewing'].includes(agreement.status)) {
        throw new ApiError('This agreement cannot be declined now.', 409)
      }
      agreement.status = 'rejected'
      agreement.rejectionReason = reason.trim()
      agreement.updatedAt = nowIso()
      notify(agreement.landlordId, 'Agreement declined by tenant', `${agreement.tenant.fullName} declined the agreement for ${agreement.property.title}.`, 'agreement_status' as AppNotification['notificationType'], agreement.id, `/dashboard/agreements/${agreement.id}`)
      audit(tenantId, 'tenant', 'agreement.rejected', 'rental_agreement', agreement.id, reason.trim())
      persistDatabase()
      return Promise.resolve(clone(agreement))
    },

    terminate: (id: string, landlordId: string, reason: string) => {
      requireLandlord(landlordId)
      if (!reason.trim()) throw new ApiError('Provide a termination reason.', 422)
      const agreement = findAgreement(id)
      if (agreement.landlordId !== landlordId) throw new ApiError('You do not own this agreement.', 403)
      if (agreement.status !== 'active') throw new ApiError('Only active agreements can be terminated.', 409)

      agreement.status = 'terminated'
      agreement.terminationReason = reason.trim()
      agreement.terminatedAt = nowIso()
      agreement.updatedAt = agreement.terminatedAt
      notify(
        agreement.tenantId,
        'Rental agreement terminated',
        `Your landlord ended the agreement for ${agreement.property.title}. Review the notice and contact them if you have questions.`,
        'system',
        agreement.id,
        `/tenant/rentals/${agreement.id}`,
      )
      audit(landlordId, 'landlord', 'agreement.terminated', 'rental_agreement', agreement.id, reason.trim())
      persistDatabase()
      return Promise.resolve(clone(agreement))
    },

    renew: (id: string, landlordId: string, terms?: AgreementTerms) => {
      requireLandlord(landlordId)
      const agreement = findAgreement(id)
      if (agreement.landlordId !== landlordId) throw new ApiError('You do not own this agreement.', 403)
      if (!['active', 'expired', 'terminated'].includes(agreement.status)) {
        throw new ApiError('Only active, expired or terminated agreements can be renewed.', 409)
      }

      const start = new Date(agreement.terms.endDate)
      start.setDate(start.getDate() + 1)
      const end = new Date(start)
      end.setFullYear(end.getFullYear() + 1)
      end.setDate(end.getDate() - 1)

      const nextTerms: AgreementTerms = terms
        ? clone(terms)
        : {
            ...agreement.terms,
            startDate: start.toISOString(),
            endDate: end.toISOString(),
          }

      const renewed = buildAgreement({
        property: findProperty(agreement.propertyId),
        landlord: findUser(landlordId),
        tenant: findUser(agreement.tenantId),
        terms: nextTerms,
        tenantAddress: agreement.tenant.address,
        landlordAddress: agreement.landlord.address,
        parentAgreementId: agreement.id,
      })

      getDatabase().agreements.unshift(renewed)
      audit(landlordId, 'landlord', 'agreement.renewed', 'rental_agreement', renewed.id, `Renewal draft created from ${agreement.id}.`)
      persistDatabase()
      return Promise.resolve(clone(renewed))
    },

    amend: (id: string, landlordId: string, terms: AgreementTerms, reason: string) => {
      requireLandlord(landlordId)
      const agreement = findAgreement(id)
      if (agreement.landlordId !== landlordId) throw new ApiError('You do not own this agreement.', 403)
      if (agreement.status !== 'active') throw new ApiError('Only active agreements can be amended.', 409)

      const amended = buildAgreement({
        property: findProperty(agreement.propertyId),
        landlord: findUser(landlordId),
        tenant: findUser(agreement.tenantId),
        terms,
        tenantAddress: agreement.tenant.address,
        landlordAddress: agreement.landlord.address,
        parentAgreementId: agreement.id,
      })

      getDatabase().agreements.unshift(amended)
      audit(landlordId, 'landlord', 'agreement.amended', 'rental_agreement', amended.id, reason.trim() || 'Amendment draft created.')
      persistDatabase()
      return Promise.resolve(clone(amended))
    },
  },

  invoices: {
    forAgreement: (agreementId: string, userId: string) => {
      ensureRentals()
      const agreement = findAgreement(agreementId)
      requireParticipant(agreement, userId)
      const items = getDatabase()
        .invoices.filter((invoice) => invoice.agreementId === agreementId)
        .sort(
          (a, b) =>
            b.billingYear - a.billingYear ||
            b.billingMonth - a.billingMonth,
        )
      return Promise.resolve(clone(items))
    },

    forTenant: (tenantId: string) => {
      ensureRentals()
      const items = getDatabase()
        .invoices.filter((invoice) => invoice.tenantId === tenantId)
        .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime())
      return Promise.resolve(clone(items))
    },

    forLandlord: (landlordId: string) => {
      ensureRentals()
      const items = getDatabase()
        .invoices.filter((invoice) => invoice.landlordId === landlordId)
        .sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime())
      return Promise.resolve(clone(items))
    },

    get: (id: string, userId: string) => {
      ensureRentals()
      const invoice = getDatabase().invoices.find((item) => item.id === id)
      if (!invoice) throw new ApiError('Rent invoice not found.', 404)
      const user = findUser(userId)
      if (
        user.role !== 'admin' &&
        invoice.tenantId !== userId &&
        invoice.landlordId !== userId
      ) {
        throw new ApiError('You do not have access to this invoice.', 403)
      }
      return Promise.resolve(clone(invoice))
    },

    remind: (id: string, landlordId: string) => {
      ensureRentals()
      const invoice = getDatabase().invoices.find((item) => item.id === id)
      if (!invoice) throw new ApiError('Rent invoice not found.', 404)
      if (invoice.landlordId !== landlordId) throw new ApiError('You do not own this invoice.', 403)
      if (invoice.status === 'paid') throw new ApiError('This invoice is already paid.', 409)

      notify(
        invoice.tenantId,
        'Rent payment reminder',
        `Your landlord sent a reminder for ${invoice.propertyTitle}. Outstanding: BDT ${invoiceOutstanding(invoice).toLocaleString('en-US')}.`,
        'rent_due',
        invoice.id,
        `/tenant/rentals/${invoice.agreementId}?tab=payments`,
      )
      audit(landlordId, 'landlord', 'invoice.reminded', 'rent_invoice', invoice.id, `Payment reminder sent for ${invoice.invoiceNumber}.`)
      persistDatabase()
      return Promise.resolve({ success: true })
    },
  },

  payments: {
    checkout: (input: PaymentCheckoutInput, tenantId: string): Promise<PaymentCheckoutResult> => {
      ensureRentals()
      if (!input.idempotencyKey.trim()) throw new ApiError('An idempotency key is required.', 422)
      const database = getDatabase()
      const invoice = database.invoices.find((item) => item.id === input.invoiceId)
      if (!invoice) throw new ApiError('Rent invoice not found.', 404)
      if (invoice.tenantId !== tenantId) throw new ApiError('You can only pay your own rent invoices.', 403)
      if (invoice.status === 'paid') throw new ApiError('This invoice is already fully paid.', 409)
      if (invoice.status === 'cancelled') throw new ApiError('This invoice has been cancelled.', 409)

      const agreement = findAgreement(invoice.agreementId)
      const outstanding = invoiceOutstanding(invoice)

      // Never trust an amount sent by the client. Recalculate and bound it here.
      const amount = input.amount === undefined ? outstanding : Number(input.amount)
      if (!Number.isFinite(amount) || amount <= 0) throw new ApiError('Enter a valid payment amount.', 422)
      if (amount > outstanding) throw new ApiError('The payment amount exceeds the outstanding balance.', 422)
      if (!agreement.terms.allowPartialPayments && amount !== outstanding) {
        throw new ApiError('Partial payments are not allowed for this agreement.', 422)
      }

      const existing = database.payments.find(
        (payment) => payment.idempotencyKey === input.idempotencyKey && payment.invoiceId === invoice.id,
      )
      if (existing) {
        if (existing.status === 'successful') {
          throw new ApiError('This payment has already been completed.', 409)
        }
        return Promise.resolve({
          payment: clone(existing),
          gatewayUrl: `/payments/sandbox/${existing.id}`,
          sandbox: true,
        })
      }

      const now = nowIso()
      const payment: RentPayment = {
        id: createId('payment'),
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        agreementId: invoice.agreementId,
        propertyId: invoice.propertyId,
        propertyTitle: invoice.propertyTitle,
        tenantId,
        landlordId: invoice.landlordId,
        amount,
        currency: 'BDT',
        method: input.method,
        gateway: 'sslcommerz',
        gatewayReference: `NIB-MOCK-${createId('ref')}`,
        status: 'pending',
        idempotencyKey: input.idempotencyKey.trim(),
        createdAt: now,
        updatedAt: now,
      }

      database.payments.unshift(payment)
      audit(tenantId, 'tenant', 'payment.initiated', 'rent_payment', payment.id, `Checkout created for ${invoice.invoiceNumber}.`, { amount })
      persistDatabase()

      return Promise.resolve({
        payment: clone(payment),
        gatewayUrl: `/payments/sandbox/${payment.id}`,
        sandbox: true,
      })
    },

    confirm: (paymentId: string, outcome: 'success' | 'failure' | 'cancel', actorId: string) => {
      ensureRentals()
      const database = getDatabase()
      const payment = database.payments.find((item) => item.id === paymentId)
      if (!payment) throw new ApiError('Payment not found.', 404)
      if (payment.status === 'successful') return Promise.resolve(clone(payment))
      if (!['pending', 'processing'].includes(payment.status)) {
        throw new ApiError('This payment can no longer be completed.', 409)
      }

      const now = nowIso()
      const invoice = database.invoices.find((item) => item.id === payment.invoiceId)
      if (!invoice) throw new ApiError('Invoice not found.', 404)

      if (outcome !== 'success') {
        payment.status = outcome === 'cancel' ? 'cancelled' : 'failed'
        payment.failureReason = outcome === 'cancel' ? 'Cancelled at the payment gateway.' : 'The gateway declined the transaction.'
        payment.updatedAt = now
        notify(
          payment.tenantId,
          outcome === 'cancel' ? 'Payment cancelled' : 'Payment failed',
          outcome === 'cancel'
            ? `Your payment for ${payment.propertyTitle} was cancelled before completion.`
            : `Your payment for ${payment.propertyTitle} could not be completed. Please try again.`,
          'payment_failed',
          payment.id,
          `/tenant/rentals/${payment.agreementId}?tab=payments`,
        )
        audit(actorId, 'system', `payment.${payment.status}`, 'rent_payment', payment.id, payment.failureReason ?? 'Payment not completed.')
        persistDatabase()
        return Promise.resolve(clone(payment))
      }

      payment.status = 'successful'
      payment.gatewayTransactionId = `MOCK-TXN-${payment.id.slice(-8).toUpperCase()}`
      payment.receiptNumber = `RCPT-${invoice.billingYear}${`${invoice.billingMonth}`.padStart(2, '0')}-${payment.id.slice(-4).toUpperCase()}`
      payment.paidAt = now
      payment.updatedAt = now
      payment.failureReason = undefined

      refreshInvoice(invoice, new Date(now))
      notify(
        payment.tenantId,
        'Payment successful',
        `Your payment of BDT ${payment.amount.toLocaleString('en-US')} for ${payment.propertyTitle} was confirmed.`,
        'payment_successful',
        payment.id,
        `/tenant/rentals/${payment.agreementId}?tab=payments`,
      )
      notify(
        payment.landlordId,
        'Rent payment received',
        `${findUser(payment.tenantId).firstName} paid BDT ${payment.amount.toLocaleString('en-US')} for ${payment.propertyTitle}.`,
        'payment_successful',
        payment.id,
        '/dashboard/payments',
      )
      audit(actorId, 'system', 'payment.successful', 'rent_payment', payment.id, `Verified mock gateway payment of ${payment.amount} BDT.`, {
        invoice: invoice.invoiceNumber,
      })
      persistDatabase()
      return Promise.resolve(clone(payment))
    },

    get: (id: string, userId: string) => {
      const payment = getDatabase().payments.find((item) => item.id === id)
      if (!payment) throw new ApiError('Payment not found.', 404)
      const user = findUser(userId)
      if (
        user.role !== 'admin' &&
        payment.tenantId !== userId &&
        payment.landlordId !== userId
      ) {
        throw new ApiError('You do not have access to this payment.', 403)
      }
      return Promise.resolve(clone(payment))
    },

    historyForTenant: (tenantId: string) => {
      const items = getDatabase()
        .payments.filter((payment) => payment.tenantId === tenantId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    historyForLandlord: (landlordId: string) => {
      const items = getDatabase()
        .payments.filter((payment) => payment.landlordId === landlordId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    all: () => {
      const items = getDatabase()
        .payments.slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    refund: (id: string, actorId: string) => {
      const database = getDatabase()
      const actor = findUser(actorId)
      if (actor.role !== 'admin') throw new ApiError('Only administrators can refund payments.', 403)
      const payment = database.payments.find((item) => item.id === id)
      if (!payment) throw new ApiError('Payment not found.', 404)
      if (payment.status !== 'successful') throw new ApiError('Only successful payments can be refunded.', 409)

      payment.status = 'refunded'
      payment.refundedAmount = payment.amount
      payment.updatedAt = nowIso()
      const invoice = database.invoices.find((item) => item.id === payment.invoiceId)
      if (invoice) refreshInvoice(invoice, new Date())
      notify(payment.tenantId, 'Payment refunded', `Your payment of BDT ${payment.amount.toLocaleString('en-US')} for ${payment.propertyTitle} was refunded.`, 'payment_successful', payment.id, `/tenant/rentals/${payment.agreementId}?tab=payments`)
      audit(actorId, 'admin', 'payment.refunded', 'rent_payment', payment.id, `Refunded payment ${payment.id}.`)
      persistDatabase()
      return Promise.resolve(clone(payment))
    },
  },

  notices: {
    create: (input: NoticeInput, landlordId: string) => {
      requireLandlord(landlordId)
      const agreement = findAgreement(input.agreementId)
      if (agreement.landlordId !== landlordId) throw new ApiError('You do not own this agreement.', 403)
      if (!input.title.trim() || !input.description.trim()) throw new ApiError('Add a title and description.', 422)
      if (!input.issueDate || !input.effectiveDate) throw new ApiError('Add issue and effective dates.', 422)

      const now = nowIso()
      const notice: RentalNotice = {
        id: createId('notice'),
        agreementId: agreement.id,
        propertyId: agreement.propertyId,
        propertyTitle: agreement.property.title,
        senderId: landlordId,
        receiverId: agreement.tenantId,
        tenantId: agreement.tenantId,
        landlordId,
        noticeType: input.noticeType,
        title: input.title.trim(),
        description: input.description.trim(),
        issueDate: input.issueDate,
        effectiveDate: input.effectiveDate,
        responseDeadline: input.responseDeadline,
        attachments: input.attachments ?? [],
        status: input.sendNow === false ? 'draft' : 'sent',
        createdAt: now,
      }

      getDatabase().notices.unshift(notice)
      if (notice.status === 'sent') {
        notify(
          agreement.tenantId,
          'New notice from your landlord',
          notice.title,
          'notice_received',
          notice.id,
          `/tenant/rentals/${agreement.id}?tab=notices`,
        )
      }
      audit(landlordId, 'landlord', 'notice.created', 'rental_notice', notice.id, `${notice.title} (${notice.noticeType}).`)
      persistDatabase()
      return Promise.resolve(clone(notice))
    },

    forLandlord: (landlordId: string) => {
      const items = getDatabase()
        .notices.filter((notice) => notice.landlordId === landlordId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    forTenant: (tenantId: string) => {
      const items = getDatabase()
        .notices.filter((notice) => notice.tenantId === tenantId && notice.status !== 'draft')
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    get: (id: string, userId: string) => {
      const notice = getDatabase().notices.find((item) => item.id === id)
      if (!notice) throw new ApiError('Notice not found.', 404)
      const user = findUser(userId)
      if (user.role !== 'admin' && notice.tenantId !== userId && notice.landlordId !== userId) {
        throw new ApiError('You do not have access to this notice.', 403)
      }
      return Promise.resolve(clone(notice))
    },

    markRead: (id: string, tenantId: string) => {
      const notice = getDatabase().notices.find((item) => item.id === id)
      if (!notice) throw new ApiError('Notice not found.', 404)
      if (notice.tenantId !== tenantId) throw new ApiError('You do not own this notice.', 403)
      if (notice.status === 'sent' || notice.status === 'delivered') {
        notice.status = 'read'
        notice.readAt = nowIso()
        persistDatabase()
      } else if (notice.status === 'read' && !notice.readAt) {
        notice.readAt = nowIso()
        persistDatabase()
      }
      return Promise.resolve(clone(notice))
    },

    acknowledge: (id: string, tenantId: string) => {
      const notice = getDatabase().notices.find((item) => item.id === id)
      if (!notice) throw new ApiError('Notice not found.', 404)
      if (notice.tenantId !== tenantId) throw new ApiError('You do not own this notice.', 403)
      if (['draft', 'expired'].includes(notice.status)) throw new ApiError('This notice cannot be acknowledged.', 409)
      notice.status = 'acknowledged'
      notice.acknowledgedAt = nowIso()
      notify(notice.landlordId, 'Notice acknowledged', `${notice.tenantId === tenantId ? 'Your tenant' : 'The tenant'} acknowledged “${notice.title}”.`, 'notice_received', notice.id, '/dashboard/notices')
      audit(tenantId, 'tenant', 'notice.acknowledged', 'rental_notice', notice.id, `Acknowledged ${notice.title}.`)
      persistDatabase()
      return Promise.resolve(clone(notice))
    },

    dispute: (id: string, tenantId: string, reason: string) => {
      if (!reason.trim()) throw new ApiError('Explain why you are disputing this notice.', 422)
      const notice = getDatabase().notices.find((item) => item.id === id)
      if (!notice) throw new ApiError('Notice not found.', 404)
      if (notice.tenantId !== tenantId) throw new ApiError('You do not own this notice.', 403)
      if (notice.status === 'expired') throw new ApiError('This notice has expired.', 409)
      notice.status = 'disputed'
      notice.disputedAt = nowIso()
      notice.disputeReason = reason.trim()
      notify(notice.landlordId, 'Notice disputed', `The tenant disputed “${notice.title}”.`, 'notice_received', notice.id, '/dashboard/notices')
      audit(tenantId, 'tenant', 'notice.disputed', 'rental_notice', notice.id, reason.trim())
      persistDatabase()
      return Promise.resolve(clone(notice))
    },
  },

  notifications: {
    forUser: (userId: string) => {
      const items = getDatabase()
        .notifications.filter((notification) => notification.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    unreadCount: (userId: string) => {
      const count = getDatabase().notifications.filter(
        (notification) => notification.userId === userId && !notification.isRead,
      ).length
      return Promise.resolve(count)
    },

    markRead: (id: string, userId: string) => {
      const notification = getDatabase().notifications.find((item) => item.id === id)
      if (!notification) throw new ApiError('Notification not found.', 404)
      if (notification.userId !== userId) throw new ApiError('You do not own this notification.', 403)
      notification.isRead = true
      persistDatabase()
      return Promise.resolve(clone(notification))
    },

    markAllRead: (userId: string) => {
      getDatabase()
        .notifications.filter((notification) => notification.userId === userId)
        .forEach((notification) => {
          notification.isRead = true
        })
      persistDatabase()
      return Promise.resolve({ success: true })
    },
  },

  tenant: {
    rentals: (tenantId: string): Promise<TenantRental[]> => {
      ensureRentals()
      const now = new Date()
      const items = getDatabase()
        .agreements.filter(
          (agreement) => agreement.tenantId === tenantId && agreement.status !== 'draft',
        )
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .map((agreement) => buildTenantRental(agreement, now))
      return Promise.resolve(clone(items))
    },
  },

  landlord: {
    rentStats: (landlordId: string): Promise<LandlordRentStats> => {
      ensureRentals()
      const database = getDatabase()
      const now = new Date()
      const agreements = database.agreements.filter(
        (agreement) => agreement.landlordId === landlordId && agreement.status === 'active',
      )
      const invoices = database.invoices.filter((invoice) => invoice.landlordId === landlordId)
      const collectedThisMonth = database.payments
        .filter(
          (payment) =>
            payment.landlordId === landlordId &&
            payment.status === 'successful' &&
            payment.paidAt &&
            new Date(payment.paidAt).getMonth() === now.getMonth() &&
            new Date(payment.paidAt).getFullYear() === now.getFullYear(),
        )
        .reduce((total, payment) => total + payment.amount, 0)

      return Promise.resolve({
        expectedMonthlyRent: agreements.reduce(
          (total, agreement) => total + agreement.terms.monthlyRent + agreement.terms.serviceCharge,
          0,
        ),
        collectedThisMonth,
        outstanding: invoices
          .filter((invoice) => invoice.status !== 'cancelled')
          .reduce((total, invoice) => total + invoiceOutstanding(invoice), 0),
        overdue: invoices
          .filter((invoice) => invoice.status === 'overdue')
          .reduce((total, invoice) => total + invoiceOutstanding(invoice), 0),
        activeRentals: agreements.length,
      })
    },

    activeRentals: (landlordId: string) => {
      ensureRentals()
      const database = getDatabase()
      const now = new Date()
      const items = database.agreements
        .filter((agreement) => agreement.landlordId === landlordId && agreement.status === 'active')
        .map((agreement) => buildTenantRental(agreement, now))
      return Promise.resolve(clone(items))
    },
  },

  reports: {
    monthly: (landlordId: string, month: number, year: number): Promise<MonthlyRentReport> => {
      ensureRentals()
      const database = getDatabase()
      const invoices = database.invoices.filter(
        (invoice) =>
          invoice.landlordId === landlordId &&
          invoice.billingMonth === month &&
          invoice.billingYear === year,
      )

      const rows = invoices.map((invoice) => {
        const agreement = database.agreements.find((item) => item.id === invoice.agreementId)
        return {
          agreementId: invoice.agreementId,
          propertyId: invoice.propertyId,
          propertyTitle: invoice.propertyTitle,
          tenantName: agreement?.tenant.fullName ?? 'Tenant',
          monthlyRent: invoice.rentAmount,
          dueDate: invoice.dueDate,
          paidAmount: invoice.paidAmount,
          outstanding: invoiceOutstanding(invoice),
          status: invoice.status,
        }
      })

      const tenants = new Map<string, MonthlyRentReport['tenants'][number]>()
      invoices.forEach((invoice) => {
        const agreement = database.agreements.find((item) => item.id === invoice.agreementId)
        const key = invoice.tenantId
        const existing = tenants.get(key) ?? {
          tenantId: key,
          tenantName: agreement?.tenant.fullName ?? 'Tenant',
          properties: 0,
          expected: 0,
          collected: 0,
          outstanding: 0,
        }
        existing.properties += 1
        existing.expected += invoice.totalAmount
        existing.collected += invoice.paidAmount
        existing.outstanding += invoiceOutstanding(invoice)
        tenants.set(key, existing)
      })

      const monthlySeries: MonthlyRentReport['monthlySeries'] = []
      for (let offset = 5; offset >= 0; offset -= 1) {
        const date = new Date(year, month - 1 - offset, 1)
        const seriesInvoices = database.invoices.filter(
          (invoice) =>
            invoice.landlordId === landlordId &&
            invoice.billingMonth === date.getMonth() + 1 &&
            invoice.billingYear === date.getFullYear(),
        )
        monthlySeries.push({
          month: date.getMonth() + 1,
          year: date.getFullYear(),
          expected: seriesInvoices.reduce((total, invoice) => total + invoice.totalAmount, 0),
          collected: seriesInvoices.reduce((total, invoice) => total + invoice.paidAmount, 0),
        })
      }

      return Promise.resolve({
        month,
        year,
        expected: rows.reduce((total, row) => total + row.monthlyRent, 0),
        collected: rows.reduce((total, row) => total + row.paidAmount, 0),
        outstanding: rows.reduce((total, row) => total + row.outstanding, 0),
        overdue: rows
          .filter((row) => row.status === 'overdue')
          .reduce((total, row) => total + row.outstanding, 0),
        rows,
        tenants: Array.from(tenants.values()),
        monthlySeries,
      })
    },

    audit: () => {
      const items = getDatabase()
        .auditLogs.slice()
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },
  },
}
