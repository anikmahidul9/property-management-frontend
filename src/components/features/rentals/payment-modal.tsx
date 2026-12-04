'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CreditCard, LockKeyhole, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'
import type { RentInvoice } from '@/types'
import { paymentCheckoutSchema, type PaymentCheckoutFormValues } from '@/lib/validation'
import { getErrorMessage } from '@/lib/api/errors'
import { useCheckoutPayment } from '@/hooks/use-rentals'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { formatRent } from '@/lib/utils'

export function PaymentModal({
  invoice,
  allowPartial,
  open,
  onClose,
}: {
  invoice: RentInvoice
  allowPartial: boolean
  open: boolean
  onClose: () => void
}) {
  const router = useRouter()
  const { user } = useAuth()
  const checkout = useCheckoutPayment(user?.id)
  const outstanding = Math.max(0, invoice.totalAmount - invoice.paidAmount)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PaymentCheckoutFormValues>({
    resolver: zodResolver(paymentCheckoutSchema),
    defaultValues: { method: 'bkash', amount: outstanding },
  })

  useEffect(() => {
    if (open) reset({ method: 'bkash', amount: outstanding })
  }, [open, outstanding, reset])

  const onSubmit = async (values: PaymentCheckoutFormValues) => {
    if (!user) return
    if (values.amount > outstanding) {
      toast.error('The amount cannot exceed the outstanding balance.')
      return
    }
    if (!allowPartial && values.amount !== outstanding) {
      toast.error('This agreement requires the full outstanding amount.')
      return
    }

    try {
      const result = await checkout.mutateAsync({
        invoiceId: invoice.id,
        method: values.method,
        amount: values.amount,
        idempotencyKey:
          typeof crypto !== 'undefined' && 'randomUUID' in crypto
            ? crypto.randomUUID()
            : `checkout-${invoice.id}-${Date.now()}`,
      })
      toast.success('Secure checkout created. Complete the payment on the next screen.')
      onClose()
      router.push(result.gatewayUrl)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not start the payment.'))
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Pay ${invoice.invoiceNumber}`}
      description={`Outstanding balance ${formatRent(outstanding)}. The amount is verified by the server before checkout.`}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-xs leading-5 text-green-900">
          <p className="flex items-center gap-1.5 font-semibold">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Hosted checkout · sandbox mode
          </p>
          <p className="mt-1">
            This demo opens a clearly labelled sandbox gateway. In production the backend creates the
            SSLCommerz session, verifies the callback signature, and marks the invoice paid only after
            a verified server-to-server confirmation.
          </p>
        </div>

        <Field label="Payment method" htmlFor="payment-method" error={errors.method?.message} required>
          <Select id="payment-method" aria-invalid={Boolean(errors.method)} {...register('method')}>
            <option value="bkash">bKash</option>
            <option value="nagad">Nagad</option>
            <option value="rocket">Rocket</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="card">Debit / credit card</option>
          </Select>
        </Field>

        <Field
          label="Amount (BDT)"
          htmlFor="payment-amount"
          error={errors.amount?.message}
          hint={allowPartial ? 'Partial payments are allowed for this agreement.' : 'The full outstanding balance is required.'}
          required
        >
          <Input
            id="payment-amount"
            type="number"
            min={1}
            max={outstanding}
            step="1"
            disabled={!allowPartial}
            aria-invalid={Boolean(errors.amount)}
            {...register('amount', { valueAsNumber: true })}
          />
        </Field>

        <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3 text-[11px] leading-5 text-muted-foreground">
          <LockKeyhole className="size-4 shrink-0 text-primary" aria-hidden="true" />
          Nibash never stores card numbers, PINs or OTPs. Never share your PIN or OTP with anyone.
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            <CreditCard className="size-4" aria-hidden="true" />
            {isSubmitting ? 'Starting checkout…' : 'Continue to checkout'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
