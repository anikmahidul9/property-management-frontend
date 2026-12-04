import type { NoticeInput, RentalNotice } from '@/types'
import { apiClient, mocksEnabled } from './client'
import { rentalMockApi } from '@/lib/mock/rental-provider'

export const noticesApi = {
  async create(input: NoticeInput, landlordId: string): Promise<RentalNotice> {
    if (mocksEnabled()) return rentalMockApi.notices.create(input, landlordId)
    return apiClient.post<RentalNotice>('/landlord/notices', input)
  },

  async forLandlord(landlordId: string): Promise<RentalNotice[]> {
    if (mocksEnabled()) return rentalMockApi.notices.forLandlord(landlordId)
    return apiClient.get<RentalNotice[]>('/landlord/notices')
  },

  async forTenant(tenantId: string): Promise<RentalNotice[]> {
    if (mocksEnabled()) return rentalMockApi.notices.forTenant(tenantId)
    return apiClient.get<RentalNotice[]>('/tenant/notices')
  },

  async get(id: string, userId: string): Promise<RentalNotice> {
    if (mocksEnabled()) return rentalMockApi.notices.get(id, userId)
    return apiClient.get<RentalNotice>(`/notices/${id}`)
  },

  async markRead(id: string, tenantId: string): Promise<RentalNotice> {
    if (mocksEnabled()) return rentalMockApi.notices.markRead(id, tenantId)
    return apiClient.patch<RentalNotice>(`/tenant/notices/${id}/read`, {})
  },

  async acknowledge(id: string, tenantId: string): Promise<RentalNotice> {
    if (mocksEnabled()) return rentalMockApi.notices.acknowledge(id, tenantId)
    return apiClient.patch<RentalNotice>(`/tenant/notices/${id}/acknowledge`, {})
  },

  async dispute(id: string, tenantId: string, reason: string): Promise<RentalNotice> {
    if (mocksEnabled()) return rentalMockApi.notices.dispute(id, tenantId, reason)
    return apiClient.patch<RentalNotice>(`/tenant/notices/${id}/dispute`, { reason })
  },
}
