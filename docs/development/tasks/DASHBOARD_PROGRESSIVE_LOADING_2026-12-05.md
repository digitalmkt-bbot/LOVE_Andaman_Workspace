# Dashboard progressive loading — first implementation

Branch: `perf/dashboard-progressive`, based on frontend `origin/main` at `4bfd6df9`.

## Change

- Operational-day reads no longer include calendar month, rolling month, and rolling year.
- The seat calendar reads its own month and preserves its navigation/filter controls while loading.
- Month/year overview reads only the selected rolling window. Unselected windows are not prefetched.
- Pending or failed calendar/chart widgets do not show browser-derived estimates as server facts. Each has a loading/error state and explicit Retry.
- Existing server-calculated values, shared transport/authentication, in-flight deduplication, and write invalidation remain in use.
- Existing recent-booking/boot gating and broad startup loaders are unchanged. This is not a complete startup-performance fix.

No backend/API-contract, database, configuration, production deployment, or production-data changes were made by this implementation.

## Checks

- Syntax checks on the three modified JS files.
- Six new unit tests: day-only request and deduplication, calendar independence/zero values, calendar failure/retry, Programme view, selected rolling window independence, rolling retry/write invalidation.
- Existing dashboard feed/unbilled unit tests: six passing.
- `node test/ui/t_dashboard_progressive.mjs`: actual legacy renderer with controlled API promises, external network blocked. Covers day display before secondary data, chart failure/retry, server calendar/chart results, and a narrow viewport.
- `npm run build`, `npm run typecheck:vue`, and all 26 Vue tests passed.
- The browser regression also passed against the production-built `.build` copy.
- Full unit-suite attempt surfaced six unrelated source-extraction failures in `guide-part-rows.test.mjs` and `ops-split-part-own.test.mjs`. Their source files/tests are unchanged by this branch. The functions exist, but those regex-based tests do not match the Windows CRLF source endings; do not describe the full suite as green.
- Dependency installation reported eight existing audit findings (five moderate, three critical). No dependency changes or automated audit fixes were made.

## Expected impact and limits

P0 measured a day-only response at 1.07 seconds versus 5.7–6.2 seconds for the combined response. The change removes those chart periods from the first-day request, but this is not a measured production speedup: the branch has not shipped.

The dashboard still waits for initial boot and its recent-booking feed. Those dependencies, the full seat-lock log, and eager money/fleet loads should be addressed separately with explicit widget ownership and server summaries. Exact backend SQL/pool/CPU timing remains unmeasured.
