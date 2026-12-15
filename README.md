# VESPER — Fine Jewelry E-Commerce Website

This document is written for a **non-technical person** taking this project live. It explains, in plain language: what has already been built, what you still need to provide, and the exact steps to get the site online and taking real orders.

You do not need to know how to code to follow this guide. Where a step requires a computer terminal (a text-based command window), the exact commands to copy and paste are given.

---

## Table of contents

1. [What this website already does](#1-what-this-website-already-does)
2. [What you need to provide before this can go live](#2-what-you-need-to-provide-before-this-can-go-live)
3. [Glossary — plain-English definitions of the technical words below](#3-glossary)
4. [Step-by-step: deploying the website](#4-step-by-step-deploying-the-website)
5. [Step-by-step: connecting Stripe (payments)](#5-step-by-step-connecting-stripe-payments)
6. [Step-by-step: connecting Resend (order emails)](#6-step-by-step-connecting-resend-order-emails)
7. [Adding your real product photos](#7-adding-your-real-product-photos)
8. [Using the admin panel day to day](#8-using-the-admin-panel-day-to-day)
9. [What is deliberately NOT included](#9-what-is-deliberately-not-included)
10. [If something goes wrong](#10-if-something-goes-wrong)
11. [For developers](#11-for-developers)

---

## 1. What this website already does

The code in this repository is a complete, working online jewelry store. Nothing described below needs to be built — it already works. What's missing is *your* real business details (photos, payment account, email account), which no developer can supply on your behalf.

### For your customers (the public website)

- A home page, a shop/collection page (with filtering by Rings / Necklaces / Earrings), and a detail page for every piece.
- Each piece can have multiple options (e.g. ring sizes, or chain lengths), each tracked separately in stock. When a specific size sells out, only that size becomes unavailable — the piece itself stays visible, marked "Sold," rather than disappearing.
- A shopping bag that holds multiple items and remembers its contents even if the customer closes the tab.
- Secure checkout via **Stripe** — the industry-standard payment processor also used by Apple Pay and most major retailers. Card numbers are typed directly into Stripe's own secure page; they never pass through or get stored on your website.
- Optional customer accounts: a visitor can check out as a guest (no account needed), or create an account to see their past orders and keep a personal "wishlist" of pieces they like. Both paths work independently.
- Account features: sign up, log in, log out, "forgot password" email recovery, and an email confirmation step after signup.
- Editable content pages for your brand story, materials/craft information, and shipping & returns policy (see Section 8 — you write and edit these yourself, no developer needed).
- Designed to work well on phones as well as desktop computers.

### For you (the admin panel, at `/admin`)

A private, password-protected control panel only you can access. From it you can:

- Add, edit, publish/unpublish, or delete products — set the name, description, price, category, photo, and available sizes/lengths with their own stock counts.
- View every order that comes in, see its contents and shipping address, and mark it as Shipped (which automatically emails the customer a tracking number) or Delivered/Cancelled.
- Edit the three content pages mentioned above, at any time, without needing a developer.
- Set the flat shipping fee charged at checkout (or set it to zero for free shipping).

### Behind the scenes (things that just work, with no action needed from you)

- When a customer pays, stock is reduced automatically and safely: stock never goes below zero, and if two people pay for the last item in the same second, only one of them gets it. Stock is checked when checkout starts but only taken once payment succeeds, so the other person has already paid by then. Their order is still recorded, marked **NeedsRefund**, and your new-order email is titled "NEEDS REFUND" so you can refund them in Stripe.
- Every paid order automatically emails: (1) an order confirmation to the customer, and (2) a "you got a new order" alert to you.
- All passwords (yours and customers') are stored in scrambled, unreadable form — never as plain text.
- Login, sign-up and password-reset forms (including your admin login) are protected against automated password guessing: after 5 wrong tries in 15 minutes for the same email from the same place, the form says "Too many attempts" and asks the person to wait a few minutes. Someone guessing elsewhere can't lock a real customer out.
- The site has already been checked: it builds/compiles with no errors, and its automated tests pass (see Section 11.2).

---

## 2. What you need to provide before this can go live

None of these require programming. They are business/account tasks. Nothing on the site will work for real customers until these are done.

| # | What | Why it's needed | Where to get it |
|---|---|---|---|
| 1 | **A hosting account** | Something has to actually run the website 24/7 | Free to start — [vercel.com](https://vercel.com) (see Section 4) |
| 2 | **A database** | Stores your products, orders, and customer accounts | Free to start — created inside Vercel or at [neon.com](https://neon.com) (see Section 4) |
| 3 | **A Stripe account** | Lets you legally and securely accept card payments | Free to create — [stripe.com](https://stripe.com) (see Section 5) |
| 4 | **A Resend account** | Sends order-confirmation and shipping emails to customers | Free to start — [resend.com](https://resend.com) (see Section 6) |
| 5 | **Real product photography** | The current photos are stock placeholder images, not your actual jewelry | You provide; see Section 7 for exactly where files go |
| 6 | **Your policies in writing** | Shipping cost/region, return window, and any certification claims (e.g. hallmark, gemstone certificates) — the current text is generic placeholder copy and must reflect what's actually true for your business | You provide; entered by you in the admin panel, Section 8 |
| 7 | *(Optional)* **A domain name** | So the site is `www.yourbrand.com` instead of a `vercel.app` address | Any registrar (GoDaddy, Namecheap, or buy directly through Vercel) |

**Important honesty note:** never enter certification/hallmark claims (e.g. a specific gemological lab's name) unless it's actually true for your pieces — the site's existing copy was written as a generic placeholder specifically so nothing false gets published by accident.

---

## 3. Glossary

Skip this section if the words below already make sense to you.

- **Repository ("repo")**: the folder of code you now have access to on GitHub. Think of it as the master blueprint of the website.
- **Deploy**: the act of taking the code from the repository and making it live on the internet, at a real URL people can visit.
- **Environment variable**: a private setting (like a password or API key) that the website reads when it starts up. These are never written into the code itself — you enter them separately in your hosting dashboard, so they stay private even though the code is public.
- **API key**: a long, secret password-like string that proves to another company's service (Stripe, Resend) that requests are really coming from your website. Treat it like a password — never share it or post it publicly.
- **Database**: where all your live data lives — every product, every order, every customer account. Separate from the code.
- **Webhook**: a way for Stripe to notify your website the instant a payment succeeds, so an order gets created even if the customer closes their browser tab right after paying.
- **Admin panel**: the private, password-protected dashboard (at `yourdomain.com/admin`) where you manage the store.

---

## 4. Step-by-step: deploying the website

You'll do this once. After it's live, updating products/content happens through the admin panel — you won't need to repeat these steps unless the underlying code changes.

### 4.1 Create a Vercel account

1. Go to [vercel.com](https://vercel.com) and sign up — choose **"Continue with GitHub"** and log in with the same GitHub account that has access to this repository. This lets Vercel read your code directly.

### 4.2 Import the project

1. On the Vercel dashboard, click **"Add New…" → "Project"**.
2. Find this repository in the list (search its name if needed) and click **"Import"**.
3. Vercel will detect it's a Next.js project automatically — you don't need to change the build settings.
4. **Don't click "Deploy" yet** — first expand **"Environment Variables"** on this same screen and continue to step 4.4 below.

### 4.3 Create the database

1. Open a **second browser tab** and go to [neon.com](https://neon.com) (a well-known free Postgres database host that plugs cleanly into Vercel). Sign up, create a new project, and name it anything (e.g. "vesper-store").
2. On the project's dashboard, find the **"Connection string"** — a line of text that starts with `postgresql://`. Click to copy it in full.
   - *(Alternative: inside the Vercel project you're creating, there is a "Storage" tab where you can add a "Postgres" database directly from Vercel itself — either option works. If you use Vercel's own Postgres, it will offer to fill in `DATABASE_URL` for you automatically.)*

### 4.4 Fill in the environment variables

Back in the Vercel import screen from step 4.2, add each of the following under **"Environment Variables"**. For each one, type the **name** exactly as shown (left column) and paste the **value** you're providing.

| Name | Value |
|---|---|
| `DATABASE_URL` | The `postgresql://...` connection string you copied in step 4.3 |
| `ADMIN_EMAIL` | The email address **you** will use to log into `/admin` — pick anything, e.g. `owner@yourbrand.com` |
| `ADMIN_PASSWORD` | A strong password **you** choose for admin login. Write it down somewhere safe — there is no "forgot password" for this account. |
| `AUTH_SECRET` | A random secret that keeps login sessions secure. Generate one at [generate-secret.vercel.app/32](https://generate-secret.vercel.app/32) and paste the result here. |
| `NEXT_PUBLIC_SITE_URL` | Your site's address. Vercel will show you this after the first deploy (something like `https://your-project.vercel.app`) — you can deploy once with a placeholder, then come back and correct it once you know the real address (see step 4.6). |
| `STRIPE_SECRET_KEY` | From Section 5 below. Can be left blank for now and added later — the site works fine without it, just without payments. |
| `STRIPE_WEBHOOK_SECRET` | From Section 5 below. Same as above — safe to add later. |
| `RESEND_API_KEY` | From Section 6 below. Safe to add later — without it, order emails simply don't get sent yet. |
| `RESEND_FROM_EMAIL` | e.g. `VESPER <orders@yourbrand.com>` — see Section 6 |
| `OWNER_EMAIL` | The email address where you want to receive "new order" alerts |
| `PASSWORD_RESET_TOKEN_TTL_MINUTES` | `60` (leave as-is — this is a technical timing setting, not a business decision) |
| `EMAIL_VERIFICATION_TOKEN_TTL_MINUTES` | `1440` (leave as-is) |

You can leave the Stripe and Resend rows blank the very first time and add them later — nothing breaks. Every other row is required.

### 4.5 Deploy

1. Click **"Deploy"**. Wait a few minutes — Vercel is building and launching the site.
2. When it finishes, click **"Visit"** to see your live (but empty) website.

### 4.6 Fix the site URL and create the database tables

The database you connected in step 4.3 is currently empty — it has no tables yet, and no products. This is the **one and only step in this whole guide that needs a computer terminal.**

1. **Install Node.js** (a free program that lets your computer run this project's setup scripts): go to [nodejs.org](https://nodejs.org) and download the version marked **"LTS"**. Run the installer, clicking "Next" through the defaults.
2. **Download this project's code to your computer**: on the GitHub repository page, click the green **"Code"** button → **"Download ZIP"** → unzip it somewhere easy to find, like your Desktop.
3. **Open a terminal**:
   - **On Mac**: open the "Terminal" app (search for it with Spotlight, ⌘+Space).
   - **On Windows**: open "Command Prompt" or "PowerShell" (search in the Start menu).
4. Navigate into the unzipped folder. Type `cd ` (with a trailing space), then drag the unzipped folder into the terminal window, and press Enter. It should now show the folder's name.
5. Copy-paste each of these lines one at a time, pressing Enter after each and waiting for it to finish:
   ```
   npm install
   ```
6. Create a file named exactly `.env` inside that same folder (copy `.env.example` and rename the copy to `.env`). Open it and change **only** the `DATABASE_URL` line to the database connection string from step 4.3 (the other lines can stay as they are for this step):
   ```
   DATABASE_URL="paste-your-postgresql-connection-string-here"
   ```
7. Run:
   ```
   npx prisma db push
   ```
   This creates all the empty tables (products, orders, customers, etc.) in your database. You'll see a success message.
8. Run:
   ```
   npm run db:seed
   ```
   This loads ten example jewelry pieces so the site isn't empty. Once you add your own real products through the admin panel, you can edit or delete these examples — see Section 8.
9. Back in Vercel, open your project → **Settings → Environment Variables**, and correct `NEXT_PUBLIC_SITE_URL` to your actual live address (shown at the top of your Vercel project page, or your custom domain if you added one). Then go to the **"Deployments"** tab and click **"Redeploy"** on the latest deployment so the corrected address takes effect.

Your site is now live with real, working products. Visit `yoursite.com/admin` and log in with the `ADMIN_EMAIL` / `ADMIN_PASSWORD` you set in step 4.4.

### 4.7 (Optional) Add your own domain name

1. In your Vercel project, go to **Settings → Domains** and enter your domain (e.g. `vesperjewelry.com`).
2. Vercel shows you 1–2 DNS records to add at wherever you bought the domain (GoDaddy, Namecheap, etc.) — each registrar has its own "DNS settings" page where these get pasted in. This part varies by registrar; Vercel's on-screen instructions are specific to your exact domain and are the most reliable guide at that point.
3. Domains typically go live within a few minutes to a few hours.

---

## 5. Step-by-step: connecting Stripe (payments)

Do this whenever you're ready to accept real payments — it can be done well after the site is already live.

1. Go to [stripe.com](https://stripe.com) and create an account. Stripe will ask for business details (bank account, business type, etc.) — this is required by law for anyone processing card payments, and is Stripe's process, not this website's.
2. While your account is still in **"Test mode"** (a toggle in the top-right of the Stripe dashboard), go to **Developers → API keys**. Copy the **"Secret key"** (starts with `sk_test_...`).
3. In Vercel, go to your project → **Settings → Environment Variables**, add/edit `STRIPE_SECRET_KEY` with that value, then redeploy (Deployments tab → Redeploy).
4. Still in test mode, place a test order on your live site using Stripe's official test card number: `4242 4242 4242 4242`, any future expiry date, any 3-digit CVC. Confirm the order appears under **Admin → Orders**.
5. Set up the webhook (this is what tells your website "the payment really went through"):
   - In Stripe, go to **Developers → Webhooks → Add endpoint**.
   - Endpoint URL: `https://yoursite.com/api/stripe/webhook` (your real domain).
   - Select the event `checkout.session.completed`.
   - After creating it, Stripe shows a **"Signing secret"** (starts with `whsec_...`) — copy it into Vercel as `STRIPE_WEBHOOK_SECRET`, then redeploy.
6. When you're ready for *real* money: in Stripe, switch off "Test mode" (top-right toggle), then repeat steps 2–5 using the **live** keys instead of the test ones (Stripe keeps the two completely separate). Do one final real purchase yourself (e.g. your cheapest item) to confirm everything works end to end before announcing the store is open.

---

## 6. Step-by-step: connecting Resend (order emails)

1. Go to [resend.com](https://resend.com) and create a free account.
2. Go to **Domains** and add your own domain (e.g. `yourbrand.com`). Resend will show 2–3 DNS records to add at your domain registrar, similar to step 4.7 above — this proves you own the domain and stops your emails from landing in spam. This can take up to 24 hours to verify.
3. Go to **API Keys → Create API Key**, name it anything (e.g. "vesper-live"), and copy the key (starts with `re_...`).
4. In Vercel, set:
   - `RESEND_API_KEY` = the key you just copied
   - `RESEND_FROM_EMAIL` = `YourBrand <orders@yourbrand.com>` (must use the domain you verified in step 2)
   - `OWNER_EMAIL` = the inbox where you want new-order alerts sent (this can be any email address — Gmail, Outlook, etc. — it doesn't need to match the verified domain)
5. Redeploy, then place a test order to confirm the confirmation email actually arrives.

**Until you complete this section**, the site still works completely normally — order emails are simply skipped rather than sent. Nothing breaks; customers just won't get an email receipt yet.

---

## 7. Adding your real product photos

The site currently ships with **placeholder stock photography** (licensed, free-to-use images) so the layout can be previewed — none of it is your actual jewelry, and it must be replaced before real customers see the site.

1. Take clean, well-lit photos of each piece (square or portrait orientation works best with this design).
2. Add the photo files to the `public/photos` folder of this repository. No terminal is needed: on the GitHub repository page, open `public/photos`, click **"Add file" → "Upload files"**, and drag your photos in. Vercel redeploys the site automatically a minute or two later.
3. Log into `/admin`, go to **Products**, open a piece (or create a new one), and pick your new photo in the image picker. The picker shows every photo in `public/photos`; it can't upload new files itself, which is why step 2 comes first.
4. Repeat for every product. Delete or unpublish any of the ten example products you don't want to keep (see Section 8).

---

## 8. Using the admin panel day to day

Visit `yoursite.com/admin` and log in with the email/password you set as `ADMIN_EMAIL` / `ADMIN_PASSWORD`.

- **Dashboard** — a quick view of recent orders and any product running low on stock.
- **Products** — add new pieces, edit existing ones, toggle "published" (visible to customers) on/off, mark something "Sold," and set stock per size/length.
- **Orders** — see every order, filter by status, open one to see the buyer's shipping address and items. Mark an order **"Shipped"** and enter a tracking number/carrier to automatically email the customer their tracking info.
- **Content** — edit the wording of your Atelier/brand story page, your Materials page, and your Shipping & Returns page. Changes appear on the live site immediately, no redeploy needed. **This is where you must replace the placeholder policy language with your real, true policies** before launch.
- **Settings** — set your flat shipping fee (or `0` for free shipping).

---

## 9. What is deliberately NOT included

These were intentional decisions, not missing work — nothing here is a bug:

- **Discount codes, sales banners, "X people are viewing this" urgency messages** — deliberately excluded as a brand decision.
- **Tax calculation** — no tax is added at checkout. Revisit this if/when your business is required to collect sales tax.
- **Multiple currencies or live shipping-carrier rate quotes** — one flat shipping fee, one currency (EUR by default; can be changed by a developer if needed).
- **Customer reviews/ratings** — intentionally left out rather than risk fabricated reviews; only add this later with a real review system if you decide to.
- **Multiple admin logins** — there is exactly one admin account by design (yours). Adding more admins would need a developer.
- **Automatic refunds** — refunds are issued from your Stripe dashboard directly; then you update the order's status in `/admin` to match (for example, a **NeedsRefund** order becomes **Cancelled** once refunded).

---

## 10. If something goes wrong

- **The site shows an error page**: in your Vercel project, click the **"Deployments"** tab, open the latest one, and check the **"Logs"** — the most recent error message is usually near the bottom and self-explanatory (e.g. "DATABASE_URL is not set").
- **A payment didn't show up as an order**: in Stripe, go to **Developers → Webhooks**, click your endpoint, and check for failed delivery attempts — this usually means `STRIPE_WEBHOOK_SECRET` in Vercel doesn't match the one Stripe generated.
- **Emails aren't arriving**: check **Resend → Emails** in the Resend dashboard — it shows every attempted send and the reason for any failure (commonly: domain not yet verified).
- **You changed an environment variable and nothing changed**: environment variable edits require a **redeploy** to take effect — Vercel project → Deployments → "..." menu on the latest deployment → **Redeploy**.
- For anything beyond this document, the codebase was built and is documented for a developer to pick up — hand this repository to any web developer familiar with Next.js, and they'll have everything they need in the code comments, the file structure, and Section 11 below.

---

## 11. For developers

This section is for a developer working on the code. Everything above stays true. This part covers running the project on your own machine, the tests, and two safety features worth knowing about before you change the order or login code.

**Stack:** Next.js 16 (App Router), React 19, TypeScript, Prisma 7 on PostgreSQL, Stripe Checkout, Resend, Vitest. Next.js 16 has breaking changes (for example, middleware is now `src/proxy.ts`), so check `node_modules/next/dist/docs/` before using a Next.js API you remember from older versions.

### 11.1 Run it locally

1. Install Node.js 20 or newer, then:
   ```
   npm install
   ```
   This also runs `prisma generate`, which writes the typed database client to `src/generated/prisma` (gitignored).
2. Copy `.env.example` to `.env` and fill it in. The file lists every setting the code reads, with fake values and a comment on each. `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `AUTH_SECRET` and `NEXT_PUBLIC_SITE_URL` are required; Stripe and Resend can stay blank (checkout and emails are then switched off). `.env` is gitignored, so real secrets never reach GitHub.
3. Database: a free [Neon](https://neon.com) project works well (pick the region closest to you and to your Vercel region). Use Neon's **direct** connection string (no `-pooler` in the host) for local work and schema changes; use the **pooled** one in Vercel.
4. Create the tables and load the example data:
   ```
   npx prisma db push
   npm run db:seed
   ```
   `db push` makes the database match `prisma/schema.prisma`. Run the seed only on an empty database. There is no `prisma/migrations` folder yet: schema changes are pushed. `prisma/sql/phase-1-enums.sql` is a one-off, already-applied script that converted old text columns to enums on an existing database; a fresh database doesn't need it.
5. Start it:
   ```
   npm run dev
   ```
   The store is at `http://localhost:3000`, the admin panel at `http://localhost:3000/admin/login`.

### 11.2 Tests

```
npm test            # unit tests: fast, offline, no database needed
npm run test:watch  # same, re-runs on save
npm run test:int    # integration tests against a real Postgres database
npx tsc --noEmit    # type check
```

- **Unit tests** (`src/**/*.test.ts`) cover password hashing, order numbers, enum validation, order creation (including "the same Stripe payment arriving twice makes one order"), the rate limiter, and the login action. Prisma is replaced by a small in-memory fake, so they need no database and no secrets.
- **Integration tests** (`src/**/*.int.test.ts`) prove the two concurrency fixes below on real Postgres, by firing simultaneous requests. They need `TEST_DATABASE_URL` in `.env`: a **separate** database the tests may write to, for example a Neon branch called `test`. The test config refuses to run if it points at the same host as `DATABASE_URL`, and the tests only delete the rows they created. `src/test/int-global-setup.ts` runs `prisma db push` on that database first. A sleeping Neon branch can fail the first run with `P1001: Can't reach database server`; run it again.

### 11.3 How stock is taken (no overselling)

Stock is checked when checkout starts but only taken in the Stripe webhook, once payment succeeds (`createOrderFromCheckoutSession` in `src/lib/orders.ts`). For each line it runs one atomic conditional update: "reduce `stockQty` by the quantity **only if** `stockQty >= quantity`", then checks how many rows changed. Two webhooks for the last item can't both succeed: the database runs them one at a time on that row. The buyer who loses still paid, so their order is saved with fulfillment status `NeedsRefund`, their stock line is left alone (never negative), and the owner's email subject starts with "NEEDS REFUND". Lines are updated in variant-id order so two orders never lock rows in opposite orders (no deadlocks).

Don't change this back to "read stock, subtract in code, write it back": two requests at the same moment would both read the same number. `src/lib/orders.int.test.ts` shows that old version overselling and the current version not overselling.

### 11.4 Rate limiting

Customer login, admin login, sign-up and forgot-password are rate limited in their server actions using `src/lib/rate-limit.ts`. All the limits live in one `RATE_LIMITS` object (for example, customer login allows 5 tries per 15 minutes per IP + email, and 20 per IP). Counts are stored in the `RateLimit` table, not in memory, because on Vercel each serverless instance has its own memory. Each attempt is one atomic `upsert` (`INSERT ... ON CONFLICT DO UPDATE SET count = count + 1`), so simultaneous attempts can't slip past the limit. Keys are SHA-256 hashed, so the table holds no raw IPs or emails, and expired rows are cleaned up on about 1% of calls. The client IP comes from `x-forwarded-for`, which is safe on Vercel (it sets that header itself) but could be faked if self-hosted without a proxy that sets it.

### 11.5 Where things live

| Path | What |
|---|---|
| `prisma/schema.prisma` | All tables and enums (order statuses, categories, variant types) |
| `src/app/` | Pages and server actions (storefront, `account`, `admin`, auth pages) |
| `src/app/api/checkout/route.ts` | Creates the Stripe Checkout session |
| `src/app/api/stripe/webhook/` | Verifies Stripe's signature, creates the order, sends emails |
| `src/lib/orders.ts` | Order creation, stock update, admin order queries |
| `src/lib/auth.ts`, `buyer-auth.ts`, `password.ts` | Signed session cookies, scrypt password hashing |
| `src/lib/rate-limit.ts` | Rate limiter |
| `src/proxy.ts` | Keeps `/admin` and `/account` behind a login |
| `vitest.config.mts` | Test setup: `unit` and `int` projects |
