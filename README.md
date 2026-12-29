# Servixa — Fashion & Lifestyle Retail ERP · v1.1.0

A premium, browser-only commercial demonstration of a fashion and lifestyle retail ERP.
Plain HTML, CSS and JavaScript. No build step, no runtime dependencies, no backend.

> **Data is temporary.** Every record lives in browser memory only. A reload, tab close or
> browser close discards everything. Nothing is saved to cookies, localStorage, sessionStorage,
> IndexedDB or any server.

## Demo access

Sign in with **`demo`** (or `demo@servixa.pk`) and password **`Servixa123`**.
Sign-in is illustrative only. It is not secure or production authentication. Sign-up creates an
account in memory for the current page session.

## Run locally

```bash
npm run dev          # serves the folder on http://127.0.0.1:8080
npm run check        # syntax-checks every JavaScript file
```

Any static server works, for example `npx serve .` or opening `index.html` through a local server.

## Deploy to Vercel

1. Push this folder to a Git repository, or run `npx vercel` from this folder.
2. Import the project in Vercel. Use **Framework Preset: Other**, **Build Command: none**,
   **Output Directory: `.`**. `vercel.json` already declares these settings.
3. Deploy. The site is static and serves `index.html` at the root.

## Module map

| Area | Route | Notes |
|---|---|---|
| Authentication | `#/login`, `#/signup` | Split-screen, password toggles, validation, loading and success states |
| Dashboard | `#/app` | 8 KPIs, sales, inventory, branch, category and payment analytics |
| Products | `#/app/products` | Create, edit, delete, categories, SKU and barcode, prices, images |
| Fashion Studio | `#/app/fashion` | Size × colour matrix, fabric consumption, collections, tailoring and custom orders |
| Inventory | `#/app/inventory` | Stock ledger, adjustments, branch transfers, reorder and out-of-stock flags |
| Point of Sale | `#/app/pos` | Product grid, barcode/SKU search, cart, discounts, GST, payment method, held orders, invoice |
| Purchases | `#/app/purchases` | Purchase orders, goods receipt that updates stock, deletion with confirmation |
| Customers | `#/app/customers` | Profiles, tiers, loyalty points, credit due, preferences, purchase history |
| Suppliers | `#/app/suppliers` | Balances, payments recorded against outstanding amounts, purchase history |
| Finance | `#/app/finance` | Profit and loss, cash and receivables/payables, expenses, monthly inflow |
| Accounting | `#/app/accounting` | Chart of accounts, general ledger, trial balance derived from transactions |
| Employees | `#/app/employees` | Roles, branches, salary, attendance, commission |
| Branches | `#/app/branches` | Branch-level revenue, orders, stock value, expenses, staffing |
| Marketing | `#/app/marketing` | Campaigns, coupons, loyalty tier distribution |
| Reports | `#/app/reports` | Six report types, date ranges, CSV and JSON export |
| Settings | `#/app/settings` | Business profile, tax and invoice, navigation and typography choice, demo data controls, import/export, legal links |
| Privacy Policy | `#/privacy` | Effective date 6 July 2022 |
| Terms & Conditions | `#/terms` | Effective date 6 July 2022 |

Notifications (bell panel with tabs, unread counter, read-on-scroll), the eight-step startup guide
(skippable at any point), the availability monitor and the three navigation concepts (A, B, C) are
included as described in the feature list below.

## Feature list

- **Navigation concepts.** A (premium top navigation with dropdowns), B (enterprise workspace rail)
  and C (hybrid compact rail that expands). Switch them in *Settings → Appearance*.
- **Typography.** Three approved-candidate combinations, switchable in *Settings → Appearance*.
- **Demo data.** Pakistani retail dataset: brands, shalwar kameez, unstitched fabric, men's, women's,
  children's and footwear ranges, PKR pricing, +92 phone numbers, suppliers, customers, purchases,
  sales and expenses. Demo records are tagged `source: demo`. Imported records are tagged `imported`
  or `user` and are kept when demo data is removed.
- **Demo data controls.** Load, Remove (keeps user records), Clear All and Reset All. Every destructive
  action asks for confirmation.
