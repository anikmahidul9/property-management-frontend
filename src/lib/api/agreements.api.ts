import type {
  AgreementInput,
  AgreementSignatureInput,
  AgreementTerms,
  RentalAgreement,
} from '@/types'
import { apiClient, mocksEnabled } from './client'
import { rentalMockApi } from '@/lib/mock/rental-provider'

export const agreementsApi = {
  async forLandlord(landlordId: string): Promise<RentalAgreement[]> {
    if (mocksEnabled()) return rentalMockApi.agreements.forLandlord(landlordId)
    return apiClient.get<RentalAgreement[]>('/landlord/agreements')
  },

  async forTenant(tenantId: string): Promise<RentalAgreement[]> {
    if (mocksEnabled()) return rentalMockApi.agreements.forTenant(tenantId)
    return apiClient.get<RentalAgreement[]>('/tenant/agreements')
  },

  async get(id: string, userId: string): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.get(id, userId)
    return apiClient.get<RentalAgreement>(`/agreements/${id}`)
  },

  async create(input: AgreementInput, landlordId: string): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.create(input, landlordId)
    return apiClient.post<RentalAgreement>('/landlord/agreements', input)
  },

  async update(
    id: string,
    input: { terms: AgreementTerms; tenantAddress?: string },
    landlordId: string,
  ): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.update(id, input, landlordId)
    return apiClient.patch<RentalAgreement>(`/landlord/agreements/${id}`, input)
  },

  async send(id: string, landlordId: string): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.send(id, landlordId)
    return apiClient.post<RentalAgreement>(`/landlord/agreements/${id}/send`, {})
  },

  async review(id: string, tenantId: string): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.review(id, tenantId)
    return apiClient.post<RentalAgreement>(`/tenant/agreements/${id}/review`, {})
  },

  async sign(id: string, input: AgreementSignatureInput): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.sign(id, input)
    return apiClient.post<RentalAgreement>(`/agreements/${id}/signatures`, input)
  },

  async activate(id: string, landlordId: string): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.activate(id, landlordId)
    return apiClient.post<RentalAgreement>(`/landlord/agreements/${id}/activate`, {})
  },

  async reject(id: string, tenantId: string, reason: string): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.reject(id, tenantId, reason)
    return apiClient.patch<RentalAgreement>(`/tenant/agreements/${id}/reject`, { reason })
  },

  async terminate(id: string, landlordId: string, reason: string): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.terminate(id, landlordId, reason)
    return apiClient.post<RentalAgreement>(`/landlord/agreements/${id}/terminate`, { reason })
  },

  async renew(id: string, landlordId: string, terms?: AgreementTerms): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.renew(id, landlordId, terms)
    return apiClient.post<RentalAgreement>(`/landlord/agreements/${id}/renew`, { terms })
  },

  async amend(
    id: string,
    landlordId: string,
    terms: AgreementTerms,
    reason: string,
  ): Promise<RentalAgreement> {
    if (mocksEnabled()) return rentalMockApi.agreements.amend(id, landlordId, terms, reason)
    return apiClient.post<RentalAgreement>(`/landlord/agreements/${id}/amendments`, { terms, reason })
  },
}
