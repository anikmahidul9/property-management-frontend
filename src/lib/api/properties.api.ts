import type {
  LandlordStats,
  PaginatedResult,
  Property,
  PropertyFilters,
  PropertyInput,
  PropertyTypeSummary,
} from '@/types'
import { apiClient, mocksEnabled } from './client'
import { mockApi } from '@/lib/mock/provider'

function toQuery(filters: PropertyFilters): Record<string, string | number | boolean | undefined> {
  return {
    q: filters.q,
    location: filters.location,
    propertyType: filters.propertyType === 'All' ? undefined : filters.propertyType,
    minRent: filters.minRent,
    maxRent: filters.maxRent,
    bedrooms: filters.bedrooms,
    bathrooms: filters.bathrooms,
    availability: filters.availability === 'all' ? undefined : filters.availability,
    status: filters.status === 'all' ? undefined : filters.status,
    sort: filters.sort,
    page: filters.page,
    pageSize: filters.pageSize,
    featured: filters.featured,
    landlordId: filters.landlordId,
  }
}

export const propertiesApi = {
  async list(filters: PropertyFilters = {}): Promise<PaginatedResult<Property>> {
    if (mocksEnabled()) return mockApi.properties.list(filters)
    return apiClient.get<PaginatedResult<Property>>('/properties', toQuery(filters))
  },

  async get(id: string): Promise<Property> {
    if (mocksEnabled()) return mockApi.properties.get(id)
    return apiClient.get<Property>(`/properties/${id}`)
  },

  async featured(limit = 6): Promise<Property[]> {
    if (mocksEnabled()) return mockApi.properties.featured(limit)
    return apiClient.get<Property[]>('/properties/featured', { limit })
  },

  async typeSummary(): Promise<PropertyTypeSummary[]> {
    if (mocksEnabled()) return mockApi.properties.typeSummary()
    return apiClient.get<PropertyTypeSummary[]>('/properties/types')
  },

  async create(input: PropertyInput, landlordId?: string): Promise<Property> {
    if (mocksEnabled()) {
      if (!landlordId) throw new Error('A landlord id is required in mock mode.')
      return mockApi.properties.create(input, landlordId)
    }
    return apiClient.post<Property>('/properties', input)
  },

  async update(id: string, input: PropertyInput, landlordId?: string): Promise<Property> {
    if (mocksEnabled()) return mockApi.properties.update(id, input, landlordId)
    return apiClient.put<Property>(`/properties/${id}`, input)
  },

  async remove(id: string, landlordId?: string): Promise<{ success: boolean }> {
    if (mocksEnabled()) return mockApi.properties.remove(id, landlordId)
    return apiClient.delete<{ success: boolean }>(`/properties/${id}`)
  },

  async landlordList(landlordId: string, filters: PropertyFilters = {}): Promise<PaginatedResult<Property>> {
    if (mocksEnabled()) return mockApi.properties.list({ ...filters, landlordId, pageSize: 100 })
    return apiClient.get<PaginatedResult<Property>>('/landlord/properties', toQuery(filters))
  },

  async landlordStats(landlordId: string): Promise<LandlordStats> {
    if (mocksEnabled()) return mockApi.properties.stats(landlordId)
    return apiClient.get<LandlordStats>('/landlord/stats')
  },
}
