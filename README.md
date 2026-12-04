# Nibash

A production-shaped rental marketplace for Bangladesh, built with Next.js 16 (App Router), TypeScript, Tailwind CSS 4, TanStack Query, React Hook Form and Zod.

Nibash covers the full rental journey: tenants browse and inquire, apply to rent, review and sign agreements, pay rent online and receive notices; landlords list and manage homes, review applications, manage agreements and rent collection, and report on income; admins moderate listings, users and audit the rental lifecycle. The UI ships with a centralised mock backend so the entire product works without a real API.

## Getting started

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

### Demo accounts

All demo accounts use the password `demo1234`. The login screen also has one-click demo buttons.

| Role     | Email                  |
| -------- | ---------------------- |
| Landlord | `landlord@nibash.com`  |
| Tenant   | `tenant@nibash.com`    |
| Admin    | `admin@nibash.com`     |

## Scripts

| Command         | Description                        |
| --------------- | ---------------------------------- |
| `pnpm dev`      | Start the development server       |
| `pnpm build`    | Create an optimized production build |
| `pnpm start`    | Serve the production build         |
| `pnpm typecheck`| Run TypeScript without emitting    |

## Architecture

```
src/
├── app/                  # Route groups: (public), (auth), dashboard, tenant, admin, payments
├── components/
│   ├── auth/             # Login and registration forms
│   ├── features/
│   │   ├── dashboard/    # Role-aware shell, stats, page intro, query states
│   │   └── rentals/      # Agreement document, signatures, payments, notices, notifications
│   ├── home/             # Homepage sections
│   ├── layout/           # Navbar, footer, breadcrumbs, logo
│   ├── properties/       # Property cards, filters, gallery, contact card, application form
│   └── ui/               # Design-system primitives
├── hooks/                # Auth, landlord, admin and rental queries/mutations
├── lib/
│   ├── api/              # API client, errors and service modules
│   ├── mock/             # Seed data + centralised mock provider (incl. rental data/provider)
│   ├── constants.ts      # Site, location and catalogue constants
│   ├── location.ts       # Approximate coordinates from division/district
│   ├── rentals.ts        # Invoice/date/status/hash/CSV helpers
│   ├── pdf.ts            # jsPDF invoice, receipt, agreement, notice and report exports
│   ├── validation.ts     # Zod schemas for every form
│   └── utils.ts          # Formatting and class helpers
├── providers/            # Auth and app-level providers
└── types/                # Canonical domain types
```

Public pages are server components for SEO. Landlord, tenant and admin pages are client components backed by TanStack Query. `DashboardShell` is role-aware and renders role-specific navigation, the notification bell and access guards.

## Rental lifecycle module

The rental module extends the existing marketplace instead of replacing it.

1. A tenant opens a property and chooses **Request to rent** (`/properties/[id]/apply`).
2. The landlord approves or rejects the application with a reason (`/dashboard/applications`).
3. The landlord creates a draft agreement from an approved application (`/dashboard/agreements`), reviews the versioned terms and sends it.
4. The tenant reviews, optionally declines with a reason, and signs. The landlord countersigns. The agreement becomes active automatically once both signatures exist on the current version.
5. Active agreements generate monthly invoices (upcoming → unpaid → partially paid/paid → overdue). The mock provider catches invoices up on rental reads, standing in for a scheduled job.
6. Tenants pay from `/tenant/rentals/[id]/payments` through a hosted-checkout flow. The demo uses a clearly labelled sandbox gateway at `/payments/sandbox/[id]`; only the server-side confirmation marks an invoice paid.
7. Landlords track rent in `/dashboard/rent-management`, review payments, send notices and export monthly reports.
8. Both parties see in-app notifications and can download agreement, invoice, receipt, notice and report PDFs.

### Agreement versioning and e-signatures

- Every agreement stores immutable version snapshots with a document hash.
- A signature records the signer, role, consent timestamp, signature time, agreement version and document hash.
- Signed versions cannot be edited. Changes require a new version (`update` on a draft) or an amendment (`amend` creates a new draft agreement linked to the original). Rejections and terminations keep their reasons.
- A typed name alone is **not** represented as guaranteed legal validity. The UI and PDFs explicitly recommend a compliant e-signature provider for higher-assurance execution. The service interface allows a `provider` signature type and reference.

### Payments

- Accepted methods: bKash, Nagad, Rocket, bank transfer and card.
- The client never decides the amount: the service recalculates the outstanding balance and enforces partial-payment rules.
- Checkout is modelled on SSLCommerz hosted checkout. The service returns a gateway URL and stores the payment reference, idempotency key and state (`pending`, `processing`, `successful`, `failed`, `cancelled`, `refunded`).
- A real backend must verify the gateway IPN/callback signature, reconcile the amount server-side and use the webhook — never a browser redirect — to mark an invoice paid.
- Nibash never stores card numbers, PINs or OTPs.

