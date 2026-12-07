# Dashboard release to main

- Port only Dashboard from `vue-integrate`, not the unfinished Booking migration.
- Keep `#/dashboard`, existing menu permissions, refresh/change-feed updates, and the preview URL alias.
- Dashboard reads server summaries without downloading the full seat-lock list/history/groups/sweep at boot.
- The first legacy screen opened waits for locks and whole-boat holds; failures keep the destination closed and allow retry.
- Booking drill-downs wait before changing state or reading details. They target production Booking.
- Dashboard-only visits leave legacy money/fleet collections deferred.
- Rolling charts load only when selected; the operational day and secondary widgets settle independently.

## Scope safeguard

The current server `/v1/dashboard` returns company-wide staff summaries without a pier filter.
Vue does not replicate legacy's pier filtering. Pier-scoped users therefore retain the existing
legacy dashboard and startup dependencies until server-owned scoped views and tests exist.

## Checks

- Vue typecheck, Vitest, production build.
- Dashboard D1–D4 parity, route/alias/history, independent widget loading/retry.
- Remote-save refresh without lock downloads; unsubscribe on leaving.
- Lazy-lock boot, direct Booking landing, Boat Operation holds, failed-load retry, drill-down ordering.
- On Windows the existing guide-part/split-part unit fixtures use LF-only regexes against CRLF checkouts;
  distinguish those fixture failures from production regressions.

Validated: 87 Vue tests; Dashboard D1–D4 UI parity; route/history/scope; progressive/retry and remote-refresh UI;
Vue typecheck and deploy build; JS syntax checks. Full unit run: 1,260 pass, 10 skip, six existing
fixture failures reproduced on untouched `d93fb3ac`.
