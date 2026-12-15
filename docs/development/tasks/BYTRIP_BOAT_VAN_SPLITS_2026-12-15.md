# Pickup splits hidden by boat splits — 2026-12-15

Reported voucher 76740, booking BK-26124147-OERT, service date 2026-12-17.
The server already holds pickup parts of 73 + 12 + 12 + 12 people. The two boat allocations
are 59 + 50. By-trip rendered the boat allocations first even in Van mode, hiding every
saved pickup split and giving grouping controls boat keys (`#`) instead of pickup keys (`@`).

Van mode now displays the existing pickup parts and their own group/van/return controls.
With no pickup split yet it displays one whole-booking pickup row, so the first split also
works. Boat mode and the normal manifest retain their existing two-boat presentation.
Self-arrival pickup parts retain their own-zone presentation in Van mode.

Presentation only: no guessed association between van parts and boats, no business-rule,
backend, schema, booking, grouping or vehicle-assignment changes. Existing splits are not
merged, repeated or repaired automatically. Staff still choose which vans to assign.

Regression: `node --test test/unit/bytrip-boat-van-splits.test.mjs`.
Four tests reproduced the defect before the change; all seven pass after it, including
a later saved split into 61 + 12 + 12 + 12 + 12, observed while preparing the release.

Verification: JavaScript syntax, Vue type-check and production build pass. Focused
by-trip and van-adapter tests pass. Full unit run: 1,359 passed, 10 skipped, 6 failed
before the final additional regression case. All six failures reproduce on unchanged
`main` (`eed4e19f`): old function-extraction fixtures in `guide-part-rows.test.mjs` and
`ops-split-part-own.test.mjs`. The release does not change their source files.
