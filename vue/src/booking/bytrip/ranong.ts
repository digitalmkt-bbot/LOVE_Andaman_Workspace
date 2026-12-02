/* §vue7o · By trip · the Ranong immigration (ตม.) grid (legacy 08-app.js §tmPax … §tmQr: tmGridHtml, tmChip, tmMissHtml, tmQrHtml).
   BROWSER RULES PENDING SERVER: the 13-digit ID checksum (tmIdOk), the date-of-birth reading (tmDobNorm / tmDobOk), the default
   names and nationality taken from the booking (tmThDef / tmEnDef / tmNatDef), the padded travellers (tmPaxList), the sibling
   bookings of a multi-day order (tmSibs), "complete" per traveller (tmPaxOk, §tmAll6) and the QR-issued reading (tmQrOn: the qr
   field, else "ออกแล้ว" in the remark). operation-backend keeps the fields (GET /v1/tm-pax?date=, PUT /v1/bookings/{id}/tm-pax/{key})
   and cleans a saved value the same way (src/domain/tm-pax.ts), but has no view that answers the grid's figures: they are copied here
   from legacy, word for word, until it does. Pure: no Vue, no server. */

/** legacy TM_FIELDS: the grid's columns (field, head, width) */
export const TM_FIELDS = [['thName', 'ชื่อ-สกุล ไทย', 190], ['enName', 'ชื่อ-สกุล อังกฤษ', 190], ['nat', 'สัญชาติ', 120], ['idNo', 'เลขบัตรประชาชน', 150],
  ['idLaser', 'เลขหลังบัตร', 130], ['dob', 'วันเกิด', 100], ['remark', 'Remark', 0]] as const;
export type TmField = typeof TM_FIELDS[number][0] | 'qr';
/** the server's names of the fields (ops/36 TM); nationality is the insurer's field (PUT /v1/bookings/{id}/insurance) */
export const TM_SRV: Record<Exclude<TmField, 'nat'>, keyof TmRow> = { thName: 'th_name', enName: 'en_name', idNo: 'id_no', idLaser: 'id_laser', dob: 'dob', remark: 'remark', qr: 'qr' };
/** legacy tmGridHtml's column widths (with the QR column before the remark) */
export const TM_COLS = '22px 190px 190px 120px 150px 130px 128px 92px minmax(120px,1fr)';

/** one traveller's row as GET /v1/tm-pax answers it */
export interface TmRow {
  booking_id: string; pax_key: string;
  th_name?: string | null; en_name?: string | null; id_no?: string | null; id_laser?: string | null; dob?: string | null; remark?: string | null; qr?: string | null;
  /** a padded traveller's insurer nationality (parity M3) */
  nationality?: string | null;
}
/** what the grid reads of a booking (the server's booking) */
export interface TmBooking {
  id: string; status?: string; voucher_ref?: string | null; lead_pax?: string | null; lead_nationality?: string | null; lead_insurance_nationality?: string | null;
  passengers?: { name?: string | null; nationality?: string | null; insurance_nationality?: string | null }[];
  trips?: { route_id: string; service_date: string; pax?: Record<string, number> | null }[];
}
/** legacy insBkPax + tmPaxList: one traveller */
export interface TmPax { key: string; name: string; natCode: string; lead?: boolean; pad?: boolean }
export interface Nat { code: string; name: string; custom?: boolean }
/** what the readings need: the server's rows by booking and key, the bookings (the day's and their siblings') and the Ranong test */
export interface TmCtx {
  rows: Record<string, Record<string, TmRow>>;
  bk: (id: string) => TmBooking | null;
  sibs: (id: string) => string[];
  ranong: (routeId: string) => boolean;
}

const RELEASED = ['cancelled', 'rejected', 'cancelled_weather'];
const PAX_K = ['ad', 'chd', 'inf', 'foc'];
/** legacy bookingV2PaxAllTot */
export function paxAllTot(p: Record<string, number> | null | undefined): number {
  let n = 0; PAX_K.forEach((k) => { n += (+(p?.[k] || 0)) + (+(p?.[k + '_fr'] || 0)) + (+(p?.[k + '_th'] || 0)); }); return n;
}

