'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  Ban,
  CheckCircle2,
  Search,
  ShieldCheck,
  UserRound,
  Users,
} from 'lucide-react'
import { toast } from 'sonner'
import type { User, UserRole, UserStatus } from '@/types'
import { useAdminUsers, useSuspendUser } from '@/hooks/use-admin'
import { getErrorMessage } from '@/lib/api/errors'
import { useAuth } from '@/hooks/use-auth'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { DashboardError, ListSkeleton } from '@/components/features/dashboard/query-state'
import { UserStatusBadge } from '@/components/features/properties/status-badge'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { cn, formatDate } from '@/lib/utils'

type RoleFilter = 'all' | UserRole

const roleTabs: Array<{ value: RoleFilter; label: string }> = [
  { value: 'all', label: 'All users' },
  { value: 'landlord', label: 'Landlords' },
  { value: 'tenant', label: 'Tenants' },
  { value: 'admin', label: 'Admins' },
]

const roleTone: Record<UserRole, 'green' | 'blue' | 'gray'> = {
  landlord: 'green',
  tenant: 'blue',
  admin: 'gray',
}

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth()
  const usersQuery = useAdminUsers()
  const suspendMutation = useSuspendUser()

  const [roleFilter, setRoleFilter] = useState<RoleFilter>('all')
  const [search, setSearch] = useState('')
  const [target, setTarget] = useState<User | null>(null)
  const [nextStatus, setNextStatus] = useState<UserStatus>('suspended')

  const users = useMemo(() => usersQuery.data ?? [], [usersQuery.data])

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase()
    return users.filter((item) => {
      if (roleFilter !== 'all' && item.role !== roleFilter) return false
      if (!needle) return true
      return [item.firstName, item.lastName, item.email, item.phone].some((value) =>
        value.toLowerCase().includes(needle),
      )
    })
  }, [users, roleFilter, search])

  const counts = useMemo(() => {
    const base = { landlords: 0, tenants: 0, admins: 0, suspended: 0 }
    users.forEach((item) => {
      if (item.role === 'landlord') base.landlords += 1
      if (item.role === 'tenant') base.tenants += 1
      if (item.role === 'admin') base.admins += 1
      if (item.status === 'suspended') base.suspended += 1
    })
    return base
  }, [users])

  const openStatusModal = (user: User) => {
    if (user.id === currentUser?.id) {
      toast.error('You cannot suspend your own admin account.')
      return
    }
    setTarget(user)
    setNextStatus(user.status === 'active' ? 'suspended' : 'active')
  }

  const handleConfirm = async () => {
    if (!target) return
    try {
      await suspendMutation.mutateAsync({ id: target.id, status: nextStatus })
      toast.success(
        nextStatus === 'suspended'
          ? `${target.firstName} ${target.lastName} has been suspended.`
          : `${target.firstName} ${target.lastName} has been reactivated.`,
      )
      setTarget(null)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not update this user. Please try again.'))
    }
  }

  return (
    <div>
      <DashboardPageIntro
        title="Users"
        description="Manage tenant, landlord and admin accounts. Suspending an account blocks sign-in immediately."
        actions={
          <Link href="/admin/properties" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            <ShieldCheck className="size-4" aria-hidden="true" />
            Moderation queue
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total users"
          value={users.length}
          icon={Users}
          tone="green"
          hint={`${counts.landlords} landlords`}
        />
        <StatCard
          label="Tenants"
          value={counts.tenants}
          icon={UserRound}
          tone="blue"
          hint={`${counts.admins} admin${counts.admins === 1 ? '' : 's'}`}
        />
        <StatCard
          label="Active accounts"
          value={users.length - counts.suspended}
          icon={CheckCircle2}
          tone="violet"
          hint="Can sign in normally"
        />
        <StatCard
          label="Suspended"
          value={counts.suspended}
          icon={Ban}
          tone="amber"
          hint="Blocked from signing in"
        />
      </div>

      <div className="mb-5 mt-8 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {roleTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setRoleFilter(tab.value)}
              aria-pressed={roleFilter === tab.value}
              className={cn(
                'inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-medium transition-colors',
                roleFilter === tab.value
                  ? 'border-primary bg-primary text-white'
                  : 'border-border bg-white text-gray-600 hover:border-gray-300 hover:text-foreground',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-gray-400"
            aria-hidden="true"
          />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, email or phone"
            aria-label="Search users"
            className="pl-10"
          />
        </div>
      </div>

      {usersQuery.isError ? (
        <DashboardError title="Could not load users" onRetry={() => void usersQuery.refetch()} />
      ) : usersQuery.isLoading ? (
        <ListSkeleton rows={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users found"
          description={
            search.trim()
              ? 'No account matches your search in this view. Try a different term or role.'
              : 'There are no users with this role yet.'
          }
          action={
            search.trim() ? (
              <Button variant="outline" size="sm" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <div className="hidden grid-cols-[minmax(0,1.4fr)_100px_110px_120px_140px] gap-4 border-b border-border bg-gray-50/60 px-5 py-3 text-[11px] font-bold uppercase tracking-[0.08em] text-gray-400 lg:grid">
            <span>Account</span>
            <span>Role</span>
            <span>Status</span>
            <span>Joined</span>
            <span className="text-right">Actions</span>
          </div>

          <ul className="divide-y divide-border">
            {filtered.map((item) => {
              const isSelf = item.id === currentUser?.id
              return (
                <li key={item.id} className="px-4 py-4 sm:px-5">
                  <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1.4fr)_100px_110px_120px_140px] lg:items-center lg:gap-4">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <Avatar name={`${item.firstName} ${item.lastName}`} />
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-1.5 text-sm font-semibold text-foreground">
                          <span className="truncate">
                            {item.firstName} {item.lastName}
                          </span>
                          {isSelf && <Badge tone="gray">You</Badge>}
                          {item.verified && (
                            <ShieldCheck className="size-3.5 shrink-0 text-primary" aria-label="Verified" />
                          )}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.email}</p>
                        <p className="mt-0.5 text-[11px] text-gray-400">{item.phone}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 lg:block">
                      <Badge tone={roleTone[item.role] ?? 'gray'} className="capitalize">
                        {item.role}
                      </Badge>
                      <div className="lg:hidden">
                        <UserStatusBadge status={item.status} />
                      </div>
                    </div>

                    <div className="hidden lg:block">
                      <UserStatusBadge status={item.status} />
                    </div>

                    <p className="hidden text-xs text-muted-foreground lg:block">{formatDate(item.createdAt)}</p>

                    <div className="flex items-center gap-2 lg:justify-end">
                      <span className="text-[11px] text-gray-400 lg:hidden">
                        Joined {formatDate(item.createdAt)}
                      </span>
                      <Button
                        size="sm"
                        variant={item.status === 'active' ? 'outline' : 'secondary'}
                        disabled={isSelf}
                        className={cn(item.status === 'active' && 'text-red-600 hover:bg-red-50 hover:text-red-700')}
                        onClick={() => openStatusModal(item)}
                      >
                        {item.status === 'active' ? (
                          <>
                            <Ban className="size-3.5" aria-hidden="true" />
                            Suspend
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="size-3.5" aria-hidden="true" />
                            Activate
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <Modal
        open={Boolean(target)}
        onClose={() => {
          if (!suspendMutation.isPending) setTarget(null)
        }}
        title={nextStatus === 'suspended' ? 'Suspend this account?' : 'Reactivate this account?'}
        description={
          target
            ? nextStatus === 'suspended'
              ? `${target.firstName} ${target.lastName} (${target.email}) will be signed out and blocked from signing in. Their listings stay on the site unless you unpublish them separately.`
              : `${target.firstName} ${target.lastName} (${target.email}) will be able to sign in and use Nibash again.`
            : undefined
        }
      >
        <div className="space-y-2.5">
          <Select
            aria-label="Account status"
            value={nextStatus}
            onChange={(event) => setNextStatus(event.target.value as UserStatus)}
            disabled={suspendMutation.isPending}
          >
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </Select>
          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Button
              variant="outline"
              onClick={() => setTarget(null)}
              disabled={suspendMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant={nextStatus === 'suspended' ? 'destructive' : 'default'}
              onClick={handleConfirm}
              disabled={suspendMutation.isPending}
            >
              {suspendMutation.isPending
                ? 'Saving…'
                : nextStatus === 'suspended'
                  ? 'Suspend account'
                  : 'Activate account'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
