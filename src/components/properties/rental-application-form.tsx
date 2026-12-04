'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, ClipboardCheck, LogIn, ShieldCheck, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import type { Property } from '@/types'
import { rentalApplicationSchema, type RentalApplicationFormValues } from '@/lib/validation'
import { getErrorMessage } from '@/lib/api/errors'
import { useAuth } from '@/hooks/use-auth'
import { useSubmitApplication } from '@/hooks/use-rentals'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { toDateInput } from '@/lib/rentals'
import { cn, formatRent } from '@/lib/utils'

export function RentalApplicationForm({ property }: { property: Property }) {
  const { user, isLoading } = useAuth()
  const submitApplication = useSubmitApplication(user?.id)
  const [submitted, setSubmitted] = useState(false)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<RentalApplicationFormValues>({
    resolver: zodResolver(rentalApplicationSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      currentAddress: '',
      occupation: '',
      familyMembers: 1,
      moveInDate: toDateInput(property.availableFrom),
      message: '',
    },
  })

  useEffect(() => {
    if (!user) return
    reset({
      fullName: `${user.firstName} ${user.lastName}`,
      phone: user.phone,
      email: user.email,
      currentAddress: '',
      occupation: '',
      familyMembers: 1,
      moveInDate: toDateInput(property.availableFrom),
      message: '',
    })
  }, [user, property.availableFrom, reset])

  const onSubmit = async (values: RentalApplicationFormValues) => {
    try {
      await submitApplication.mutateAsync({ ...values, propertyId: property.id })
      setSubmitted(true)
      toast.success('Rental request submitted to the landlord.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not submit your rental request.'))
    }
  }

  if (isLoading) {
    return <div className="h-72 animate-pulse rounded-2xl bg-gray-100" />
  }

  if (!user) {
    return (
      <div className="rounded-2xl border border-border bg-white p-6 text-center shadow-soft sm:p-8">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-green-50 text-primary">
          <LogIn className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-bold text-foreground">Sign in to request this rental</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          Rental requests are tied to a verified tenant account so the landlord can review who is
          applying and you can track the agreement online.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Link
            href={`/login?next=${encodeURIComponent(`/properties/${property.id}/apply`)}`}
            className={buttonVariants()}
          >
            Sign in
          </Link>
          <Link
            href={`/register?next=${encodeURIComponent(`/properties/${property.id}/apply`)}`}
            className={buttonVariants({ variant: 'outline' })}
          >
            Create tenant account
          </Link>
        </div>
      </div>
    )
  }

  if (user.role !== 'tenant') {
    return (
      <div className="rounded-2xl border border-border bg-white p-6 text-center shadow-soft sm:p-8">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <UserRound className="size-6" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-bold text-foreground">Tenant account required</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          You are signed in as a {user.role}. Only tenant accounts can submit rental applications.
        </p>
        <Link href="/properties" className={cn(buttonVariants({ variant: 'outline' }), 'mt-5')}>
          Back to properties
        </Link>
      </div>
    )
  }

  if (submitted) {
    return (
      <div className="rounded-2xl border border-green-200 bg-white p-6 text-center shadow-soft sm:p-8">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-green-50 text-primary">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </span>
        <h2 className="mt-4 text-xl font-bold text-foreground">Rental request submitted</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
          The landlord will review your application. You can track its status and any agreement from
          your tenant dashboard.
        </p>
        <div className="mt-5 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/tenant/rentals" className={buttonVariants()}>
            Go to my rentals
          </Link>
          <Link href="/properties" className={buttonVariants({ variant: 'outline' })}>
            Browse more properties
          </Link>
        </div>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6"
    >
      <div className="flex items-start gap-3 rounded-xl bg-green-50 px-4 py-3 text-xs leading-5 text-green-900">
        <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Your request goes only to this landlord. Rent, deposits and service charges are set in the
          agreement later — never send money before an agreement is signed and a verified invoice is issued.
        </p>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="apply-name" error={errors.fullName?.message} required>
          <Input id="apply-name" autoComplete="name" aria-invalid={Boolean(errors.fullName)} {...register('fullName')} />
        </Field>
        <Field label="Phone" htmlFor="apply-phone" error={errors.phone?.message} required>
          <Input id="apply-phone" type="tel" autoComplete="tel" aria-invalid={Boolean(errors.phone)} {...register('phone')} />
        </Field>
        <Field label="Email" htmlFor="apply-email" error={errors.email?.message} required>
          <Input id="apply-email" type="email" autoComplete="email" aria-invalid={Boolean(errors.email)} {...register('email')} />
        </Field>
        <Field label="Occupation" htmlFor="apply-occupation" error={errors.occupation?.message} required>
          <Input id="apply-occupation" placeholder="e.g. Software engineer" aria-invalid={Boolean(errors.occupation)} {...register('occupation')} />
        </Field>
        <Field label="Current address" htmlFor="apply-address" error={errors.currentAddress?.message} required className="sm:col-span-2">
          <Input id="apply-address" autoComplete="street-address" aria-invalid={Boolean(errors.currentAddress)} {...register('currentAddress')} />
        </Field>
        <Field label="People moving in" htmlFor="apply-family" error={errors.familyMembers?.message} required>
          <Input id="apply-family" type="number" min={1} max={30} aria-invalid={Boolean(errors.familyMembers)} {...register('familyMembers', { valueAsNumber: true })} />
        </Field>
        <Field label="Preferred move-in date" htmlFor="apply-move-in" error={errors.moveInDate?.message} required>
          <Input id="apply-move-in" type="date" aria-invalid={Boolean(errors.moveInDate)} {...register('moveInDate')} />
        </Field>
      </div>

      <Field
        label="Message to the landlord"
        htmlFor="apply-message"
        error={errors.message?.message}
        hint="Mention your move-in plans, household and anything the landlord should know."
        required
        className="mt-4"
      >
        <Textarea
          id="apply-message"
          rows={4}
          placeholder={`Assalamu alaikum, I am interested in ${property.title} at ${formatRent(property.rent)} per month. I would like to schedule a viewing.`}
          aria-invalid={Boolean(errors.message)}
          {...register('message')}
        />
      </Field>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-[11px] leading-5 text-muted-foreground">
          By submitting, you confirm the information is accurate and consent to the landlord reviewing it.
        </p>
        <Button type="submit" disabled={isSubmitting} className="sm:shrink-0">
          <ClipboardCheck className="size-4" aria-hidden="true" />
          {isSubmitting ? 'Submitting…' : 'Submit rental request'}
        </Button>
      </div>
    </form>
  )
}
