'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { propertiesApi } from '@/lib/api/properties.api'
import { inquiriesApi } from '@/lib/api/inquiries.api'
import type { Inquiry, PropertyInput, PropertyStatus } from '@/types'

export const landlordKeys = {
  all: ['landlord'] as const,
  stats: (landlordId: string) => ['landlord', 'stats', landlordId] as const,
  properties: (landlordId: string) => ['landlord', 'properties', landlordId] as const,
  property: (id: string) => ['landlord', 'property', id] as const,
  inquiries: (landlordId: string) => ['landlord', 'inquiries', landlordId] as const,
}

export function useLandlordProperties(landlordId?: string) {
  return useQuery({
    queryKey: landlordKeys.properties(landlordId ?? 'anonymous'),
    queryFn: () => propertiesApi.landlordList(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useLandlordProperty(id: string, landlordId?: string) {
  return useQuery({
    queryKey: landlordKeys.property(id),
    queryFn: () => propertiesApi.get(id),
    enabled: Boolean(id && landlordId),
  })
}

export function useLandlordStats(landlordId?: string) {
  return useQuery({
    queryKey: landlordKeys.stats(landlordId ?? 'anonymous'),
    queryFn: () => propertiesApi.landlordStats(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useLandlordInquiries(landlordId?: string) {
  return useQuery({
    queryKey: landlordKeys.inquiries(landlordId ?? 'anonymous'),
    queryFn: () => inquiriesApi.forLandlord(landlordId!),
    enabled: Boolean(landlordId),
  })
}

export function useTenantInquiries(tenantId?: string, tenantEmail?: string) {
  return useQuery({
    queryKey: ['tenant', 'inquiries', tenantId ?? 'anonymous'],
    queryFn: () => inquiriesApi.forTenant(tenantId!, tenantEmail),
    enabled: Boolean(tenantId),
  })
}

export function useCreateProperty(landlordId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: PropertyInput) => {
      if (!landlordId) throw new Error('You must be signed in as a landlord.')
      return propertiesApi.create(input, landlordId)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: landlordKeys.all })
      queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })
}

export function useUpdateProperty(landlordId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PropertyInput }) =>
      propertiesApi.update(id, input, landlordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: landlordKeys.all })
      queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })
}

export function useDeleteProperty(landlordId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => propertiesApi.remove(id, landlordId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: landlordKeys.all })
      queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })
}

export function useUpdateInquiryStatus(landlordId?: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: Inquiry['status'] }) =>
      inquiriesApi.updateStatus(id, status),
    onSuccess: () => {
      if (landlordId) {
        queryClient.invalidateQueries({ queryKey: landlordKeys.inquiries(landlordId) })
        queryClient.invalidateQueries({ queryKey: landlordKeys.stats(landlordId) })
      }
      queryClient.invalidateQueries({ queryKey: ['admin'] })
    },
  })
}

export function usePropertyStatusLabel(status: PropertyStatus) {
  return status.charAt(0).toUpperCase() + status.slice(1)
}
