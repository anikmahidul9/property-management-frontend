import { DashboardShell } from '@/components/features/dashboard/dashboard-shell'

export const metadata = {
  title: 'Landlord Dashboard',
  robots: { index: false, follow: false },
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="landlord">{children}</DashboardShell>
}