- **Import.** CSV and JSON for products, customers, suppliers, sales, purchases and categories.
  The flow covers file validation, column mapping, missing-column warnings, a preview of the first
  rows, duplicate detection against existing records and within the file, row-level error reports,
  progress and a success summary.
- **Export.** CSV and JSON for products, customers, suppliers, sales and purchases, and CSV and JSON
  for every report.
- **Availability monitor.** See the section below.

## Access gate (Pause / Resume)

Production control is Vercel's own **Pause Project** — dashboard → project → **Settings → General →
Pause Project** (type the project name to confirm), a Spend Management budget with "Pause production
deployments", or the pause/unpause REST API. There is nothing to edit, deploy, or run in a console.

How already-open tabs follow it, with no refresh:

- The app polls its own origin every 15 seconds (`cache: 'no-store'`, cache-busted). When Vercel
  pauses the production deployment it intercepts requests before any app code runs and answers
  **503 `DEPLOYMENT_PAUSED`** (manual or spend-budget pause) or **402 `DEPLOYMENT_DISABLED`**
  (usage/billing pause), carrying the code in the `x-vercel-error` header. The tab reads that
  platform answer, replaces the whole application with the full-screen white error screen (app
  roots hidden and inert, routing locked), and keeps polling.
- On **Resume Project**, Vercel serves the deployment again (Vercel docs: within a few minutes; no
  redeploy). After two consecutive confirmed-active responses the tab removes the error screen and
  re-renders the current route automatically. Every tab does this on its own timer; tabs also
  nudge each other to re-check immediately over `BroadcastChannel`.
- Blip safety: network errors, timeouts, 5xx and other platform codes (e.g. `FUNCTION_THROTTLED`)
  are *unknown* — the tab keeps its last confirmed state. One stray "active" never resumes a paused
  tab (resume propagation can flap between edge regions); a stale `v` payload is likewise ignored.

Scope and limits: Vercel pauses the **production** deployment/domain; preview deployments keep
serving, so tabs open on a preview URL are unaffected. A spend-budget pause can lag by minutes
(Vercel checks spend periodically) — that delay is Vercel-side. If the origin is unreachable at
network level (DNS/outage) the tab simply keeps its last confirmed state; no frontend can detect
or undo that.

Secondary, optional signal: `access-status.json` (`{"status": "paused", "v": N}`) next to
`index.html` provides an app-level pause on hosts where publishing a file is acceptable (local or
non-Vercel use). On Vercel, changing that file requires a new deployment, so it is not the
production control path. For local simulation only, the console exposes
`ServixaAccess.pause()` / `ServixaAccess.resume()` (in-memory; not production control).

## Known limitations

- No persistence of any kind. Every record is lost on reload or browser close, by design.
- Sign-in and sign-up are demonstrations. They must never be treated as secure authentication.
- Permissions and roles are displayed as profile data. They are not enforced.
- Accounting outputs are illustrative. They are not a statutory ledger and do not produce audited statements.
- Tax (GST) is a configurable percentage. No Pakistani tax-filing or FBR integration is included.
- Barcode entry works through typing or a scanner that acts as a keyboard. Camera scanning is not included.
- Import supports CSV and JSON only. No automatic compatibility with third-party POS or ERP exports is claimed.
- Typography uses Google Fonts. The browser fetches them when a network connection is available. The
  interface falls back to system fonts when they are unavailable.
- Product and interior photographs were sourced from third-party image results and have not been
  licence-verified for commercial use. Replace them with licensed imagery before any commercial release.
- Legal documents are demonstration text. They have not been reviewed by a lawyer and are not compliance certifications.

## Project structure

```
index.html                 application shell and overlay roots
assets/css/styles.css      centralised design system (tokens, typography, navigation, components)
assets/js/data.js          in-memory state, seeded Pakistani dataset, PKR and phone formatting
assets/js/charts.js        dependency-free SVG charts
assets/js/app.js           router, auth, navigation concepts, notifications, onboarding, dashboard
assets/js/modules.js       module views, POS, import/export, legal pages, availability monitor
assets/img/                optimised photography (under 150 KB each)
package.json, vercel.json  scripts and deployment configuration
```
