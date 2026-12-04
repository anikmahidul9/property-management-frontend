'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  Send,
  ShieldCheck,
} from 'lucide-react'
import { toast } from 'sonner'
import type { Property } from '@/types'
import { inquirySchema, type InquiryFormValues } from '@/lib/validation'
import { inquiriesApi } from '@/lib/api/inquiries.api'
import { getErrorMessage } from '@/lib/api/errors'
import { useAuth } from '@/hooks/use-auth'
import { Avatar } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { formatDate, formatRent } from '@/lib/utils'

export function PropertyContactCard({ property }: { property: Property }) {
  const { user } = useAuth()
  const [sent, setSent] = useState(false)
  const { phone, email, whatsapp } = property.landlord.contactVisibility

  const {
    register,
    handleSubmit,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<InquiryFormValues>({
    resolver: zodResolver(inquirySchema),
    defaultValues: { name: '', email: '', phone: '', message: '' },
  })

  useEffect(() => {
    if (!user) return
    reset({
      ...getValues(),
      name: `${user.firstName} ${user.lastName}`,
      email: user.email,
      phone: user.phone,
    })
  }, [user, reset, getValues])

  const onSubmit = async (values: InquiryFormValues) => {
    try {
      await inquiriesApi.submit({
        ...values,
        propertyId: property.id,
        tenantId: user?.role === 'tenant' ? user.id : undefined,
      })
      setSent(true)
      toast.success('Your inquiry has been sent to the landlord.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not send your inquiry. Please try again.'))
    }
  }

  const whatsappNumber = property.landlord.whatsapp?.replace(/\D/g, '')
  const whatsappMessage = encodeURIComponent(
    `Hello ${property.landlord.name}, I am interested in "${property.title}" listed on Nibash.`,
  )

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Monthly rent</p>
        <div className="mt-1.5 flex items-baseline gap-1.5">
          <span className="text-3xl font-extrabold tracking-tight text-foreground">
            {formatRent(property.rent)}
          </span>
          <span className="text-sm text-muted-foreground">/month</span>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-gray-50 p-3.5 text-sm">
          <div>
            <p className="text-[11px] text-muted-foreground">Advance</p>
            <p className="mt-0.5 font-semibold text-foreground">
              {property.advancePayment === 0 ? 'None' : `${property.advancePayment} month${property.advancePayment === 1 ? '' : 's'}`}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Service charge</p>
            <p className="mt-0.5 font-semibold text-foreground">
              {property.serviceCharge > 0 ? formatRent(property.serviceCharge) : 'Included'}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Available</p>
            <p className="mt-0.5 font-semibold text-foreground">{formatDate(property.availableFrom)}</p>
          </div>
          <div>
            <p className="text-[11px] text-muted-foreground">Minimum stay</p>
            <p className="mt-0.5 font-semibold text-foreground">{property.minRentalDuration}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
          <CalendarDays className="size-3.5 text-primary" aria-hidden="true" />
          Move-in ready · {property.furnishing}
        </div>
        <Link
          href={`/properties/${property.id}/apply`}
          className={`${buttonVariants()} mt-4 w-full`}
        >
          Request to rent
        </Link>
        <p className="mt-2 text-center text-[11px] leading-4 text-muted-foreground">
          Submit an application. No payment is taken until an agreement is signed.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-white p-5 shadow-soft">
        <div className="flex items-center gap-3">
          <Avatar name={property.landlord.name} className="size-12 text-sm" />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-bold text-foreground">{property.landlord.name}</p>
              {property.landlord.verified && (
                <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified landlord" />
              )}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Landlord · Member since {new Date(property.landlord.memberSince).getFullYear()}
            </p>
          </div>
        </div>

        {property.landlord.verified && (
          <div className="mt-3 flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-xs font-medium text-green-800">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Identity and ownership verified
          </div>
        )}

        <div className="mt-4 space-y-2">
          {phone && property.landlord.phone && (
            <a
              href={`tel:${property.landlord.phone.replace(/\s/g, '')}`}
              className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-primary/30 hover:bg-green-50"
            >
              <Phone className="size-4 text-primary" aria-hidden="true" />
              <span className="flex-1">{property.landlord.phone}</span>
              <span className="text-[11px] text-muted-foreground">Call</span>
            </a>
          )}
          {email && property.landlord.email && (
            <a
              href={`mailto:${property.landlord.email}`}
              className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-primary/30 hover:bg-green-50"
            >
              <Mail className="size-4 text-primary" aria-hidden="true" />
              <span className="flex-1 truncate">{property.landlord.email}</span>
              <span className="text-[11px] text-muted-foreground">Email</span>
            </a>
          )}
          {whatsapp && whatsappNumber && (
            <a
              href={`https://wa.me/${whatsappNumber}?text=${whatsappMessage}`}
              target="_blank"
              rel="noreferrer noopener"
              className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:border-primary/30 hover:bg-green-50"
            >
              <MessageCircle className="size-4 text-primary" aria-hidden="true" />
              <span className="flex-1">WhatsApp</span>
              <span className="text-[11px] text-muted-foreground">Message</span>
            </a>
          )}
        </div>

        <div className="mt-5 border-t border-border pt-5">
          {sent ? (
            <div className="rounded-xl bg-green-50 p-4 text-center">
              <CheckCircle2 className="mx-auto size-8 text-primary" aria-hidden="true" />
              <p className="mt-2 text-sm font-bold text-green-900">Inquiry sent</p>
              <p className="mt-1 text-xs leading-5 text-green-800">
                The landlord can now reach you using the contact details you provided.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-3 text-xs font-semibold text-primary-dark underline underline-offset-4"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-foreground">Contact the landlord</h3>
                <Badge tone="green">Direct</Badge>
              </div>

              <Field label="Your name" htmlFor="inquiry-name" error={errors.name?.message} required>
                <Input id="inquiry-name" placeholder="Full name" aria-invalid={Boolean(errors.name)} {...register('name')} />
              </Field>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-1">
                <Field label="Email" htmlFor="inquiry-email" error={errors.email?.message} required>
                  <Input
                    id="inquiry-email"
                    type="email"
                    placeholder="you@example.com"
                    aria-invalid={Boolean(errors.email)}
                    {...register('email')}
                  />
                </Field>
                <Field label="Phone" htmlFor="inquiry-phone" error={errors.phone?.message} required>
                  <Input
                    id="inquiry-phone"
                    type="tel"
                    placeholder="01712 345678"
                    aria-invalid={Boolean(errors.phone)}
                    {...register('phone')}
                  />
                </Field>
              </div>

              <Field label="Message" htmlFor="inquiry-message" error={errors.message?.message} required>
                <Textarea
                  id="inquiry-message"
                  rows={3}
                  placeholder={`Hello, I am interested in this property. Could we arrange a viewing?`}
                  aria-invalid={Boolean(errors.message)}
                  {...register('message')}
                />
              </Field>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                <Send className="size-4" aria-hidden="true" />
                {isSubmitting ? 'Sending…' : 'Send inquiry'}
              </Button>
              <p className="text-center text-[11px] leading-4 text-muted-foreground">
                Your details are shared only with this landlord.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
