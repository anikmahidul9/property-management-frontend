'use client'

import type { FieldErrors, UseFormRegister } from 'react-hook-form'
import type { AgreementTermsFormValues } from '@/lib/validation'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export function AgreementTermsFields({
  register,
  errors,
}: {
  register: UseFormRegister<AgreementTermsFormValues>
  errors: FieldErrors<AgreementTermsFormValues>
}) {
  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Monthly rent (BDT)" htmlFor="terms-rent" error={errors.monthlyRent?.message} required>
          <Input id="terms-rent" type="number" min={1000} step="1" aria-invalid={Boolean(errors.monthlyRent)} {...register('monthlyRent', { valueAsNumber: true })} />
        </Field>
        <Field label="Security deposit (BDT)" htmlFor="terms-deposit" error={errors.securityDeposit?.message} required>
          <Input id="terms-deposit" type="number" min={0} step="1" aria-invalid={Boolean(errors.securityDeposit)} {...register('securityDeposit', { valueAsNumber: true })} />
        </Field>
        <Field label="Advance payment (months)" htmlFor="terms-advance" error={errors.advancePayment?.message} required>
          <Input id="terms-advance" type="number" min={0} max={24} aria-invalid={Boolean(errors.advancePayment)} {...register('advancePayment', { valueAsNumber: true })} />
        </Field>
        <Field label="Service charge (BDT/month)" htmlFor="terms-service" error={errors.serviceCharge?.message} required>
          <Input id="terms-service" type="number" min={0} step="1" aria-invalid={Boolean(errors.serviceCharge)} {...register('serviceCharge', { valueAsNumber: true })} />
        </Field>
        <Field label="Start date" htmlFor="terms-start" error={errors.startDate?.message} required>
          <Input id="terms-start" type="date" aria-invalid={Boolean(errors.startDate)} {...register('startDate')} />
        </Field>
        <Field label="End date" htmlFor="terms-end" error={errors.endDate?.message} required>
          <Input id="terms-end" type="date" aria-invalid={Boolean(errors.endDate)} {...register('endDate')} />
        </Field>
        <Field label="Rent due day" htmlFor="terms-due-day" error={errors.rentDueDay?.message} hint="Day 1–28 of each month" required>
          <Input id="terms-due-day" type="number" min={1} max={28} aria-invalid={Boolean(errors.rentDueDay)} {...register('rentDueDay', { valueAsNumber: true })} />
        </Field>
        <Field label="Minimum rental period (months)" htmlFor="terms-minimum" error={errors.minimumRentalMonths?.message} required>
          <Input id="terms-minimum" type="number" min={1} max={120} aria-invalid={Boolean(errors.minimumRentalMonths)} {...register('minimumRentalMonths', { valueAsNumber: true })} />
        </Field>
        <Field label="Notice period (days)" htmlFor="terms-notice" error={errors.noticePeriodDays?.message} required>
          <Input id="terms-notice" type="number" min={0} max={365} aria-invalid={Boolean(errors.noticePeriodDays)} {...register('noticePeriodDays', { valueAsNumber: true })} />
        </Field>
        <Field label="Grace period (days)" htmlFor="terms-grace" error={errors.gracePeriodDays?.message} required>
          <Input id="terms-grace" type="number" min={0} max={60} aria-invalid={Boolean(errors.gracePeriodDays)} {...register('gracePeriodDays', { valueAsNumber: true })} />
        </Field>
        <Field label="Late fee (BDT)" htmlFor="terms-late-fee" error={errors.lateFeeAmount?.message} required>
          <Input id="terms-late-fee" type="number" min={0} step="1" aria-invalid={Boolean(errors.lateFeeAmount)} {...register('lateFeeAmount', { valueAsNumber: true })} />
        </Field>
        <label className="flex items-start gap-3 rounded-xl border border-border px-4 py-3 text-sm text-gray-700">
          <input type="checkbox" className="mt-0.5 size-4 rounded border-gray-300 text-primary focus:ring-primary" {...register('allowPartialPayments')} />
          <span>
            Allow partial rent payments
            <span className="mt-0.5 block text-[11px] leading-4 text-muted-foreground">
              When off, tenants must pay the full outstanding invoice.
            </span>
          </span>
        </label>
      </div>

      <Field label="Utility responsibility" htmlFor="terms-utility" error={errors.utilityResponsibility?.message} required>
        <Input id="terms-utility" aria-invalid={Boolean(errors.utilityResponsibility)} {...register('utilityResponsibility')} />
      </Field>
      <Field label="Late payment policy" htmlFor="terms-late-policy" error={errors.lateFeePolicy?.message} required>
        <Textarea id="terms-late-policy" rows={2} aria-invalid={Boolean(errors.lateFeePolicy)} {...register('lateFeePolicy')} />
      </Field>
      <Field label="Special conditions" htmlFor="terms-special" error={errors.specialConditions?.message} hint="Optional. Keep language clear and enforceable.">
        <Textarea id="terms-special" rows={3} {...register('specialConditions')} />
      </Field>
    </div>
  )
}
