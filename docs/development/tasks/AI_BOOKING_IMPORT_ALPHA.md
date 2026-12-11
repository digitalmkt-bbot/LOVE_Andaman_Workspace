# AI booking import Alpha

## Flow

Import booking -> AI mode (Alpha) -> optionally select agent -> authorize document processing -> upload ->
read -> editable booking sections -> review warnings and select rows -> create selected bookings.
The existing New booking form remains available for each unfinished row.

Classic Excel import is unchanged. No extraction automatically creates a booking.

## Files

- `allotment_v2/js/08-app.js`: Classic / AI chooser.
- `allotment_v2/js/ops/42-ops-booking-import.js`: upload, extraction request, review, source link and draft mapping.
- `allotment_v2/js/ops/42-ops-booking-import-batch.js`: independent editable facts, selection, normal API saves and interrupted-save reconciliation.
- Backend `src/domain/booking-import.ts`: prompt, schema, validation, PDF budget, route matching and OpenRouter call.
- Backend `src/routes/booking-import.ts`: staff permissions, agent scope, throttles and existing-booking duplicate lookup.
- Backend `README.md`, section "AI booking import (Alpha)": full endpoint/configuration contract.

## Enable after deploying both sides

On operation-backend only:

```text
AI_BOOKING_IMPORT_ENABLED=true
OPENROUTER_API_KEY=<configure privately>
OPENROUTER_BOOKING_IMPORT_MODEL=anthropic/claude-sonnet-5.5
AI_BOOKING_IMPORT_USERS=<optional comma-separated staff usernames>
```

Changing production variables restarts the backend: get deployment approval first.
Never put the API key in frontend code, a browser input, a commit, or chat.
Review provider retention/data-processing terms and set an OpenRouter budget before enabling.

## Alpha behavior and limits

- PDF/JPG/PNG/WebP: original vision input, not flattened OCR-only text. Native PDF parsing is explicit.
- XLSX/XLS/CSV: existing Excel reader preserves sheet names, cell coordinates/display values and merged ranges.
- 5 MB/file; 10 PDF pages; 12 spreadsheet sheets / 12,000 populated cells / 180,000 serialized characters;
  at most 30 booking drafts per extraction.
- Optional agent selection supplies context; learned per-agent layout/language profiles are not implemented.
  If skipped, extraction shows the printed issuer but never automatically assigns an agent. The booking
  form's agent stays blank for staff to choose before saving.
- Unknown date/program stays blank. Pickup area selection is manual. Unknown Thai/foreign count splits are provisionally
   placed in foreign count fields with an explicit warning; nationality is never guessed from names/language.
- Original spelling/leading zeros are preserved. Names that cannot be assigned safely remain in booking notes.
- No voucher uploads/extraction drafts persist server-side. The browser retains them only in memory until
  the session is cleared/replaced or the page reloads. Original source opens separately for comparison.
- Prices, availability and actual writes continue through normal booking validation.
- Staff may edit agent, voucher, lead/contact, hotel/pickup, guide languages, each trip/count grid and passenger
  names in separate sections. No rows start selected. Selected rows are explicitly confirmed and saved
  sequentially using `POST /v1/bookings/check` and `POST /v1/bookings`, through the shared write queue.
  No new batch-specific pricing/validation engine or database schema is introduced.
  B2C website orders must use the normal form: this editor does not have their website-owned order/price fields,
  so its payload builder refuses B2C rows instead of sending an omitted price to the API.
- Partial success is deliberate: one invalid row does not block later rows. Created rows are read-only,
  deselected and never re-submitted; failed validation rows remain editable. Duplicate warnings require a
  separate per-row acknowledgement; normal `*_anyway` refusals are not bypassed.
- Each row has a random stable `external_id` for this import session. Before retry/create, the client reads
  `GET /v1/bookings/{external_id}`. The backend's existing durable unique external ID prevents duplicate writes,
  including a lost response after commit. An uncertain write locks its fields until reconciled. Reloading or
  replacing the import discards these in-memory keys, so normal duplicate checks still matter on re-import.
- Normal form edits are separate from the list, not a second automatically synchronized editor. Batch creation
  is blocked while a normal booking form or Classic import is open, to avoid accidentally creating both.
- Review warnings are Thai (including model instructions). Action buttons use rounded `#000F4C` outlines.
  Extraction shows a spinner and disables controls while waiting; failures show "กรุณาลองใหม่อีกครั้ง"
  with technical details collapsed below. No automatic retry or booking save is added.
- Throttle is instance-local (2 concurrent requests / 10 attempts per user per hour); no automatic retries.

## Structured import facts (2026-12-11)

- Extract explicit COT amount/currency/reason/source text, distinct luggage counts, special requests and boat
  restrictions. Trips retain source date text/uncertainty and explicit pickup windows.
- Date-prefill follow-up: readable numeric `DD/MM/YY` travel dates receive a server-validated `date_suggestion`
  under an explicit DMY/20YY review assumption (`12/11/26` suggests `2026-11-12`). Seed the editable travel-date
  field from confirmed `date`, then this suggestion. Keep source text and uncertainty warnings visible.
  Edits carry to both batch save and the normal form; rows remain unselected and no booking is created automatically.
  Canonical uncertain `date` stays null. Missing/invalid/unreadable dates remain blank, never today or another trip.
- The backend suggests catalogue programmes, scoped agents and existing hotel names. Suggestions require a click;
  only the existing unique exact programme-name/ID match is prefilled. No pickup area or boat is guessed.
- Explicit approved aliases live in the admin-only `booking_import_aliases` config key (see backend README).
  They are not learned from AI output or saved bookings. No production aliases are seeded by this change.
- Review displays editable COT, luggage, requests, restrictions and per-trip pickup. Positive COT requires
  confirmation plus an explicit accounting handling choice, reset when amount/currency is edited.
- Both batch payloads and normal New Booking carry the reviewed facts. Large luggage and COT use existing
  booking fields. Small bags/backpacks and boat restrictions are preserved in notes, without assigning boats.
- Original source text is retained; no collected payment is inferred from PAID, and no fees are calculated.
- Checks use mocked extraction and a real local in-memory booking API. No paid AI requests or live booking writes.
- Import review uses a wide two-column dialog: form on the left, sticky original image/PDF/spreadsheet preview
  on the right. Below 900 px the preview stacks after the form. Preview and drafts always share the same
  successfully extracted source; a failed replacement never swaps a new document beside old results.

## Checks

```text
node --test test/unit/booking-import-mode.test.mjs
node --test test/unit/booking-import-batch.test.mjs
node test/ui/t_booking_ai_import.mjs
node test/ui/t_booking_ai_batch.mjs
node test/ui/t_booking_ai_batch_ops.mjs
```

The browser test uses real draft helpers but a mocked extraction endpoint and a stubbed Excel-reader result:
it tests preservation/mapping, not the Excel library or live model accuracy. No paid AI requests are made.
Backend tests likewise use a mocked provider. The batch browser test covers partial success and lost-response
reconciliation; the batch API test starts a real in-memory local backend and proves pricing, independent refusal,
corrected retry and external-ID uniqueness with production payloads, without touching production data.
Evaluate representative multilingual, multi-column real
vouchers before staff rollout, measuring field accuracy, latency and billed cost.
