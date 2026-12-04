'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import {
  Bell,
  CheckCheck,
  ChevronRight,
  FileSignature,
  Home,
  Megaphone,
  ReceiptText,
  Wallet,
} from 'lucide-react'
import type { AppNotification, NotificationType } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotifications,
} from '@/hooks/use-rentals'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { cn, formatRelativeDate } from '@/lib/utils'

const icons: Record<NotificationType, typeof Bell> = {
  application_received: Home,
  application_status: Home,
  agreement_received: FileSignature,
  agreement_signed: FileSignature,
  agreement_active: FileSignature,
  rent_due: Wallet,
  rent_overdue: Wallet,
  payment_successful: ReceiptText,
  payment_failed: ReceiptText,
  notice_received: Megaphone,
  renewal_reminder: FileSignature,
  expiry_reminder: FileSignature,
  system: Bell,
}

export function notificationCenterHref(role: string | undefined) {
  if (role === 'admin') return '/admin/notifications'
  if (role === 'landlord') return '/dashboard/notifications'
  return '/tenant/notifications'
}

export function NotificationBell() {
  const { user } = useAuth()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const notificationsQuery = useNotifications(user?.id)
  const unreadQuery = useUnreadNotifications(user?.id)
  const markRead = useMarkNotificationRead(user?.id)
  const markAll = useMarkAllNotificationsRead(user?.id)
  const unread = unreadQuery.data ?? 0
  const items = (notificationsQuery.data ?? []).slice(0, 6)

  useEffect(() => {
    if (!open) return
    const handler = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const keyHandler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    document.addEventListener('keydown', keyHandler)
    return () => {
      document.removeEventListener('mousedown', handler)
      document.removeEventListener('keydown', keyHandler)
    }
  }, [open])

  if (!user) return null

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label={`Notifications${unread > 0 ? ` (${unread} unread)` : ''}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="relative flex size-9 items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-100 hover:text-foreground"
      >
        <Bell className="size-4.5" aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold leading-4 text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-[min(92vw,380px)] overflow-hidden rounded-2xl border border-border bg-white shadow-2xl">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <p className="text-sm font-bold text-foreground">Notifications</p>
              <p className="text-[11px] text-muted-foreground">{unread} unread</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => markAll.mutate()}
              disabled={markAll.isPending || unread === 0}
            >
              <CheckCheck className="size-3.5" aria-hidden="true" />
              Mark all read
            </Button>
          </div>

          {items.length === 0 ? (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">No notifications yet.</p>
          ) : (
            <ul className="max-h-[360px] divide-y divide-border overflow-y-auto">
              {items.map((notification) => {
                const Icon = icons[notification.notificationType] ?? Bell
                return (
                  <li key={notification.id}>
                    <Link
                      href={notification.href ?? notificationCenterHref(user.role)}
                      onClick={() => {
                        if (!notification.isRead) markRead.mutate(notification.id)
                        setOpen(false)
                      }}
                      className={cn(
                        'flex gap-3 px-4 py-3 transition-colors hover:bg-gray-50',
                        !notification.isRead && 'bg-green-50/40',
                      )}
                    >
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-green-50 text-primary">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {notification.title}
                          </span>
                          {!notification.isRead && <span className="size-1.5 shrink-0 rounded-full bg-primary" />}
                        </span>
                        <span className="mt-0.5 line-clamp-2 block text-[11px] leading-4 text-muted-foreground">
                          {notification.message}
                        </span>
                        <span className="mt-1 block text-[10px] text-gray-400">
                          {formatRelativeDate(notification.createdAt)}
                        </span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}

          <Link
            href={notificationCenterHref(user.role)}
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-1 border-t border-border px-4 py-3 text-xs font-semibold text-primary-dark hover:bg-green-50/50"
          >
            View notification center
            <ChevronRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  )
}

export function NotificationCenter() {
  const { user } = useAuth()
  const notificationsQuery = useNotifications(user?.id)
  const unreadQuery = useUnreadNotifications(user?.id)
  const markRead = useMarkNotificationRead(user?.id)
  const markAll = useMarkAllNotificationsRead(user?.id)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const notifications = notificationsQuery.data ?? []
  const filtered = filter === 'all' ? notifications : notifications.filter((item) => !item.isRead)

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {(['all', 'unread'] as const).map((value) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={filter === value}
              className={cn(
                'rounded-full border px-3.5 py-2 text-sm font-medium capitalize transition-colors',
                filter === value
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-white text-gray-600 hover:border-gray-300',
              )}
            >
              {value}
              {value === 'unread' && (unreadQuery.data ?? 0) > 0 && (
                <span className="ml-1.5 text-[10px] font-bold">{unreadQuery.data}</span>
              )}
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => markAll.mutate()}
          disabled={markAll.isPending || (unreadQuery.data ?? 0) === 0}
        >
          <CheckCheck className="size-3.5" aria-hidden="true" />
          Mark all as read
        </Button>
      </div>

      {notificationsQuery.isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title={filter === 'unread' ? 'You are all caught up' : 'No notifications yet'}
          description={
            filter === 'unread'
              ? 'There are no unread notifications right now.'
              : 'Application updates, rent reminders, payment receipts and notices will appear here.'
          }
          action={
            filter === 'unread' ? (
              <Button variant="outline" onClick={() => setFilter('all')}>
                View all notifications
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          {filtered.map((notification: AppNotification) => {
            const Icon = icons[notification.notificationType] ?? Bell
            return (
              <li key={notification.id} className={cn('flex gap-3 px-5 py-4', !notification.isRead && 'bg-green-50/30')}>
                <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-green-50 text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-foreground">{notification.title}</p>
                    {!notification.isRead && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary-dark">New</span>}
                  </div>
                  <p className="mt-0.5 text-sm leading-6 text-muted-foreground">{notification.message}</p>
                  <p className="mt-1 text-[11px] text-gray-400">{formatRelativeDate(notification.createdAt)}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-2">
                  {notification.href && (
                    <Link
                      href={notification.href}
                      onClick={() => {
                        if (!notification.isRead) markRead.mutate(notification.id)
                      }}
                      className={buttonVariants({ variant: 'outline', size: 'sm' })}
                    >
                      Open
                    </Link>
                  )}
                  {!notification.isRead && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => markRead.mutate(notification.id)}
                      disabled={markRead.isPending}
                    >
                      Mark read
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