### Notices and legal safeguards

- Notice types: rent reminder, rent increase, renewal, termination, inspection, maintenance, vacate and general.
- Statuses: draft, sent, delivered, read, acknowledged, disputed and expired.
- Tenants receive an in-app notification and can read, acknowledge, dispute or download each notice as a PDF.
- Dashboard actions do **not** automatically evict tenants or terminate agreements. Termination is an explicit, reason-recorded action, and the UI reminds landlords to follow the signed notice period and Bangladesh law. Legal review is recommended for termination and rent-increase notices.

### Database model (for a real backend)

Suggested tables: `rental_applications`, `rental_agreements`, `agreement_versions`, `agreement_signatures`, `rent_invoices`, `rent_payments`, `rental_notices`, `rental_documents`, `notifications`, plus `audit_logs`.

Recommended constraints: foreign keys to users and properties; `UNIQUE(agreement_id, billing_year, billing_month)` on invoices; `UNIQUE(idempotency_key)` on payments; indexes on tenant, landlord, property, status and due date. Financial and agreement history must be append-only, and multi-row writes (signature + activation + invoice generation, payment + invoice update + receipt) must run in a transaction.

## Mock mode vs real API

Mock mode is controlled by two environment variables:

```env
NEXT_PUBLIC_API_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_USE_MOCKS=true
```

- With `NEXT_PUBLIC_USE_MOCKS=true`, every service calls `src/lib/mock/provider.ts`. Data and sessions persist in `localStorage` (`nibash.mock.database.v2`, `nibash.mock.session.v2`). Bump these keys when seed data changes so browsers pick up the new seed and re-authenticate.
- Set `NEXT_PUBLIC_USE_MOCKS=false` to send requests to the real API. No component changes are required; only the service modules switch implementation.

The API client sends `credentials: 'include'` and accepts an optional bearer token, so a backend can use HttpOnly cookies as the primary session mechanism. A real backend must enforce authentication and role authorization itself; client-side route guards are only a UX layer.

Known mock limitation: server-rendered public pages read the seeded in-memory database, while dashboard mutations are written to browser `localStorage`. Approved or newly created listings therefore appear immediately in dashboards but not on server-rendered public pages until the real API is connected.

## Backend endpoints expected by the service layer

