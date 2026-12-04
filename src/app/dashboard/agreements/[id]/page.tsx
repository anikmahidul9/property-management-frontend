'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {
  ArrowLeft,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Download,
  FileSignature,
  FileText,
  Pencil,
  RefreshCw,
  Send,
  ShieldAlert,
  Wallet,
  XCircle,
} from 'lucide-react'
import { toast } from 'sonner'
import type { RentInvoice } from '@/types'
import { useAuth } from '@/hooks/use-auth'
import {
  useAgreement,
  useAgreementInvoices,
  useAmendAgreement,
  useLandlordPayments,
  useRemindInvoice,
  useRenewAgreement,
  useSendAgreement,
  useSignAgreement,
  useTerminateAgreement,
  useUpdateAgreement,
} from '@/hooks/use-rentals'
import { agreementTermsSchema, type AgreementTermsFormValues } from '@/lib/validation'
import { getErrorMessage } from '@/lib/api/errors'
import { isAgreementReadOnly, toDateInput } from '@/lib/rentals'
import { downloadInvoicePdf } from '@/lib/pdf'
import { DashboardError } from '@/components/features/dashboard/query-state'
import { AgreementStatusBadge, InvoiceStatusBadge } from '@/components/features/rentals/status-badges'
import { AgreementDocument } from '@/components/features/rentals/agreement-document'
import { AgreementTermsFields } from '@/components/features/rentals/agreement-terms-fields'
import { SignatureModal } from '@/components/features/rentals/signature-modal'
import { StatCard } from '@/components/features/dashboard/stat-card'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Modal } from '@/components/ui/modal'
import { Textarea } from '@/components/ui/textarea'
import { formatDate, formatRent } from '@/lib/utils'

