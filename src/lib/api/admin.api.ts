import type { AdminStats, Inquiry, PaginatedResult, Property, PropertyFilters, User } from '@/types'
import { apiClient, mocksEnabled } from './client'
import { mockApi } from '@/lib/mock/provider'

export const adminApi = {
  async stats(): Promise<AdminStats> {
    if (mocksEnabled()) return mockApi.admin.stats()
    return apiClient.get<AdminStats>('/admin/stats')
  },

  async properties(filters: PropertyFilters = {}): Promise<PaginatedResult<Property>> {
    if (mocksEnabled()) return mockApi.admin.properties(filters)
    return apiClient.get<PaginatedResult<Property>>('/admin/properties', {
      q: filters.q,
      status: filters.status === 'all' ? undefined : filters.status,
      page: filters.page,
      pageSize: filters.pageSize,
    })
  },

  async property(id: string): Promise<Property> {
    if (mocksEnabled()) return mockApi.properties.get(id)
    return apiClient.get<Property>(`/admin/properties/${id}`)
  },

  async approve(id: string): Promise<Property> {
    if (mocksEnabled()) return mockApi.admin.approve(id)
    return apiClient.patch<Property>(`/admin/properties/${id}/approve`)
  },

  async reject(id: string, reason: string): Promise<Property> {
    if (mocksEnabled()) return mockApi.admin.reject(id, reason)
    return apiClient.patch<Property>(`/admin/properties/${id}/reject`, { reason })
  },

  async unpublish(id: string): Promise<Property> {
    if (mocksEnabled()) return mockApi.admin.unpublish(id)
    return apiClient.patch<Property>(`/admin/properties/${id}/unpublish`)
  },

  async users(): Promise<User[]> {
    if (mocksEnabled()) return mockApi.admin.users()
    return apiClient.get<User[]>('/admin/users')
  },

  async setUserStatus(id: string, status: User['status']): Promise<User> {
    if (mocksEnabled()) return mockApi.admin.setUserStatus(id, status)
    return apiClient.patch<User>(`/admin/users/${id}/status`, { status })
  },

  async inquiries(): Promise<Inquiry[]> {
    if (mocksEnabled()) return mockApi.admin.inquiries()
    return apiClient.get<Inquiry[]>('/admin/inquiries')
  },
}
