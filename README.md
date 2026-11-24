# Foslyn Stock

Mobile-first web app that replaces Foslyn's paper books: Sunda orders and pickups, offloading to salespeople, the warehouse stock book, salesperson invoices, in-store sales, the daily stock count and the evening cash-up.

Built with Next.js (App Router) + Supabase (Postgres + auth).

## How it's organised

```
supabase/migrations/   database schema, views and atomic functions
src/modules/           business logic, one folder per area
  core/                shared types, formatting, form helpers, auth
  catalog/             products and salespeople
  sunda/               orders, pickups, monthly target
  stock/               offload, issue/return, daily count, invoices
  cash/                evening cash-up and denominations
  shop/                in-store sales
src/app/(app)/         pages (thin: load data, render, call module actions)
src/components/        shared UI
```

**Every stock change is a row in `stock_movements`** (from → to, e.g. `warehouse → van:<salesperson>`). Stock levels are never typed in; they are always added up from movements by the `v_stock_balance` view. What's still at Sunda comes from `v_sunda_balance` (ordered − collected on waybills).

## Run it locally

Needs Node 20+, Docker and the Supabase CLI.

```bash
npm install
supabase start                 # local Postgres + auth, applies the migration
cp .env.example .env.local     # for local dev: the URL and publishable key that supabase start prints
npm run dev
```

Create a login (public sign-up is off):

```bash
curl -X POST http://127.0.0.1:54321/auth/v1/admin/users \
  -H "apikey: <secret key>" -H "Authorization: Bearer <secret key>" -H "Content-Type: application/json" \
  -d '{"email":"foslyn@example.com","password":"choose-one","email_confirm":true}'
```

`supabase db reset` wipes the local database and re-applies the migration.

## Put it online

1. Create a project at supabase.com.
2. **Authentication → Sign In / Providers → turn off "Allow new users to sign up".** Important: any signed-in user can see and change everything.
3. Apply the schema: `supabase link --project-ref <ref>` then `supabase db push`. This runs every file in `supabase/migrations/` in order, including the API grants that new Supabase projects need.
4. **Authentication → Users → Add user** for Foslyn.
5. Deploy to Vercel and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
6. On her phone, open the site and "Add to Home Screen".

## Not built yet

- Salesperson logins (van stock, declared cash entered by them)
- Reconciliation report for the accounts review
- Bad goods, debtors / creditors, bad debt and write-offs
- Changing the monthly target from the app (it's the `settings.monthly_target` row, default GH₵3,000,000)
- Products that Sunda sends but weren't on the order ("overloads") can't be added to a pickup yet