export default function AgreementDetailPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const router = useRouter()
  const { user } = useAuth()
  const agreementQuery = useAgreement(id, user?.id)
  const invoicesQuery = useAgreementInvoices(id, user?.id)
  const paymentsQuery = useLandlordPayments(user?.id)
  const updateAgreement = useUpdateAgreement(user?.id)
  const sendAgreement = useSendAgreement(user?.id)
  const signMutation = useSignAgreement()
  const terminateAgreement = useTerminateAgreement(user?.id)
  const renewAgreement = useRenewAgreement(user?.id)
  const amendAgreement = useAmendAgreement(user?.id)
  const remindInvoice = useRemindInvoice(user?.id)

  const agreement = agreementQuery.data
  const invoices = useMemo(
    () => (invoicesQuery.data ?? []).slice().sort((a, b) => new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime()),
    [invoicesQuery.data],
  )
  const payments = useMemo(
    () => (paymentsQuery.data ?? []).filter((payment) => payment.agreementId === id),
    [paymentsQuery.data, id],
  )

  const [editOpen, setEditOpen] = useState(false)
  const [editMode, setEditMode] = useState<'edit' | 'amend'>('edit')
  const [amendReason, setAmendReason] = useState('')
  const [signOpen, setSignOpen] = useState(false)
  const [terminateOpen, setTerminateOpen] = useState(false)
  const [terminationReason, setTerminationReason] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AgreementTermsFormValues>({
    resolver: zodResolver(agreementTermsSchema),
  })

  useEffect(() => {
    if (!agreement) return
    reset({
      monthlyRent: agreement.terms.monthlyRent,
      securityDeposit: agreement.terms.securityDeposit,
      advancePayment: agreement.terms.advancePayment,
      serviceCharge: agreement.terms.serviceCharge,
      utilityResponsibility: agreement.terms.utilityResponsibility,
      startDate: toDateInput(agreement.terms.startDate),
      endDate: toDateInput(agreement.terms.endDate),
      rentDueDay: agreement.terms.rentDueDay,
      minimumRentalMonths: agreement.terms.minimumRentalMonths,
      noticePeriodDays: agreement.terms.noticePeriodDays,
      lateFeePolicy: agreement.terms.lateFeePolicy,
      lateFeeAmount: agreement.terms.lateFeeAmount,
      gracePeriodDays: agreement.terms.gracePeriodDays,
      allowPartialPayments: agreement.terms.allowPartialPayments,
      specialConditions: agreement.terms.specialConditions,
    })
  }, [agreement, reset])

  if (agreementQuery.isError) {
    return <DashboardError title="Could not load this agreement" onRetry={() => void agreementQuery.refetch()} />
  }

  if (agreementQuery.isLoading || !agreement) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-52 animate-pulse rounded-lg bg-gray-200" />
        <div className="h-96 animate-pulse rounded-2xl bg-gray-100" />
      </div>
    )
  }

  const landlordSigned = agreement.signatures.some(
    (signature) => signature.signerRole === 'landlord' && signature.versionNumber === agreement.currentVersion,
  )
  const bothSigned =
    landlordSigned &&
    agreement.signatures.some(
      (signature) => signature.signerRole === 'tenant' && signature.versionNumber === agreement.currentVersion,
    )
  const canSign =
    !landlordSigned &&
    ['sent', 'reviewing', 'tenant_signed', 'signed'].includes(agreement.status)

  const openEdit = (mode: 'edit' | 'amend') => {
    setEditMode(mode)
    setAmendReason('')
    setEditOpen(true)
  }

  const onSaveTerms = async (values: AgreementTermsFormValues) => {
    const terms = {
      ...values,
      startDate: new Date(values.startDate).toISOString(),
      endDate: new Date(values.endDate).toISOString(),
      specialConditions: values.specialConditions ?? '',
    }
    try {
      if (editMode === 'amend') {
        if (amendReason.trim().length < 10) {
          toast.error('Explain why the amendment is needed.')
          return
        }
        await amendAgreement.mutateAsync({ id, terms, reason: amendReason })
        toast.success('Amendment draft created. Review, sign and send it as a new agreement.')
      } else {
        await updateAgreement.mutateAsync({ id, terms })
        toast.success('Draft agreement updated to a new version.')
      }
      setEditOpen(false)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not save the agreement terms.'))
    }
  }

  const handleSend = async () => {
    try {
      await sendAgreement.mutateAsync(id)
      toast.success('Agreement sent to the tenant for review and signature.')
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not send the agreement.'))
    }
  }

  const handleTerminate = async () => {
    if (terminationReason.trim().length < 10) {
      toast.error('Provide a clear termination reason and confirm the notice period was followed.')
      return
    }
    try {
      await terminateAgreement.mutateAsync({ id, reason: terminationReason })
      toast.success('Agreement marked as terminated. A notice should also be sent to the tenant.')
      setTerminateOpen(false)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not terminate the agreement.'))
    }
  }

  const handleRenew = async () => {
    try {
      const renewed = await renewAgreement.mutateAsync({ id })
      toast.success('Renewal draft created. Review the dates and send it to the tenant.')
      router.push(`/dashboard/agreements/${renewed.id}`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not create a renewal.'))
    }
  }

  const handleRemind = async (invoice: RentInvoice) => {
    try {
      await remindInvoice.mutateAsync(invoice.id)
      toast.success(`Reminder sent for ${invoice.invoiceNumber}.`)
    } catch (error) {
      toast.error(getErrorMessage(error, 'We could not send the reminder.'))
    }
  }

  return (
    <div>
      <div className="mb-5">
        <Link href="/dashboard/agreements" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" />
          All agreements
        </Link>
      </div>

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-foreground">{agreement.property.title}</h1>
            <AgreementStatusBadge status={agreement.status} />
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Tenant: <span className="font-medium text-foreground">{agreement.tenant.fullName}</span> · version{' '}
            {agreement.currentVersion} · updated {formatDate(agreement.updatedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {agreement.status === 'draft' && (
            <>
              <Button variant="outline" size="sm" onClick={() => openEdit('edit')}>
                <Pencil className="size-3.5" aria-hidden="true" />
                Edit terms
              </Button>
              <Button size="sm" onClick={() => void handleSend()} disabled={sendAgreement.isPending}>
                <Send className="size-3.5" aria-hidden="true" />
                Send to tenant
              </Button>
            </>
          )}
          {canSign && (
            <Button size="sm" onClick={() => setSignOpen(true)}>
              <FileSignature className="size-3.5" aria-hidden="true" />
              Sign version {agreement.currentVersion}
            </Button>
          )}
          {agreement.status === 'signed' && bothSigned && (
            <span className="inline-flex h-9 items-center gap-2 rounded-xl bg-green-50 px-3.5 text-[13px] font-semibold text-green-800">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              Both parties signed
            </span>
          )}
          {agreement.status === 'active' && (
            <>
              <Button variant="outline" size="sm" onClick={() => openEdit('amend')}>
                <Pencil className="size-3.5" aria-hidden="true" />
                Amend
              </Button>
              <Button variant="outline" size="sm" onClick={() => void handleRenew()} disabled={renewAgreement.isPending}>
                <RefreshCw className="size-3.5" aria-hidden="true" />
                Renew
              </Button>
              <Button variant="outline" size="sm" className="text-red-600" onClick={() => setTerminateOpen(true)}>
                <XCircle className="size-3.5" aria-hidden="true" />
                Terminate
              </Button>
            </>
          )}
          {['expired', 'terminated'].includes(agreement.status) && (
            <Button variant="outline" size="sm" onClick={() => void handleRenew()} disabled={renewAgreement.isPending}>
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Create renewal
            </Button>
          )}
        </div>
      </div>

      {agreement.status === 'terminated' && agreement.terminationReason && (
        <div className="mb-5 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800">
          <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Terminated</p>
            <p className="mt-0.5 text-xs leading-5">{agreement.terminationReason}</p>
          </div>
        </div>
      )}
      {agreement.status === 'rejected' && agreement.rejectionReason && (
        <div className="mb-5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-800">
          <p className="font-semibold">Declined by tenant</p>
          <p className="mt-0.5 text-xs leading-5">{agreement.rejectionReason}</p>
        </div>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Monthly rent" value={formatRent(agreement.terms.monthlyRent)} icon={Wallet} tone="green" hint={`Service charge ${formatRent(agreement.terms.serviceCharge)}`} />
        <StatCard label="Security deposit" value={formatRent(agreement.terms.securityDeposit)} icon={ShieldAlert} tone="blue" hint={`${agreement.terms.advancePayment} month(s) advance`} />
        <StatCard label="Tenancy period" value={`${agreement.terms.minimumRentalMonths} mo`} icon={CalendarClock} tone="amber" hint={`${formatDate(agreement.terms.startDate)} – ${formatDate(agreement.terms.endDate)}`} />
        <StatCard label="Notice period" value={`${agreement.terms.noticePeriodDays} days`} icon={BellRing} tone="violet" hint={`Rent due day ${agreement.terms.rentDueDay}`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
        <AgreementDocument agreement={agreement} />

        <div className="space-y-6">
          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-foreground">Rent invoices</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">Generated monthly for active agreements</p>
              </div>
              <Link href="/dashboard/rent-management" className="text-xs font-semibold text-primary-dark hover:underline">
                Manage
              </Link>
            </div>

            {invoicesQuery.isLoading ? (
              <div className="mt-4 h-24 animate-pulse rounded-xl bg-gray-100" />
            ) : invoices.length === 0 ? (
              <p className="mt-4 rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-muted-foreground">
                No invoices yet. They are created after the agreement becomes active.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {invoices.slice(0, 5).map((invoice) => (
                  <li key={invoice.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground">{invoice.invoiceNumber}</p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Due {formatDate(invoice.dueDate)} · {formatRent(invoice.totalAmount)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <InvoiceStatusBadge status={invoice.status} />
                      <button
                        type="button"
                        aria-label={`Download ${invoice.invoiceNumber}`}
                        onClick={() => void downloadInvoicePdf(invoice, agreement)}
                        className="flex size-8 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-foreground"
                      >
                        <Download className="size-3.5" aria-hidden="true" />
                      </button>
                      {invoice.status !== 'paid' && invoice.status !== 'cancelled' && (
                        <button
                          type="button"
                          onClick={() => void handleRemind(invoice)}
                          className="rounded-lg px-2 py-1 text-[11px] font-semibold text-primary-dark hover:bg-green-50"
                        >
                          Remind
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-2xl border border-border bg-white p-5 shadow-soft">
            <h2 className="text-base font-bold text-foreground">Payments received</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Verified gateway payments for this agreement</p>
            {payments.length === 0 ? (
              <p className="mt-4 rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-muted-foreground">
                No payments recorded yet.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border">
                {payments.slice(0, 5).map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <p className="text-sm font-semibold text-foreground">{formatRent(payment.amount)}</p>
                      <p className="mt-0.5 text-[11px] capitalize text-muted-foreground">
                        {payment.method.replace('_', ' ')} · {payment.receiptNumber ?? 'Receipt pending'}
                      </p>
                    </div>
                    <span className="text-[11px] text-muted-foreground">
                      {payment.paidAt ? formatDate(payment.paidAt) : 'Not paid'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <Modal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={editMode === 'amend' ? 'Create amendment' : 'Edit draft agreement'}
        description={
          editMode === 'amend'
            ? 'Amendments create a new draft agreement so the signed version stays unchanged.'
            : 'Saving creates a new version. No signatures exist on a draft, so it is safe to revise.'
        }
        className="sm:max-w-3xl"
      >
        <form onSubmit={handleSubmit(onSaveTerms)} noValidate className="space-y-4">
          {editMode === 'amend' && (
            <Field label="Reason for amendment" htmlFor="amend-reason" required hint="Recorded in the audit trail.">
              <Textarea
                id="amend-reason"
                rows={2}
                value={amendReason}
                onChange={(event) => setAmendReason(event.target.value)}
                placeholder="e.g. Both parties agreed to adjust the service charge from next month."
              />
            </Field>
          )}
          <AgreementTermsFields register={register} errors={errors} />
          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || updateAgreement.isPending || amendAgreement.isPending}>
              {editMode === 'amend' ? 'Create amendment draft' : 'Save new version'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={terminateOpen}
        onClose={() => setTerminateOpen(false)}
        title="Terminate rental agreement"
        description="This conserves the signed agreement history but ends the tenancy. Follow the agreed notice period and applicable law."
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">
            Nibash does not evict tenants automatically. Send a termination notice and obtain legal review
            where required. Outstanding invoices remain part of the financial record.
          </div>
          <Field label="Termination reason" htmlFor="termination-reason" required>
            <Textarea
              id="termination-reason"
              rows={3}
              value={terminationReason}
              onChange={(event) => setTerminationReason(event.target.value)}
              placeholder="Explain the reason and confirm the required notice was given."
            />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setTerminateOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void handleTerminate()} disabled={terminateAgreement.isPending}>
              Mark as terminated
            </Button>
          </div>
        </div>
      </Modal>

      <SignatureModal agreement={agreement} role="landlord" open={signOpen} onClose={() => setSignOpen(false)} />
    </div>
  )
}