/* ── the ID card ── */
export const idDigits = (v: unknown): string => String(v || '').replace(/[^0-9]/g, '').slice(0, 13);
export function idOk(v: unknown): boolean {
  const d = idDigits(v); if (d.length !== 13) return false;
  let sum = 0; for (let i = 0; i < 12; i++) sum += (+d[i]) * (13 - i);
  return ((11 - (sum % 11)) % 10) === (+d[12]);
}
export function idFmt(v: unknown): string { const d = idDigits(v); return d.length === 13 ? (d[0] + '-' + d.slice(1, 5) + '-' + d.slice(5, 10) + '-' + d.slice(10, 12) + '-' + d[12]) : d; }
export function idSpaced(v: unknown): string { const d = idDigits(v); return d.length === 13 ? (d[0] + ' ' + d.slice(1, 5) + ' ' + d.slice(5, 10) + ' ' + d.slice(10, 12) + ' ' + d[12]) : d; }

/* ── the date of birth: DD/MM/YYYY (Christian era) from 12/05/1990 · 12-5-1990 · 12051990 · 1990-05-12 · a Buddhist year ── */
export function dobNorm(v: unknown): string {
  const s = String(v || '').trim(); if (!s) return '';
  let d: number, m: number, y: number, x: RegExpExecArray | null;
  if ((x = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s))) { y = +x[1]; m = +x[2]; d = +x[3]; }
  else if ((x = /^(\d{1,2})[/\-. ](\d{1,2})[/\-. ](\d{4})$/.exec(s))) { d = +x[1]; m = +x[2]; y = +x[3]; }
  else if ((x = /^(\d{2})(\d{2})(\d{4})$/.exec(s))) { d = +x[1]; m = +x[2]; y = +x[3]; }
  else return s;
  if (y >= 2400 && y <= 2700) y -= 543;
  if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1900 && y <= 2100)) return s;
  const dt = new Date(y, m - 1, d); if (dt.getDate() !== d || dt.getMonth() !== m - 1) return s;
  const p2 = (n: number): string => (n < 10 ? '0' : '') + n;
  return p2(d) + '/' + p2(m) + '/' + y;
}
export function dobIso(v: unknown): string { const x = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dobNorm(v)); return x ? (x[3] + '-' + x[2] + '-' + x[1]) : ''; }
export function dobOk(v: unknown): boolean {
  const x = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(dobNorm(v)); if (!x) return false;
  const dt = new Date(+x[3], +x[2] - 1, +x[1]); return dt.getDate() === +x[1] && dt.getMonth() === +x[2] - 1 && +x[3] >= 1900;
}

/* ── nationality ── */
/** legacy bookingV2AllNats: the built-in list (no OTHER), then the added ones, then OTHER · from the server's GET /v1/nationalities */
export function allNats(list: Nat[]): Nat[] {
  const L = list.filter((x) => x && x.code && x.code !== 'OTHER');
  return L.filter((x) => !x.custom).concat(L.filter((x) => !!x.custom), [{ code: 'OTHER', name: 'Other' }]);
}
/** legacy tmNatNorm: a code, a name or the start of a name → the code ('' when none) */
export function natNorm(v: unknown, list: Nat[]): string {
  const s = String(v || '').trim(); if (!s) return '';
  const L = allNats(list), u = s.toUpperCase().split('·')[0].trim();
  const hit = L.find((x) => x.code === u) || L.find((x) => String(x.name || '').toUpperCase() === u) || L.find((x) => String(x.name || '').toUpperCase().indexOf(u) === 0);
  return hit ? hit.code : (/^[A-Z]{2,3}$/.test(u) ? u : '');
}
/** legacy bookingV2NatDDLabel */
export function natLabel(code: string, list: Nat[]): string { const n = allNats(list).find((x) => x.code === code); return n ? n.name + ' · ' + n.code : ''; }