| Area      | Endpoints |
| --------- | --------- |
| Auth      | `POST /auth/login`, `POST /auth/register`, `GET /auth/me`, `POST /auth/logout` |
| Properties| `GET /properties`, `GET /properties/:id`, `GET /properties/featured`, `GET /properties/types`, `POST /properties`, `PUT /properties/:id`, `DELETE /properties/:id` |
| Landlord  | `GET /landlord/properties`, `GET /landlord/stats` |
| Inquiries | `POST /inquiries`, `GET /landlord/inquiries`, `PATCH /inquiries/:id/status` |
| Applications | `POST /properties/:id/applications`, `GET /tenant/applications`, `GET /landlord/applications`, `PATCH /applications/:id/approve`, `PATCH /applications/:id/reject`, `PATCH /applications/:id/cancel`, `POST /applications/:id/messages` |
| Agreements | `GET /landlord/agreements`, `GET /tenant/agreements`, `GET /agreements/:id`, `POST /agreements`, `PUT /agreements/:id`, `POST /agreements/:id/send`, `POST /agreements/:id/review`, `POST /agreements/:id/sign`, `POST /agreements/:id/activate`, `POST /agreements/:id/reject`, `POST /agreements/:id/terminate`, `POST /agreements/:id/renew`, `POST /agreements/:id/amend` |
| Invoices | `GET /agreements/:id/invoices`, `GET /tenant/invoices`, `GET /landlord/invoices`, `GET /invoices/:id`, `POST /landlord/invoices/:id/remind` |
| Payments | `POST /tenant/payments/checkout`, `GET /tenant/payments`, `GET /landlord/payments`, `GET /payments/:id`, `POST /payments/:id/callback` (gateway webhook), `POST /admin/payments/:id/refund` |
| Notices | `POST /landlord/notices`, `GET /landlord/notices`, `GET /tenant/notices`, `GET /notices/:id`, `PATCH /tenant/notices/:id/read`, `PATCH /tenant/notices/:id/acknowledge`, `PATCH /tenant/notices/:id/dispute` |
| Rent & reports | `GET /tenant/rentals`, `GET /landlord/rent-stats`, `GET /landlord/active-rentals`, `GET /landlord/reports/monthly?month=&year=`, `GET /admin/audit-logs` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` |
| Admin     | `GET /admin/stats`, `GET /admin/properties`, `GET /admin/properties/:id`, `PATCH /admin/properties/:id/approve`, `PATCH /admin/properties/:id/reject`, `PATCH /admin/properties/:id/unpublish`, `GET /admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/inquiries`, `GET /admin/payments`, `GET /admin/audit-logs` |

## Roles and routes

| Role     | Routes |
| -------- | ------ |
| Public   | `/`, `/properties`, `/properties/[id]`, `/properties/[id]/apply`, `/about`, `/contact`, `/terms`, `/privacy`, `/login`, `/register` |
| Tenant   | `/tenant`, `/tenant/rentals`, `/tenant/rentals/[id]` (Overview, Rental Agreement, Rent Payments, Notices, Documents), `/tenant/rentals/[id]/payments`, `/tenant/inquiries`, `/tenant/notifications`, `/tenant/profile` |
| Landlord | `/dashboard`, `/dashboard/properties`, `/dashboard/properties/create`, `/dashboard/properties/[id]/edit`, `/dashboard/applications`, `/dashboard/tenants`, `/dashboard/agreements`, `/dashboard/agreements/[id]`, `/dashboard/rent-management`, `/dashboard/payments`, `/dashboard/notices`, `/dashboard/reports`, `/dashboard/inquiries`, `/dashboard/notifications`, `/dashboard/profile` |
| Admin    | `/admin`, `/admin/properties`, `/admin/properties/[id]`, `/admin/users`, `/admin/inquiries`, `/admin/audit`, `/admin/notifications` |
| Checkout | `/payments/sandbox/[id]` (demo-only gateway simulation) |

## Security and authorization model

The mock provider enforces role and ownership checks so the UI follows the same contract a backend must implement:

- Only the linked landlord can manage an agreement, send notices and view its invoices/payments.
- Only the linked tenant can pay an invoice, sign as tenant or act on a notice.
- Tenants cannot modify agreement terms; the landlord edits drafts or creates amendments.
- Signed versions are immutable; financial and agreement records are append-only.
- Only verified gateway confirmations mark invoices paid; amounts and partial-payment rules are recalculated server-side.
- Private documents and notices are scoped to the two linked parties; admin audit views are read-only.
- Every sensitive action writes an audit-log entry.

Client-side guards are a UX layer only. A production backend must authenticate every request and repeat these authorization checks using server-side session or token verification.

## Mock limitations and production checklist

- **Payments:** `/payments/sandbox/[id]` is a simulation. It must never be exposed as a real payment path. Production requires SSLCommerz (or equivalent) hosted checkout, signed IPN/callback verification, idempotent webhook processing and reconciliation jobs.
- **E-signatures:** typed signatures with consent, timestamp and document hash are demo evidence, not guaranteed legally valid execution. Integrate a compliant provider for production.
- **Scheduled invoices:** the mock catches up invoices whenever rental data is read. Production needs a durable scheduler or queue that survives downtime, with unique `(agreement, month, year)` protection and retry/idempotency.
- **Database transactions:** mock mutations update `localStorage` synchronously. Production must wrap signature/activation/invoice and payment/receipt/invoice updates in database transactions.
- **Email:** in-app notifications are mocked. Production should send transactional email (application status, agreement, rent due/overdue, payment, notices, renewal/expiry) and respect preferences.
- **Legal review:** notice templates and termination flows should be reviewed for Bangladesh law before launch.

## Delivery phases

1. Applications (request → approve/reject with reason).
2. Agreements (terms, versions, send/review, e-signature, activation, amendments/renewals/termination).
3. Invoices (monthly generation, statuses, uniqueness).
4. Payments (methods, hosted checkout, idempotency, verification, receipts, refunds).
5. Landlord rent management (summary, filters, reminders, invoice downloads, notices).
6. Tenant rental dashboard (overview, agreement, payments, notices, documents).
7. Notices and notifications (compose, deliver, read/acknowledge/dispute, bell + center).
8. Reports, audit trail and testing (CSV/PDF reports, admin audit, typecheck/build verification).

## Design system

- Primary `#16A34A`, dark `#15803D`, background `#F9FAFB`, text `#111827`, secondary text `#6B7280`, border `#E5E7EB`.
- Inter for body copy, Plus Jakarta Sans for display headings.
- Mobile-first layouts, rounded cards, subtle shadows and restrained motion.
- Accessible focus states, labelled controls, live error messages and keyboard-friendly dialogs.
# property-management-frontend
