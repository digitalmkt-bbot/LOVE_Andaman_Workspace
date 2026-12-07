# AI booking import Alpha

## Flow

Import booking -> AI mode (Alpha) -> optionally select agent -> authorize document processing -> upload ->
read -> review warnings/drafts -> existing New booking form -> staff saves normally.

Classic Excel import is unchanged. No extraction automatically creates a booking.

## Files

- `allotment_v2/js/08-app.js`: Classic / AI chooser.
- `allotment_v2/js/ops/42-ops-booking-import.js`: upload, extraction request, review, source link and draft mapping.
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
- Unknown date/program stays blank. Pickup is manual. Unknown Thai/foreign count splits are provisionally
  placed in foreign count fields with an explicit warning; nationality is never guessed from names/language.
- Original spelling/leading zeros are preserved. Names that cannot be assigned safely remain in booking notes.
- No voucher uploads/extraction drafts persist server-side. The browser retains them only in memory until
  the session is cleared/replaced or the page reloads. Original source opens separately for comparison.
- Prices, availability and actual writes continue through normal booking validation.
- Staff explicitly open each draft from the list; this does not automatically advance on save.
- Throttle is instance-local (2 concurrent requests / 10 attempts per user per hour); no automatic retries.

## Checks

```text
node --test test/unit/booking-import-mode.test.mjs
node test/ui/t_booking_ai_import.mjs
```

The browser test uses real draft helpers but a mocked extraction endpoint and a stubbed Excel-reader result:
it tests preservation/mapping, not the Excel library or live model accuracy. No paid AI requests are made.
Backend tests likewise use a mocked provider. Evaluate representative multilingual, multi-column real
vouchers before staff rollout, measuring field accuracy, latency and billed cost.
