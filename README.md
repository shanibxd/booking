# Lumière House — Digital Dining Platform

Lumière House is a production-minded, mobile-first restaurant experience delivered as a self-contained front-end artifact. It includes a guest QR menu, cart and ordering flow, order tracking confirmation, waiter assistance, rewards/Wi-Fi information, payment review, staff operations, kitchen display, and an admin studio.

## Run it

Open `index.html` in a modern browser. No build step is required for the demo artifact. The app persists cart, orders, requests, mode, and admin tab in `localStorage`, so the critical flows remain connected across views and refreshes.

Suggested walkthrough:

1. Start in Guest view. Browse or search dishes, open a dish, customize it, add it to the cart, and review the total.
2. Use the table pill and bell to see the table-aware interaction. Submit a waiter request, then open Staff → Live orders to mark it complete.
3. Place an order from the cart. The confirmation screen shows the order number and a five-state progress indicator.
4. Switch to Staff → Live orders to advance the order. Kitchen display renders the same order feed in a large-format KDS layout.
5. Switch to Admin studio to review Menu, Tables, Team, and Analytics surfaces. Table QR links are represented using each table’s stable route pattern.

## Production integration plan

The demo intentionally keeps secrets out of the browser. Replace the local persistence layer with the following service boundaries:

- Supabase Auth + Postgres for users, role-based access, menu, tables, orders, requests, reviews, and audit logs.
- Supabase Realtime channels on `orders` and `waiter_requests` for staff/KDS updates.
- A server-side payment endpoint that creates Razorpay/Stripe orders and verifies signed webhooks before changing payment status. The browser should never decide that a payment succeeded.
- Resend (or equivalent) behind a server route for receipts; never expose the provider key to the client.
- A server QR endpoint that signs `restaurant_id`, `table_id`, and a short-lived table session token.

Environment example:

```env
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
STRIPE_SECRET_KEY=
RESEND_API_KEY=
APP_ORIGIN=https://app.example.com
```

## Security notes

- Enforce restaurant scoping in Postgres Row Level Security; do not rely on client-side role checks.
- Validate all menu customizations, quantities, prices, tips, and table tokens on the server.
- Use an idempotency key for order creation and payment confirmation to prevent duplicate submissions.
- Store a payment intent/order ID and webhook verification result; only the verified webhook may transition `pending` to `paid`.
- Rate-limit waiter requests and deduplicate open requests by table + request type.

## File map

- `index.html` — entry point.
- `styles.css` — responsive luxury design system and customer/operations/KDS/admin layouts.
- `app.js` — shared state, reusable views, menu/order data, interactions, totals, and operations surfaces.
- `schema.sql` — production database model and starter RLS policy sketch.

## Unified secure access model

The platform is one website with role-aware routes, one session model, and one server boundary:

| Role | Allowed surfaces |
| --- | --- |
| Customer | `/menu`, `/customer/orders`, `/customer/billing` using a signed table session |
| Waiter | `/staff/login`, `/staff/dashboard`; orders and waiter requests only |
| Kitchen Staff | `/staff/login`, `/kitchen`; food tickets only, never payments |
| Cashier | `/staff/login`, `/cashier`; table bills and physical cash checkout only |
| Manager | `/staff/login`, `/staff/dashboard`, `/kitchen`, `/manager`; operational reporting only |
| Admin | All protected surfaces, menu/tables/staff/analytics/settings, with 2FA |

`server/index.mjs` is a dependency-free secure reference server for local verification. It issues HttpOnly sessions, a CSRF token, validates request bodies, rate-limits API calls, applies role/permission middleware to every protected route, scopes customer data by the table session token, redacts payment data from waiter/kitchen/manager responses, and writes an audit event for login, order, request, and admin actions.

Run the secure server:

```powershell
Copy-Item .env.example .env
# edit .env and replace every demo password / 2FA value
npm start
```

Then open `http://localhost:4174/menu`. Staff sign-in is available from the guest header, or at `http://localhost:4174/staff/login`. The local server intentionally refuses protected page routes without a valid session and role; hiding a link is not used as the security mechanism.

Run the negative-access tests:

```powershell
npm test
```

The local demo store remains available for offline walkthroughs. Production mode uses Supabase Auth/Postgres, encrypted server-issued sessions, the RLS policies in `schema.sql`, and server-only payment/email credentials. The current admin verification code is an environment variable; replace it with Supabase Auth MFA or an equivalent TOTP/WebAuthn provider before enabling public admin access.

## Vercel + Supabase deployment

The project now includes `api/index.mjs` and `vercel.json` for Vercel serverless routing. The production data path uses Supabase Auth/Postgres while the local demo path remains available for offline UI testing.

1. Create a new Supabase project.
2. Open Supabase SQL Editor and run all of `schema.sql`. The final section seeds the restaurant, five menu categories, eight tables, menu dishes, and unique QR secrets.
3. In Supabase Authentication, create the first admin user with a verified email.
4. Insert that user's UUID into `staff_profiles` with the restaurant ID `fd01f016-eaac-42c4-81fa-fcc082d7bcee` and role `admin`:

```sql
insert into public.staff_profiles (id, restaurant_id, full_name, role)
values ('PASTE_AUTH_USER_UUID_HERE', 'fd01f016-eaac-42c4-81fa-fcc082d7bcee', 'Restaurant Owner', 'admin');
```

5. In Vercel, import the repository and add these environment variables:

```env
NODE_ENV=production
AUTH_MODE=supabase
DATA_MODE=supabase
SESSION_SECRET=<at least 32 random characters>
ADMIN_2FA_CODE=<temporary admin verification code>
SUPABASE_URL=<project URL>
SUPABASE_ANON_KEY=<publishable/anon key>
SUPABASE_SERVICE_ROLE_KEY=<server-only service role key>
APP_ORIGIN=https://your-production-domain.example
```

6. Deploy. Sign in at `/staff/login`. Admin can create additional staff accounts from the Team panel; those accounts are created in Supabase Auth and linked to `staff_profiles`.
7. Admin → Tables loads the database QR secrets. Use **View QR** or **Copy link**. QR links include the table bearer secret and open a shared table dining session, so multiple orders stay on the correct running bill.

Never commit `.env` or expose `SUPABASE_SERVICE_ROLE_KEY` in client-side code. The included `.gitignore` excludes local secrets and dependencies.

## Team editing and table creation

- **Admin → Team → Edit** changes a saved staff member's full name, role, and active access. The list comes from staff records. Existing sessions lose access after a role change or deactivation; staff must sign in again. Admins cannot change their own role or disable themselves.
- **Admin → Tables → Add table** accepts a number from 1 to 9999 and an optional zone. Saving creates a unique QR secret and immediately opens the QR for viewing or downloading. Duplicate table numbers are rejected.
- New tables appear in waiter ordering and cashier/manager bills on the next live refresh. Scanning the QR selects the created table, including table numbers above 99.
- Use `DATA_MODE=supabase` and `AUTH_MODE=supabase` for durable records. Demo mode stores staff, tables, and QR secrets in memory only; they reset on server restart. Printed QR codes should come from the deployed Supabase-backed site, whose URL is accessible to guest phones.

For an existing Supabase database, run `migrations/20261129_staff_access.sql` once in the SQL Editor. It adds protection against changing one's own access through direct database requests. New databases already include it in `schema.sql`; do not rerun the full schema on an existing database.

Restart the Node server or redeploy after updating. `npm test` includes isolated HTTP tests for staff edits, access revocation, table creation, duplicate prevention, QR table identification, order/bill isolation, and Supabase API behavior using a local mock. Tests do not modify live restaurant data.
