import type { RentalApplication, RentalApplicationInput } from '@/types'
import { apiClient, mocksEnabled } from './client'
import { rentalMockApi } from '@/lib/mock/rental-provider'

export const applicationsApi = {
  async submit(input: RentalApplicationInput, tenantId: string): Promise<RentalApplication> {
    if (mocksEnabled()) return rentalMockApi.applications.submit(input, tenantId)
    return apiClient.post<RentalApplication>('/tenant/applications', input)
  },

  async forTenant(tenantId: string): Promise<RentalApplication[]> {
    if (mocksEnabled()) return rentalMockApi.applications.forTenant(tenantId)
    return apiClient.get<RentalApplication[]>('/tenant/applications')
  },

  async forLandlord(landlordId: string): Promise<RentalApplication[]> {
    if (mocksEnabled()) return rentalMockApi.applications.forLandlord(landlordId)
    return apiClient.get<RentalApplication[]>('/landlord/applications')
  },

  async get(id: string, userId: string): Promise<RentalApplication> {
    if (mocksEnabled()) return rentalMockApi.applications.get(id, userId)
    return apiClient.get<RentalApplication>(`/applications/${id}`)
  },

  async approve(id: string, landlordId: string, message?: string): Promise<RentalApplication> {
    if (mocksEnabled()) return rentalMockApi.applications.approve(id, landlordId, message)
    return apiClient.patch<RentalApplication>(`/landlord/applications/${id}/approve`, { message })
  },

  async reject(id: string, landlordId: string, reason: string): Promise<RentalApplication> {
    if (mocksEnabled()) return rentalMockApi.applications.reject(id, landlordId, reason)
    return apiClient.patch<RentalApplication>(`/landlord/applications/${id}/reject`, { reason })
  },

  async cancel(id: string, tenantId: string): Promise<RentalApplication> {
    if (mocksEnabled()) return rentalMockApi.applications.cancel(id, tenantId)
    return apiClient.patch<RentalApplication>(`/tenant/applications/${id}/cancel`, {})
  },

  async message(id: string, landlordId: string, message: string): Promise<RentalApplication> {
    if (mocksEnabled()) return rentalMockApi.applications.message(id, landlordId, message)
    return apiClient.post<RentalApplication>(`/landlord/applications/${id}/messages`, { message })
  },
}
