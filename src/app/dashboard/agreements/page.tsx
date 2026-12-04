'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  Plus,
  UsersRound,
} from 'lucide-react'
import { toast } from 'sonner'
import type { RentalAgreement, RentalApplication } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import { useLandlordProperties } from '@/hooks/use-landlord'
import {
  useCreateAgreement,
  useLandlordAgreements,
  useLandlordApplications,
} from '@/hooks/use-rentals'
import { agreementTermsSchema, type AgreementTermsFormValues } from '@/lib/validation'
import { getErrorMessage } from '@/lib/api/errors'
import { addMonths, toDateInput } from '@/lib/rentals'
import { DashboardPageIntro } from '@/components/features/dashboard/page-intro'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { AgreementStatusBadge } from '@/components/features/rentals/status-badges'
import { AgreementTermsFields } from '@/components/features/rentals/agreement-terms-fields'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Field } from '@/components/ui/field'
import { Modal } from '@/components/ui/modal'
import { Select } from '@/components/ui/select'
import { cn, formatDate, formatRent, formatRelativeDate } from '@/lib/utils'

type Filter = 'all' | RentalAgreement['status']

const filters: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'tenant_signed', label: 'Tenant signed' },
  { value: 'active', label: 'Active' },
  { value: 'expired', label: 'Expired' },
  { value: 'terminated', label: 'Terminated' },
]

function termsForApplication(
  application: RentalApplication,
  property: { rent: number; advancePayment: number; serviceCharge: number; availableFrom: string } | undefined,
): AgreementTermsFormValues {
  const start = new Date(application.moveInDate)
  const end = addMonths(start, 12)
  end.setDate(end.getDate() - 1)

  return {
    monthlyRent: property?.rent ?? 0,
    securityDeposit: (property?.rent ?? 0) * 2,
    advancePayment: property?.advancePayment ?? 0,
    serviceCharge: property?.serviceCharge ?? 0,
    utilityResponsibility: 'Tenant pays electricity, gas and water usage based on meter readings.',
    startDate: toDateInput(start),
    endDate: toDateInput(end),
    rentDueDay: 5,
    minimumRentalMonths: 12,
    noticePeriodDays: 60,
    lateFeePolicy: 'A flat late fee applies after the grace period stated in this agreement.',
    lateFeeAmount: 1000,
    gracePeriodDays: 5,
    allowPartialPayments: false,
    specialConditions:
      'The property must be used for residential purposes only. Subletting requires written consent from the landlord.',
  }
}

