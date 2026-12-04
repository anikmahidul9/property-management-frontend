import type {
  PaymentCheckoutInput,
  PaymentCheckoutResult,
  RentPayment,
} from '@/types'
import { apiClient, mocksEnabled } from './client'
import { rentalMockApi } from '@/lib/mock/rental-provider'

export const paymentsApi = {
  async checkout(input: PaymentCheckoutInput, tenantId: string): Promise<PaymentCheckoutResult> {
    if (mocksEnabled()) return rentalMockApi.payments.checkout(input, tenantId)
    return apiClient.post<PaymentCheckoutResult>('/tenant/payments/checkout', input)
  },

  /**
   * Mock-only gateway callback. A real backend must verify the provider IPN /
   * signature, validate the amount server-side and never trust a browser redirect.
   */
  async confirm(
    paymentId: string,
    outcome: 'success' | 'failure' | 'cancel',
    actorId: string,
  ): Promise<RentPayment> {
    if (mocksEnabled()) return rentalMockApi.payments.confirm(paymentId, outcome, actorId)
    throw new Error('Payment confirmation must be handled by the gateway webhook.')
  },

  async get(id: string, userId: string): Promise<RentPayment> {
    if (mocksEnabled()) return rentalMockApi.payments.get(id, userId)
    return apiClient.get<RentPayment>(`/payments/${id}`)
  },

  async historyForTenant(tenantId: string): Promise<RentPayment[]> {
    if (mocksEnabled()) return rentalMockApi.payments.historyForTenant(tenantId)
    return apiClient.get<RentPayment[]>('/tenant/payments')
  },

  async historyForLandlord(landlordId: string): Promise<RentPayment[]> {
    if (mocksEnabled()) return rentalMockApi.payments.historyForLandlord(landlordId)
    return apiClient.get<RentPayment[]>('/landlord/payments')
  },

  async all(): Promise<RentPayment[]> {
    if (mocksEnabled()) return rentalMockApi.payments.all()
    return apiClient.get<RentPayment[]>('/admin/payments')
  },

  async refund(id: string, actorId: string): Promise<RentPayment> {
    if (mocksEnabled()) return rentalMockApi.payments.refund(id, actorId)
    return apiClient.post<RentPayment>(`/admin/payments/${id}/refund`, {})
  },
}
