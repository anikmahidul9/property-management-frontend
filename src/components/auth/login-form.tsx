'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { loginSchema, type LoginFormValues } from '@/lib/validation'
import { useAuth } from '@/hooks/use-auth'
import { getErrorMessage } from '@/lib/api/errors'
import { DEMO_ACCOUNTS } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

export function LoginForm({ next }: { next?: string }) {
  const router = useRouter()
  const { login } = useAuth()
  const [showPassword, setShowPassword] = useState(false)
  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  })

  const onSubmit = async (values: LoginFormValues) => {
    setFormError('')
    try {
      const user = await login(values)
      toast.success(`Welcome back, ${user.firstName}.`)

      const fallback =
        user.role === 'admin' ? '/admin' : user.role === 'landlord' ? '/dashboard' : '/tenant'
      const destination =
        (user.role === 'landlord' && next?.startsWith('/dashboard')) ||
        (user.role === 'admin' && next?.startsWith('/admin')) ||
        (user.role === 'tenant' && next?.startsWith('/tenant'))
          ? next!
          : fallback

      router.push(destination)
      router.refresh()
    } catch (error) {
      setFormError(getErrorMessage(error, 'We could not sign you in. Check your details and try again.'))
    }
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground">Welcome back</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Sign in to manage your listings and conversations.
        </p>
      </div>

      {formError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {formError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Field label="Email address" htmlFor="login-email" error={errors.email?.message} required>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={Boolean(errors.email)}
            {...register('email')}
          />
        </Field>

        <Field label="Password" htmlFor="login-password" error={errors.password?.message} required>
          <div className="relative">
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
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

        <div className="flex items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              className="size-4 rounded border-gray-300 accent-primary"
              {...register('rememberMe')}
            />
            Remember me
          </label>
          <Link href="/contact" className="text-sm font-semibold text-primary-dark hover:underline">
            Need help?
          </Link>
        </div>

        <Button type="submit" className="w-full" disabled={isSubmitting}>
          <LogIn className="size-4" aria-hidden="true" />
          {isSubmitting ? 'Signing in…' : 'Login'}
        </Button>
      </form>

      <div className="mt-7 rounded-xl border border-border bg-gray-50 p-4">
        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-gray-500">
          Log in with account
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.email}
              type="button"
              onClick={() => {
                setValue('email', account.email, { shouldValidate: true })
                setValue('password', account.password, { shouldValidate: true })
                toast.info(`${account.label} details filled in. Press Login to continue.`)
              }}
              className="rounded-full border border-border bg-white px-3 py-1.5 text-xs font-semibold text-gray-600 transition-colors hover:border-primary/30 hover:bg-green-50 hover:text-primary-dark"
            >
              {account.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-7 text-center text-sm text-muted-foreground">
        New to Nibash?{' '}
        <Link href="/register" className="font-semibold text-primary-dark hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}
