# One Vue Dashboard on vue-integrate

## Behavior

- One sidebar entry, **Dashboard**, using the original `dashboard` permission key.
- `#/dashboard` mounts the Vue Dashboard in its existing `#dashvue-host`.
- `#/dashboard-vue` and old saved preview state resolve to the canonical Dashboard.
- Vue is no longer a separate admin-only preview menu. Users still need their existing Dashboard permission; the alias is checked against that same permission.
- Default startup, refresh and Back/Forward use Vue; explicit links to other pages do not start a hidden Dashboard first.
- Legacy `renderDash()` is inactive unless its internal parity host is explicitly activated. This avoids hidden legacy requests/repaints alongside Vue.
- The old host and helpers remain for other screens and controlled baseline comparisons. They are not a second user-facing dashboard.

## Unchanged

- Backend, schema, API contracts and business calculations.
- Vue's existing combined day/rolling API loader; the separate Vue performance optimization remains pending.
- The live audit's historical yesterday-delta and empty-day top-route differences. Promoting Vue does not make those exact-display differences disappear.
- Other Vue/legacy pages and embed routing.

## Verification

- Production build, Vue typecheck, syntax checks and `git diff --check`.
- All 422 Vue unit tests.
- Fifteen focused dashboard/route tests, including allow/deny parity for the old preview alias and restoring old saved preview state.
- New `test/ui/t_dashboard_only_vue.mjs` against source and production-built assets: one menu, default/canonical/old URLs, refresh, Back/Forward, programmatic old links, and no legacy startup/redraw.
- Existing router regression, including deep links and embed mode.
- Dashboard D1–D4 controlled-answer parity regressions.
- Existing progressive-dashboard regression.

The dashboard parity fixtures now explicitly activate the retired renderer using `legacyDashboardBaseline()`, instead of exposing it through normal application navigation. No live write tests or production changes were performed.
