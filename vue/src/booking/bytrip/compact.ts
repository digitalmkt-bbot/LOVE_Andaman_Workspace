/* §vue7k · By trip's Compact and Layer views (legacy 08-app.js §btCompact / §btLayer).
   Legacy draws the Classic page, then a MutationObserver pass rearranges it (body.btc: the Boats running card into a table, the programme
   rows into columns, bars, floating tags; body.btl: each pickup zone of a trip table into a card). Vue draws the same structure directly
   from its view model; these helpers are the parts of that pass that decide what goes where (pure, no DOM), plus the one measurement
   legacy makes after drawing (lnumFit). The look is legacy's own stylesheet (#btc-css), re-scoped to Vue's host (core/legacyCss.ts).
   Nothing here is a business rule: every figure is the server's (the view model's), only re-laid out. */
import type { BodyItem, TripVM } from './bytrip';

export type BtView = 'classic' | 'compact' | 'layer';
/** legacy's per-browser choice (localStorage 'la_bt_view'): the same key, so legacy and Vue By trip open in the same view */
export const VIEW_KEY = 'la_bt_view';

export function readView(): BtView {
  try {
    if (document.body && document.body.classList.contains('bk-mro')) return 'classic';   // legacy §bkMroBtc: the phone read-only skin is Classic
    const v = localStorage.getItem(VIEW_KEY);
    return v === 'compact' || v === 'layer' ? v : 'classic';
  } catch { return 'classic'; }
}
/** remember the view as legacy does and put legacy's body classes (body.btc / body.btl) as its apply() does: legacy By trip's own
    stylesheet has a few rules on body.btc alone (not under #view-booking), and they reach Vue's tables the same way */
export function writeView(v: BtView): void {
  try { localStorage.setItem(VIEW_KEY, v); } catch { /* private window: this page only */ }
  applyBody(v);
}
export function applyBody(v: BtView): void {
  try { if (document.body) { document.body.classList.toggle('btc', v !== 'classic'); document.body.classList.toggle('btl', v === 'layer'); } } catch { /* none */ }
}

/** legacy freeTh: "N free" → "ว่าง N", "full" → "เต็ม" */
export function freeTh(t: string): string {
  t = String(t || '').trim();
  const m = t.match(/^(\d+)\s*free$/i); if (m) return 'ว่าง ' + m[1];
  if (/^full$/i.test(t)) return 'เต็ม';
  return t;
}
/** legacy pierShort */
export function pierShort(p: string): string { return /tub\s*lamu/i.test(p) ? 'TL' : (/panwa/i.test(p) ? 'VP' : (/ranong/i.test(p) ? 'RN' : p)); }

/** legacy mkBar: the booked part in the trip's colour, the locked part striped · [] when there is no capacity */
export function mkBar(bk: number, lk: number, cap: number, col: string): { cls: string; style: Record<string, string> }[] {
  if (!(cap > 0)) return [];
  const b = Math.min(100, bk * 100 / cap), l = Math.max(0, Math.min(100 - b, lk * 100 / cap));
  const out: { cls: string; style: Record<string, string> }[] = [{ cls: '', style: { width: b + '%', background: col } }];
  if (l) out.push({ cls: 'l', style: { width: l + '%' } });
  return out;
}

/** legacy COLW: Compact's narrower columns, by header text; a column only narrows (Classic widths stay when already narrower).
    The header text is legacy's: a sorted column reads "Agency ▲", which is not in the list, so it keeps its Classic width (as legacy). */
export const COLW: Record<string, number> = { agency: 150, ad: 38, chd: 40, inf: 38, foc: 40, time: 104, pickup: 168, room: 64, zone: 68,
  'send back': 100, 'add-on': 62, 'special request': 84, pay: 78, total: 72, '': 40 };
export function colW(head: string, px: number, compact: boolean): number {
  if (!compact) return px;
  const k = head.replace(/\s+/g, ' ').trim().toLowerCase();
  return k in COLW && px > COLW[k] ? COLW[k] : px;
}

