# By-trip Van controls — scoped parity (2026-12-09)

## Scope

Only the Booking > By trip page: van selection cell, its click guard and its
page-local self-return wording. No booking/API/database write changes; no changes
to the shared effective pricing zone or shared return-info/label functions.

Reproduction: LOV-5366427 has `pickupSelf: true`, booking zone `NoTransfer`, a
self-arrival pier as both pickup and same-place return, and a retained trip price
zone `KL`. The grouping cell previously checked only the latter and still offered
an outbound grouping tick and split button.

## Before capture

User's lent Browse tab at `ops.loveandaman.com`, By trip, 2026-12-09,
Van on / Boat off: 257 booking rows. Target: 15 cells, grouping tick present,
boat A2 / Aluminous2. No selected rows at capture.

- Local screenshots (not committed; contain live staff data):
  `test/uiparity/out/bytrip-van-20261209/parity-van-before.png`
  and `parity-van-target-before.png`.
- Per-row text SHA-256, cell count, boat text and group-tick presence retained in
  the lent tab's sessionStorage under `oc-bytrip-van-parity-20261209`, for the
  same-page after comparison. No app data/auth tokens exported.
- Pre-edit source copies: `allotment_v2/BACKUP/bytrip-van-parity-20261209/`.

## Expected differences

- Own-transport pickup **and** own-transport return must have no group tick/split
  action, regardless of the retained sold trip zone. Guard delayed/direct clicks.
- Same-place return at the NoTransfer pier says self-return, not hotel transfer,
  only on this page.
- Normal pickups, assigned groups, private vans, full-rate self-arrival with a
  shared return, separate hotel returns and transfer splits keep their controls.
- No rewrites of price, zone, pickup times, van assignment, booking or API data.

## Checks before deployment

- `node --check` on the three edited scripts: passed.
- `node --test test/unit/bytrip-van-controls.test.mjs test/unit/bytrip-self-arrival.test.mjs test/unit/ops-vans.test.mjs`:
  56 passed.
- `npm run build:deploy`: passed, including script bundling/minification.

Production after comparison is recorded separately after the deployed page loads.
