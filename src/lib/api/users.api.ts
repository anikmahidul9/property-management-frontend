import type { UpdateProfileInput, User } from '@/types'
import { apiClient, mocksEnabled } from './client'
import { mockApi } from '@/lib/mock/provider'

export const usersApi = {
  async getById(id: string): Promise<User> {
    if (mocksEnabled()) {
      const users = await mockApi.admin.users()
      const user = users.find((item) => item.id === id)
      if (!user) throw new Error('User not found.')
      return user
    }
    return apiClient.get<User>(`/users/${id}`)
  },

  async updateProfile(userId: string, input: UpdateProfileInput): Promise<User> {
    if (mocksEnabled()) return mockApi.auth.updateProfile(userId, input)
    return apiClient.patch<User>('/users/me', input)
  },
}
