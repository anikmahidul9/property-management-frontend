'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type {
  AgreementInput,
  AgreementSignatureInput,
  AgreementTerms,
  NoticeInput,
  PaymentCheckoutInput,
  RentalApplicationInput,
  RentInvoice,
} from '@/types'
import { applicationsApi } from '@/lib/api/applications.api'
import { agreementsApi } from '@/lib/api/agreements.api'
import { invoicesApi } from '@/lib/api/invoices.api'
import { noticesApi } from '@/lib/api/notices.api'
import { notificationsApi } from '@/lib/api/notifications.api'
import { paymentsApi } from '@/lib/api/payments.api'
import { rentalsApi } from '@/lib/api/rentals.api'

export const rentalKeys = {
  all: ['rentals'] as const,
  applications: (userId?: string) => ['rentals', 'applications', userId ?? 'anonymous'] as const,
  landlordApplications: (userId?: string) =>
    ['rentals', 'landlord-applications', userId ?? 'anonymous'] as const,
  tenantRentals: (userId?: string) => ['rentals', 'tenant-rentals', userId ?? 'anonymous'] as const,
  landlordAgreements: (userId?: string) =>
    ['rentals', 'landlord-agreements', userId ?? 'anonymous'] as const,
  tenantAgreements: (userId?: string) =>
    ['rentals', 'tenant-agreements', userId ?? 'anonymous'] as const,
  agreement: (id: string) => ['rentals', 'agreement', id] as const,
  invoices: (scope: string, id?: string) => ['rentals', 'invoices', scope, id ?? 'all'] as const,
  payments: (scope: string, id?: string) => ['rentals', 'payments', scope, id ?? 'all'] as const,
  notices: (scope: string, id?: string) => ['rentals', 'notices', scope, id ?? 'all'] as const,
  notifications: (userId?: string) => ['rentals', 'notifications', userId ?? 'anonymous'] as const,
  unread: (userId?: string) => ['rentals', 'notifications', 'unread', userId ?? 'anonymous'] as const,
  stats: (userId?: string) => ['rentals', 'stats', userId ?? 'anonymous'] as const,
  activeRentals: (userId?: string) => ['rentals', 'active', userId ?? 'anonymous'] as const,
  report: (userId?: string, month?: number, year?: number) =>
    ['rentals', 'report', userId ?? 'anonymous', month ?? 0, year ?? 0] as const,
  audit: () => ['rentals', 'audit'] as const,
}

function invalidateAll(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: rentalKeys.all })
}

/* ------------------------------- applications ------------------------------ */

export function useTenantApplications(tenantId?: string) {
  return useQuery({
    queryKey: rentalKeys.applications(tenantId),
    queryFn: () => applicationsApi.forTenant(tenantId!),
    enabled: Boolean(tenantId),
  })
}

