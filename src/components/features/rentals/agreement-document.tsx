'use client'

import { Download, FileSignature, LockKeyhole } from 'lucide-react'
import type { RentalAgreement } from '@/types'
import { Button } from '@/components/ui/button'
import { AgreementStatusBadge } from '@/components/features/rentals/status-badges'
import { downloadAgreementPdf } from '@/lib/pdf'
import { formatDate, formatRent } from '@/lib/utils'

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
      <dt className="text-xs font-medium text-muted-foreground">{label}</dt>
      <dd className="text-sm font-medium text-foreground sm:text-right">{value}</dd>
    </div>
  )
}

export function AgreementDocument({
  agreement,
  showDownload = true,
}: {
  agreement: RentalAgreement
  showDownload?: boolean
}) {
  const terms = agreement.terms

  return (
    <article className="overflow-hidden rounded-2xl border border-border bg-white shadow-soft">
      <header className="border-b border-border bg-gray-50/70 px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
              Rental agreement · version {agreement.currentVersion}
            </p>
            <h2 className="mt-1 text-lg font-bold text-foreground">{agreement.property.title}</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">{agreement.property.address}</p>
          </div>
          <div className="flex items-center gap-2">
            <AgreementStatusBadge status={agreement.status} />
            {showDownload && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  void downloadAgreementPdf(agreement)
                }}
              >
                <Download className="size-3.5" aria-hidden="true" />
                PDF
              </Button>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-6 px-5 py-5 sm:px-6 lg:grid-cols-2">
        <section>
          <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-gray-400">Parties</h3>
          <dl className="mt-1 divide-y divide-border">
            <Row
              label="Landlord"
              value={
                <span>
                  {agreement.landlord.fullName}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {agreement.landlord.phone} · {agreement.landlord.email}
                  </span>
                </span>
              }
            />
            <Row
              label="Tenant"
              value={
                <span>
                  {agreement.tenant.fullName}
                  <span className="block text-xs font-normal text-muted-foreground">
                    {agreement.tenant.phone} · {agreement.tenant.email}
                  </span>
                </span>
              }
            />
            <Row label="Tenant address" value={agreement.tenant.address} />
            <Row label="Property type" value={agreement.property.propertyType} />
            <Row label="Area" value={`${agreement.property.areaSqft.toLocaleString()} sqft`} />
          </dl>
        </section>

        <section>
          <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-gray-400">Financial terms</h3>
          <dl className="mt-1 divide-y divide-border">
            <Row label="Monthly rent" value={`${formatRent(terms.monthlyRent)} / month`} />
            <Row label="Security deposit" value={formatRent(terms.securityDeposit)} />
            <Row label="Advance payment" value={`${terms.advancePayment} month(s)`} />
            <Row label="Service charge" value={terms.serviceCharge > 0 ? formatRent(terms.serviceCharge) : 'Included'} />
            <Row label="Rent due day" value={`Day ${terms.rentDueDay} of each month`} />
            <Row label="Late fee" value={`${formatRent(terms.lateFeeAmount)} after ${terms.gracePeriodDays} grace day(s)`} />
            <Row label="Partial payments" value={terms.allowPartialPayments ? 'Allowed' : 'Not allowed'} />
          </dl>
        </section>

        <section>
          <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-gray-400">Term</h3>
          <dl className="mt-1 divide-y divide-border">
            <Row label="Start date" value={formatDate(terms.startDate)} />
            <Row label="End date" value={formatDate(terms.endDate)} />
            <Row label="Minimum rental period" value={`${terms.minimumRentalMonths} month(s)`} />
            <Row label="Notice period" value={`${terms.noticePeriodDays} day(s)`} />
            <Row label="Utilities" value={terms.utilityResponsibility} />
          </dl>
        </section>

        <section>
          <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-gray-400">Policies & conditions</h3>
          <dl className="mt-1 divide-y divide-border">
            <Row label="Late payment policy" value={terms.lateFeePolicy} />
            <Row label="Special conditions" value={terms.specialConditions || 'None recorded'} />
            <Row label="Document hash" value={<code className="text-xs">{agreement.versions.find((version) => version.versionNumber === agreement.currentVersion)?.documentHash ?? '—'}</code>} />
          </dl>
        </section>
      </div>

      <section className="border-t border-border px-5 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.1em] text-gray-400">
            <FileSignature className="size-3.5" aria-hidden="true" />
            Signatures
          </h3>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <LockKeyhole className="size-3.5" aria-hidden="true" />
            Signed versions are immutable · changes require an amendment
          </span>
        </div>

        {agreement.signatures.length === 0 ? (
          <div className="mt-3 rounded-xl border border-dashed border-border bg-gray-50/60 px-4 py-4 text-sm text-muted-foreground">
            No signatures yet. Both parties must sign the current version before the tenancy becomes active.
          </div>
        ) : (
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {agreement.signatures.map((signature) => (
              <li key={signature.id} className="rounded-xl border border-border bg-gray-50/60 px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold capitalize text-foreground">
                    {signature.signerRole}
                  </p>
                  <span className="text-[11px] text-muted-foreground">v{signature.versionNumber}</span>
                </div>
                <p className="mt-1 text-sm text-gray-700">{signature.signerName}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  Signed {formatDate(signature.signedAt)} · consent recorded
                </p>
                <p className="mt-1 truncate font-mono text-[10px] text-gray-400" title={signature.documentHash}>
                  {signature.documentHash}
                </p>
              </li>
            ))}
          </ul>
        )}

        {agreement.versions.length > 1 && (
          <div className="mt-4">
            <h4 className="text-xs font-bold uppercase tracking-[0.1em] text-gray-400">Version history</h4>
            <ul className="mt-2 divide-y divide-border rounded-xl border border-border">
              {agreement.versions
                .slice()
                .sort((a, b) => b.versionNumber - a.versionNumber)
                .map((version) => (
                  <li key={version.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-foreground">Version {version.versionNumber}</span>
                    <span className="text-muted-foreground">
                      {version.status} · {formatDate(version.createdAt)} · {version.documentHash}
                    </span>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </section>

      <footer className="border-t border-border bg-gray-50/70 px-5 py-3 text-[11px] leading-5 text-muted-foreground sm:px-6">
        Electronic signatures record the signer, consent, timestamp, document hash and agreement version.
        Nibash does not represent that a typed name alone guarantees legal validity. For higher-assurance
        execution, connect a compliant e-signature provider. This document is not a substitute for legal advice.
      </footer>
    </article>
  )
}