/** the Boats running card as Compact's table (legacy boatsTable): one trip line, its boats, what stays as drawn */
export interface BtTripLine { t0: string; pier: string; pierS: string; booked: string; cap: string | null; lk: number; em: string }
export function boatsLine(t: { dep: string; pier: string; booked: number; cap: number; label: string }, lk: number): BtTripLine {
  const tm = (t.dep + (t.pier ? ' · ' + t.pier : '')).trim();
  const tt = tm.split(' · '), t0 = tt[0] || '', pier = tt.slice(1).join(' · ');
  const sp = (t.booked + '/' + t.cap).split('/');
  return { t0, pier, pierS: pierShort(pier), booked: (sp[0] || '').trim(), cap: sp.length > 1 ? sp[1].trim() : null, lk, em: freeTh(t.label) };
}
/** one boat of a trip line: its name (legacy reads the chip's text without its load, so a charter's "⛵ เหมาลำ" stays on the name) and load */
export function boatChip(b: { name: string; charter?: boolean; ovnTo?: string | null; pax: number; cap: number; over: boolean; overBy?: number }): { bn: string; st: string; ovn: boolean; n: string; s: string | null } {
  const st = b.ovnTo ? 'ค้างเกาะ · กลับ ' + b.ovnTo : (b.pax + (b.cap ? '/' + b.cap : '') + (b.over ? ' +' + b.overBy : ''));
  const txt = b.name + (b.charter ? '⛵ เหมาลำ' : '') + st;
  const bn = txt.replace(st, '').trim();
  const sa = st.split('/');
  const ovn = !!b.ovnTo;
  return { bn, st, ovn, n: ovn ? '' : (sa[0] || '').trim(), s: ovn ? null : (sa.length > 1 ? sa.slice(1).join('/').trim() : null) };
}

/** a programme row as Compact's columns (legacy progBars): time · short pier, booked / cap */
export function progTime(dep: string, pier: string): { full: string; b: string; rest: string } {
  const full = (dep + (pier ? ' · ' + pier : '')).trim();
  const tt = full.split(' · ');
  return { full, b: tt[0] || '', rest: tt.length > 1 ? ' · ' + pierShort(tt.slice(1).join(' · ')) : '' };
}

/** legacy groupNoPickup: a group header (not Van mode) counts the booking rows under it without a pickup, up to the first line that is
    not a booking row. Legacy's hidden passenger list (tr.t2-paxrow, drawn under every first row with guests) is such a line, so the count
    stops after a row with guests · kept as legacy counts (a legacy quirk, listed in the report) */
export function noPickupAfter(body: BodyItem[], i: number): number {
  let n = 0;
  for (let j = i + 1; j < body.length; j++) {
    const x = body[j];
    if (x.kind === 'stop') continue;
    if (x.kind !== 'row') break;
    if (x.row.pickup.kind === 'none') n++;
    if (x.row.first && x.row.people.length) break;
  }
  return n;
}

/** legacy oneLine (Total cell): the outstanding amount floated under the total ("ค้าง 1,234") */
export function dueText(bal: number, fmt: (n: number) => string): string { return bal > 0 ? 'ค้าง ' + fmt(bal) : ''; }

/* ══ §btLayer · each pickup zone of a trip table as a card: its header, a copy of the column heads, its rows, a spacer ══ */
export function zoneKey(txt: string): string {
  const t = String(txt || '').toLowerCase();
  if (/phuket|ภูเก็ต/.test(t)) return 'pk'; if (/khao\s*lak|เขาหลัก/.test(t)) return 'kl'; if (/ranong|ระนอง/.test(t)) return 'rn';
  if (/own|มาเอง|no transfer|self|ไม่มีรถ/.test(t)) return 'own'; if (/charter|เหมา/.test(t)) return 'ch'; return 'oth';
}
export const ZC: Record<string, [string, string, string]> = { pk: ['#1E3A8A', '#AFC0E6', '#E9EEF8'], kl: ['#1F6B46', '#B7D6C2', '#E6F2EA'], rn: ['#0E5E73', '#A9CFDA', '#E4F2F6'],
  own: ['#5B289A', '#CFC2E6', '#EFE9F8'], ch: ['#8A3E05', '#E6C39A', '#FBF0E2'], oth: ['#3E4658', '#C9D0DC', '#EEF0F4'] };

