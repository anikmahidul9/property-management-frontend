'use client'

import { NotificationCenter } from '@/components/features/rentals/notifications'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'

export default function AdminNotificationsPage() {
  return (
    <div>
      <DashboardPageIntro
        title="Notifications"
        description="Platform and rental lifecycle notifications for your admin account."
      />
      <NotificationCenter />
    </div>
  )
}
