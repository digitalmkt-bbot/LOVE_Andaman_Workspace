# Trip-specific add-ons

User: add-ons must be separate, not apply to all trips. The affected booking is BK-26115359-O4RK; its existing two-charter service has no trip selection.

- The form displays server-provided offers under each trip, with independent quantities, join counts and notes.
- An ambiguous existing service stays visible as **Choose trip**. Assignment is a draft action; no live booking data is automatically edited.
- Scope survives quote requests, commit construction, server mapping and reload.
- By-trip badges and totals filter by route/date. Ambiguous longtails show a warning, not a charter count on every trip.
- No route/family is prohibited or selected automatically. Backend migration 767 and `trip_add_on_offers` must be deployed before this frontend.
- Company totals stay manual; B2C retains its existing read-only form behavior.

Focused checks: `node --test test/unit/ops-trip-addons.test.mjs test/unit/ops-quote.test.mjs test/unit/ops-add-on-offers.test.mjs` (18 passing), syntax checks for touched scripts, `npm run build:deploy`. No full-suite rerun.