/* ── names ── */
export const isThai = (v: unknown): boolean => /[฀-๿]/.test(String(v || ''));
const nm = (v: unknown): string => String(v || '').replace(/[​‌‍﻿]/g, '').replace(/\s+/g, ' ').trim();

/** legacy tmSet: the value as it is saved (the server cleans it the same way) */
export function clean(f: TmField, val: unknown, nats: Nat[]): string {
  let v = String(val ?? '').trim();
  if (f === 'idNo') v = idDigits(v);
  if (f === 'idLaser') v = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (f === 'dob') v = dobNorm(v);
  if (f === 'nat') v = natNorm(v, nats);
  return v;
}

/* ── the travellers ── */
/** legacy tmPaxList (insBkPax + §tmPax3): the lead, the named passengers, then a row per head the Ranong trip carries past them */
export function paxList(b: TmBooking, ctx: Pick<TmCtx, 'ranong'>): TmPax[] {
  const L: TmPax[] = [{ key: 'lead', name: String(b.lead_pax || ''), natCode: String(b.lead_nationality || ''), lead: true }];
  (b.passengers || []).forEach((p, i) => { L.push({ key: String(i), name: String((p && p.name) || ''), natCode: String((p && p.nationality) || '') }); });
  let N = 0;
  (b.trips || []).forEach((t) => { if (t && ctx.ranong(t.route_id)) N = Math.max(N, paxAllTot(t.pax)); });
  L.forEach((p, i) => { if (i > 0 && i < N && !(p.name || '').trim()) p.pad = true; });
  while (L.length < N) L.push({ key: String(L.length - 1), name: '', natCode: '', pad: true });
  return L;
}
/** the travellers the grid lists and counts (legacy: a name, the lead or a padded row) */
export const counted = (p: TmPax): boolean => !!(p.lead || p.pad || (p.name || '').trim());

/** legacy tmSibs (§tmSib): the other bookings of the same multi-day order (same voucher, a Ranong trip, another day, the same heads), by day */
export function sibsOf(id: string, all: TmBooking[], ranong: (rid: string) => boolean): string[] {
  const me0 = all.find((x) => x.id === id); const ref = me0 ? String(me0.voucher_ref || '').trim() : '';
  if (!ref) return [];
  const L: { id: string; d: string; n: number }[] = [];
  all.forEach((x) => {
    if (String(x.voucher_ref || '').trim() !== ref || RELEASED.includes(String(x.status || ''))) return;
    const t = (x.trips || []).filter((tt) => tt && ranong(tt.route_id))[0]; if (!t) return;
    if (!L.some((y) => y.id === x.id)) L.push({ id: x.id, d: t.service_date || '', n: paxAllTot(t.pax) });
  });
  const me = L.find((x) => x.id === id); if (!me) return [];
  return L.filter((x) => x.id !== id && x.d !== me.d && x.n === me.n).sort((a, z) => (a.d < z.d ? -1 : 1)).map((x) => x.id);
}

