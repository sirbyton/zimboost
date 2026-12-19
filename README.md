# ZimBoost website

A Vite + React starter for the ZimBoost storefront.

## Included
- Responsive storefront and original rocket-style ZimBoost mark
- Service catalogue with the supplied customer-facing prices
- Email/password and Google OAuth UI using Supabase Auth
- SQL migration for the fresh ZimBoost database foundation
- Vercel SPA rewrite configuration
- Support links: zimboosts@gmail.com and +263 786 443 311

## Important launch status
This package is a frontend and database foundation, not a completed payment/order platform. Order submission is deliberately disabled in the UI until secure server-side wallet debit, admin authorization, deposit approval, and order workflows are implemented and tested. Do not accept customer payments or promise automated fulfilment yet.

## 1. Install and run locally
```bash
npm install
cp .env.example .env.local
npm run dev
```

Set `.env.local`:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_KEY
```

Use only the Supabase publishable/anon key in frontend variables. Never expose a service-role or secret key.

## 2. Supabase
1. Open the NEW project in Supabase.
2. Open SQL Editor and run `supabase/migrations/202612190001_init.sql`.
3. Confirm tables and RLS policies are present.
4. In Authentication → URL Configuration, set Site URL to `https://zimboost.shop`.
5. Add redirect URLs for `https://zimboost.shop/**` and `https://www.zimboost.shop/**`.
6. Enable Google provider only after setting the correct OAuth client ID and secret in Supabase. The Google OAuth redirect URI is `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`.

The schema deliberately does not allow customers to edit wallet balances, approve deposits, or write audit records from the browser. Add a properly authorized server-side admin layer and transactional wallet functions before launch.

## 3. GitHub upload
Upload the contents of this folder to the root of `sirbyton/zimboost` (not the outer ZIP folder). Keep `.env.local` out of GitHub.

## 4. Vercel
Import or reconnect `sirbyton/zimboost` in Vercel. Set these environment variables for Production, Preview and Development:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Deploy. Vercel will run `npm run build` and publish `dist`.

## 5. Before accepting real orders
- Implement and test server-side order creation and wallet debit in one database transaction.
- Implement admin-only deposit approval with idempotency and audit logging.
- Verify Linkwa payments independently before crediting wallets.
- Configure Google OAuth and test email confirmation/redirects.
- Test RLS with two separate customer accounts and an admin account.
- Add real service-provider integration or clearly state that fulfilment is manual.
- Confirm business/payment onboarding with an appropriate adult.
