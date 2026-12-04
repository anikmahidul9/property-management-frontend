import type { RentInvoice } from '@/types'
import { apiClient, mocksEnabled } from './client'
import { rentalMockApi } from '@/lib/mock/rental-provider'

export const invoicesApi = {
  async forAgreement(agreementId: string, userId: string): Promise<RentInvoice[]> {
    if (mocksEnabled()) return rentalMockApi.invoices.forAgreement(agreementId, userId)
    return apiClient.get<RentInvoice[]>(`/agreements/${agreementId}/invoices`)
  },

  async forTenant(tenantId: string): Promise<RentInvoice[]> {
    if (mocksEnabled()) return rentalMockApi.invoices.forTenant(tenantId)
    return apiClient.get<RentInvoice[]>('/tenant/invoices')
  },

  async forLandlord(landlordId: string): Promise<RentInvoice[]> {
    if (mocksEnabled()) return rentalMockApi.invoices.forLandlord(landlordId)
    return apiClient.get<RentInvoice[]>('/landlord/invoices')
  },

  async get(id: string, userId: string): Promise<RentInvoice> {
    if (mocksEnabled()) return rentalMockApi.invoices.get(id, userId)
    return apiClient.get<RentInvoice>(`/invoices/${id}`)
  },

  async remind(id: string, landlordId: string): Promise<{ success: boolean }> {
    if (mocksEnabled()) return rentalMockApi.invoices.remind(id, landlordId)
    return apiClient.post<{ success: boolean }>(`/landlord/invoices/${id}/remind`, {})
  },
}
