![Project cover](assets/cover.png)

# Shifa Clinic · عيادات شفاء

A bilingual clinic management app: a staff dashboard and a patient portal, in Arabic (default, RTL) and English (LTR), built on the Next.js App Router with PostgreSQL.

- Arabic lives at `/ar`, English at `/en`. Every page is translated through `src/lib/dict.ts`.
- Staff sign in with email and password, and each role sees only the modules its permissions allow.
- Public demo: <https://shifa-clinic-alpha.vercel.app>. Synthetic data only. It is a demo, so do not enter real patient information there.

## What is in it

**Staff dashboard** (`/ar/dashboard`):

- **Patients** — register and edit patients, medical history, allergies, chronic conditions.
- **Doctors and departments** — roster, specialties, consultation fees, room numbers.
- **Appointments** — book, reschedule, follow status.
- **Encounters** (visits) — vitals, diagnosis, clinical notes, linked prescriptions and lab orders.
- **Prescriptions** — write and dispense, with pharmacy stock behind it.
- **Laboratory** — test catalogue, orders and results.
- **Invoices and payments** — line items, VAT (the seeded clinic runs 15%), partial payment, statuses.
- **Pharmacy** — stock, stock movements, dispensing.
- **Reports** — revenue and new-patient trend over six months, top diagnoses, most-used drugs, appointment status split, doctor workload (Recharts).
- **Settings** — clinic profile and staff users.

**Patient portal** (`/ar/portal`): the patient's own appointments, prescriptions, lab results and invoices, plus a nearby facilities finder (`/ar/portal/nearby`) that pulls clinics, hospitals, pharmacies and labs from OpenStreetMap through `app/api/nearby`.

## Roles and permissions

`ADMIN`, `DOCTOR`, `NURSE`, `RECEPTION`, `PHARMACIST`, `LAB`, `PATIENT`.

The full permission list, and the exact set each role holds, is in `src/lib/permissions.ts`. Pages call `requirePermission()` from `src/lib/session.ts`, so a role without the permission is redirected to `/{locale}/forbidden` instead of seeing the page. Patients hold only `portal.access`.

## Stack

- Next.js 15.5 (App Router, React 19, server components and server actions)
- PostgreSQL through Prisma 6 (`prisma/schema.prisma`)
- Auth.js / NextAuth v5 with a credentials provider, bcrypt password hashes and 12-hour JWT sessions
- Zod for input and environment validation, Tailwind CSS 4, Recharts for the report charts
- Per-request CSP and security headers (`src/middleware.ts`, `next.config.ts`)

## Run it locally

Requirements: Node 20 or newer (this was checked with Node 22), PostgreSQL 15 or newer.

```bash
cp .env.example .env      # fill DATABASE_URL and AUTH_SECRET
npm install
npx prisma db push        # create the schema
npm run db:seed           # demo clinic, doctors, patients, appointments, stock
npm run dev               # http://localhost:3000, which redirects to /ar
```

Environment (see `.env.example`):

| Variable | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string the app and Prisma use |
| `AUTH_SECRET` | yes in production | Session signing secret, 32+ characters. Generate with `openssl rand -base64 32` |
| `NEXTAUTH_SECRET` | optional | Legacy alias Auth.js falls back to |
| `SEED_RESET` | optional | `1` (default) wipes and reseeds the demo data, `0` adds to an existing database |

Scripts: `dev`, `build`, `start`, `typecheck`, `db:push`, `db:deploy`, `db:seed`.

Two things to know before the first run:

- There is no migrations folder in the repo yet, so create the schema with `npx prisma db push`. The `db:deploy` script (`prisma migrate deploy`) only does something once migrations are committed.
- There is no `package-lock.json` in the repo, so `npm ci` cannot run. Use `npm install`.

## The seeded accounts are demo logins

`npm run db:seed` builds a clinic, five departments, eight doctors, patients, appointments, stock and lab tests. It also creates five staff users, all sharing the password `Demo@1234`:

| Email | Role |
| --- | --- |
| `admin@shifa.demo` | ADMIN |
| `doctor@shifa.demo` | DOCTOR |
| `reception@shifa.demo` | RECEPTION |
| `pharmacy@shifa.demo` | PHARMACIST |
| `lab@shifa.demo` | LAB |

**These are demo credentials, not real accounts.** The shared password sits in `prisma/seed.ts` on purpose, so anyone can open the demo and click around. Every name, phone number, address, VAT number and clinical record in the seed is invented. Remove the seeded users, or change their passwords, before this runs anywhere that holds real data.

The seed starts by calling `reset()`, which deletes the demo records and rebuilds them. Never point it at a database you care about.

## The demo deployment

<https://shifa-clinic-alpha.vercel.app> is a public demo running on synthetic data. It is a demo: no real patients, no real records, no real clinic. Do not put real patient information into it.

## Tested / not tested

- **Verified:** the demo deployment answered and redirected `/` to `/ar` when this README was written. Every route, permission and seeded record described above was read from the source at commit `59fb4c3`.
- **Not verified:** the repo has no automated tests, and the app was not run end to end against a database while writing this. Browser, accessibility and load behaviour are untested.
