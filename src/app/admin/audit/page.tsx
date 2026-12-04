'use client'

import { useMemo, useState } from 'react'
import { ClipboardList, Filter, Search, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/hooks/use-auth'
import { useAuditLogs } from '@/hooks/use-rentals'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { formatRelativeDate, formatDate } from '@/lib/utils'

export default function AdminAuditPage() {
  const { user } = useAuth()
  const auditQuery = useAuditLogs()
  const [query, setQuery] = useState('')
  const [entityFilter, setEntityFilter] = useState('all')

  const logs = useMemo(() => auditQuery.data ?? [], [auditQuery.data])
  const entities = useMemo(() => Array.from(new Set(logs.map((log) => log.entityType))).sort(), [logs])

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase()
    return logs
      .filter((log) => (entityFilter === 'all' ? true : log.entityType === entityFilter))
      .filter((log) =>
        term
          ? log.action.toLowerCase().includes(term) ||
            log.description.toLowerCase().includes(term) ||
            log.actorRole.toLowerCase().includes(term) ||
            log.entityId.toLowerCase().includes(term)
          : true,
      )
  }, [logs, entityFilter, query])

  return (
    <div>
      <DashboardPageIntro
        title="Audit trail"
        description="Read-only record of rental, payment and agreement actions for disputes, compliance and transaction review."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Audit events" value={logs.length} icon={ClipboardList} tone="green" hint="Recorded actions" />
        <StatCard label="Actors" value={new Set(logs.map((log) => log.actorId)).size} icon={ShieldCheck} tone="blue" hint="Unique accounts" />
        <StatCard label="Entity types" value={entities.length} icon={Filter} tone="violet" hint="Agreements, payments, notices" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-white p-5 shadow-soft">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search action, description or entity"
            aria-label="Search audit log"
            className="h-9 pl-9"
          />
        </div>
        <Select
          aria-label="Filter by entity type"
          value={entityFilter}
          onChange={(event) => setEntityFilter(event.target.value)}
          className="ml-auto h-9 w-auto"
        >
          <option value="all">All entities</option>
          {entities.map((entity) => (
            <option key={entity} value={entity} className="capitalize">
              {entity}
            </option>
          ))}
        </Select>
        <span className="text-xs text-muted-foreground">{filtered.length} event(s)</span>
      </div>

      {auditQuery.isError ? (
        <div className="mt-6">
          <DashboardError title="Could not load the audit trail" onRetry={() => void auditQuery.refetch()} />
        </div>
      ) : auditQuery.isLoading ? (
        <div className="mt-6 space-y-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={ClipboardList}
            title="No audit events"
            description="Actions such as applications, signatures, payments and notices will be recorded here."
          />
        </div>
      ) : (
        <ul className="mt-6 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          {filtered.map((log) => (
            <li key={log.id} className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-green-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-dark">
                    {log.action.replace(/_/g, ' ')}
                  </span>
                  <span className="text-[11px] text-muted-foreground capitalize">{log.entityType}</span>
                  <span className="truncate font-mono text-[10px] text-gray-400" title={log.entityId}>
                    {log.entityId}
                  </span>
                </div>
                <p className="mt-1 text-sm text-foreground">{log.description}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {log.actorRole} · {log.actorId} {log.actorId === user?.id ? '(you)' : ''}
                </p>
              </div>
              <div className="shrink-0 text-left sm:text-right">
                <p className="text-[11px] text-muted-foreground" title={formatDate(log.createdAt)}>
                  {formatRelativeDate(log.createdAt)}
                </p>
                {log.metadata && (
                  <p className="mt-0.5 max-w-xs truncate text-[10px] text-gray-400">
                    {Object.entries(log.metadata)
                      .map(([key, value]) => `${key}: ${value}`)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