/** legacy insEff for the ตม. fields (ops/36): the server's row, else nothing · nationality: the insurer's field (ops/36 insForm) */
function eff(ctx: TmCtx, id: string, key: string, f: TmField): string {
  if (f === 'nat') {
    const b = ctx.bk(id); if (!b) return '';
    if (key === 'lead') return String(b.lead_insurance_nationality || '');
    const p = (b.passengers || [])[parseInt(key, 10)];
    if (p) return String(p.insurance_nationality || '');
    return String(ctx.rows[id]?.[key]?.nationality || '');
  }
  const v = ctx.rows[id]?.[key]?.[TM_SRV[f]];
  return v != null && v !== '' ? String(v) : '';
}
/** legacy tmGet: this booking's value, else a sibling's */
export function get(ctx: TmCtx, id: string, key: string, f: TmField): string {
  const v = eff(ctx, id, key, f).trim(); if (v) return v;
  for (const s of ctx.sibs(id)) { const w = eff(ctx, s, key, f).trim(); if (w) return w; }
  return '';
}
export const thDef = (ctx: TmCtx, id: string, p: TmPax): string => get(ctx, id, p.key, 'thName') || (isThai(p.name) ? nm(p.name) : '');
export const enDef = (ctx: TmCtx, id: string, p: TmPax): string => get(ctx, id, p.key, 'enName') || (isThai(p.name) ? '' : nm(p.name));
export function natDef(ctx: TmCtx, b: TmBooking, p: TmPax): string {
  const v = get(ctx, b.id, p.key, 'nat'); if (v) return v;
  const c = String(p.natCode || b.lead_nationality || 'TH').toUpperCase(); return c.length > 3 ? 'TH' : c;
}
/** legacy tmPaxOk (§tmAll6): Thai and English name, a valid ID, the laser code and a valid date of birth */
export const paxOk = (ctx: TmCtx, id: string, p: TmPax): boolean =>
  !!(thDef(ctx, id, p) && enDef(ctx, id, p) && idOk(get(ctx, id, p.key, 'idNo')) && get(ctx, id, p.key, 'idLaser') && dobOk(get(ctx, id, p.key, 'dob')));

export interface TmStatus { n: number; ok: number; miss: number }
/** legacy tmBkStatus */
export function bkStatus(ctx: TmCtx, b: TmBooking): TmStatus {
  let n = 0, ok = 0; paxList(b, ctx).forEach((p) => { if (!counted(p)) return; n++; if (paxOk(ctx, b.id, p)) ok++; });
  return { n, ok, miss: n - ok };
}
/** legacy tmBtnState (§tmBtn2) */
export function btnState(st: TmStatus): '' | 'ok' | 'zero' | 'miss' { return !st.n ? '' : (st.miss === 0 ? 'ok' : (st.ok === 0 ? 'zero' : 'miss')); }
/** legacy tmChip(b, true): the button's inside · null when nobody is counted (the button then says "ตม. · N คน") */
export function chipBare(st: TmStatus): { icon: string; text: string; count: string } | null {
  if (!st.n) return null; const ok = st.miss === 0;
  return { icon: ok ? '✓' : '🪪', text: 'ตม.' + (ok ? ' ครบ' : ''), count: ok ? String(st.n) : (st.ok + '/' + st.n) };
}
/** the button's title (legacy's two texts) */
export const btnTitle = (st: TmStatus): string => (!st.miss ? 'ข้อมูล ตม. ครบทุกคน · กดเพื่อดู/แก้' : ('ข้อมูล ตม. ยังไม่ครบ ' + st.miss + ' คน · กดเพื่อกรอก'));
/** legacy tmBkMiss / tmMissText */
export function missText(ctx: TmCtx, b: TmBooking): string {
  const o = { en: 0, id: 0, dob: 0 };
  paxList(b, ctx).forEach((p) => { if (!counted(p)) return; if (!enDef(ctx, b.id, p)) o.en++; if (!idOk(get(ctx, b.id, p.key, 'idNo'))) o.id++; if (!dobOk(get(ctx, b.id, p.key, 'dob'))) o.dob++; });
  const a: string[] = []; if (o.en) a.push('ชื่ออังกฤษ ' + o.en); if (o.id) a.push('เลขบัตร ' + o.id); if (o.dob) a.push('วันเกิด ' + o.dob); return a.join(' · ');
}
/** legacy tmMissHtml (§btFull3): the six marks in the grid's column order, each { cls, title } */
export function missMarks(ctx: TmCtx, b: TmBooking): { cls: string; title: string }[] {
  let n = 0; const c = [0, 0, 0, 0, 0, 0];
  paxList(b, ctx).forEach((p) => {
    if (!counted(p)) return; n++;
    if (thDef(ctx, b.id, p)) c[0]++; if (enDef(ctx, b.id, p)) c[1]++; if (natDef(ctx, b, p)) c[2]++;
    if (idOk(get(ctx, b.id, p.key, 'idNo'))) c[3]++; if (get(ctx, b.id, p.key, 'idLaser')) c[4]++; if (dobOk(get(ctx, b.id, p.key, 'dob'))) c[5]++;
  });
  if (!n) return [];
  return ['ชื่อไทย', 'ชื่ออังกฤษ', 'สัญชาติ', 'เลขบัตร', 'เลขหลังบัตร', 'วันเกิด'].map((f, i) => {
    const h = c[i], cls = h >= n ? 'ok' : (h > 0 ? 'pt' : 'no');
    return { cls, title: f + ' · ' + (h >= n ? ('ครบ ' + n + ' คน') : (h > 0 ? ('มี ' + h + ' จาก ' + n + ' คน') : ('ขาด ' + n + ' คน'))) };
  });
}

