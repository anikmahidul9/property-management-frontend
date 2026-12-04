'use client'

import { Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'

export function SharePropertyButton() {
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      toast.success('Property link copied to clipboard.')
    } catch {
      toast.error('Could not copy the link. Please copy it from the address bar.')
    }
  }

  return (
    <Button variant="outline" size="sm" onClick={handleShare}>
      <Share2 className="size-4" aria-hidden="true" />
      Share
    </Button>
  )
}
