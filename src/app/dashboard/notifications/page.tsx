'use client'

import { NotificationCenter } from '@/components/features/rentals/notifications'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'

export default function LandlordNotificationsPage() {
  return (
    <div>
      <DashboardPageIntro
        title="Notifications"
        description="New applications, signed agreements, rent payments, overdue invoices and tenant notices."
      />
      <NotificationCenter />
    </div>
  )
}
