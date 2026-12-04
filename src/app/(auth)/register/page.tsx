import type { Metadata } from 'next'
import { RegisterForm } from '@/components/auth/register-form'

export const metadata: Metadata = {
  title: 'Create an Account',
  description: 'Create a free Nibash account as a tenant or landlord.',
}

export default function RegisterPage() {
  return <RegisterForm />
}
