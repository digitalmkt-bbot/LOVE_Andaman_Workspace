# Transfer-only booking workflow

Feature branch: `feat/transfer-only-bookings` in frontend and operation-backend.
Backend worktree: `D:/opencode-worktrees/transfer-backend`.

## Staff workflow

1. Booking -> New booking -> **Normal booking / Transfer only**. Normal remains the default.
2. Pick agent, enter lead/contact and select a real land programme from the Transfer family.
3. Enter date, time, pickup, destination, passengers, requested vehicle, luggage, child seats and flight/meeting instructions.
4. Add a return/another journey: locations reverse as a shortcut; pickup time is deliberately blank, and no assignment/ID is copied.
5. Enter the agreed THB total for all journeys; optionally enter driver collection instructions. Save draft or confirm.
6. Use the ordinary detail screen: edit, reschedule, cancellation, restoration, attachments, history, agent/guest voucher, PNG/PDF/print.
   The transfer voucher has journey locations, not a boat/park manifest. Guest copy hides the billing total.
7. Main By trip date shows transfer programmes as another group **inside the existing table workspace**,
   using the same programme/zone/van bands and column widths (not a separate transfer table below it).
   Search, programme family, route, pier and sales filters also apply to these groups.
   In Van Assign, select a server-approved vehicle for each independent journey.
   Private journeys get their own run; shared journeys can join a compatible run. Schedule vehicles/drivers in Transfer Fleet first.
8. Van Jobs prints each journey's destination (not a return-to-pier instruction). Normal accounting uses the same booking ID.

The switch preserves separate service drafts and common agent/lead details; classification is locked on existing bookings.

### Fixed airport endpoints

`GET /operations/transfer-programmes` supplies server-owned display presets. The known B2C Phuket-airport
products (`TR-001`, `TR-002`, including variant external IDs) offer a Direction selector:
Airport → Hotel/address fixes pickup to `Airport (HKT)`; the reverse fixes drop-off.
The fixed field is read-only, while the hotel side remains editable and survives direction changes.
Adding a return reverses both endpoints and therefore the fixed side. Unknown programmes, pier programmes
and free routes remain editable; the client never guesses an airport from the programme's name.
Existing noncanonical endpoint text is not silently overwritten: staff choose Direction to apply a preset.
Ship the backend preset endpoint before this frontend update. No schema migration is needed.
Writes go through `laOps.bookings.save` and the server decides validation, totals, status and van availability. A refusal keeps the
typed draft without inserting a local booking. Stale edits require an explicit reload; never overwrite another desk's save.

## Code

- `allotment_v2/js/booking/bookingV2Transfer.js`: switch, draft/form, server-first save, voucher and independent date rows/dispatch.
- `allotment_v2/js/ops/40-ops-bookings.js`: explicit classification and per-trip journey mappings.
- Existing booking detail/voucher, All bookings and Van Jobs keep their normal actions/export infrastructure.
- Backend contract: `operation-backend/todo/transfer-only-bookings-model.md`.

The model reuses `trips[]` with stable server trip IDs, not a second `journeys[]` array. Existing land transfer routes already support
pricing, capacity, invoice and van-job infrastructure. No route is auto-created and no vehicle is guessed.

## Tests

```powershell
node --test test/unit/transfer-booking.test.mjs
$env:OPS_BACKEND_DIR='D:/opencode-worktrees/transfer-backend'
node test/ui/t_transfer_booking.mjs
npm.cmd run build:try
```

The UI test starts an isolated in-memory backend and intercepts production URLs to localhost; it never writes production.
Full frontend unit run: six existing split-row extraction tests also fail on unchanged baseline `b91516d1`.
The old `t_ops.mjs` also has baseline boat-order/language assertions and a Vue Dashboard timeout; normal booking CRUD/actions passed.

## Release

Backend migration `760_transfer_only_bookings.sql` and matching backend code must ship before the frontend.
Local TypeScript builds and memory-store/API/browser tests were run.
Release rehearsal (2026-12-09): all 219 migrations applied on a fresh temporary PostgreSQL 19 instance on localhost:55439.
All 34 PostgreSQL-backed transfer, booking-item/completeness and van-job tests passed. The built frontend workflow passed again
after merging the latest main-branch fixes. The user subsequently authorised backend-first production deployment.
