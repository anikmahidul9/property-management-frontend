'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FlaskConical,
  LockKeyhole,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import type { RentPayment } from '@/types'
import { paymentsApi } from '@/lib/api/payments.api'
import { getErrorMessage } from '@/lib/api/errors'
import { useAuth } from '@/hooks/use-auth'
import { useConfirmPayment } from '@/hooks/use-rentals'
import { downloadReceiptPdf } from '@/lib/pdf'
import { paymentMethodLabel } from '@/lib/rentals'
import { Button, buttonVariants } from '@/components/ui/button'
import { formatDate, formatRent } from '@/lib/utils'

export default function SandboxPaymentPage() {
  const params = useParams<{ id: string }>()
  const router = useRouter()
  const { user, isLoading: authLoading } = useAuth()
  const confirm = useConfirmPayment()
  const [outcome, setOutcome] = useState<'success' | 'failure' | 'cancel' | null>(null)

  const paymentQuery = useQuery({
    queryKey: ['rentals', 'sandbox-payment', params.id, user?.id],
    queryFn: () => paymentsApi.get(params.id, user!.id),
    enabled: Boolean(user?.id && params.id),
  })

  const payment = paymentQuery.data
  const done = outcome === 'success' ? payment?.status === 'successful' : outcome !== null

  const handleOutcome = async (next: 'success' | 'failure' | 'cancel') => {
    if (!user) return
    try {
      await confirm.mutateAsync({ paymentId: params.id, outcome: next, actorId: user.id })
      setOutcome(next)
      if (next === 'success') {
        toast.success('Sandbox payment confirmed. Invoice updated server-side.')
        void paymentQuery.refetch()
      } else {
        toast.message(next === 'cancel' ? 'Sandbox payment cancelled.' : 'Sandbox payment failed.')
      }
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not update this sandbox payment.'))
    }
  }

  if (authLoading) {
    return <SandboxFrame><div className="mx-auto h-72 max-w-lg animate-pulse rounded-2xl bg-gray-100" /></SandboxFrame>
  }

  if (!user) {
    return (
      <SandboxFrame>
        <div className="mx-auto max-w-lg rounded-2xl border border-border bg-white p-8 text-center shadow-soft">
          <LockKeyhole className="mx-auto size-8 text-primary" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold text-foreground">Sign in to continue checkout</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            A payment is linked to your tenant account and a verified invoice.
          </p>
          <Link
            href={`/login?next=${encodeURIComponent(`/payments/sandbox/${params.id}`)}`}
            className={`${buttonVariants()} mt-5`}
          >
            Sign in
          </Link>
        </div>
      </SandboxFrame>
    )
  }

  if (paymentQuery.isError) {
    return (
      <SandboxFrame>
        <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-8 text-center shadow-soft">
          <XCircle className="mx-auto size-8 text-red-500" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold text-foreground">Payment not available</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {getErrorMessage(paymentQuery.error, 'This payment could not be loaded.')}
          </p>
          <Link href="/tenant/rentals" className={`${buttonVariants({ variant: 'outline' })} mt-5`}>
            Back to my rentals
          </Link>
        </div>
      </SandboxFrame>
    )
  }

  if (paymentQuery.isLoading || !payment) {
    return <SandboxFrame><div className="mx-auto h-72 max-w-lg animate-pulse rounded-2xl bg-gray-100" /></SandboxFrame>
  }

  const terminal = payment.status === 'successful' || payment.status === 'failed' || payment.status === 'cancelled'

  return (
    <SandboxFrame>
      <div className="mx-auto max-w-xl">
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
          <FlaskConical className="size-4 shrink-0" aria-hidden="true" />
          <p>
            <span className="font-bold">Sandbox gateway.</span> This page simulates a payment provider for
            development only. No real money moves. Production uses SSLCommerz hosted checkout with verified
            server-to-server callbacks — never a browser redirect.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
          <div className="border-b border-border bg-gray-50/70 px-5 py-4">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Nibash secure checkout · demo
            </p>
            <h1 className="mt-1 text-lg font-bold text-foreground">{payment.propertyTitle}</h1>
            <p className="mt-0.5 text-xs text-muted-foreground">Invoice {payment.invoiceNumber}</p>
          </div>

          <div className="space-y-3 px-5 py-5">
            <Row label="Amount" value={formatRent(payment.amount)} strong />
            <Row label="Method" value={paymentMethodLabel[payment.method]} />
            <Row label="Status" value={payment.status} className="capitalize" />
            <Row label="Reference" value={payment.gatewayReference ?? '—'} mono />
            {payment.receiptNumber && <Row label="Receipt" value={payment.receiptNumber} />}
            <Row label="Created" value={formatDate(payment.createdAt)} />
          </div>

          {terminal ? (
            <div className="border-t border-border px-5 py-5">
              {payment.status === 'successful' ? (
                <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-4 text-sm text-green-800">
                  <p className="flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="size-4" aria-hidden="true" />
                    Payment confirmed
                  </p>
                  <p className="mt-1 text-xs leading-5">
                    The invoice balance was updated by the mock server. Download the receipt for your records.
                  </p>
                </div>
              ) : (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
                  <p className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="size-4" aria-hidden="true" />
                    Payment {payment.status}
                  </p>
                  <p className="mt-1 text-xs leading-5">{payment.failureReason ?? 'The payment was not completed.'}</p>
                </div>
              )}

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                {payment.status === 'successful' && (
                  <Button onClick={() => void downloadReceiptPdf(payment as RentPayment)}>
                    Download receipt
                  </Button>
                )}
                <Link
                  href={`/tenant/rentals/${payment.agreementId}?tab=payments`}
                  className={buttonVariants({ variant: payment.status === 'successful' ? 'outline' : 'default' })}
                >
                  Back to rent payments
                </Link>
              </div>
            </div>
          ) : (
            <div className="border-t border-border px-5 py-5">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                <CreditCard className="size-3.5" aria-hidden="true" />
                Choose a sandbox outcome
              </p>
              <div className="grid gap-2 sm:grid-cols-3">
                <Button
                  onClick={() => void handleOutcome('success')}
                  disabled={confirm.isPending || done}
                >
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                  Success
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void handleOutcome('failure')}
                  disabled={confirm.isPending || done}
                  className="text-red-600"
                >
                  <XCircle className="size-4" aria-hidden="true" />
                  Failure
                </Button>
                <Button
                  variant="outline"
                  onClick={() => void handleOutcome('cancel')}
                  disabled={confirm.isPending || done}
                >
                  Cancel
                </Button>
              </div>
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-5 text-muted-foreground">
                <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden="true" />
                Nibash never asks for or stores card numbers, PINs or OTPs. Do not enter real payment credentials
                on this demo page.
              </p>
            </div>
          )}
        </div>

        <Link
          href="/tenant/rentals"
          className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          My rentals
        </Link>
      </div>
    </SandboxFrame>
  )
}

function SandboxFrame({ children }: { children: React.ReactNode }) {
  return <main className="min-h-screen bg-gray-50 px-4 py-10 sm:py-16">{children}</main>
}

function Row({
  label,
  value,
  strong,
  mono,
  className,
}: {
  label: string
  value: string
  strong?: boolean
  mono?: boolean
  className?: string
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border pb-3 last:border-0 last:pb-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span
        className={[
          'text-sm text-foreground',
          strong ? 'text-lg font-extrabold' : 'font-medium',
          mono ? 'font-mono text-[11px] text-gray-500' : '',
          className ?? '',
        ].join(' ')}
      >
        {value}
      </span>
    </div>
  )
}
