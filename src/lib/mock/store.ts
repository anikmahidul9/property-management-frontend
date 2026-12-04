import type {
  AgreementSignature,
  AppNotification,
  AuditLogEntry,
  Inquiry,
  Property,
  RentalAgreement,
  RentalApplication,
  RentalDocument,
  RentalNotice,
  RentInvoice,
  RentPayment,
  User,
} from '@/types'
import { INQUIRIES, PROPERTIES, USERS } from './data'
import {
  APP_NOTIFICATIONS,
  AUDIT_LOGS,
  RENTAL_AGREEMENTS,
  RENTAL_APPLICATIONS,
  RENTAL_NOTICES,
  RENT_INVOICES,
  RENT_PAYMENTS,
} from './rental-data'

const STORAGE_KEY = 'nibash.mock.database.v2'

export interface MockDatabase {
  properties: Property[]
  users: User[]
  inquiries: Inquiry[]
  applications: RentalApplication[]
  agreements: RentalAgreement[]
  invoices: RentInvoice[]
  payments: RentPayment[]
  notices: RentalNotice[]
  notifications: AppNotification[]
  documents: RentalDocument[]
  auditLogs: AuditLogEntry[]
}

let database: MockDatabase | null = null
let hydrated = false

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function seed(): MockDatabase {
  return clone({
    properties: PROPERTIES,
    users: USERS,
    inquiries: INQUIRIES,
    applications: RENTAL_APPLICATIONS,
    agreements: RENTAL_AGREEMENTS,
    invoices: RENT_INVOICES,
    payments: RENT_PAYMENTS,
    notices: RENTAL_NOTICES,
    notifications: APP_NOTIFICATIONS,
    documents: [] as RentalDocument[],
    auditLogs: AUDIT_LOGS,
  })
}

function loadFromStorage(): MockDatabase | null {
  if (typeof window === 'undefined') return null

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<MockDatabase>
    if (!Array.isArray(parsed.properties) || !Array.isArray(parsed.users)) return null

    // Older demo databases predate the rental module. Keep existing data and
    // attach the missing collections so the new screens have something to show.
    const fallback = seed()
    return {
      properties: parsed.properties,
      users: parsed.users,
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : fallback.inquiries,
      applications: Array.isArray(parsed.applications) ? parsed.applications : fallback.applications,
      agreements: Array.isArray(parsed.agreements) ? parsed.agreements : fallback.agreements,
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : fallback.invoices,
      payments: Array.isArray(parsed.payments) ? parsed.payments : fallback.payments,
      notices: Array.isArray(parsed.notices) ? parsed.notices : fallback.notices,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : fallback.notifications,
      documents: Array.isArray(parsed.documents) ? parsed.documents : fallback.documents,
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : fallback.auditLogs,
    }
  } catch {
    return null
  }
}

export function getDatabase() {
  if (database) return database

  if (typeof window !== 'undefined' && !hydrated) {
    hydrated = true
    database = loadFromStorage() ?? seed()
  } else {
    database = seed()
  }

  return database
}

export function persistDatabase() {
  if (typeof window === 'undefined' || !database) return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(database))
  } catch {
    // Storage can be unavailable or full. The in-memory database still works.
  }
}

/**
 * Ensure derived/legacy records are present. Called by the mock provider before
 * reads so older localStorage databases keep working after schema additions.
 */
export function ensureSignatures(agreement: RentalAgreement) {
  agreement.signatures = agreement.signatures ?? ([] as AgreementSignature[])
  agreement.versions = agreement.versions ?? []
  return agreement
}

export function createId(prefix: string) {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}-${crypto.randomUUID()}`
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function nowIso() {
  return new Date().toISOString()
}
