import Link from 'next/link'
import { House } from 'lucide-react'
import { cn } from '@/lib/utils'

interface LogoProps {
  inverted?: boolean
  showTagline?: boolean
  className?: string
}

export function Logo({ inverted = false, showTagline = false, className }: LogoProps) {
  return (
    <Link
      href="/"
      className={cn('inline-flex items-center gap-2.5 rounded-lg', className)}
      aria-label="Nibash home"
    >
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-xl shadow-sm',
          inverted ? 'bg-white text-primary-dark' : 'bg-primary text-white',
        )}
      >
        <House className="size-5" strokeWidth={2.2} aria-hidden="true" />
      </span>
      <span className="leading-none">
        <span
          className={cn(
            'block font-display text-[22px] font-extrabold tracking-[-0.04em]',
            inverted ? 'text-white' : 'text-foreground',
          )}
        >
          Nibash
        </span>
        {showTagline && (
          <span
            className={cn(
              'mt-1 block text-[9px] font-bold uppercase tracking-[0.2em]',
              inverted ? 'text-white/60' : 'text-gray-400',
            )}
          >
            Rental marketplace
          </span>
        )}
      </span>
    </Link>
  )
}
