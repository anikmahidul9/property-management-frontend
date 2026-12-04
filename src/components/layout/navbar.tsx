'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react'
import { toast } from 'sonner'
import { Logo } from './logo'
import { Avatar } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { useAuth } from '@/hooks/use-auth'
import { cn } from '@/lib/utils'

const publicLinks = [
  { href: '/', label: 'Home' },
  { href: '/properties', label: 'Browse Properties' },
  { href: '/about', label: 'About Us' },
  { href: '/contact', label: 'Contact' },
]

function isActive(pathname: string, href: string) {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, isLoading, logout } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMobileOpen(false)
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    return () => document.removeEventListener('mousedown', handlePointerDown)
  }, [menuOpen])

  const dashboardHref =
    user?.role === 'admin' ? '/admin' : user?.role === 'tenant' ? '/tenant' : '/dashboard'
  const profileHref = user?.role === 'tenant' ? '/tenant/profile' : '/dashboard/profile'
  const postHref = user
    ? user.role === 'admin'
      ? '/admin/properties'
      : user.role === 'landlord'
        ? '/dashboard/properties/create'
        : '/tenant'
    : '/login?next=%2Fdashboard%2Fproperties%2Fcreate'

  const handleLogout = async () => {
    await logout()
    setMenuOpen(false)
    setMobileOpen(false)
    toast.success('You have been signed out.')
    router.push('/')
    router.refresh()
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
      <div className="container-page flex h-[72px] items-center justify-between gap-4">
        <Logo showTagline />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {publicLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(pathname, link.href) ? 'page' : undefined}
              className={cn(
                'rounded-full px-3.5 py-2 text-sm font-medium transition-colors',
                isActive(pathname, link.href)
                  ? 'bg-green-50 text-primary-dark'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-foreground',
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {isLoading ? (
            <div className="size-9 animate-pulse rounded-full bg-gray-100" />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((current) => !current)}
                className="flex items-center gap-2 rounded-full border border-border bg-white py-1 pl-1 pr-2.5 transition-colors hover:border-gray-300"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <Avatar name={`${user.firstName} ${user.lastName}`} className="size-8 text-xs" />
                <span className="max-w-28 truncate text-sm font-semibold text-foreground">
                  {user.firstName}
                </span>
                <ChevronDown className="size-3.5 text-gray-400" aria-hidden="true" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 top-[calc(100%+8px)] w-60 overflow-hidden rounded-2xl border border-border bg-white p-1.5 shadow-xl"
                >
                  <div className="border-b border-border px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {user.firstName} {user.lastName}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
                    <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold capitalize text-primary-dark">
                      <ShieldCheck className="size-3" aria-hidden="true" />
                      {user.role}
                    </p>
                  </div>
                  <Link
                    href={dashboardHref}
                    role="menuitem"
                    className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <LayoutDashboard className="size-4 text-gray-400" aria-hidden="true" />
                    {user.role === 'admin' ? 'Admin dashboard' : 'Dashboard'}
                  </Link>
                  <Link
                    href={profileHref}
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                  >
                    <UserRound className="size-4 text-gray-400" aria-hidden="true" />
                    My profile
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Login
              </Link>
              <Link href="/register" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
                Register
              </Link>
            </>
          )}

          <Link href={postHref} className={buttonVariants({ size: 'sm', className: 'ml-1' })}>
            <Plus className="size-4" aria-hidden="true" />
            Post Your Property
          </Link>
        </div>

        <button
          type="button"
          className="flex size-10 items-center justify-center rounded-xl border border-border text-gray-600 lg:hidden"
          aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((current) => !current)}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-white lg:hidden">
          <div className="container-page space-y-1 py-4">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'block rounded-xl px-3.5 py-3 text-sm font-medium',
                  isActive(pathname, link.href)
                    ? 'bg-green-50 text-primary-dark'
                    : 'text-gray-700 hover:bg-gray-50',
                )}
              >
                {link.label}
              </Link>
            ))}

            <div className="border-t border-border pt-3">
              {user ? (
                <>
                  <div className="mb-2 flex items-center gap-3 px-2 py-2">
                    <Avatar name={`${user.firstName} ${user.lastName}`} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {user.firstName} {user.lastName}
                      </p>
                      <p className="truncate text-xs capitalize text-muted-foreground">{user.role}</p>
                    </div>
                  </div>
                  <Link href={dashboardHref} className="block rounded-xl px-3.5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    {user.role === 'admin' ? 'Admin dashboard' : 'Dashboard'}
                  </Link>
                  <Link href={profileHref} className="block rounded-xl px-3.5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50">
                    My profile
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="block w-full rounded-xl px-3.5 py-3 text-left text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Sign out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2 px-1 py-1">
                  <Link href="/login" className={buttonVariants({ variant: 'outline' })}>
                    Login
                  </Link>
                  <Link href="/register" className={buttonVariants({ variant: 'secondary' })}>
                    Register
                  </Link>
                </div>
              )}

              <div className="px-1 pt-2">
                <Link href={postHref} className={buttonVariants({ className: 'w-full' })}>
                  <Plus className="size-4" aria-hidden="true" />
                  Post Your Property
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
