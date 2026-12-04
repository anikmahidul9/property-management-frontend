import { DashboardShell } from '@/components/features/dashboard/dashboard-shell'

export const metadata = {
  title: 'Tenant Dashboard',
  robots: { index: false, follow: false },
}

export default function TenantLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="tenant">{children}</DashboardShell>
}
