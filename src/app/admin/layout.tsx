import { DashboardShell } from '@/components/features/dashboard/dashboard-shell'

export const metadata = {
  title: 'Admin',
  robots: { index: false, follow: false },
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="admin">{children}</DashboardShell>
}