/* ── QR issued (§tmQr): per traveller, never from a sibling ── */
export function qrOn(ctx: TmCtx, id: string, p: TmPax): boolean {
  const v = ctx.rows[id]?.[p.key]?.qr;
  if (v === '1') return true; if (v === '0') return false;
  return /ออกแล้ว/.test(String(ctx.rows[id]?.[p.key]?.remark || ''));
}
export function qrStatus(ctx: TmCtx, b: TmBooking): { n: number; on: number } {
  let n = 0, on = 0; paxList(b, ctx).forEach((p) => { if (!counted(p)) return; n++; if (qrOn(ctx, b.id, p)) on++; }); return { n, on };
}
export const qrCls = (st: { n: number; on: number }): '' | 'ok' | 'pt' | 'no' => (!st.n ? '' : (st.on >= st.n ? 'ok' : (st.on ? 'pt' : 'no')));
/** legacy tmQrHtml: the row's QR chip (its class, title and text after the icon) · null when nobody is counted */
export function qrChip(st: { n: number; on: number }): { cls: string; title: string; text: string } | null {
  if (!st.n) return null; const c = qrCls(st);
  return { cls: c, text: c === 'ok' ? '✓' : (c === 'pt' ? (st.on + '/' + st.n) : '–'),
    title: c === 'ok' ? ('QR ออกครบ ' + st.n + ' คน') : (c === 'pt' ? ('QR ออกแล้ว ' + st.on + ' จาก ' + st.n + ' คน · ขาด ' + (st.n - st.on)) : ('QR ยังไม่ได้ออก · ' + st.n + ' คน')) };
}
/** legacy tmQrZoneQ: a zone band's QR sum */
export function qrSum(on: number, n: number): { cls: string; title: string; text: string } | null {
  if (!n) return null; return { cls: on >= n ? 'ok' : (on ? 'pt' : 'no'), title: 'QR ออกแล้ว ' + on + ' จาก ' + n + ' คน ในโซนนี้', text: 'QR ' + on + '/' + n };
}
/** legacy tmQrAll: the value each counted traveller gets (all on → all '0', else all '1') */
export function qrAllTo(ctx: TmCtx, b: TmBooking): { key: string; qr: '0' | '1' }[] {
  const L = paxList(b, ctx).filter(counted); if (!L.length) return [];
  const all = L.every((p) => qrOn(ctx, b.id, p));
  return L.map((p) => ({ key: p.key, qr: all ? '0' : '1' }));
}

