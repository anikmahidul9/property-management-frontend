import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

type BadgeTone = 'green' | 'amber' | 'red' | 'gray' | 'blue' | 'white'

const toneClasses: Record<BadgeTone, string> = {
  green: 'bg-green-50 text-green-700 ring-green-600/15',
  amber: 'bg-amber-50 text-amber-700 ring-amber-600/15',
  red: 'bg-red-50 text-red-700 ring-red-600/15',
  gray: 'bg-gray-100 text-gray-600 ring-gray-500/10',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/15',
  white: 'bg-white/95 text-gray-800 ring-black/5 backdrop-blur-sm',
}

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone
}

export function Badge({ tone = 'gray', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset',
        toneClasses[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  )
}
