# LOVE Andaman — allotment_v2 · branch `main`

> Context file, loaded every session. This file describes the production `main` branch only. `lk-inbox` (the monolith that serves staff at `rsvn.loveandaman.com`) has its own CLAUDE.md — nothing about `lk-inbox`'s deploy, database or `server.js` applies here.

## 0. What main is

**The staff app moving onto [`operation_backend`](https://github.com/TheTaTha5/operation_backend).** There is **no `server.js`** here (deleted 2026-10-12). Railway runs `static-server.js`: static files + `GET /health`, nothing else. All data goes from the browser straight to operation-backend. **Any `/api/*` call still in `allotment_v2/js/` is a 404** — rewire it to operation-backend, never revive a legacy endpoint.

- **End goal:** the frontend is a display client. Data and business rules belong on operation-backend; judge a change by how much browser logic it lets us delete.
- **Production frontend:** `loveandamanworkspace-pano-frontend-production.up.railway.app`. Railway auto-deploys `main`, so **`git push origin main` is a production release** — staff see it minutes later. Treat every push as shipping: `git fetch` first, `node --check` + tests, bump `?v=`, then verify `git ls-remote origin refs/heads/main` equals `git rev-parse HEAD`.
- **operation-backend:** code at `D:/projects/operation-backend`, deployed at `operationbackend-production.up.railway.app`. The client's base URL is `LA_CFG.opsBackend` (default that URL, `01-auth-sync.js`).
- **Cutover to-do list:** `D:/projects/operation-backend/docs/readiness-2026-10-12-en.md`.

**Does the server have endpoint X? Grep, don't trust docs.** `grep -rn "'/v1/…\|'/operations/…" D:/projects/operation-backend/src/routes/*.ts` on `main` is the only answer. Plans and handoff notes have been wrong about this before (a plan marked van jobs "BLOCKED" while `/operations/van-jobs` was already on `main`). If a documented route 404s on Railway, the deploy may be stale — see the infra note below — not unimplemented.

**Known infra gotcha (2026-09-15/16):** the `operation_backend` Postgres service on Railway (project `ERP_LOVEANDAMAN`, "Main Postgres Database") picked up `operation_backend`'s own `railway.json` (`preDeployCommand: node dist/migrate.js`) and crash-looped, silently blocking every operation-backend deploy. Railway Config-as-Code has no per-service scoping; the fix was disconnecting that service's config-as-code path in the dashboard. If `operationbackend-production` looks stuck on an old build, check this first.

**DB changes:** this frontend has no database of its own. Schema changes go in operation-backend's `migrations/`. The `lk-inbox` DB freeze (until 2026-10-15) does not cover operation-backend, but its hook (`tools/db-freeze.mjs` via `.claude/settings.json`) still trips on DDL text in Bash/Edit — that is a false positive here. `db/` and `os-backend/` in this tree belong to `lk-inbox` and nothing here uses them.

## 1. How the client talks to operation-backend

- **Login:** `POST /v1/login` `{username,password}` → bearer token in `sessionStorage` (`la_ops_token`). `window.laOpsFetch(path, opts)` attaches it and sends the user back to login on 401.
- **`allotment_v2/js/ops/*.js`** — one adapter per area (catalogue, agents, rate types, contracts, pickup, fleet, money, PFM, park, vans, day actions, reconfirm, bookings, availability, dashboard, changes, …), loaded after `js/booking/*.js` and before `11-router.js`. Each **wraps the legacy global function** by name: `wrap('bookingV2Foo', fn)` replaces `window.bookingV2Foo`, falls back to the original only when `laOps.enabled()` is false. The `onclick=` handlers keep calling the same names.
- **`ops/00-ops-core.js` = `window.laOps`**, the shared plumbing:
  - `get/post/patch/del/call` — JSON in/out; a refusal throws `LaOpsError` with the server's `{statusCode, message, code}`.
  - `bookingWrite` — booking writes send `If-Match: "<opsVersion>"`; a `409 stale_version` reloads that booking. Day-of writes (trip-ops, check-in, van groups/stops, doc check, reconfirm) do **not** use it.
  - `queue(fn)` — one write at a time, in order. Never call `queue()` from inside a queued fn (deadlock).
  - `runBatch(ops)` — several calls as a unit, best-effort undo on failure.
  - `fail(title, e)` — the server's message as a red toast.
- **Server first:** a write the server refuses must not stay on screen. Ask the server, then change local state; bulk writers snapshot → run → restore on refusal.
- **`409` with a `*_anyway` code** = legacy's "do it anyway" dialog: show it, resend with the flag. Pattern: `ops/10-ops-catalogue.js` (`close_anyway`).
- **Use the server's own computed views** (`/operations/van-jobs`, `/van-board`, `/v1/quote`, …) instead of rebuilding them in the browser.
- **Not wired yet** (still local-only or still calling `/api/*`): see the readiness doc. Check `js/ops/` before assuming either way.

## 2. The frontend files

`allotment_v2/allotment_v2.html` (markup) plus classic `<script src>` files in load order: `js/01..11-*.js` (~80k lines; `08-app.js` alone ~47k), `js/booking/` (~650 one-function files lifted out of `08-app.js`), `js/ops/`. **One global scope, ~2,500 inline `onclick=` handlers calling functions by name.** Read `allotment_v2/js/README.md` before touching script tags: `defer`, `async`, `type="module"` or reordering breaks every handler. `js/10-embed.js` must stay the first script in `<head>`. Cloudflare **Rocket Loader must stay off** (same breakage, looks like a permissions bug).

```
LOVE_Andaman_Workspace/
├── static-server.js           ← the Railway service: files + /health, no API
├── railway.json · package.json · .railwayignore
├── allotment_v2/
│   ├── allotment_v2.html
│   ├── js/01..11-*.js         ← legacy app code, global scope
│   ├── js/booking/            ← bookingV2* functions, one per file
│   ├── js/ops/                ← operation-backend adapters (§1)
│   ├── css/01-base.css · 02-skins.css (14 re-skin layers)
│   ├── docs/workflows/        ← per-domain legacy behaviour docs
│   └── assets/
├── b2c-map.js · b2c-changelog.js  ← legacy B2C import rules, kept as reference for porting
├── test/unit/                 ← `node --test test/unit/` (ops-* adapter tests)
├── test/ui/                   ← Playwright UI tests (`npm run test:ops`, …)
└── tools/                     ← js-split-linemap, build-assets, …
```

**Local dev:** `npm start` (`static-server.js`) or `allotment_v2/start_server.command`, then point it at an operation-backend. Never open via `file://`, never test in the Claude artifact preview.

**After editing:** `node --check` each touched file; bump the `?v=` cache-bust on any changed js/css (`static-server.js` caches them for a year as `immutable`).

**Language:** Thai + English UI is fine, but use **English/ASCII in `alert()`, `console.log()` and new hooks**.

---

## 3. Browser object shapes

The browser still holds data in these shapes (adapters map them to and from the server's). Server-side shapes: read operation-backend's `src/routes/openapi.ts` / route handlers.

### 3.1 Boat (`DEFAULT_BOATS` / `boats[]`)
Key fields: `id`, `name`, `type`; `pier` (home, operational), `homeportCity`/`homeport` (legal registration); `cap` (booking cap), `licensePax` (real registered seats), `totalcap`, `crew`, `engineCount`; specs `material/gt/nt/loa/beam/depth/bhp`; legal `reg/callsign/owner/ownerAddr/docs[]`; status `log[]` whose LAST entry is current: `{s:'available'|'fixing'|'unavailable', from, to(null=ongoing), loc?, note?, reason?}`.

**Location:** "อยู่ท่าไหน" → `pier`; "ตอนนี้อยู่ที่ไหนจริง" → `log[last].loc` else `pier`; "จดทะเบียนจังหวัดอะไร" → `homeportCity`. Say which field you used.

**Pier enum (exact):** `tublamu` (Similan/Surin), `panwa` (Phi Phi), `ranong` (Myanmar day trips, Grand Andaman Pier). ❌ Never `visitpanwa` / `"Tub Lamu"` / `"Visit Panwa"`. List current values before assigning any enum string.

**Engine/gearbox/propeller positions:** `Port · C.Port · Center · C.Std · Std` (Suzuki "Starboard" ≡ "Std"); normalize via `flPosLabel`/`flPosRank`. 1 engine = 1 gearbox = 1 propeller; a `spare` part is detached (`engineId`/`gearboxId` null).

### 3.2 Rate Type (`SB_RATE_TYPES`)
`{id, code, name, active, routes[], seatRates{route:{zone:{paxType:price}}}, routeValidity{route:{from,to}}, routeBundles{route:{longtail:{mode:'free'|'paid',adult,child}}}, charterRates{route:{boatType:{starterPrice,starterIncludes,extraPerPax}}}, addOns{longtail:{applies[],byRoute{…}}, privateTransfer{…}}}`. Zones: `PK`, `KL`, `NoTransfer` (server also accepts `RN`). Longtail is per-route (`_rtLongtailForRoute`). Add-on types are data-driven: `RT_ADDON_DEFS` = `RT_ADDON_BUILTIN` + `SB_ADDON_TYPES`.

### 3.3 Booking (`SB_BOOKINGS`)
Key fields: `id`, `opsId` (server id), `opsVersion`, `agentId`, `channel`, `leadPax`, `leadNationality`, `leadPhone`, `leadEmail`, `hotelName`, `pickupAreaId`, `status` (`confirmed`/`pending_approval`/`cancelled`/`cancelled_weather`/`rejected`), `bookingDate`, `voucherRef`, `trips[]`, `passengers[]`, `addOns[]`, `adjustments[]`, `priceBreakdown{…}`, `paymentSnapshot`, `history[]`, `ops{boatId,vanId,vanGroup,vanSeq,vanReturnId,vanSplits[],pfm{}}`.
- `trip`: `{routeId, date, bookingMode:'seat'|'charter', pax:{ad_fr,ad_th,chd_fr,chd_th,inf_fr,inf_th,foc}, charterBoatId?, lockDrawSel{}, seatSource{locked,general}}`.
- Cancelled statuses are excluded from every aggregate: `['cancelled','cancelled_weather','rejected']`.
- `bookingV2CommitBooking` rebuilds a fresh object on edit — its `if(editing)` block must carry over `ops`, `opsId`, `opsVersion`, `upgrades`, `feeItems`, `reschedule`, `partialCancels`, `cancellation`, `cancelCategory`, `history`, `weatherResolve`, `rebook`, `invoiceId`, `paymentStatus`.

### 3.4 Agent (`SB_AGENTS`)
`id`, `name`, `code`, `companyInfo{legalName,taxId,address}`, `contact{name,phone,email}`, `rateTypeId`, `market`, `sales` (→ `SB_SALES`), `payType` (`invoice`/`proforma`/`cash`), `vatMode` (`none`/`exclude`/`include`), `creditLimit`, `contractVersion`.

---

## 4. Working with the files

- Never read a big file whole: `grep -rn` over `allotment_v2/js/` → read a 30–50 line window → targeted edit → `node --check`.
- Line citations from before 2026-08-27 (`bookingV2InferZone:69054`, …) point into the pre-split HTML: `node tools/js-split-linemap.mjs 69054`, or grep the function name.
- **Visual system:** DM Sans / DM Mono for numbers; accent Ocean blue `#1683C7` (`softui-ocean-skin`). Each skin in `css/02-skins.css` sits behind a `/* ==== <id> ==== */` marker — delete the section to revert it. Icons are inline SVG, no Tabler webfont.
- **Comms:** concise, show snippets, state the diff after edits.

## 5. Gotchas

**JS / render**
- `esc` / `escapeHTML` is **not global** — declare a local `const esc=…` in any new render fn.
- Build `YYYY-MM-DD` with `bookingV2LocalYMD(dt)`, never `toISOString().slice(0,10)` (+07:00 shift).
- Replacing a mount's `innerHTML` while focus is inside it scrolls to top — update only the changed sub-region, or save/restore scroll and blur first.
- `backdrop-filter` makes a stacking context that traps typeahead dropdowns — keep it off form cards with dropdowns.
- Sticky offsets read `--topbar` / `--t2-vangroup-top` — never hardcode `52`.

**Legacy business rules still in the browser** (being ported to the server — check `todo/legacy-browser-rules.md` in operation-backend before re-implementing one client-side)
- Capacity: `boat.cap` = booking cap, `boat.licensePax` = real seats. Over cap → `pending_approval`; over licence → hard block. Boat-assign tolerance `cap+2` (`BA_CAP_TOL`).
- Seat locks reduce the sellable pool; a booking may never silently consume locked seats. Sub-group holds count at parent level only (`bookingV2LockPoolHold`). Month locks release per trip (`releaseDaysBefore`/`releaseTime`).
- Van group = one outbound van; return van is per booking/part. Never auto-pick a van (`ห้ามเดา`) — surface "รถปนกัน" conflicts instead.
- Charter boats are out of the seat pool (`baCharterBoatIds`, `getSeatsConsumed` skips `bookingMode==='charter'`).
- Self-arrive pickup (`bk.pickupSelf`) and self-return (`bookingV2RetInfo().selfRet`) drop a booking from van job orders without changing the rate.
- Engine hours = `baseHours + (latest − first Daily-Log reading)`, skipping readings ≤ 0. Per-asset maintenance cost = job cost ÷ same-type assets on the job, only on asset detail pages.
- `assets/hero/<routeId>.jpg` is shared (voucher + pickup card); `assets/voucher/<routeId>.jpg` overrides it on the voucher.

## 6. Module map

Booking v2 (`#view-booking` → `bookingV2Render`, tabs cal/bytrip/all/locks/approvals) · Agent Info · Rate Types · Contracts · Add-on Services · Accounting (invoices/payments/deposits/VAT/statements) · Demand/Market (`renderMarketData`) · Daily PFM · Pickup Map · Insurance · FOC Detail · Booking Flow.

Fleet: Boat Operation (`renderOp`), Transfer Fleet (`renderVehicles`), Van Job Orders / ใบงานรถ (`renderVanJobs`), Pickup Setup (`renderPickupSetup`), Maintenance / Incidents / Engines / Gearboxes / Propellers / Projects.

Per-domain legacy behaviour: `allotment_v2/docs/workflows/`. These describe how the legacy browser behaves, not how operation-backend works.

## 7. Vue (Booking v2 migration)

Booking v2 is moving to Vue 3 + TypeScript + Pinia one sub-area at a time (plan: the "Booking v2 → Vue Migration Plan" doc). Each Vue page runs **beside** its legacy page, both live, on the same server data; the legacy page is deleted once staff trust the Vue one. No feature flag.

- **Source:** `vue/src/` · `core/` (shared: `api.ts`, `changes.ts`) · `booking/<area>/` (components) · `booking/stores/` (one Pinia store per concern) · tests next to the code as `*.test.ts`.
- **Build:** `npm run build:vue` → one classic IIFE script `allotment_v2/js/vue/booking-vue.js` (global `laVue`), loaded after `js/ops/` and before `11-router.js`. Not committed (`.gitignore`); Railway's `build:deploy` builds it, then `tools/build-assets.mjs` stamps its `?v=`. No manual `?v=` for Vue. `npm run dev:vue` rebuilds on save.
- **Checks:** `npm run typecheck:vue` · `npm run test:vue` (Vitest) · `npm run test:vue0` (Playwright: mount, refresh, unmount) · `npm run test:vue2a` (Vue Calendar vs legacy Calendar on the same server answer, cell by cell) · `npm run test:vue2c` (Vue Matrix vs legacy Matrix, row by row) · `npm run test:vue2d` (Vue All bookings vs legacy, row by row, plus what it asks the server) · `npm run test:vue3a` (Vue booking detail vs legacy: the whole sheet, agent and guest copy, FOC / cancellation cards, the right column: Use this voucher, For staff only, Activity; Print / Save PNG) · `npm run test:vue4a` (Vue approvals tab vs legacy, card by card, plus Approve / Reject sending the server commands) · `npm run test:vue4b` (Vue Seat Locks vs legacy, read only: cards, day box over 4 days, whole-boat holds, filter bar and list row by row; every write button Vue does not make itself opens legacy ↗) · `npm run test:vue4c` (Vue Seat Locks writes vs legacy's: release a round, release overdue, confirm pending, + seats with the seats_short question, คืน, release a whole-boat hold · same question, same method/path/If-Match/body, reads again after a yes, a refusal changes nothing) · `npm run test:vue4d` (Vue Seat Locks forms vs legacy's: new / edit lock (day, bulk, seats_short with "All"), history from GET …/log, new / edit whole-boat hold from GET /v1/seat-locks/boat-options and swap boat (409 fixed_boat → change_boat_anyway), + sub-group, the sweep list and its fix, เหมาลำ → the Vue booking form saving through POST /v1/seat-locks/{id}/convert · same text, same method/path/If-Match/body; no button opens legacy) · `npm run test:vue5a` (booking detail commands: top-bar buttons vs legacy, Cancel / Restore / Reduce pax / Reschedule send the server's commands with If-Match, a refusal changes nothing, `*_anyway` resend) · `npm run test:vue5c` (Vue Cancellations tab vs legacy on the same server answer, card by card; the §cxWhy red bar, tab badge and dialog; the detail's "ยังไม่ระบุเหตุผล" card and boat-swap notice; setting a reason sends POST /cancel-reason with If-Match, a refusal changes nothing) · `npm run test:vue6a` (Vue New booking vs legacy's form on the same fake server: review panel text, the POST /v1/quote body and the POST /v1/bookings body for the same draft; a refusal keeps the form, a `*_anyway` 409 asks and resends, the yes opens the new booking's detail) · `npm run test:vue6b` (the rest of a seat booking vs legacy's form: pickup area / hotel / drop-off / typed-over pickup time, named guests, really-Thai row and the server's nat_mix line, FOC type + reason, discount / extra, dietary, cash on tour, a document; the review text, the POST /v1/attachments, /v1/quote and /v1/bookings bodies; the voucher duplicate line, the POST /v1/bookings/check question, "+ Add" nationality, No-Transfer's server area) · `npm run test:vue6c` (Edit in Vue vs legacy's edit on one fake server booking: the review text, the Review changes lines, the POST /v1/quote body and the PATCH Update sends (method / path / If-Match / only what changed); a refusal keeps the edits, a `*_anyway` 409 asks and resends, the yes returns to the Vue detail, `409 stale_version` offers the server's copy, an untouched Update sends nothing, Save Draft → PATCH + /unconfirm; a B2C / upgraded booking's Edit opens legacy)) · `npm run test:vue6d` (the form's trip-level features vs legacy's form on the same fake server: add-ons from the server's offers — longtail join with its heads and note, longtail charter × boats, private van (its seat priced No-Transfer) —, split pickups with their own drop-off, seat-lock banner / draw picker from POST /v1/quote/lock-draws; the Add-ons card, lock banner, split summary and review text, the POST /v1/quote, /v1/quote/lock-draws and /v1/bookings bodies and the lock question; Vue's draw → lockDraws; an edit of a booking with add-ons and split pickups opens in Vue and sends legacy's PATCH)) · `npm run test:vue6e` (charter trips, the manual price, house accounts and overnight bookings vs legacy's form on the same fake server: the charter boat picker (GET /operations/deployments + /v1/boats), cap line, FLEXIBLE price, the server's charter confirmation (displace_anyway) and no-charter-price box; a walk-in at a manual total sold by a salesperson; the review text, POST /v1/quote and /v1/bookings bodies; Edit of a charter and of an overnight booking opens in Vue and sends legacy's PATCH; document thumbnails, Capture screen, ลบ → DELETE /v1/attachments). · `npm run test:vue7a` (Vue By trip · date vs legacy's By trip (Classic) on one fake server, two days: the date header, Programmes, Boats running (all trips and one picked), mode cards, the Notice table, Seat Lock card, and per trip the band, zone bands, van-group headers, every booking row (voucher, agent, customer, pax, time, pickup, room, zone, send back, add-on, special request, pay, total, boat), the waiting and cancelled rows; every write button not yet Vue's opens legacy By trip on that day; a row opens the Vue detail; the Calendar's double-click opens the Vue tab and `laBookingDay()` reports its day) · `npm run test:vue7b` (By trip's boat writes vs legacy's on the same fake server: the row's boat picker (its text; assign / change / × → PATCH /operations/trip-ops/{trip_id} {boat_id}, no If-Match; a split booking's question; 409 guaranteed_boat → reason → promise_reason; 409 boat_full → raise_capacity), Boat mode row by row, its auto (POST /operations/deployments/{date}/auto-assign {route_id}, no_boats alert), ✕ ถอดทั้งลำ, รวมกลับ, the ticks and the bulk bar · same questions, same method/path/body, Vue reads the day again after a yes, a refusal changes nothing; Upgrade ⤴ and the split editor ⇆ open Vue's own dialogs, see test:vue7g) · `npm run test:vue7c` (By trip's Van mode vs legacy's on the same fake server: the rows, group bars (van / time / return selects), ✓ กลุ่ม column and VANS card row by row on two days; ticked rows → POST /operations/van-groups or …/{id}/members, the group's van / pickup time (typed key by key) / return van → PATCH /operations/van-groups/{id}, ✕ → DELETE, ↻ and Save → PUT …/{id}/order, the drag → PUT /operations/van-groups/order (stale_version reads again), ล้าง → POST …/clear, a row's time / a part's own time / return van / กลับคันเดิม → PATCH /operations/trip-ops/{trip_id}, รวม → POST …/van-unsplit · same questions, same method/path/body, Vue reads the day and its van groups again after a yes, a refusal changes nothing; ✂ split, + จุดแวะ, the driver (test:vue7f) and ⤴ whole-van upgrade (test:vue7g) are Vue's) · `npm run test:vue7d` (By trip's money cells, Re-confirm mode and Restore vs legacy's on the same fake server: each row's Add-on / Pay / Total cells (the invoice state, a shared invoice, the staff FREE chip, the Daily PFM steps from GET /v1/pfm?date=, Love Kingdom's paid chip, COT, the cash reschedule, the upgrade chip, paid / balance, on-tour sales from GET /v1/tour-sales?date=, upgrade sales, fees); Re-confirm mode's cards, column and strip; List / โทร / × / all sending PUT / DELETE /v1/bookings/{id}/reconfirm as ops/39 does; Restore sending POST /restore with If-Match; a refusal changes nothing; what stays legacy's opens legacy ↗) · `npm run test:vue7e` (By trip's day actions and + Lock seats vs legacy's on the same fake server: the check-in badges (✓ ขึ้นเรือ / ✓ ขึ้นรถ / ⚠ NS), red rows and travelling heads from trips[].aboard, the Notice's check-in bar (its buttons open the check-in pages) and turn-back line, the turn-back badge and dialog (PUT / DELETE /operations/trip-ops/{trip_id}/turn-back, the refund alert, the withdraw question), a closed trip's Manage column from GET /v1/weather-closures/{closure_id} with Notify agent (POST …/notify), + Lock seats opening the Seat Locks form on the programme and day (POST /v1/seat-locks), the Agency / Zone header sort row by row, the Pay chip's window (its text; ออกใบแจ้งหนี้ → POST /v1/invoices, บันทึกรับเงิน → POST /v1/invoices/{id}/payments with 409 overpayment → overpay_anyway) · same questions, same method/path/body, Vue reads the day again after a yes, a refusal changes nothing; Choose result…, a partner's undo, the pay window's slips and document, + extra, ⤴ and Compact still open legacy ↗) · `npm run test:vue7f` (By trip's van editors vs legacy's on the same fake server: the van stops under their groups (GET /operations/van-stops) with + จุดแวะ (N) on the group bar and the plain table's group row, the driver / phone / plate boxes and 📌 pins of the day (GET /operations/van-days), row by row in Van mode and the plain table; the stop form (its text; new → POST /operations/van-stops, แก้ → PATCH /operations/van-stops/{id}, ลบจุดแวะ → DELETE after legacy's question, 409 van_over_capacity → "Add anyway?" → seats_anyway, the form's own alerts), the driver boxes typed key by key → one PUT /operations/van-days/{date}/{van} with the typed field, ✂ / ✂+ (the split dialog's text; POST /operations/trip-ops/{trip_id}/van-split {ad,chd,inf,foc}) · same questions, same method/path/body, Vue reads the day again after a yes, a refusal changes nothing (the dialog stays open); ⤴ whole-van upgrade is test:vue7g's) · `npm run test:vue7g` (By trip's last editors vs legacy's on the same fake server: the group bars' ⤴ / ↩ ยกเลิก Upgrade (from operations.upgrade.van), the Zone cells that open the picker and Boat mode's ⤴ / ⇆ titles row by row; ⤴ Upgrade ทั้งคัน (its form with the server's upgrade targets and the seats now / after, the confirm view; POST /operations/van-groups/{id}/upgrade {to_route_id, reason, charge, pickup_time…}, the form's alerts) and its ↩ undo (legacy's sheet; POST …/upgrade/undo; 409 not_enough_seats → the blocked sheet); a row's pickup zone (the picker by zone with its search, the server's plan from GET /v1/bookings/{id}/pickup-area-plan with its two boxes; PATCH /v1/bookings/{id} {pickup_area_id, refresh_pickup_times, follow_zone} with If-Match); ⇆ the boat split, new and แก้การแยก (its text, + เพิ่มอีกลำ, ×, the duplicate-boat alert; PATCH /operations/trip-ops/{trip_id} {boat_id} | {boat_splits}; ⚡ เกลี่ยอัตโนมัติ from POST …/boat-split/fill); ⤴ a row's route Upgrade from the picker and Boat mode (the dialog step by step: trips by pier, the other piers folded, who asked, the promised boat, the reason chips, the ticket and charge; POST /v1/bookings/{id}/upgrade with If-Match, fill and promise) and its undo (legacy's sheet; POST …/upgrade/undo {trip_id} with If-Match; 409 route_closed → the blocked sheet) · same text, same questions, same method/path/If-Match/body, Vue reads the day again after a yes, a refusal changes nothing (the dialog stays open with what was typed); the add-on cell's ⤴ upgrade sale and + extra still open legacy ↗)
- **Pages:** a Vue page is its own sidebar item + `.view` (`#view-booking-vue` → `#bkvue-host`), registered in `PAGES` in `vue/src/main.ts`. `nav()` calls `laVue.route(view)` on every switch: mount on enter, unmount on leave. Never draw into a legacy host or call a legacy render function.
- **Server:** only through `core/api.ts` (wraps `window.laOps`: token, 401, shared GET cache, `If-Match`, `queue`, `fail`). Never `fetch()`. No business rule in Vue: if a screen needs one, add or use a server view.
- **Refresh:** `onDataChange()` in `core/changes.ts` wraps `laOps.onWrite`, which fires on this window's saves and on everyone else's via `/v1/changes`. Debounce and read again; use `touchesMonth`/`days` to skip unrelated saves. There is no separate event bus.
- **Legacy globals:** only what `vue/src/env.d.ts` declares. Never read `SB_BOOKINGS` or `_bkV2`.
- **Look:** no `<style>` in components; reuse the legacy classes from `css/01-base.css` and the skins so both tabs look the same.
