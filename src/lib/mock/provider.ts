import type {
  AdminStats,
  Inquiry,
  InquiryInput,
  LandlordProfile,
  LandlordStats,
  LoginInput,
  PaginatedResult,
  Property,
  PropertyFilters,
  PropertyInput,
  PropertyTypeSummary,
  RegisterInput,
  UpdateProfileInput,
  User,
} from '@/types'
import { PROPERTY_TYPES } from '@/types'
import { ApiError } from '@/lib/api/errors'
import { LANDLORDS } from './data'
import { createId, getDatabase, nowIso, persistDatabase } from './store'

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function requireUser(userId: string): User {
  const user = getDatabase().users.find((item) => item.id === userId)
  if (!user) throw new ApiError('Account not found.', 404)
  return user
}

function landlordFor(user: User): LandlordProfile {
  const existing = LANDLORDS[user.id]
  if (existing) return existing

  const profile: LandlordProfile = {
    id: user.id,
    name: `${user.firstName} ${user.lastName}`,
    email: user.email,
    phone: user.phone,
    whatsapp: user.phone,
    verified: user.verified,
    memberSince: user.createdAt.slice(0, 10),
    contactVisibility: { phone: true, email: true, whatsapp: true },
  }

  LANDLORDS[user.id] = profile
  return profile
}

function paginate<T>(items: T[], page = 1, pageSize = 6): PaginatedResult<T> {
  const safePage = Math.max(1, Number(page) || 1)
  const safePageSize = Math.max(1, Number(pageSize) || 6)
  const total = items.length
  const totalPages = Math.max(1, Math.ceil(total / safePageSize))
  const start = (safePage - 1) * safePageSize

  return {
    items: items.slice(start, start + safePageSize),
    page: safePage,
    pageSize: safePageSize,
    total,
    totalPages,
  }
}

function matchesLocation(property: Property, location?: string) {
  if (!location) return true
  const needle = location.trim().toLowerCase()
  if (!needle) return true

  return [
    property.location.area,
    property.location.city,
    property.location.district,
    property.location.division,
    property.location.fullAddress,
  ].some((value) => value.toLowerCase().includes(needle))
}

function listProperties(filters: PropertyFilters = {}) {
  const { properties } = getDatabase()
  let items = clone(properties)

  if (filters.status && filters.status !== 'all') {
    items = items.filter((property) => property.status === filters.status)
  }

  if (filters.landlordId) {
    items = items.filter((property) => property.landlord.id === filters.landlordId)
  }

  if (filters.featured) {
    items = items.filter((property) => property.isFeatured)
  }

  if (filters.propertyType && filters.propertyType !== 'All') {
    items = items.filter((property) => property.propertyType === filters.propertyType)
  }

  if (filters.availability && filters.availability !== 'all') {
    items = items.filter((property) => property.availability === filters.availability)
  }

  if (filters.location) {
    items = items.filter((property) => matchesLocation(property, filters.location))
  }

  if (filters.q) {
    const needle = filters.q.trim().toLowerCase()
    items = items.filter((property) =>
      [property.title, property.description, property.location.area, property.location.fullAddress].some(
        (value) => value.toLowerCase().includes(needle),
      ),
    )
  }

  if (typeof filters.minRent === 'number' && !Number.isNaN(filters.minRent)) {
    items = items.filter((property) => property.rent >= filters.minRent!)
  }

  if (typeof filters.maxRent === 'number' && !Number.isNaN(filters.maxRent)) {
    items = items.filter((property) => property.rent <= filters.maxRent!)
  }

  if (typeof filters.bedrooms === 'number' && filters.bedrooms > 0) {
    items = items.filter((property) => property.bedrooms >= filters.bedrooms!)
  }

  if (typeof filters.bathrooms === 'number' && filters.bathrooms > 0) {
    items = items.filter((property) => property.bathrooms >= filters.bathrooms!)
  }

  switch (filters.sort) {
    case 'price-asc':
      items.sort((a, b) => a.rent - b.rent)
      break
    case 'price-desc':
      items.sort((a, b) => b.rent - a.rent)
      break
    default:
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  }

  return paginate(items, filters.page ?? 1, filters.pageSize ?? 6)
}

function recomputeAdminStats(): AdminStats {
  const { properties, users, inquiries } = getDatabase()

  return {
    totalProperties: properties.length,
    pendingProperties: properties.filter((property) => property.status === 'pending').length,
    approvedProperties: properties.filter((property) => property.status === 'approved').length,
    rejectedProperties: properties.filter((property) => property.status === 'rejected').length,
    totalUsers: users.length,
    tenantCount: users.filter((user) => user.role === 'tenant').length,
    landlordCount: users.filter((user) => user.role === 'landlord').length,
    suspendedUsers: users.filter((user) => user.status === 'suspended').length,
    totalInquiries: inquiries.length,
    newInquiries: inquiries.filter((inquiry) => inquiry.status === 'new').length,
    totalMonthlyRent: properties
      .filter((property) => property.status === 'approved')
      .reduce((total, property) => total + property.rent, 0),
  }
}