/* ── the grid's inputs ── */
export interface CellVM { f: TmField; value: string; ph: string; mono: boolean; need: boolean; bad: boolean }
export interface GridRow { p: TmPax; n: number; ok: boolean; title: string; cells: CellVM[]; qr: boolean }
/** legacy tmGridHtml: the rows, each traveller's values as the grid shows them */
export function gridRows(ctx: TmCtx, b: TmBooking): GridRow[] {
  const L = paxList(b, ctx).filter(counted);
  return L.map((p, i) => {
    const ok = paxOk(ctx, b.id, p);
    const cells = TM_FIELDS.map(([k, head]) => {
      let v = get(ctx, b.id, p.key, k); if (k === 'idNo') v = idFmt(v);
      if (k === 'thName') v = thDef(ctx, b.id, p); else if (k === 'enName') v = enDef(ctx, b.id, p); else if (k === 'dob') v = dobNorm(v); else if (k === 'nat') v = natDef(ctx, b, p);
      const need = ((k === 'enName' || k === 'thName' || k === 'idLaser') && !v) || (k === 'dob' && !dobOk(v)) || (k === 'idNo' && !idOk(v));
      const bad = (k === 'idNo' && idDigits(v).length === 13 && !idOk(v)) || (k === 'dob' && !!v && !dobOk(v));
      return { f: k, value: v, ph: k === 'dob' ? 'วว/ดด/ปปปป' : head, mono: k === 'idNo' || k === 'idLaser' || k === 'dob', need, bad } as CellVM;
    });
    return { p, n: i + 1, ok, title: (p.lead ? 'Lead · ' : ('คนที่ ' + (i + 1) + ' · ')) + (p.name || '(ยังไม่มีชื่อในใบจอง)'), cells, qr: qrOn(ctx, b.id, p) };
  });
}
/** legacy's input style as drawn (need / bad) */
export function drawnStyle(c: CellVM): { borderColor: string; background: string } {
  return { borderColor: c.bad ? '#D92D20' : (c.need ? '#EBA6A6' : '#D9DDE4'), background: c.need ? '#FFF5F5' : '#fff' };
}
/** legacy tmInputLive: the style (and title) while typing · null for a field it leaves alone */
export function liveStyle(f: TmField, v: string): { borderColor: string; background: string; title: string | null } | null {
  if (f === 'idNo') { const d = idDigits(v), ok = d.length === 13 && idOk(d); return { borderColor: (d.length === 13 && !ok) ? '#D92D20' : (ok ? '#0F766E' : '#EBA6A6'), background: ok ? '#F0FDF9' : '#FFF5F5', title: (d.length === 13 && !ok) ? 'เลขท้ายไม่ถูกต้อง · ตรวจอีกครั้ง' : '' }; }
  if (f === 'enName' || f === 'thName' || f === 'idLaser') return { borderColor: v.trim() ? '#D9DDE4' : '#EBA6A6', background: v.trim() ? '#fff' : '#FFF5F5', title: null };
  if (f === 'dob') { const dk = dobOk(v); return { borderColor: dk ? '#D9DDE4' : (v.trim() ? '#D92D20' : '#EBA6A6'), background: dk ? '#fff' : '#FFF5F5', title: (v.trim() && !dk) ? 'รูปแบบ วว/ดด/ปปปป เช่น 12/05/1990' : '' }; }
  return null;
}
/** legacy tmInputChange: the text the box shows once left (before the server answers) */
export function shownAfter(f: TmField, typed: string): string {
  if (f === 'idNo') return idFmt(idDigits(String(typed).trim()));
  if (f === 'dob') return dobNorm(typed);
  return typed;
}

/** the body of PUT /v1/bookings/{id}/tm-pax/{key} for one field (ops/36 tmSave: blank → null) */
export function tmBody(f: Exclude<TmField, 'nat'>, v: string): Record<string, string | null> { return { [TM_SRV[f]]: v === '' ? null : v }; }
/** the body of PUT /v1/bookings/{id}/insurance for a traveller's nationality (ops/36 toInsuranceBody) */
export function natBody(key: string, v: string): { passengers: { passenger: 'lead' | number; nationality: string | null }[] } {
  return { passengers: [{ passenger: key === 'lead' ? 'lead' : parseInt(key, 10), nationality: v === '' ? null : v }] };
}
