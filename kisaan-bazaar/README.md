# KISAAN BAZAAR — By KISAAN SHIELD

> **From Farmer to Buyer. Without the Unnecessary Middle.**
> An independent, production-oriented Next.js App Router agricultural marketplace connected to the **KISAAN SHIELD** ecosystem.

---

## Tech Stack
- **Next.js 14 (App Router)** + **TypeScript** + **Tailwind CSS**
- **Supabase**: PostgreSQL (25 normalized tables), Auth, Storage (`product-images` bucket), and Row Level Security
- **Server-Side APIs**: Checkout (`kb_reserve_inventory` atomic stock locking), Razorpay Sandbox Order creation, HMAC-SHA256 Signature Verification, Idempotent Payment Webhooks, Order Lifecycle Enforcement, Refunds, Reviews, and Server-Verified Admin Console
- **Languages**: Punjabi (`ਪੰਜਾਬੀ`), Hindi (`हिन्दी`), English

---

## Local Setup (Windows PowerShell)

```powershell
cd kisaan-bazaar
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

---

## Supabase & Shared Auth Setup

1. Run these SQL migrations in your Supabase Project → **SQL Editor**:
   - `supabase/migrations/001_kisaan_bazaar_schema.sql`
   - `supabase/migrations/002_seed_categories.sql`
   *(Safe to run on the same Supabase project as KISAAN SHIELD — extends `public.profiles` cleanly without breaking existing tables.)*
2. Create a public Storage bucket named `product-images` in **Supabase Storage**.
3. Under **Supabase Auth → URL Configuration**, add both:
   - `https://kisaanshield.in/**`
   - `https://bazaar.kisaanshield.in/**`
   - `http://localhost:3000/**`
4. To grant Administrator privileges to a user, run in SQL Editor (never self-assigned from UI):
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   VALUES ('<USER-UUID-FROM-AUTH-USERS>', 'admin')
   ON CONFLICT (user_id, role) DO NOTHING;
   ```

---

## Payment Sandbox & Marketplace Split-Settlement Setup

- Set `PAYMENT_MODE=sandbox` and add Razorpay Test credentials (`RAZORPAY_KEY_ID=rzp_test_...`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) from `https://dashboard.razorpay.com/`.
- Production payments and real seller settlements (e.g., **Razorpay Route** or **Cashfree Easy Split**) must remain disabled until adult/registered business KYC, banking, and provider marketplace approval are completed.

---

## Vercel Deployment

1. Push `kisaan-bazaar/` to GitHub (or set Vercel **Root Directory** to `kisaan-bazaar`).
2. Configure environment variables from `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_KISAAN_SHIELD_URL`, `PAYMENT_MODE=sandbox`, `NEXT_PUBLIC_ENABLE_DEMO_MODE=false`).
3. Assign custom subdomain `bazaar.kisaanshield.in` in Vercel Domains and set `VITE_KISAAN_BAZAAR_URL=https://bazaar.kisaanshield.in` on the parent KISAAN SHIELD project.
