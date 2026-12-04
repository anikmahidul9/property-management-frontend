'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  BarChart3,
  Building2,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareText,
  Plus,
  ReceiptText,
  ShieldCheck,
  UserRound,
  Users,
  UsersRound,
  Wallet,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from '@/components/layout/logo'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { useAdminStats } from '@/hooks/use-admin'
import { useLandlordStats } from '@/hooks/use-landlord'
import { NotificationBell } from '@/components/features/rentals/notifications'
import { cn } from '@/lib/utils'

type ShellRole = 'landlord' | 'admin' | 'tenant'

interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  badge?: number
  exact?: boolean
}

const pageTitles: Record<string, string> = {
  '/dashboard': 'Overview',
  '/dashboard/properties': 'My properties',
  '/dashboard/properties/create': 'Create property',
  '/dashboard/inquiries': 'Inquiries',
  '/dashboard/applications': 'Rental applications',
  '/dashboard/tenants': 'Active tenants',
  '/dashboard/agreements': 'Rental agreements',
  '/dashboard/rent-management': 'Rent management',
  '/dashboard/payments': 'Payments',
  '/dashboard/notices': 'Notices',
  '/dashboard/reports': 'Reports',
  '/dashboard/notifications': 'Notifications',
  '/dashboard/profile': 'Profile',
  '/tenant': 'Overview',
  '/tenant/rentals': 'My rentals',
  '/tenant/inquiries': 'My inquiries',
  '/tenant/notifications': 'Notifications',
  '/tenant/profile': 'Profile',
  '/admin': 'Admin overview',
  '/admin/properties': 'Property moderation',
  '/admin/users': 'User management',
  '/admin/inquiries': 'All inquiries',
  '/admin/audit': 'Audit trail',
  '/admin/notifications': 'Notifications',
}

