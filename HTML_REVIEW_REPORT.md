# HTML Review Report — Servixa v1.1.0 (revision 2)

## What was inspected
- `index.html`: head metadata, favicon, loader, auth root, application shell, overlay roots, offline screen, script order.
- Application entry: `assets/js/app.js` (router, shells, top-right cluster, dropdowns), `assets/js/data.js` (state, sample data), `assets/js/modules.js` (module views, legal pages, availability monitor), `assets/js/admin.js` (added in this revision).
- Markup generated for navigation, settings, profile and account areas, and the responsive behaviour at 1440 px and 390 px.

## Problems found and status
| # | Area | Problem | Status |
|---|------|---------|--------|
| 1 | Shell | `index.html` contained a static `<main id="view">` inside `#app-shell`, duplicating the `#view` created by the navigation shell. Duplicate IDs and an extra empty landmark. | **Fixed** (static element removed). |
| 2 | Shell | `<html data-nav="a">` contradicted the approved navigation concept (C). | **Fixed** (`data-nav="c"`; the concept is no longer user-selectable). |
| 3 | Navigation | Rail links were not inside a scroll container, so long lists could not be reached on short screens. | **Fixed** (`.hy-scroll` flex region with `overscroll-behavior: contain`). Tested: wheel and last-item reachability at 560 px height. |
| 4 | Navigation | Concepts A and B markup and JavaScript remained, although only C is offered. | **Removed from JavaScript.** The matching CSS rules remain (see Remaining issues). |
| 5 | Accessibility | Offline screen used `role="alertdialog"` although it has no actions or focus management. | **Fixed** (`role="status"`, `aria-live="polite"`). |
| 6 | Accessibility | Global search and branch select had placeholder/title only. | **Fixed** (`aria-label` added). Account button now exposes `aria-haspopup`; menu items use `role="menuitem"`. |
| 7 | Responsive | Top-right cluster used a fixed 250 px search field, pushing the bell and avatar off-screen on phones (overflow 120–160 px). | **Fixed** (fluid search, page title hidden under 640 px). Tested at 390 px on seven routes. |
| 8 | Responsive | Fixed-width inline grids and toolbars overflowed on phones (earlier revision). | Previously fixed; re-tested. |
| 9 | Branding | Favicon, loader, offline screen and every logo instance used a black square with a white "S". | **Fixed.** New mark (two quarter-circles) in `assets/brand/`; favicon links to `assets/brand/favicon.svg`. |
| 10 | Unnecessary markup | Settings contained cards for appearance, typography and the deployment/limitations block; login contained a demonstration note; onboarding and dashboard contained disclaimer copy. | **Removed.** |
| 11 | Data | Sign-in loaded sample locations (Lahore, Karachi, Islamabad) automatically, so a branch selector appeared with no user action. | **Fixed.** Sample locations load only from Settings → Load Demo Data. |
| 12 | Scripts | `admin.js` is loaded after `modules.js`; the settings view defined there overrides nothing because the old view was deleted. | Verified: no duplicate view definitions remain. |

## Remaining issues (not changed in this revision)
- **Unused CSS:** rules for navigation concepts A and B (`.shell-a`, `.topbar`, `.topnav*`, `.shell-b`, `.ws-*`), the removed demo-note and sample-tag, and inline `style=` attributes across modules. Pruning CSS was deferred to keep the approved visual design untouched.
- **Inline styles:** many views use inline `style` attributes. Moving them into the design system is recommended before a larger refactor.
- **Dashboard branch analytics:** with no locations configured, the dashboard shows a branch count of 0. A dedicated branch-wise sales chart is not present on the dashboard; it lives in the Branches module.
- **Logo legibility:** the centred mark on the login left panel uses the ink colour over a photograph. It was visible in screenshots but has not been checked on every display.
- **Font CDN:** Google Fonts are still loaded from a CDN, so the page is not fully self-contained offline.
