'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, FileSignature } from 'lucide-react'
import { toast } from 'sonner'
import type { RentalAgreement } from '@/types'
import { signatureSchema, type SignatureFormValues } from '@/lib/validation'
import { getErrorMessage } from '@/lib/api/errors'
import { useSignAgreement } from '@/hooks/use-rentals'
import { useAuth } from '@/hooks/use-auth'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'

export function SignatureModal({
  agreement,
  role,
  open,
  onClose,
}: {
  agreement: RentalAgreement
  role: 'landlord' | 'tenant'
  open: boolean
  onClose: () => void
}) {
  const { user } = useAuth()
  const signMutation = useSignAgreement()
  const expectedName = role === 'tenant' ? agreement.tenant.fullName : agreement.landlord.fullName

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<SignatureFormValues>({
    resolver: zodResolver(signatureSchema),
    defaultValues: { fullName: '', consent: false },
  })

  useEffect(() => {
    if (open) reset({ fullName: '', consent: false })
  }, [open, reset])

  const onSubmit = async (values: SignatureFormValues) => {
    try {
      await signMutation.mutateAsync({
        id: agreement.id,
        input: {
          signerId: user!.id,
          fullName: values.fullName,
          consent: values.consent,
          signatureType: 'typed',
        },
      })
      toast.success('Signature recorded for this agreement version.')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not record your signature.'))
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Sign rental agreement"
      description={`You are signing version ${agreement.currentVersion} as the ${role}. The exact document snapshot and consent time will be recorded.`}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
          <p className="font-semibold">About this electronic signature</p>
          <p className="mt-1">
            This records your name, consent, timestamp, document hash and agreement version. A typed
            name alone is not a guarantee of legal validity; use a compliant e-signature provider for
            higher-assurance execution.
          </p>
        </div>

        <Field
          label={`Type your full name (${expectedName})`}
          htmlFor="signature-name"
          error={errors.fullName?.message}
          required
        >
          <Input
            id="signature-name"
            autoComplete="name"
            placeholder={expectedName}
            aria-invalid={Boolean(errors.fullName)}
            {...register('fullName')}
          />
        </Field>

        <label className="flex items-start gap-3 rounded-xl border border-border px-4 py-3 text-sm text-gray-700">
          <input
            type="checkbox"
            className="mt-0.5 size-4 rounded border-gray-300 text-primary focus:ring-primary"
            aria-invalid={Boolean(errors.consent)}
            {...register('consent')}
          />
          <span>
            I confirm that I have read this agreement, I agree to its terms, and I consent to sign
            electronically as the {role}.
          </span>
        </label>
        {errors.consent && (
          <p className="text-xs font-medium text-red-600" role="alert">
            {errors.consent.message}
          </p>
        )}

        <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? (
              'Recording signature…'
            ) : (
              <>
                <FileSignature className="size-4" aria-hidden="true" />
                Sign version {agreement.currentVersion}
              </>
            )}
          </Button>
        </div>

        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <CheckCircle2 className="size-3.5 text-primary" aria-hidden="true" />
          Signed versions cannot be edited. Any change requires a new version or amendment.
        </p>
      </form>
    </Modal>
  )
}
