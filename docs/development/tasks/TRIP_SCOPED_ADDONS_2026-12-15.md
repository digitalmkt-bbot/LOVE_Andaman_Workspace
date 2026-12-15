# Trip-specific add-ons

User: add-ons must be separate, not apply to all trips. The affected booking is BK-26115359-O4RK; its existing two-charter service has no trip selection.

- The form displays server-provided offers under each trip, with independent quantities, join counts and notes.
- Compatibility correction requested by the user: existing booking-wide services remain booking-wide. The form lists them once as **Existing booking-wide service — unchanged**. Staff do not have to assign them to save an unrelated edit.
- Scope survives quote requests, commit construction, server mapping and reload.
- New scoped services filter by route/date. Existing unscoped services keep their original By-trip badges, counts and historical cost calculations. Replacing them with trip-specific services is an explicit staff action, never automatic.
- No route/family is prohibited or selected automatically. Backend migration 767 and `trip_add_on_offers` must be deployed before this frontend.
- Company totals stay manual; B2C retains its existing read-only form behavior.

Focused checks: `node --test test/unit/ops-trip-addons.test.mjs test/unit/ops-quote.test.mjs test/unit/ops-add-on-offers.test.mjs` (19 passing), syntax checks for touched scripts, `npm run build:deploy`. No full-suite rerun.
