import type {
  AuditLogEntry,
  LandlordRentStats,
  MonthlyRentReport,
  TenantRental,
} from '@/types'
import { apiClient, mocksEnabled } from './client'
import { rentalMockApi } from '@/lib/mock/rental-provider'

export const rentalsApi = {
  async forTenant(tenantId: string): Promise<TenantRental[]> {
    if (mocksEnabled()) return rentalMockApi.tenant.rentals(tenantId)
    return apiClient.get<TenantRental[]>('/tenant/rentals')
  },

  async statsForLandlord(landlordId: string): Promise<LandlordRentStats> {
    if (mocksEnabled()) return rentalMockApi.landlord.rentStats(landlordId)
    return apiClient.get<LandlordRentStats>('/landlord/rent-stats')
  },

  async activeForLandlord(landlordId: string): Promise<TenantRental[]> {
    if (mocksEnabled()) return rentalMockApi.landlord.activeRentals(landlordId)
    return apiClient.get<TenantRental[]>('/landlord/active-rentals')
  },

  async monthlyReport(
    landlordId: string,
    month: number,
    year: number,
  ): Promise<MonthlyRentReport> {
    if (mocksEnabled()) return rentalMockApi.reports.monthly(landlordId, month, year)
    return apiClient.get<MonthlyRentReport>('/landlord/reports/monthly', { month, year })
  },

  async auditLogs(): Promise<AuditLogEntry[]> {
    if (mocksEnabled()) return rentalMockApi.reports.audit()
    return apiClient.get<AuditLogEntry[]>('/admin/audit-logs')
  },
}
