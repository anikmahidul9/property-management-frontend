import type { LucideIcon } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Tone = 'green' | 'blue' | 'amber' | 'red' | 'violet' | 'gray'

const toneStyles: Record<Tone, string> = {
  green: 'bg-green-50 text-green-700',
  blue: 'bg-blue-50 text-blue-700',
  amber: 'bg-amber-50 text-amber-700',
  red: 'bg-red-50 text-red-700',
  violet: 'bg-violet-50 text-violet-700',
  gray: 'bg-gray-100 text-gray-600',
}

interface StatCardProps {
  label: string
  value: ReactNode
  icon: LucideIcon
  tone?: Tone
  hint?: ReactNode
  href?: string
}

export function StatCard({ label, value, icon: Icon, tone = 'green', hint, href }: StatCardProps) {
  const content = (
    <div className="flex h-full flex-col rounded-2xl border border-border bg-white p-5 shadow-soft transition-all duration-200 hover:border-gray-300">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className={cn('flex size-9 shrink-0 items-center justify-center rounded-xl', toneStyles[tone])}>
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-extrabold tracking-tight text-foreground">{value}</p>
      {hint && <div className="mt-auto pt-2 text-xs text-muted-foreground">{hint}</div>}
    </div>
  )

  if (href) {
    return (
      <Link href={href} className="block h-full rounded-2xl focus-visible:outline-offset-4">
        {content}
      </Link>
    )
  }

  return content
}
