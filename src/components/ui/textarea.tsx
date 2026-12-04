import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'min-h-28 w-full resize-y rounded-xl border border-border bg-white px-3.5 py-3 text-sm leading-relaxed text-foreground shadow-none transition-colors placeholder:text-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:cursor-not-allowed disabled:bg-gray-50 aria-invalid:border-red-400 aria-invalid:focus:ring-red-100',
        className,
      )}
      {...props}
    />
  ),
)

Textarea.displayName = 'Textarea'
