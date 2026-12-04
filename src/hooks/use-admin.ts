'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { adminApi } from '@/lib/api/admin.api'
import type { PropertyFilters } from '@/types'

export const adminKeys = {
  all: ['admin'] as const,
  stats: () => ['admin', 'stats'] as const,
  properties: (filters: PropertyFilters) => ['admin', 'properties', filters] as const,
  property: (id: string) => ['admin', 'property', id] as const,
  users: () => ['admin', 'users'] as const,
  inquiries: () => ['admin', 'inquiries'] as const,
}

export function useAdminStats(enabled = true) {
  return useQuery({
    queryKey: adminKeys.stats(),
    queryFn: () => adminApi.stats(),
    enabled,
  })
}

export function useAdminProperties(filters: PropertyFilters = {}) {
  return useQuery({
    queryKey: adminKeys.properties(filters),
    queryFn: () => adminApi.properties(filters),
  })
}

export function useAdminProperty(id: string) {
  return useQuery({
    queryKey: adminKeys.property(id),
    queryFn: () => adminApi.property(id),
    enabled: Boolean(id),
  })
}

export function useAdminUsers() {
  return useQuery({
    queryKey: adminKeys.users(),
    queryFn: () => adminApi.users(),
  })
}

export function useAdminInquiries() {
  return useQuery({
    queryKey: adminKeys.inquiries(),
    queryFn: () => adminApi.inquiries(),
  })
}

function useAdminPropertyMutation<TArgs>(mutationFn: (args: TArgs) => Promise<unknown>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.all })
      queryClient.invalidateQueries({ queryKey: ['landlord'] })
    },
  })
}

export function useApproveProperty() {
  return useAdminPropertyMutation((id: string) => adminApi.approve(id))
}

export function useRejectProperty() {
  return useAdminPropertyMutation(({ id, reason }: { id: string; reason: string }) =>
    adminApi.reject(id, reason),
  )
}

export function useUnpublishProperty() {
  return useAdminPropertyMutation((id: string) => adminApi.unpublish(id))
}

export function useSuspendUser() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'active' | 'suspended' }) =>
      adminApi.setUserStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adminKeys.users() })
      queryClient.invalidateQueries({ queryKey: adminKeys.stats() })
    },
  })
}
