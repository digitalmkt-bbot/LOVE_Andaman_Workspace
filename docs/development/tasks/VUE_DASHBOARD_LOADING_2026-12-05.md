# Vue Dashboard progressive loading — 2026-12-05

Based on `origin/vue-integrate` at `3d91b8ff`, implemented in
`perf/vue-dashboard-loading`. This report documents local verification, not deployment.

## Changes

- `vue/src/dashboard/useDashboard.ts`: initial operational-day GET no longer
  includes `rolling_month,rolling_year`. Rolling month/year endpoints load only
  when selected, cached by date/mode and invalidated after data-change refreshes.
- Day, calendar/programmes, bookings/day, boat details and live feeds can settle
  independently. All requests retain `core/api.ts` / `laOps` authentication and transport.
- Day chart uses its own server series for per-boat charter splits, weather and
  capacity; no rolling-month request is needed to calculate day figures.
- Pending cards show loading rather than misleading zero totals or Closed days.
  Failed charts, day data, boat details, calendars and live totals offer Retry.
- In-flight day/chart/count/feed reads crossing a data-change refresh discard their
  obsolete results and reread the affected visible widget. Late responses for a
  previous date cannot replace the current date's chart.
- `allotment_v2/js/ops/00-ops-core.js`: automatic legacy money/fleet collection
  loads remain queued while Dashboard (including its old alias) is open. Other
  screens still run these once and redraw when ready; explicitly scoped loaders
  and `later.now()` retain their behavior.

## Local verification

- Vue unit tests: **430 passed**, including seven deterministic loading/race tests.
- `npm.cmd run typecheck:vue` and production `npm.cmd run build`: passed.
- Dashboard D1–D4 browser parity: passed (headline, boats, dates, refresh,
  day/month/year charts, bookings/day, calendars/programmes, live feeds, day-detail).
- `test/ui/t_vue_dashboard_loading.mjs`: real Vue page with controlled pending and
  failed API promises; day figures appear before secondary responses, no eager
  rolling requests, independent B2C/B2B completion, chart/calendar Retry, no false
  Closed/zero, narrow viewport, no page errors.
- Vue mount/unmount, Dashboard-only route/alias/history/reload, and general router
  browser regressions: passed.
- Background queue tests include Dashboard deferral, old alias, start-before-open,
  first-other-screen redraw and exactly-once loading.

## Scope and remaining costs

No backend, database, permissions, or settled business-calculation changes.
No production writes, deployment, or live page-performance benchmark in this task.
The earlier day-only versus combined endpoint samples motivated this change;
they are not a measured end-to-end speedup for this patch.

Shared catalogue → deployments → seat-lock boot, availability preload and other
boot metadata remain unchanged. The Vue bundle still contains the other booking
pages; this patch optimizes data dependencies, not bundle size.

Reproduce:

```text
npm.cmd run test:vue
npm.cmd run typecheck:vue
npm.cmd run build
node tools/test-vue-all.mjs --only D1,D2,D3,D4,0,t_vue_dashboard_loading --jobs 3 --no-build --no-unit
node test/ui/t_dashboard_only_vue.mjs
node test/ui/t_router.mjs
node --test test/unit/ops-boot-later.test.mjs
```