function getPageTitle(pathname: string) {
  if (pageTitles[pathname]) return pageTitles[pathname]
  if (pathname.startsWith('/dashboard/properties/') && pathname.endsWith('/edit')) return 'Edit property'
  if (pathname.startsWith('/admin/properties/')) return 'Property review'
  if (pathname.startsWith('/tenant/rentals/') && pathname.endsWith('/payments')) return 'Pay rent'
  if (pathname.startsWith('/tenant/rentals/')) return 'Rental details'
  if (pathname.startsWith('/dashboard/agreements/')) return 'Agreement details'
  return 'Dashboard'
}

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function DashboardShell({ role, children }: { role: ShellRole; children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isLoading, logout } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const { data: landlordStats } = useLandlordStats(role === 'landlord' ? user?.id : undefined)
  const { data: adminStats } = useAdminStats(role === 'admin' && Boolean(user))

  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  useEffect(() => {
    if (isLoading) return

    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
      return
    }

    const homeFor = (r: string) => (r === 'admin' ? '/admin' : r === 'landlord' ? '/dashboard' : '/tenant')

    if (role === 'admin' && user.role !== 'admin') {
      router.replace(homeFor(user.role))
      return
    }

    if (role === 'landlord' && user.role !== 'landlord') {
      router.replace(homeFor(user.role))
      return
    }

    if (role === 'tenant' && user.role !== 'tenant') {
      router.replace(homeFor(user.role))
    }
  }, [isLoading, user, role, router, pathname])

  useEffect(() => {
    if (!sidebarOpen) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [sidebarOpen])

  const landlordNav: NavItem[] = [
    { label: 'Overview', href: '/dashboard', icon: LayoutDashboard, exact: true },
    {
      label: 'My properties',
      href: '/dashboard/properties',
      icon: Building2,
      badge: landlordStats?.pendingProperties,
    },
    { label: 'Rental applications', href: '/dashboard/applications', icon: ClipboardList },
    { label: 'Active tenants', href: '/dashboard/tenants', icon: UsersRound },
    { label: 'Rental agreements', href: '/dashboard/agreements', icon: FileText },
    { label: 'Rent management', href: '/dashboard/rent-management', icon: Wallet },
    { label: 'Payments', href: '/dashboard/payments', icon: ReceiptText },
    { label: 'Notices', href: '/dashboard/notices', icon: Megaphone },
    { label: 'Reports', href: '/dashboard/reports', icon: BarChart3 },
    {
      label: 'Inquiries',
      href: '/dashboard/inquiries',
      icon: MessageSquareText,
      badge: landlordStats?.newInquiries,
    },
    { label: 'Profile', href: '/dashboard/profile', icon: UserRound, exact: true },
  ]

  const tenantNav: NavItem[] = [
    { label: 'Overview', href: '/tenant', icon: LayoutDashboard, exact: true },
    { label: 'My rentals', href: '/tenant/rentals', icon: Building2 },
    { label: 'My inquiries', href: '/tenant/inquiries', icon: MessageSquareText },
    { label: 'Profile', href: '/tenant/profile', icon: UserRound, exact: true },
  ]

  const adminNav: NavItem[] = [
    { label: 'Overview', href: '/admin', icon: LayoutDashboard, exact: true },
    {
      label: 'Properties',
      href: '/admin/properties',
      icon: Building2,
      badge: adminStats?.pendingProperties,
    },
    { label: 'Users', href: '/admin/users', icon: Users },
    {
      label: 'Inquiries',
      href: '/admin/inquiries',
      icon: MessageSquareText,
      badge: adminStats?.newInquiries,
    },
    { label: 'Audit trail', href: '/admin/audit', icon: ClipboardList },
  ]

  const navItems = role === 'admin' ? adminNav : role === 'tenant' ? tenantNav : landlordNav
  const isAuthorized =
    Boolean(user) &&
    (role === 'admin'
      ? user?.role === 'admin'
      : role === 'tenant'
        ? user?.role === 'tenant'
        : user?.role === 'landlord')

  const handleLogout = async () => {
    await logout()
    toast.success('You have been signed out.')
    router.push('/')
    router.refresh()
  }

  if (isLoading || !isAuthorized || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-5 bg-background">
        <Logo />
        <p className="text-sm text-muted-foreground">
          {isLoading ? 'Checking your account…' : 'Redirecting you to the right place…'}
        </p>
      </div>
    )
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-[72px] items-center justify-between px-5">
        <Logo showTagline />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="flex size-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 lg:hidden"
          aria-label="Close menu"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>

      <div className="px-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-border bg-gray-50/70 px-3 py-2.5">
          <span className="flex size-8 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
            <ShieldCheck className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
              {role === 'admin' ? 'Admin workspace' : role === 'tenant' ? 'Tenant workspace' : 'Landlord workspace'}
            </p>
            <p className="truncate text-xs font-medium text-gray-700">{user.email}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-4 py-6" aria-label="Dashboard navigation">
        {role === 'landlord' && (
          <Link
            href="/dashboard/properties/create"
            className="mb-5 flex h-10 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
          >
            <Plus className="size-4" aria-hidden="true" />
            Post a property
          </Link>
        )}

        <p className="px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">Manage</p>
        <ul className="mt-2 space-y-1">
          {navItems.map(({ label, href, icon: Icon, badge, exact }) => {
            const active = isActive(pathname, href, exact)
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-green-50 text-primary-dark'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-foreground',
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="flex-1">{label}</span>
                  {badge !== undefined && badge > 0 && (
                    <span className="flex min-w-5 items-center justify-center rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">
                      {badge}
                    </span>
                  )}
                  {active && <ChevronRight className="size-3.5" aria-hidden="true" />}
                </Link>
              </li>
            )
          })}
        </ul>

        <p className="mt-7 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-gray-400">
          Public site
        </p>
        <ul className="mt-2 space-y-1">
          <li>
            <Link
              href="/properties"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-foreground"
            >
              <Building2 className="size-4" aria-hidden="true" />
              Browse properties
              <ExternalLink className="ml-auto size-3.5 text-gray-300" aria-hidden="true" />
            </Link>
          </li>
          <li>
            <Link
              href="/"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-gray-600 transition-colors hover:bg-gray-50 hover:text-foreground"
            >
              <LayoutDashboard className="size-4" aria-hidden="true" />
              Homepage
              <ExternalLink className="ml-auto size-3.5 text-gray-300" aria-hidden="true" />
            </Link>
          </li>
        </ul>
      </nav>

      <div className="border-t border-border p-4">
        <div className="flex items-center gap-3 rounded-xl bg-gray-50/70 p-2.5">
          <Avatar name={`${user.firstName} ${user.lastName}`} className="size-9 text-xs" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {user.firstName} {user.lastName}
            </p>
            <Badge tone={user.role === 'admin' ? 'blue' : 'green'} className="mt-0.5 px-1.5 py-0 text-[10px] capitalize">
              {user.role}
            </Badge>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Sign out"
            className="flex size-8 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-white hover:text-red-600"
          >
            <LogOut className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-border bg-white lg:block">
        {sidebarContent}
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-gray-900/50 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative h-full w-[280px] max-w-[85vw] border-r border-border bg-white shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between gap-4 border-b border-border bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border text-gray-600 lg:hidden"
            >
              <Menu className="size-5" aria-hidden="true" />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-gray-400">
                {role === 'admin' ? 'Administration' : role === 'tenant' ? 'Tenant' : 'Landlord'}
              </p>
              <h1 className="truncate text-base font-bold text-foreground">{getPageTitle(pathname)}</h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/properties"
              className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-500 transition-colors hover:bg-gray-50 hover:text-foreground sm:flex"
            >
              View site
              <ExternalLink className="size-3.5" aria-hidden="true" />
            </Link>
            <div className="hidden h-6 w-px bg-border sm:block" />
            <NotificationBell />
            <div className="flex items-center gap-2.5">
              <Avatar name={`${user.firstName} ${user.lastName}`} className="size-8 text-xs" />
              <div className="hidden leading-tight sm:block">
                <p className="max-w-32 truncate text-sm font-semibold text-foreground">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-[11px] capitalize text-muted-foreground">{user.role}</p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={handleLogout}
              aria-label="Sign out"
              className="text-gray-400 hover:text-red-600"
            >
              <LogOut className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  )
}
