'use client'

import { NotificationCenter } from '@/components/features/rentals/notifications'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'

export default function TenantNotificationsPage() {
  return (
    <div>
      <DashboardPageIntro
        title="Notifications"
        description="Application updates, agreement activity, rent reminders, payment receipts and notices."
      />
      <NotificationCenter />
    </div>
  )
}
