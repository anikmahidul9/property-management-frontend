'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Building2, Eye, EyeOff, Search, UserPlus } from 'lucide-react'
import { toast } from 'sonner'
import { registerSchema, type RegisterFormValues } from '@/lib/validation'
import { useAuth } from '@/hooks/use-auth'
import { getErrorMessage } from '@/lib/api/errors'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

export function RegisterForm() {
  const router = useRouter()
  const { register: createAccount } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      role: 'tenant',
    },
  })

  const selectedRole = watch('role')

  const onSubmit = async (values: RegisterFormValues) => {
    setFormError('')
    try {
      const { confirmPassword: _confirm, ...payload } = values
      const user = await createAccount(payload)
      toast.success(`Welcome to Nibash, ${user.firstName}.`)
      router.push(user.role === 'landlord' ? '/dashboard' : '/properties')
      router.refresh()
    } catch (error) {
      setFormError(getErrorMessage(error, 'We could not create your account. Please try again.'))
    }
  }

  return (
    <div>
      <div className="mb-7">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Create your account</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Save searches, contact landlords and list your property in minutes.
        </p>
      </div>

      {formError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="register-first-name" error={errors.firstName?.message} required>
            <Input
              id="register-first-name"
              autoComplete="given-name"
              placeholder="Shihab"
              aria-invalid={Boolean(errors.firstName)}
              {...register('firstName')}
            />
          </Field>
          <Field label="Last name" htmlFor="register-last-name" error={errors.lastName?.message} required>
            <Input
              id="register-last-name"
              autoComplete="family-name"
              placeholder="Islam"
              aria-invalid={Boolean(errors.lastName)}
              {...register('lastName')}
            />
          </Field>
        </div>

        <Field label="Email address" htmlFor="register-email" error={errors.email?.message} required>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </Field>

        <Field label="Phone number" htmlFor="register-phone" error={errors.phone?.message} required>
          <Input
            id="register-phone"
            type="tel"
            autoComplete="tel"
            placeholder="01712 345678"
            aria-invalid={Boolean(errors.phone)}
            {...register('phone')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" htmlFor="register-password" error={errors.password?.message} required>
            <div className="relative">
              <Input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                aria-invalid={Boolean(errors.password)}
                className="pr-11"
                {...register('password')}
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1.5 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          <Field
            label="Confirm password"
            htmlFor="register-confirm-password"
            error={errors.confirmPassword?.message}
            required
          >
            <Input
              id="register-confirm-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repeat password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register('confirmPassword')}
            />
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 block text-sm font-medium text-gray-700">
            Account type <span className="text-red-500">*</span>
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <label
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
                selectedRole === 'tenant'
                  ? 'border-primary bg-green-50/60 ring-1 ring-primary/20'
                  : 'border-border bg-white hover:border-gray-300',
              )}
            >
              <input type="radio" value="tenant" className="sr-only" {...register('role')} />
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
                <Search className="size-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">Tenant</span>
                <span className="mt-0.5 block text-xs leading-4 text-muted-foreground">I am looking for a home</span>
              </span>
            </label>
            <label
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
                selectedRole === 'landlord'
                  ? 'border-primary bg-green-50/60 ring-1 ring-primary/20'
                  : 'border-border bg-white hover:border-gray-300',
              )}
            >
              <input type="radio" value="landlord" className="sr-only" {...register('role')} />
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-primary shadow-sm">
                <Building2 className="size-4" aria-hidden="true" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-foreground">Landlord</span>
                <span className="mt-0.5 block text-xs leading-4 text-muted-foreground">I have a property to rent</span>
              </span>
            </label>
          </div>
          {errors.role?.message && <p className="mt-1.5 text-xs font-medium text-red-600">{errors.role.message}</p>}
        </fieldset>

        <p className="text-xs leading-5 text-muted-foreground">
          By creating an account, you agree to our{' '}
          <Link href="/terms" className="font-semibold text-primary-dark hover:underline">
            Terms & Conditions
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="font-semibold text-primary-dark hover:underline">
            Privacy Policy
          </Link>
          .
        </p>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          <UserPlus className="size-4" aria-hidden="true" />
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href="/login" className="font-semibold text-primary-dark hover:underline">
          Login
        </Link>
      </p>
    </div>
  )
}
