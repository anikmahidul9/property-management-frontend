import type { AppNotification } from '@/types'
import { apiClient, mocksEnabled } from './client'
import { rentalMockApi } from '@/lib/mock/rental-provider'

export const notificationsApi = {
  async forUser(userId: string): Promise<AppNotification[]> {
    if (mocksEnabled()) return rentalMockApi.notifications.forUser(userId)
    return apiClient.get<AppNotification[]>('/notifications')
  },

  async unreadCount(userId: string): Promise<number> {
    if (mocksEnabled()) return rentalMockApi.notifications.unreadCount(userId)
    return apiClient.get<number>('/notifications/unread-count')
  },

  async markRead(id: string, userId: string): Promise<AppNotification> {
    if (mocksEnabled()) return rentalMockApi.notifications.markRead(id, userId)
    return apiClient.patch<AppNotification>(`/notifications/${id}/read`, {})
  },

  async markAllRead(userId: string): Promise<{ success: boolean }> {
    if (mocksEnabled()) return rentalMockApi.notifications.markAllRead(userId)
    return apiClient.patch<{ success: boolean }>('/notifications/read-all', {})
  },
}