export interface LyItem {
  /** the classes and CSS variables legacy puts on the item's row(s) */
  cls: string[]; style: Record<string, string>;
  /** a spacer row before this item (a zone header that is not the table's first) · after it (the zone's last row) */
  spBefore: boolean; spAfter: boolean;
  /** a zone header: the copy of the column heads under it, and the summary chips on its right */
  cols: boolean; zr: { t: string; w: boolean }[] | null;
}
/** legacy layer(): reads the body as legacy reads its drawn rows (the zone bands start a card, everything after one belongs to it) */
export function layerPlan(trip: Pick<TripVM, 'body'>): LyItem[] {
  const body = trip.body;
  const out: LyItem[] = body.map(() => ({ cls: [], style: {}, spBefore: false, spAfter: false, cols: false, zr: null }));
  let zone: { i: number; k: string; C: [string, string, string] } | null = null;
  let zrows: number[] = [];
  let first = true;
  const flush = (): void => {
    if (!zone || !zrows.length) return;
    const { k, C } = zone;
    let grp = 0, novan = 0, unN = 0;
    zrows.forEach((j) => {
      const o = out[j], x = body[j];
      o.cls.push('ly-in', 'ly-z-' + k); o.style['--lyc'] = C[0]; o.style['--lyb'] = C[1];
      if (x.kind === 'grp' || x.kind === 'vgb') {
        grp++;
        if (x.kind === 'vgb' ? !x.vg.vid : !x.vanName) novan++;
      }
      if (x.kind === 'unhd') unN += x.n;
    });
    out[zrows[zrows.length - 1]].cls.push('ly-last');
    const zr: { t: string; w: boolean }[] = [];
    if (k === 'own') zr.push({ t: 'ไม่ต้องจัดรถ', w: false }, { t: 'เช็คที่ท่า', w: false });
    else {
      if (grp) zr.push({ t: grp + ' กรุ๊ป', w: false }, { t: 'รถ ' + (grp - novan) + '/' + grp + ' คัน', w: false });
      if (novan) zr.push({ t: 'ยังไม่เลือกรถ ' + novan, w: true });
      if (unN) zr.push({ t: 'ยังไม่จัดรถ ' + unN + ' ใบ', w: true });
    }
    out[zone.i].zr = zr;
    out[zone.i].cols = true;
    out[zrows[zrows.length - 1]].spAfter = true;
  };
  body.forEach((x, i) => {
    if (x.kind === 'zband') {
      flush();
      const k = zoneKey(x.charter ? '\u{1F6A4} CHARTER' : x.label), C = ZC[k] || ZC.oth;
      out[i].cls.push('ly-zh', 'ly-z-' + k); out[i].style = { '--lyc': C[0], '--lyb': C[1], '--lybg': C[2] };
      if (!first) out[i].spBefore = true;
      first = false; zone = { i, k, C }; zrows = [];
      return;
    }
    if (zone) zrows.push(i);
  });
  flush();
  return out;
}

/** legacy lnumFit (§btcJongRed): the booked-heads tag floats to the right of the travelling number; when it would run over the next
    cell's number it shortens to "/N" (class tight). A measurement after drawing, as legacy makes it (and again on resize). */
export function lnumFit(root: Element | null): void {
  if (!root) return;
  const ws = root.querySelectorAll('.btc-lnum');
  for (let i = 0; i < ws.length; i++) {
    const w = ws[i], td = w.closest('td'), b = w.querySelector('.btc-ft.bk');
    if (!td || !b || !td.clientWidth) continue;
    w.classList.remove('tight');
    const rb = b.getBoundingClientRect(), nb = td.nextElementSibling;
    let tight = false;
    if (!nb) tight = rb.right > td.getBoundingClientRect().right;
    else {
      const rn = nb.getBoundingClientRect();
      const empty = !(nb.textContent || '').trim() || (nb.children.length === 1 && !!nb.firstElementChild && nb.firstElementChild.classList.contains('t2-dim'));
      if (rb.right > rn.right - 2) tight = true;
      else if (!empty) {
        const rg = document.createRange(); rg.selectNodeContents(nb);
        const rc = rg.getBoundingClientRect();
        if (rc.width && rb.right + 3 > rc.left) tight = true;
      }
    }
    if (tight) w.classList.add('tight');
  }
}
