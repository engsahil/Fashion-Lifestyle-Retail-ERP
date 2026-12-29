# Testing report — Servixa v1.1.0

**Environment.** Headless Chromium (Playwright), served from a local static server.
Viewports 1440×900 (desktop) and 390×844 (mobile). Scripts are kept outside the project folder.

## Automated checks run

| Check | Result |
|---|---|
| `node --check` on every file in `assets/js/` | Pass |
| Route smoke test: login, then load all 19 routes (`/app`, the 14 modules, `/privacy`, `/terms`, login and signup) | Pass. No page errors and no console errors. |
| Flow test: POS sale, invoice modal, hold and recall, product create, stock adjustment, PO receipt, customer validation, report filter, confirmation dialog, CSV import (preview, duplicate and error reporting), legal pages, notification panel, onboarding Skip | Pass. No console errors. |
| Layout: horizontal overflow on every concept (A, B, C) and key modules at 1440 and 390 px | Pass after fixes (0 px overflow) |
| Offline screen: `offline` event shows the unavailable screen | Pass |

## Defects found and fixed during testing

1. Demo data generation crashed when no product was low on stock. The notification builder now uses fallbacks.
2. `/privacy` and `/terms` were routed to a function that was never registered. Both routes are registered.
3. Several helpers were referenced through the wrong object (`C.daysAgo`, `C.PAY_METHODS`). Corrected.
4. The Upload icon did not exist. Corrected.
5. Stock adjustments and purchase receipts changed total stock without updating the size × colour matrix.
   A shared helper now keeps both in step.
6. Tax total on the reports page was calculated incorrectly. Corrected.
7. Inventory KPI grid overflowed on phones. Replaced with a responsive class.
8. Top-right account cluster and report toolbar overflowed on phones. Corrected.

## Not verified

- Visual design approval against the two reference images. The reference images could not be inspected in
  this environment, so the design follows the written specification.
- Pause/Resume detection was verified locally with a real DOM (jsdom) harness against faithful
  reproductions of Vercel's documented paused-production responses (503 + `x-vercel-error:
  DEPLOYMENT_PAUSED`, 402 + `DEPLOYMENT_DISABLED`, header-stripped body fallback, and a
  `FUNCTION_THROTTLED` negative control): natural-poll auto-pause in 15.1 s, route lock while
  paused, two-confirmation resume, second untouched tab syncing on its own timer (pause 14.8 s,
  resume 29.9 s worst case), new-session behaviour in both states, zero page errors.
- The same flow against a **real Vercel Pause Project action on the production project** was not
  run from this environment (no access to the Vercel account). One-time check: open the production
  URL, press Pause Project in the Vercel dashboard, confirm the open tab switches to the error
  screen; press Resume Project and confirm the tab restores itself.
- Cross-browser testing beyond Chromium. Safari and Firefox were not run.
- Performance metrics (frame timing on real devices). Only layout and console behaviour were measured.
