'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { CheckCircle2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { contactSchema, type ContactFormValues } from '@/lib/validation'
import { inquiriesApi } from '@/lib/api/inquiries.api'
import { getErrorMessage } from '@/lib/api/errors'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

export function ContactForm() {
  const [sent, setSent] = useState(false)
  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', phone: '', subject: '', message: '' },
  })

  const onSubmit = async (values: ContactFormValues) => {
    setFormError('')
    try {
      await inquiriesApi.submit({
        name: values.name,
        email: values.email,
        phone: values.phone,
        subject: values.subject,
        message: values.message,
      })
      setSent(true)
      toast.success('Thanks for reaching out. Our team will be in touch soon.')
    } catch (error) {
      setFormError(getErrorMessage(error, 'We could not send your message. Please try again.'))
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-white px-6 py-16 text-center shadow-soft">
        <div className="flex size-14 items-center justify-center rounded-full bg-green-50 text-primary">
          <CheckCircle2 className="size-7" aria-hidden="true" />
        </div>
        <h2 className="mt-5 text-xl font-bold text-foreground">Message received</h2>
        <p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          Thank you for getting in touch. Our team usually replies within one business day.
        </p>
        <Button
          variant="outline"
          className="mt-6"
          onClick={() => {
            setSent(false)
            reset()
          }}
        >
          Send another message
        </Button>
      </div>
    )
  }

  return (
    <div className="rounded-2xl border border-border bg-white p-6 shadow-soft sm:p-8">
      <h2 className="text-xl font-bold text-foreground">Send us a message</h2>
      <p className="mt-1.5 text-sm text-muted-foreground">
        Tell us what you are looking for, or how we can help with your listing.
      </p>

      {formError && (
        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" htmlFor="contact-name" error={errors.name?.message} required>
            <Input
              id="contact-name"
              autoComplete="name"
              placeholder="Your full name"
              aria-invalid={Boolean(errors.name)}
              {...register('name')}
            />
          </Field>
          <Field label="Email" htmlFor="contact-email" error={errors.email?.message} required>
            <Input
              id="contact-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              aria-invalid={Boolean(errors.email)}
              {...register('email')}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Phone (optional)" htmlFor="contact-phone" error={errors.phone?.message}>
            <Input
              id="contact-phone"
              type="tel"
              autoComplete="tel"
              placeholder="01712 345678"
              aria-invalid={Boolean(errors.phone)}
              {...register('phone')}
            />
          </Field>
          <Field label="Subject" htmlFor="contact-subject" error={errors.subject?.message} required>
            <Input
              id="contact-subject"
              placeholder="How can we help?"
              aria-invalid={Boolean(errors.subject)}
              {...register('subject')}
            />
          </Field>
        </div>

        <Field label="Message" htmlFor="contact-message" error={errors.message?.message} required>
          <Textarea
            id="contact-message"
            rows={6}
            placeholder="Share a little about the home you are looking for, or your question about listing a property."
            aria-invalid={Boolean(errors.message)}
            {...register('message')}
          />
        </Field>

        <Button type="submit" disabled={isSubmitting} className="w-full sm:w-auto">
          <Send className="size-4" aria-hidden="true" />
          {isSubmitting ? 'Sending…' : 'Send message'}
        </Button>
      </form>
    </div>
  )
}