export function useLandlordApplications(landlordId?: string) {
  return useQuery({
    queryKey: rentalKeys.landlordApplications(landlordId),
    queryFn: () => applicationsApi.forLandlord(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useSubmitApplication(tenantId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RentalApplicationInput) => {
      if (!tenantId) throw new Error('Sign in as a tenant to request a rental.')
      return applicationsApi.submit(input, tenantId)
    },
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useApproveApplication(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, message }: { id: string; message?: string }) =>
      applicationsApi.approve(id, landlordId!, message),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useRejectApplication(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      applicationsApi.reject(id, landlordId!, reason),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useCancelApplication(tenantId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => applicationsApi.cancel(id, tenantId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useMessageApplicant(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, message }: { id: string; message: string }) =>
      applicationsApi.message(id, landlordId!, message),
    onSuccess: () => invalidateAll(queryClient),
  })
}

/* -------------------------------- agreements ------------------------------- */

export function useLandlordAgreements(landlordId?: string) {
  return useQuery({
    queryKey: rentalKeys.landlordAgreements(landlordId),
    queryFn: () => agreementsApi.forLandlord(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useTenantAgreements(tenantId?: string) {
  return useQuery({
    queryKey: rentalKeys.tenantAgreements(tenantId),
    queryFn: () => agreementsApi.forTenant(tenantId!),
    enabled: Boolean(tenantId),
  })
}

export function useAgreement(id: string, userId?: string) {
  return useQuery({
    queryKey: rentalKeys.agreement(id),
    queryFn: () => agreementsApi.get(id, userId!),
    enabled: Boolean(id && userId),
  })
}

export function useCreateAgreement(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: AgreementInput) => agreementsApi.create(input, landlordId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useUpdateAgreement(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      terms,
      tenantAddress,
    }: {
      id: string
      terms: AgreementTerms
      tenantAddress?: string
    }) => agreementsApi.update(id, { terms, tenantAddress }, landlordId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useSendAgreement(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => agreementsApi.send(id, landlordId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useReviewAgreement(tenantId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => agreementsApi.review(id, tenantId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useSignAgreement() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: AgreementSignatureInput }) =>
      agreementsApi.sign(id, input),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useActivateAgreement(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => agreementsApi.activate(id, landlordId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useRejectAgreement(tenantId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      agreementsApi.reject(id, tenantId!, reason),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useTerminateAgreement(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      agreementsApi.terminate(id, landlordId!, reason),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useRenewAgreement(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, terms }: { id: string; terms?: AgreementTerms }) =>
      agreementsApi.renew(id, landlordId!, terms),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useAmendAgreement(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      id,
      terms,
      reason,
    }: {
      id: string
      terms: AgreementTerms
      reason: string
    }) => agreementsApi.amend(id, landlordId!, terms, reason),
    onSuccess: () => invalidateAll(queryClient),
  })
}

/* --------------------------------- invoices -------------------------------- */

export function useAgreementInvoices(agreementId?: string, userId?: string) {
  return useQuery({
    queryKey: rentalKeys.invoices('agreement', agreementId),
    queryFn: () => invoicesApi.forAgreement(agreementId!, userId!),
    enabled: Boolean(agreementId && userId),
  })
}

export function useTenantInvoices(tenantId?: string) {
  return useQuery({
    queryKey: rentalKeys.invoices('tenant', tenantId),
    queryFn: () => invoicesApi.forTenant(tenantId!),
    enabled: Boolean(tenantId),
  })
}

export function useLandlordInvoices(landlordId?: string) {
  return useQuery({
    queryKey: rentalKeys.invoices('landlord', landlordId),
    queryFn: () => invoicesApi.forLandlord(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useRemindInvoice(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => invoicesApi.remind(id, landlordId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

/* --------------------------------- payments -------------------------------- */

export function useTenantPayments(tenantId?: string) {
  return useQuery({
    queryKey: rentalKeys.payments('tenant', tenantId),
    queryFn: () => paymentsApi.historyForTenant(tenantId!),
    enabled: Boolean(tenantId),
  })
}

export function useLandlordPayments(landlordId?: string) {
  return useQuery({
    queryKey: rentalKeys.payments('landlord', landlordId),
    queryFn: () => paymentsApi.historyForLandlord(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useCheckoutPayment(tenantId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: PaymentCheckoutInput) => paymentsApi.checkout(input, tenantId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useConfirmPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      paymentId,
      outcome,
      actorId,
    }: {
      paymentId: string
      outcome: 'success' | 'failure' | 'cancel'
      actorId: string
    }) => paymentsApi.confirm(paymentId, outcome, actorId),
    onSuccess: () => invalidateAll(queryClient),
  })
}

/* ---------------------------------- notices -------------------------------- */

export function useLandlordNotices(landlordId?: string) {
  return useQuery({
    queryKey: rentalKeys.notices('landlord', landlordId),
    queryFn: () => noticesApi.forLandlord(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useTenantNotices(tenantId?: string) {
  return useQuery({
    queryKey: rentalKeys.notices('tenant', tenantId),
    queryFn: () => noticesApi.forTenant(tenantId!),
    enabled: Boolean(tenantId),
  })
}

export function useCreateNotice(landlordId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: NoticeInput) => noticesApi.create(input, landlordId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useReadNotice(tenantId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => noticesApi.markRead(id, tenantId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useAcknowledgeNotice(tenantId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => noticesApi.acknowledge(id, tenantId!),
    onSuccess: () => invalidateAll(queryClient),
  })
}

export function useDisputeNotice(tenantId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      noticesApi.dispute(id, tenantId!, reason),
    onSuccess: () => invalidateAll(queryClient),
  })
}

/* ------------------------------- notifications ----------------------------- */

export function useNotifications(userId?: string) {
  return useQuery({
    queryKey: rentalKeys.notifications(userId),
    queryFn: () => notificationsApi.forUser(userId!),
    enabled: Boolean(userId),
    refetchInterval: 60_000,
  })
}

export function useUnreadNotifications(userId?: string) {
  return useQuery({
    queryKey: rentalKeys.unread(userId),
    queryFn: () => notificationsApi.unreadCount(userId!),
    enabled: Boolean(userId),
    refetchInterval: 60_000,
  })
}

export function useMarkNotificationRead(userId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => notificationsApi.markRead(id, userId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: rentalKeys.notifications(userId) })
      void queryClient.invalidateQueries({ queryKey: rentalKeys.unread(userId) })
    },
  })
}

export function useMarkAllNotificationsRead(userId?: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => notificationsApi.markAllRead(userId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: rentalKeys.notifications(userId) })
      void queryClient.invalidateQueries({ queryKey: rentalKeys.unread(userId) })
    },
  })
}

/* ------------------------------- rent & reports ---------------------------- */

export function useTenantRentals(tenantId?: string) {
  return useQuery({
    queryKey: rentalKeys.tenantRentals(tenantId),
    queryFn: () => rentalsApi.forTenant(tenantId!),
    enabled: Boolean(tenantId),
  })
}

export function useLandlordRentStats(landlordId?: string) {
  return useQuery({
    queryKey: rentalKeys.stats(landlordId),
    queryFn: () => rentalsApi.statsForLandlord(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useLandlordActiveRentals(landlordId?: string) {
  return useQuery({
    queryKey: rentalKeys.activeRentals(landlordId),
    queryFn: () => rentalsApi.activeForLandlord(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useMonthlyRentReport(landlordId?: string, month?: number, year?: number) {
  return useQuery({
    queryKey: rentalKeys.report(landlordId, month, year),
    queryFn: () => rentalsApi.monthlyReport(landlordId!, month!, year!),
    enabled: Boolean(landlordId && month && year),
  })
}

export function useAuditLogs(enabled = true) {
  return useQuery({
    queryKey: rentalKeys.audit(),
    queryFn: () => rentalsApi.auditLogs(),
    enabled,
  })
}

/* ------------------------------- helpers ----------------------------------- */

export function useInvoiceById(invoices: RentInvoice[] | undefined, id?: string) {
  return invoices?.find((invoice) => invoice.id === id)
}

export { invalidateAll as invalidateRentalQueries }
