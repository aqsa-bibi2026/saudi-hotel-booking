# StaySaudi Final Setup

This source package is aligned to the Hotel Owner Registration & Approval Workflow specification dated 07 August 2026.

## Final status behaviour

- Draft -> Pending Approval -> Approved -> Active -> Suspended
- Approved **or** Active + verified hotels are visible on the public site and can receive reservations.
- Full hotel-owner management is unlocked at Approved + verified status.
- Rejected / Additional Info Required owners can still edit their application and resubmit.

## One-time database step

Run this file in Supabase Dashboard -> SQL Editor:

`supabase/final-requirements-migration.sql`

It is non-destructive. It:

- enables RLS on every current public table,
- exposes only Approved/Active + verified hotel content publicly,
- creates approved-hotel availability and booking RPCs,
- keeps booking overbooking protection,
- recreates the manual admin notification RPC,
- ends with an RLS audit query (expected: 0 rows).

## Edge Function

Source is included at:

`supabase/functions/send-hotel-status-email/index.ts`

Required Supabase Edge Function secret:

- `RESEND_API_KEY`

Optional testing secret while using Resend's testing sender:

- `RESEND_TEST_EMAIL`

After a custom sending domain is verified, remove `RESEND_TEST_EMAIL` and add:

- `RESEND_FROM_EMAIL=StaySaudi <noreply@your-verified-domain.com>`

The function will then send to the real hotel-owner email automatically.

## Frontend environment

Copy `.env.example` to `.env.local` and set:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Never place a Supabase service-role key or Resend API key in frontend environment files.

## Run

```powershell
npm install
npm run dev
```

## Build

```powershell
npm run build
```
