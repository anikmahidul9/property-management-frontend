'use client'

import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  BadgeCheck,
  Building2,
  Eye,
  LockKeyhole,
  Mail,
  MessageSquareText,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { profileSchema, type ProfileFormValues } from '@/lib/validation'
import { useAuth } from '@/hooks/use-auth'
import { useLandlordStats } from '@/hooks/use-landlord'
import { getErrorMessage } from '@/lib/api/errors'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { formatDate } from '@/lib/utils'

export default function DashboardProfilePage() {
  const { user, updateProfile } = useAuth()
  const statsQuery = useLandlordStats(user?.id)
  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { firstName: '', lastName: '', email: '', phone: '' },
  })

  useEffect(() => {
    if (!user) return
    reset({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
    })
  }, [user, reset])

  const onSubmit = async (values: ProfileFormValues) => {
    setFormError('')
    try {
      const updated = await updateProfile(values)
      reset({
        firstName: updated.firstName,
        lastName: updated.lastName,
        email: updated.email,
        phone: updated.phone,
      })
      toast.success('Your profile has been updated.')
    } catch (error) {
      setFormError(getErrorMessage(error, 'We could not update your profile. Please try again.'))
    }
  }

  if (!user) return null

  return (
    <div>
      <DashboardPageIntro
        title="Profile"
        description="Keep your account details accurate so tenants can reach you easily."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Listings"
          value={statsQuery.data?.totalProperties ?? 0}
          icon={Building2}
          tone="green"
          hint={`${statsQuery.data?.publishedProperties ?? 0} published`}
        />
        <StatCard
          label="Inquiries"
          value={statsQuery.data?.totalInquiries ?? 0}
          icon={MessageSquareText}
          tone="amber"
          hint={`${statsQuery.data?.newInquiries ?? 0} unread`}
        />
        <StatCard
          label="Total views"
          value={(statsQuery.data?.totalViews ?? 0).toLocaleString()}
          icon={Eye}
          tone="violet"
          hint="Across your listings"
        />
      </div>

      <div className="mt-6 grid items-start gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)]">
        <section className="rounded-2xl border border-border bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2">
            <UserRound className="size-5 text-primary" aria-hidden="true" />
            <h2 className="text-lg font-bold tracking-tight text-foreground">Personal information</h2>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            This information appears on inquiries you send and on listings you publish.
          </p>

          {formError && (
            <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label="First name"
                htmlFor="profile-first-name"
                error={errors.firstName?.message}
                required
              >
                <Input
                  id="profile-first-name"
                  autoComplete="given-name"
                  aria-invalid={Boolean(errors.firstName)}
                  {...register('firstName')}
                />
              </Field>
              <Field
                label="Last name"
                htmlFor="profile-last-name"
                error={errors.lastName?.message}
                required
              >
                <Input
                  id="profile-last-name"
                  autoComplete="family-name"
                  aria-invalid={Boolean(errors.lastName)}
                  {...register('lastName')}
                />
              </Field>
            </div>

            <Field
              label="Email address"
              htmlFor="profile-email"
              error={errors.email?.message}
              hint="We use this for account notices and inquiry alerts."
              required
            >
              <Input
                id="profile-email"
                type="email"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                {...register('email')}
              />
            </Field>

            <Field
              label="Phone number"
              htmlFor="profile-phone"
              error={errors.phone?.message}
              hint="Use a Bangladeshi mobile number, e.g. 01712345678."
              required
            >
              <Input
                id="profile-phone"
                type="tel"
                autoComplete="tel"
                aria-invalid={Boolean(errors.phone)}
                {...register('phone')}
              />
            </Field>

            <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
              <Button type="submit" disabled={isSubmitting || !isDirty}>
                <Save className="size-4" aria-hidden="true" />
                {isSubmitting ? 'Saving…' : 'Save changes'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={isSubmitting || !isDirty}
                onClick={() =>
                  reset({
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    phone: user.phone,
                  })
                }
              >
                Reset
              </Button>
              {isDirty && !isSubmitting && (
                <span className="text-xs text-muted-foreground">You have unsaved changes.</span>
              )}
            </div>
          </form>
        </section>

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
            <div className="flex items-center gap-3.5">
              <Avatar name={`${user.firstName} ${user.lastName}`} className="size-14 text-base" />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-base font-bold text-foreground">
                    {user.firstName} {user.lastName}
                  </h2>
                  {user.verified && (
                    <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified account" />
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">{user.email}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone="green" className="capitalize">
                    {user.role}
                  </Badge>
                  <Badge tone={user.verified ? 'green' : 'amber'}>
                    {user.verified ? 'Verified' : 'Verification pending'}
                  </Badge>
                </div>
              </div>
            </div>

            <dl className="mt-5 space-y-3 border-t border-border pt-5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Mail className="size-3.5" aria-hidden="true" />
                  Email
                </dt>
                <dd className="min-w-0 truncate font-medium text-foreground">{user.email}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <Phone className="size-3.5" aria-hidden="true" />
                  Phone
                </dt>
                <dd className="font-medium text-foreground">{user.phone}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Account status
                </dt>
                <dd className="font-medium capitalize text-foreground">{user.status}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">Member since</dt>
                <dd className="font-medium text-foreground">{formatDate(user.createdAt)}</dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-border bg-white p-6 shadow-soft">
            <div className="flex items-center gap-2">
              <LockKeyhole className="size-5 text-primary" aria-hidden="true" />
              <h2 className="text-base font-bold text-foreground">Account security</h2>
            </div>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Your password is managed by Nibash. If you need to reset it or notice unusual activity,
              contact our support team and we will help you secure your account.
            </p>
            <a href="mailto:hello@nibash.com" className="mt-4 inline-flex text-sm font-semibold text-primary-dark hover:underline">
              Contact support
            </a>
          </section>
        </div>
      </div>
    </div>
  )
}