export default function LandlordAgreementsPage() {
  const router = useRouter()
  const { user } = useAuth()
  const agreementsQuery = useLandlordAgreements(user?.id)
  const applicationsQuery = useLandlordApplications(user?.id)
  const propertiesQuery = useLandlordProperties(user?.id)
  const createAgreement = useCreateAgreement(user?.id)

  const [filter, setFilter] = useState<Filter>('all')
  const [open, setOpen] = useState(false)
  const [applicationId, setApplicationId] = useState('')

  const agreements = useMemo(() => agreementsQuery.data ?? [], [agreementsQuery.data])
  const approvedApplications = useMemo(
    () => (applicationsQuery.data ?? []).filter((application) => application.status === 'approved'),
    [applicationsQuery.data],
  )
  const properties = propertiesQuery.data?.items ?? []
  const filtered = filter === 'all' ? agreements : agreements.filter((agreement) => agreement.status === filter)

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<AgreementTermsFormValues>({
    resolver: zodResolver(agreementTermsSchema),
    defaultValues: termsForApplication(
      {
        id: '',
        propertyId: '',
        propertyTitle: '',
        tenantId: '',
        landlordId: '',
        fullName: '',
        phone: '',
        email: '',
        currentAddress: '',
        occupation: '',
        familyMembers: 1,
        moveInDate: new Date().toISOString(),
        message: '',
        status: 'approved',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      undefined,
    ),
  })

  const selectedApplication = approvedApplications.find((application) => application.id === applicationId)
  const selectedProperty = selectedApplication
    ? properties.find((property) => property.id === selectedApplication.propertyId)
    : undefined
  const watchedStart = watch('startDate')

  useEffect(() => {
    if (!selectedApplication) return
    reset(termsForApplication(selectedApplication, selectedProperty))
  }, [selectedApplication?.id, selectedProperty?.id, reset]) // eslint-disable-line react-hooks/exhaustive-deps

  const openCreate = () => {
    const first = approvedApplications[0]
    setApplicationId(first?.id ?? '')
    if (!first) {
      toast.error('Approve a rental application before creating an agreement.')
      return
    }
    setOpen(true)
  }

  const onSubmit = async (values: AgreementTermsFormValues) => {
    if (!selectedApplication) {
      toast.error('Select an approved application.')
      return
    }
    try {
      const agreement = await createAgreement.mutateAsync({
        applicationId: selectedApplication.id,
        propertyId: selectedApplication.propertyId,
        tenantId: selectedApplication.tenantId,
        terms: {
          ...values,
          startDate: new Date(values.startDate).toISOString(),
          endDate: new Date(values.endDate).toISOString(),
          specialConditions: values.specialConditions ?? '',
        },
      })
      toast.success('Draft agreement created. Review the terms and send it to the tenant.')
      setOpen(false)
      router.push(`/dashboard/agreements/${agreement.id}`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not create the agreement.'))
    }
  }

  const counts = useMemo(() => {
    const draft = agreements.filter((item) => item.status === 'draft').length
    const awaiting = agreements.filter((item) => ['sent', 'reviewing', 'tenant_signed', 'signed'].includes(item.status)).length
    const active = agreements.filter((item) => item.status === 'active').length
    return { draft, awaiting, active }
  }, [agreements])

  return (
    <div>
      <DashboardPageIntro
        title="Rental agreements"
        description="Prepare clear terms, send them to tenants, collect electronic signatures and keep a versioned record."
        actions={
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-4" aria-hidden="true" />
            New agreement
          </Button>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <StatCard label="Drafts" value={counts.draft} icon={FileText} tone="gray" hint="Not sent yet" />
        <StatCard label="Awaiting signatures" value={counts.awaiting} icon={Clock3} tone="amber" hint="Sent or partly signed" />
        <StatCard label="Active" value={counts.active} icon={CheckCircle2} tone="green" hint="Current tenancies" />
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        {filters.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => setFilter(item.value)}
            aria-pressed={filter === item.value}
            className={cn(
              'rounded-full border px-3.5 py-2 text-sm font-medium transition-colors',
              filter === item.value
                ? 'border-primary bg-primary text-white'
                : 'border-border bg-white text-gray-600 hover:border-gray-300',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      {agreementsQuery.isError ? (
        <DashboardError title="Could not load rental agreements" onRetry={() => void agreementsQuery.refetch()} />
      ) : agreementsQuery.isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-2xl bg-gray-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={agreements.length === 0 ? 'No rental agreements yet' : 'Nothing in this view'}
          description={
            agreements.length === 0
              ? 'Approve a rental application, then create the agreement with rent, deposit, dates and notice terms.'
              : 'Try another status filter.'
          }
          action={
            agreements.length === 0 ? (
              <Button onClick={openCreate}>
                <Plus className="size-4" aria-hidden="true" />
                Create agreement
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setFilter('all')}>
                Show all agreements
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((agreement) => (
            <article key={agreement.id} className="rounded-2xl border border-border bg-white p-5 shadow-soft">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-foreground">{agreement.property.title}</h2>
                    <AgreementStatusBadge status={agreement.status} />
                    <span className="text-[11px] text-muted-foreground">v{agreement.currentVersion}</span>
                  </div>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                    <UsersRound className="size-4 text-primary" aria-hidden="true" />
                    Tenant: <span className="font-medium text-foreground">{agreement.tenant.fullName}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatRent(agreement.terms.monthlyRent)}/month · {formatDate(agreement.terms.startDate)} –{' '}
                    {formatDate(agreement.terms.endDate)} · due day {agreement.terms.rentDueDay}
                  </p>
                  <p className="mt-1 text-[11px] text-gray-400">Updated {formatRelativeDate(agreement.updatedAt)}</p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <Link
                    href={`/dashboard/agreements/${agreement.id}`}
                    className="inline-flex h-9 items-center gap-2 rounded-xl bg-primary px-3.5 text-[13px] font-semibold text-white hover:bg-primary-dark"
                  >
                    Open
                    <ArrowRight className="size-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create rental agreement"
        description="Start from an approved application. The property and tenant are fixed; you can still edit the terms before sending."
        className="sm:max-w-3xl"
      >
        {approvedApplications.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-gray-50 p-5 text-sm text-muted-foreground">
            There are no approved applications yet.{' '}
            <Link href="/dashboard/applications" className="font-semibold text-primary-dark hover:underline">
              Review applications
            </Link>
            .
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
            <Field label="Approved application" htmlFor="agreement-application" required>
              <Select
                id="agreement-application"
                value={applicationId}
                onChange={(event) => setApplicationId(event.target.value)}
              >
                {approvedApplications.map((application) => (
                  <option key={application.id} value={application.id}>
                    {application.fullName} — {application.propertyTitle}
                  </option>
                ))}
              </Select>
            </Field>

            {selectedApplication && (
              <div className="rounded-xl bg-green-50 px-4 py-3 text-xs leading-5 text-green-900">
                Creating an agreement is not a payment request. The tenant must review and sign before any
                invoice becomes payable. Rent starts on the chosen start date ({watchedStart || 'not set'}).
              </div>
            )}

            <AgreementTermsFields register={register} errors={errors} />

            <div className="flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting || !selectedApplication}>
                {isSubmitting ? 'Creating…' : 'Create draft agreement'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  )
}