export const mockApi = {
  properties: {
    list: (filters: PropertyFilters = {}) => Promise.resolve(listProperties(filters)),

    get: (id: string) => {
      const property = getDatabase().properties.find((item) => item.id === id)
      if (!property) throw new ApiError('Property not found.', 404)
      return Promise.resolve(clone(property))
    },

    featured: (limit = 6) => {
      const items = getDatabase()
        .properties.filter((property) => property.status === 'approved' && property.isFeatured)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, limit)
      return Promise.resolve(clone(items))
    },

    typeSummary: () => {
      const approved = getDatabase().properties.filter((property) => property.status === 'approved')
      const summary: PropertyTypeSummary[] = PROPERTY_TYPES.map((type) => ({
        type,
        count: approved.filter((property) => property.propertyType === type).length,
      }))
      return Promise.resolve(summary)
    },

    create: (input: PropertyInput, landlordId: string) => {
      const user = requireUser(landlordId)
      if (user.role !== 'landlord' && user.role !== 'admin') {
        throw new ApiError('Only landlord accounts can publish properties.', 403)
      }

      const now = nowIso()
      const property: Property = {
        ...clone(input),
        id: createId('property'),
        landlord: clone(landlordFor(user)),
        views: 0,
        createdAt: now,
        updatedAt: now,
      }

      if (!property.images.length && property.status !== 'draft') {
        throw new ApiError('Add at least one property image.', 422)
      }
      if (!property.featuredImage) property.featuredImage = property.images[0] ?? ''

      getDatabase().properties.unshift(property)
      persistDatabase()
      return Promise.resolve(clone(property))
    },

    update: (id: string, input: PropertyInput, landlordId?: string) => {
      const database = getDatabase()
      const index = database.properties.findIndex((item) => item.id === id)
      if (index === -1) throw new ApiError('Property not found.', 404)

      const existing = database.properties[index]
      if (landlordId && existing.landlord.id !== landlordId) {
        throw new ApiError('You do not have permission to update this property.', 403)
      }

      const updated: Property = {
        ...existing,
        ...clone(input),
        id: existing.id,
        landlord: existing.landlord,
        views: existing.views,
        createdAt: existing.createdAt,
        updatedAt: nowIso(),
        rejectionReason: input.status === 'rejected' ? existing.rejectionReason : undefined,
      }

      database.properties[index] = updated
      persistDatabase()
      return Promise.resolve(clone(updated))
    },

    remove: (id: string, landlordId?: string) => {
      const database = getDatabase()
      const property = database.properties.find((item) => item.id === id)
      if (!property) throw new ApiError('Property not found.', 404)
      if (landlordId && property.landlord.id !== landlordId) {
        throw new ApiError('You do not have permission to delete this property.', 403)
      }

      database.properties = database.properties.filter((item) => item.id !== id)
      database.inquiries = database.inquiries.filter((inquiry) => inquiry.propertyId !== id)
      persistDatabase()
      return Promise.resolve({ success: true })
    },

    stats: (landlordId: string) => {
      const { properties, inquiries } = getDatabase()
      const owned = properties.filter((property) => property.landlord.id === landlordId)
      const landlordInquiries = inquiries.filter((inquiry) => inquiry.landlordId === landlordId)

      const stats: LandlordStats = {
        totalProperties: owned.length,
        publishedProperties: owned.filter((property) => property.status === 'approved').length,
        pendingProperties: owned.filter((property) => property.status === 'pending').length,
        rejectedProperties: owned.filter((property) => property.status === 'rejected').length,
        draftProperties: owned.filter((property) => property.status === 'draft').length,
        totalInquiries: landlordInquiries.length,
        newInquiries: landlordInquiries.filter((inquiry) => inquiry.status === 'new').length,
        totalViews: owned.reduce((total, property) => total + property.views, 0),
      }

      return Promise.resolve(stats)
    },
  },

  auth: {
    login: (input: LoginInput) => {
      const user = getDatabase().users.find(
        (item) => item.email.toLowerCase() === input.email.trim().toLowerCase(),
      )
      if (!user) throw new ApiError('No account was found with that email address.', 404)
      if (input.password.length < 6) {
        throw new ApiError('The password must be at least 6 characters.', 422)
      }
      if (user.status === 'suspended') {
        throw new ApiError('This account is suspended. Please contact support.', 403)
      }
      return Promise.resolve(clone(user))
    },

    register: (input: RegisterInput) => {
      const database = getDatabase()
      if (database.users.some((user) => user.email.toLowerCase() === input.email.trim().toLowerCase())) {
        throw new ApiError('An account with this email already exists.', 409)
      }

      const user: User = {
        id: createId('user'),
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        role: input.role,
        status: 'active',
        verified: false,
        createdAt: nowIso(),
      }

      database.users.unshift(user)
      if (input.role === 'landlord') landlordFor(user)
      persistDatabase()
      return Promise.resolve(clone(user))
    },

    updateProfile: (userId: string, input: UpdateProfileInput) => {
      const database = getDatabase()
      const user = requireUser(userId)

      if (
        database.users.some(
          (item) => item.id !== userId && item.email.toLowerCase() === input.email.trim().toLowerCase(),
        )
      ) {
        throw new ApiError('Another account is already using this email address.', 409)
      }

      user.firstName = input.firstName.trim()
      user.lastName = input.lastName.trim()
      user.email = input.email.trim().toLowerCase()
      user.phone = input.phone.trim()

      const profile = LANDLORDS[userId]
      if (profile) {
        profile.name = `${user.firstName} ${user.lastName}`
        profile.email = user.email
        profile.phone = user.phone
        database.properties.forEach((property) => {
          if (property.landlord.id === userId) {
            property.landlord.name = profile.name
            property.landlord.email = profile.email
            property.landlord.phone = profile.phone
          }
        })
      }

      persistDatabase()
      return Promise.resolve(clone(user))
    },
  },

  inquiries: {
    submit: (input: InquiryInput) => {
      if (!input.name.trim() || !input.email.trim() || !input.message.trim()) {
        throw new ApiError('Please complete the required fields.', 422)
      }

      const database = getDatabase()
      const property = input.propertyId
        ? database.properties.find((item) => item.id === input.propertyId)
        : undefined

      if (input.propertyId && !property) throw new ApiError('Property not found.', 404)
      if (property && property.status !== 'approved') {
        throw new ApiError('This property is no longer accepting inquiries.', 400)
      }

      const inquiry: Inquiry = {
        id: createId('inquiry'),
        propertyId: property?.id,
        propertyTitle: property?.title ?? input.subject ?? 'General inquiry',
        landlordId: property?.landlord.id,
        tenantId: input.tenantId,
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone.trim(),
        message: input.message.trim(),
        subject: input.subject?.trim(),
        source: property ? 'property' : 'contact',
        status: 'new',
        createdAt: nowIso(),
      }

      database.inquiries.unshift(inquiry)
      persistDatabase()
      return Promise.resolve(clone(inquiry))
    },

    forLandlord: (landlordId: string) => {
      const items = getDatabase()
        .inquiries.filter((inquiry) => inquiry.landlordId === landlordId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    forTenant: (tenantId: string, tenantEmail?: string) => {
      const email = tenantEmail?.trim().toLowerCase()
      const items = getDatabase()
        .inquiries.filter(
          (inquiry) =>
            inquiry.tenantId === tenantId ||
            (email ? inquiry.email.toLowerCase() === email : false),
        )
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      return Promise.resolve(clone(items))
    },

    updateStatus: (id: string, status: Inquiry['status']) => {
      const database = getDatabase()
      const inquiry = database.inquiries.find((item) => item.id === id)
      if (!inquiry) throw new ApiError('Inquiry not found.', 404)
      inquiry.status = status
      persistDatabase()
      return Promise.resolve(clone(inquiry))
    },

    all: () => {
      const items = getDatabase().inquiries.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      return Promise.resolve(clone(items))
    },
  },

  admin: {
    stats: () => Promise.resolve(recomputeAdminStats()),

    properties: (filters: PropertyFilters = {}) =>
      Promise.resolve(listProperties({ ...filters, status: filters.status ?? 'all' })),

    approve: (id: string) => {
      const database = getDatabase()
      const property = database.properties.find((item) => item.id === id)
      if (!property) throw new ApiError('Property not found.', 404)
      property.status = 'approved'
      property.rejectionReason = undefined
      property.updatedAt = nowIso()
      persistDatabase()
      return Promise.resolve(clone(property))
    },

    reject: (id: string, reason: string) => {
      if (!reason.trim()) throw new ApiError('A rejection reason is required.', 422)
      const database = getDatabase()
      const property = database.properties.find((item) => item.id === id)
      if (!property) throw new ApiError('Property not found.', 404)
      property.status = 'rejected'
      property.rejectionReason = reason.trim()
      property.updatedAt = nowIso()
      persistDatabase()
      return Promise.resolve(clone(property))
    },

    unpublish: (id: string) => {
      const database = getDatabase()
      const property = database.properties.find((item) => item.id === id)
      if (!property) throw new ApiError('Property not found.', 404)
      property.status = 'unpublished'
      property.updatedAt = nowIso()
      persistDatabase()
      return Promise.resolve(clone(property))
    },

    users: () => {
      const items = getDatabase().users.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      return Promise.resolve(clone(items))
    },

    setUserStatus: (id: string, status: User['status']) => {
      const database = getDatabase()
      const user = database.users.find((item) => item.id === id)
      if (!user) throw new ApiError('User not found.', 404)
      if (user.role === 'admin') throw new ApiError('Administrator accounts cannot be suspended.', 403)
      user.status = status
      persistDatabase()
      return Promise.resolve(clone(user))
    },

    inquiries: () => {
      const items = getDatabase().inquiries.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      )
      return Promise.resolve(clone(items))
    },
  },
}
