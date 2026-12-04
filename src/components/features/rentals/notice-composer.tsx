'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Scale, Send } from 'lucide-react'
import { toast } from 'sonner'
import type { RentalAgreement } from '@/types'
import { noticeSchema, type NoticeFormValues } from '@/lib/validation'
import { getErrorMessage } from '@/lib/api/errors'
import { useCreateNotice } from '@/hooks/use-rentals'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { toDateInput } from '@/lib/rentals'

function today() {
  return toDateInput(new Date())
}

export function NoticeComposer({
  agreements,
  landlordId,
  open,
  onClose,
  defaultAgreementId,
}: {
  agreements: RentalAgreement[]
  landlordId?: string
  open: boolean
  onClose: () => void
  defaultAgreementId?: string
}) {
  const createNotice = useCreateNotice(landlordId)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<NoticeFormValues>({
    resolver: zodResolver(noticeSchema),
    defaultValues: {
      agreementId: defaultAgreementId ?? '',
      noticeType: 'rent_reminder',
      title: '',
      description: '',
      issueDate: today(),
      effectiveDate: today(),
      responseDeadline: '',
      sendNow: true,
    },
  })

  useEffect(() => {
    if (!open) return
    reset({
      agreementId: defaultAgreementId ?? agreements[0]?.id ?? '',
      noticeType: 'rent_reminder',
      title: '',
      description: '',
      issueDate: today(),
      effectiveDate: today(),
      responseDeadline: '',
      sendNow: true,
    })
  }, [open, defaultAgreementId, agreements, reset])

  const onSubmit = async (values: NoticeFormValues) => {
    try {
      await createNotice.mutateAsync({
        ...values,
        responseDeadline: values.responseDeadline || undefined,
      })
      toast.success(values.sendNow ? 'Notice sent to the tenant.' : 'Notice saved as a draft.')
      onClose()
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not create the notice.'))
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Send a rental notice"
      description="Notices are delivered in-app and can be downloaded as a PDF. They must follow the signed agreement and applicable law."
      className="sm:max-w-2xl"
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <Field label="Rental agreement" htmlFor="notice-agreement" error={errors.agreementId?.message} required>
          <Select id="notice-agreement" aria-invalid={Boolean(errors.agreementId)} {...register('agreementId')}>
            <option value="">Select an agreement</option>
            {agreements.map((agreement) => (
              <option key={agreement.id} value={agreement.id}>
                {agreement.property.title} — {agreement.tenant.fullName}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Notice type" htmlFor="notice-type" error={errors.noticeType?.message} required>
            <Select id="notice-type" aria-invalid={Boolean(errors.noticeType)} {...register('noticeType')}>
              <option value="rent_reminder">Rent reminder</option>
              <option value="rent_increase">Rent increase</option>
              <option value="renewal">Renewal</option>
              <option value="termination">Termination</option>
              <option value="inspection">Inspection</option>
              <option value="maintenance">Maintenance</option>
              <option value="vacate">Vacate</option>
              <option value="general">General</option>
            </Select>
          </Field>
          <Field label="Title" htmlFor="notice-title" error={errors.title?.message} required>
            <Input id="notice-title" placeholder="Rent due for December" aria-invalid={Boolean(errors.title)} {...register('title')} />
          </Field>
        </div>

        <Field label="Notice text" htmlFor="notice-description" error={errors.description?.message} required>
          <Textarea
            id="notice-description"
            rows={5}
            placeholder="Explain the notice clearly, including dates, amounts and any required action."
            aria-invalid={Boolean(errors.description)}
            {...register('description')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Issue date" htmlFor="notice-issue" error={errors.issueDate?.message} required>
            <Input id="notice-issue" type="date" aria-invalid={Boolean(errors.issueDate)} {...register('issueDate')} />
          </Field>
          <Field label="Effective date" htmlFor="notice-effective" error={errors.effectiveDate?.message} required>
            <Input id="notice-effective" type="date" aria-invalid={Boolean(errors.effectiveDate)} {...register('effectiveDate')} />
          </Field>
          <Field label="Response deadline" htmlFor="notice-deadline" error={errors.responseDeadline?.message} hint="Optional">
            <Input id="notice-deadline" type="date" {...register('responseDeadline')} />
          </Field>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-border px-4 py-3 text-sm text-gray-700">
          <input
            type="checkbox"
            className="mt-0.5 size-4 rounded border-gray-300 text-primary focus:ring-primary"
            {...register('sendNow')}
          />
          <span>Send to the tenant now. Uncheck to save as a draft.</span>
        </label>

        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
          <p className="flex items-center gap-1.5 font-semibold">
            <Scale className="size-4" aria-hidden="true" />
            Legal review reminder
          </p>
          <p className="mt-1">
            Nibash does not automatically evict tenants or terminate agreements from a dashboard action.
            Check the signed agreement&apos;s notice period and Bangladesh law, and obtain legal review
            for termination and rent-increase notices.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            <Send className="size-4" aria-hidden="true" />
            {isSubmitting ? 'Saving…' : 'Save notice'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
