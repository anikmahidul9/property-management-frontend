import type { Inquiry, InquiryInput } from '@/types'
import { apiClient, mocksEnabled } from './client'
import { mockApi } from '@/lib/mock/provider'

export const inquiriesApi = {
  async submit(input: InquiryInput): Promise<Inquiry> {
    if (mocksEnabled()) return mockApi.inquiries.submit(input)
    return apiClient.post<Inquiry>('/inquiries', input)
  },

  async forLandlord(landlordId: string): Promise<Inquiry[]> {
    if (mocksEnabled()) return mockApi.inquiries.forLandlord(landlordId)
    return apiClient.get<Inquiry[]>('/landlord/inquiries')
  },

  async forTenant(tenantId: string, tenantEmail?: string): Promise<Inquiry[]> {
    if (mocksEnabled()) return mockApi.inquiries.forTenant(tenantId, tenantEmail)
    return apiClient.get<Inquiry[]>('/tenant/inquiries')
  },

  async updateStatus(id: string, status: Inquiry['status']): Promise<Inquiry> {
    if (mocksEnabled()) return mockApi.inquiries.updateStatus(id, status)
    return apiClient.patch<Inquiry>(`/landlord/inquiries/${id}`, { status })
  },

  async all(): Promise<Inquiry[]> {
    if (mocksEnabled()) return mockApi.inquiries.all()
    return apiClient.get<Inquiry[]>('/admin/inquiries')
  },
}
