/* ══════════════════════════════════════════════════════════════════════════
   §opsTravelView · Travel Summary (สรุปการเดินทางประจำวัน) drawn from operation-backend
   ──────────────────────────────────────────────────────────────────────────
   The screen looks and reads like legacy renderTravelSum (§tsV6): the navy bar with
   VAT tabs, day navigation, calendar, print and the pier › route chips; the headline
   card with its checklist; 01 ภาพรวมของวัน · 02 ตัดสินค่าปรับ · 03 เงินที่เก็บหน้างาน ·
   04 Manifest. The legacy builders that only lay out numbers they are given
   (tsV6Head, tsV6Overview, tsV6Money, tsCSS, tsCSSv6, tsManColsHtml, tsManApply,
   tsPrintSheet's tsDocCompose) are reused as they are, so the skins and the print
   sheet keep working. Every figure comes from the server:

     GET /v1/reports/travel-summary?date=D   day totals + money rows   (33 loads it, laOps.moneyReports.loadTravel)
     GET /v1/bookings?service_date=D         the roster, scope, pax grid, pickup, boat, documents
     GET /v1/after-trip?date=D               per booking: trip price, COT + no-show decisions, version
                                             (both read by 57, laOps.travelRows)

   The browser only counts and groups server rows. Where the server gives the whole
   day only (head counts per pier / route / VAT, which bookings are no-show cases,
   moved-out bookings), the screen says so instead of guessing; see NEEDS-SERVER-WORK
   in the 2026-10-15 travelsum-parity report (HANDOFF-BACKEND B17).
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  var last = {};                                  // date -> the summary last drawn (cleared on any write)

  function text(v){ return v == null ? '' : String(v); }
  function esc(v){ return text(v).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function n(v){ return Number.isFinite(+v) ? +v : 0; }
  function money(v){ return '฿' + Number(v || 0).toLocaleString('en-US'); }
  function g(name){ return typeof window[name] === 'function' ? window[name] : null; }
  function call(name, args, dflt){ var f = g(name); try{ return f ? f.apply(null, args || []) : dflt; }catch(_){ return dflt; } }
  function q(v){ return text(v).replace(/[^A-Za-z0-9_\-]/g, ''); }
  function sortAZ(a, b){ return text(a).localeCompare(text(b), 'en', { numeric: true, sensitivity: 'base' }); }
  function dateOf(){ var d = text(window._tsDate); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : O.today(); }

  /* ── small lookups into what the app already holds (routes, boats, agents: all server-mapped) ── */
  function routeName(id){ return call('tsRouteName', [id], id || '—'); }
  function routeColor(id){ return call('tsRouteColor', [id], '#8b909c'); }
  function pierOf(id){ return call('tsPierOf', [id], 'other'); }
  function agent(id){ return id ? call('sbGetAgent', [id], null) : null; }
  function agName(b){ var a = agent(b.agent_id); return a ? (a.name || a.code || '—') : text(b.source === 'b2c' ? 'B2C' : (b.channel || 'walk-in')); }
  function agChip(b){
    var legacy = { id: b.external_id || b.id, agentId: b.agent_id || '', channel: b.channel || '' };
    var mark = call('laAgencyMark', [legacy, 16, { pad: '5px 7px', margin: false }], '');
    if(mark) return mark;
    var col = b.agent_id ? call('bookingV2AgentColor', [b.agent_id], '#64748B') : '#64748B';
    var ink = call('bookingV2ContrastInk', [col], '#fff');
    return '<span class="ts-ag" style="background:' + esc(col) + ';color:' + esc(ink) + '" title="' + esc(agName(b)) + '">' + esc(agName(b)) + '</span>';
  }
  function boatName(id){ var bt = id ? call('getBoat', [id], null) : null; return id ? ((bt && bt.name) || id) : ''; }
  var VANS = {};                                  // van id -> name, from GET /operations/vans (57)
  function vanName(id){ if(!id) return ''; if(VANS[id]) return VANS[id]; var v = call('vehGet', [id], null); return (v && v.name) || id; }
  function vanOf(t){
    var ops = (t && t.operations) || {}, parts = ops.van_parts || [], p = parts[0] || null, gr = p && p.group;
    if(t && t.ovn_leg) return (p && p.return_van_id) || (gr && (gr.return_van_id || gr.van_id)) || '';
    return (gr && gr.van_id) || '';
  }
  function boatOf(t){ var ops = (t && t.operations) || {}; return ops.boat_id || (t && t.charter_boat_id) || ''; }
  /* The booked pax grid by category (ad_fr + ad_th → AD …): a display grouping of the server's own grid. */
  function paxBreak(pax){
    var out = { ad: 0, chd: 0, inf: 0, foc: 0 };
    Object.keys(pax || {}).forEach(function(k){ var c = k.split('_')[0]; if(out[c] != null) out[c] += n(pax[k]); });
    return out;
  }
  function who(pb){
    return [['ad','AD'],['chd','CHD'],['inf','INF'],['foc','FOC']].filter(function(k){ return n(pb && pb[k[0]]) > 0; }).map(function(k){ return n(pb[k[0]]) + ' ' + k[1]; }).join(' · ');
  }
  /* The live (not undone) no-show / on-site cancel events the van and the pier recorded on the trip. */
  function liveEvents(t){
    var ck = (t && t.operations && t.operations.checkins) || {}, out = [];
    ['van', 'pier'].forEach(function(k){ (ck[k] || []).forEach(function(r){ (r && r.events || []).forEach(function(x){ if(x && !x.undone && n(x.pax) > 0) out.push(x); }); }); });
    return out;
  }
  function shortCount(t){
    var ck = (t && t.operations && t.operations.checkins) || {};
    return ['van', 'pier'].some(function(k){ return (ck[k] || []).some(function(r){ return r && r.checked_in_at && r.actual_pax != null && n(r.actual_pax) < n(r.expected != null ? r.expected : t.pax_total); }); });
  }
  function docSt(b){ var s = b.doc_check_status || (b.doc_check && b.doc_check.status) || ''; return s || ((b.attachments || []).length ? 'pending' : 'nofiles'); }

  /* ── one row per live booking of the day, joined to its money row and its decisions ── */
  function managementAmount(c){ return n(c && (c.management_amount != null ? c.management_amount : c.cot)); }
  function rowsOf(S, V){
    var cMap = {}; (S.collect_rows || []).forEach(function(c){ cMap[c.booking_id] = c; });
    // Whole day travelled = booked with no no-show or on-site cancel: then every booking travelled in full.
    var clean = n(S.no_show) + n(S.cxl) === 0 && n(S.travelled) === n(S.booked);
    var anyCase = n(S.noshow && S.noshow.cases) > 0;
    /* w4-f2 · the server's own row facts (GET /v1/reports/travel-summary rows[]): who travelled, who needs a decision, what is owed.
       Without them (an older answer) the browser's reading below stays. */
    var sMap = {}; (S.rows || []).forEach(function(x){ if(x && x.booking_id) sMap[x.booking_id] = x; });
    var cMap2 = {}; (S.cancelled_rows || []).forEach(function(x){ if(x && x.booking_id) cMap2[x.booking_id] = x; });
    function mk(r, cxlRow){
      var a = V.after ? (V.after[r.id] || null) : null, cot = a && a.cot, dec = cot && cot.decision || null, ns = a && a.noshow || null;
      var c = cxlRow ? null : (cMap[r.id] || null), booked = n(r.t.pax_total), ev = cxlRow ? [] : liveEvents(r.t);
      var sr = cxlRow ? null : (sMap[r.id] || null);
      var isCase = sr ? !!sr.issue : (!cxlRow && anyCase && (!!ns || ev.length > 0 || shortCount(r.t)));
      return {
        id: r.id, b: r.b, t: r.t, routeId: r.routeId, voucher: r.b.voucher_ref || '—', a: a, c: c, dec: dec, ns: ns, ev: ev, cxlRow: !!cxlRow, sr: sr, cxlSrv: cxlRow ? (cMap2[r.id] || null) : null,
        booked: booked, trav: cxlRow ? 0 : (sr ? n(sr.travelled) : (clean ? booked : null)), pb: paxBreak(r.t.pax), clean: clean,
        amount: a ? n(a.trip_amount) : null, isCase: isCase,
        pend: sr ? !!(sr.flags && sr.flags.pend) : (isCase && !ns),
        due: sr ? !!(sr.flags && sr.flags.due) : !!(c && !c.not_counted && n(c.due) > 0),
        cotOpen: sr ? !!(sr.flags && sr.flags.cot) : !!(managementAmount(c) > 0 && (!dec || dec.over))
      };
    }
    // legacy §tsManZone2: route, live before cancelled, agency A-Z, then PK / KL / Own (the server's zone_group), then voucher
    var ZO = { PK: 0, KL: 1, OWN: 2 }, zoneOf = function(r){ var z = (r.sr && r.sr.zone_group) || (r.cxlSrv && r.cxlSrv.zone_group) || ''; return z in ZO ? ZO[z] : 1.5; };
    var cmp = function(x, y){ return sortAZ(routeName(x.routeId), routeName(y.routeId)) || ((x.cxlRow ? 1 : 0) - (y.cxlRow ? 1 : 0)) || sortAZ(agName(x.b), agName(y.b)) || (zoneOf(x) - zoneOf(y)) || sortAZ(x.b.voucher_ref || '', y.b.voucher_ref || ''); };
    /* Legacy tsMvRows: a booking moved off the day, as it left (route, pax). Counts nothing; its money went with it. */
    function mv(m){
      /* parity G4 · legacy tsMvRows draws the booking (hotel, room, area, zone) and the van and boat of the snapshot it left (O.vanId, O.boatId) */
      var b = { id: m.booking_id, external_id: m.code, code: m.code, voucher_ref: m.voucher_ref, agent_id: m.agent_id || '', lead_pax: m.lead_pax, lead_phone: m.lead_phone,
        hotel_name: m.hotel_name || '', room_number: m.room_number || '', pickup_area: m.pickup_area || '' };
      /* §strandUpgrade (2026-12-07, EXA-32528) · a trip that left this route but stayed on the day is a route upgrade, not "เลื่อนไป <same day>" */
      var up = m.kind === 'upgrade' || (m.kind == null && !!m.to_date && m.to_date === dateOf());
      var why = up ? ['อัปเกรดไป ' + (m.to_route_id ? routeName(m.to_route_id) : 'เส้นทางอื่น'), call('ckShortDay', [m.at], ''), m.by || ''].filter(Boolean).join(' · ')
        : [m.to_date ? 'เลื่อนไป ' + call('ckDayShortTh', [m.to_date], m.to_date) : 'ย้ายวันออกไป', call('ckShortDay', [m.at], ''), m.by || ''].filter(Boolean).join(' · ');
      return { id: m.booking_id, b: b, t: { route_id: m.route_id || '', pax: m.pax || {}, pax_total: n(m.pax_total), operations: {}, mvVan: m.van_id || '', mvBoat: m.boat_id || '' }, routeId: m.route_id || '', voucher: m.voucher_ref || '—',
        mvZone: m.zone_group || '',
        a: null, c: null, dec: null, ns: null, ev: [], cxlRow: true, mvRow: true, booked: n(m.pax_total), trav: 0, pb: paxBreak(m.pax), clean: clean,
        amount: null, isCase: false, pend: false, due: false, cotOpen: false, mvTo: up ? '' : (m.to_date || ''), mvUp: up, mvWhy: up ? why : (m.why_text || why) };
    }
    return { all: V.inScope.map(function(r){ return mk(r, false); }).sort(cmp), cxl: V.cancelled.map(function(r){ return mk(r, true); }),
      mv: (V.moved || []).map(mv), movedListed: !!V.movedListed, cmp: cmp, clean: clean };
  }

  /* ── the figures of the selection: the server's own when the whole day is shown,
        a count / sum of its rows when a pier, route or VAT is chosen ── */
  /* w4-f2 · SC = the server's answer for the chosen pier / route / VAT (GET /v1/reports/travel-summary with the scope): its totals
     are the figures, nothing is added up here. Until it arrives (and when it fails) the rows below are summed, as before. */
  function figures(S, rows, scoped, clean, SC){
    if(scoped && SC){ S = SC; scoped = false; }
    var m = S.money || {}, cot = S.management || S.cot || {}, ns = S.noshow || {};
    if(!scoped) return {
      known: true, nBk: n(S.bookings), booked: n(S.booked), trav: n(S.travelled), ns: n(S.no_show), cxl: n(S.cxl),
      pend: n(ns.pending), charge: n(ns.charged), nPostpone: n(ns.postponed), decided: n(ns.decided), cases: n(ns.cases),
      target: n(m.to_collect), nCollect: n(m.to_collect_bookings), due: n(m.due),
      cotAll: n(cot.total), cotLeft: n(cot.undecided_bookings), cotNo: n(cot.not_collected), nCotNo: n(cot.not_collected_bookings),
      cash: n(m.cash), tf: n(m.transfer), card: n(m.card), tin: n(m.received), fee: n(m.fees), out: n(cot.payout), deduct: n(cot.deduct),
      net: n(m.net), saleDue: n(m.sales_due), sales: n(m.sales), nSale: n(m.sales_count), comm: n(m.commission)
    };
    var F = { known: clean, nBk: rows.length, booked: 0, trav: null, ns: null, cxl: null, pend: 0, charge: 0, nPostpone: 0, decided: 0, cases: 0,
      target: 0, nCollect: 0, due: 0, cotAll: 0, cotLeft: 0, cotNo: 0, nCotNo: 0, cash: 0, tf: 0, card: 0, tin: 0, fee: 0, out: 0, deduct: 0, net: 0, saleDue: 0, sales: 0, nSale: 0, comm: 0 };
    rows.forEach(function(r){
      F.booked += r.booked;
      if(r.isCase){ F.cases++; if(r.ns){ F.decided++; if(r.ns.decision === 'postpone') F.nPostpone++; else F.charge += n(r.ns.amount); } else F.pend++; }
      var c = r.c; if(!c) return;
      if(c.management_closed === true) return; // Explicitly settled outside this Summary; do not count its money again.
      var rc = c.received || {};
      F.cash += n(rc.cash); F.tf += n(rc.transfer); F.card += n(rc.card); F.fee += n(c.fees);
      var sl = c.sales || {}; F.saleDue += n(sl.due); F.sales += n(sl.total); F.nSale += n(sl.count); F.comm += n(sl.commission);
      if(!c.not_counted){ F.target += n(c.target); F.due += n(c.due); F.nCollect++; }
      if(managementAmount(c) > 0){
        F.cotAll += managementAmount(c);
        if(!r.dec || r.dec.over) F.cotLeft++;
        else if(r.dec.mode === 'nocol'){ var nd0 = Math.min(managementAmount(c), n(r.dec.deduct)); F.cotNo += managementAmount(c) - nd0; if(c.management_source !== 'pier_collection') F.deduct += nd0; F.nCotNo++; }   /* §cotPart: the part collected is not "could not collect" */
        else { if(c.management_source !== 'pier_collection') F.deduct += n(r.dec.deduct); F.out += n(r.dec.payout); }
      }
    });
    if(clean){ F.trav = F.booked; F.ns = 0; F.cxl = 0; }
    else if(rows.length && rows.every(function(r){ return r.sr; })){      // the server's rows say who travelled
      F.known = true; F.trav = 0; F.ns = 0; F.cxl = 0;
      rows.forEach(function(r){ F.trav += n(r.sr.travelled); F.ns += n(r.sr.lost_no_show); F.cxl += n(r.sr.lost_cancelled); });
    }
    F.tin = F.cash + F.tf + F.card; F.net = Math.max(0, F.tin - F.out);
    return F;
  }

  /* The close-day badge counts the whole day, not the chips. w4-f2: the server's checks say which of the three blocking lines warn
     (pend / due / cot) and its can_close / blocking agree with them; an answer without checks keeps the totals' own reading. */
  function dayWOf(S){
    var by = {}; (S.checks || []).forEach(function(c){ by[c.key] = c; });
    if(by.pend && by.due && by.cot) return { pend: by.pend.warn && by.pend.blocks ? 1 : 0, due: by.due.warn && by.due.blocks ? 1 : 0, cot: by.cot.warn && by.cot.blocks ? 1 : 0 };
    return { pend: n(S.noshow && S.noshow.pending), due: n(S.money && S.money.due) > 0 ? 1 : 0, cot: n(S.cot && S.cot.undecided_bookings) };
  }

  /* ── the navy bar, the chips and the headline card: legacy tsV6Head on server numbers ── */
  function headHtml(S, V, R, F, date){
    var st = V.state, pMap = {}, pOrder = [], rMap = {}, rOrder = [], unk = false;
    var dayRows = rowsOf(S, { after: V.after, inScope: V.allRows || V.inScope, cancelled: [] }).all;
    dayRows.forEach(function(r){
      var k = r.routeId || '', pk = pierOf(k);
      if(!rMap[k]){ rMap[k] = { n: 0, pax: 0, bk: 0, w: 0 }; rOrder.push(k); }
      if(!pMap[pk]){ pMap[pk] = { n: 0, pax: 0, rt: {}, w: 0 }; pOrder.push(pk); }
      var hv = r.sr ? r.sr.vat_mode !== 'none' : V.hasVat({ agentId: r.b.agent_id || '', routeId: r.routeId, t: r.t });   // w4-f2: the server's VAT mode of the booking
      if(st.vat && !(st.vat === 'vat' ? hv : !hv)) return;
      var w = (r.pend || r.due || r.cotOpen) ? 1 : 0;
      // w4-f2: heads that travelled come from the server's rows; only a row it did not send falls back to the booked heads
      var tv = r.trav; if(tv == null){ unk = true; tv = r.booked; }
      rMap[k].n++; rMap[k].bk += r.booked; rMap[k].pax += tv; rMap[k].w += w;
      pMap[pk].n++; pMap[pk].pax += tv; pMap[pk].rt[k] = 1; pMap[pk].w += w;
    });
    // Travelled per pier / route: the server's rows say it; without them it is known only when the whole day travelled in full (B17 otherwise).
    if(unk){ Object.keys(pMap).forEach(function(p){ pMap[p].pax = 'จอง ' + pMap[p].pax; }); Object.keys(rMap).forEach(function(k){ rMap[k].pax = '?'; }); }
    var ORDER = ['panwa','tublamu','ranong'], ix = function(p){ var i = ORDER.indexOf(p); return i < 0 ? (p === 'other' ? 9 : 8) : i; };
    pOrder.sort(function(a, b){ return ix(a) - ix(b); });
    var rTotN = rOrder.reduce(function(a, k){ return a + rMap[k].n; }, 0);
    var doc = { verified: 0, issue: 0, pending: 0, nofiles: 0 };
    R.all.forEach(function(r){ var s = docSt(r.b); doc[s] = (doc[s] || 0) + 1; });
    var H = {
      date: date, vat: st.vat, nAll: V.nAllServer != null ? V.nAllServer : V.inScope.length, nVat: V.nVat, nNoVat: V.nNoVat, vgap: V.vatGap,
      pOrder: pOrder, pMap: pMap, rOrder: rOrder, rMap: rMap, rTotN: rTotN,
      dayW: dayWOf(S),
      nBk: F.nBk, booked: F.booked, trav: F.known ? F.trav : F.booked, ns: F.known ? F.ns : 0, cxl: F.known ? F.cxl : 0,
      pend: F.pend, charge: F.charge, target: F.target, nCollect: F.nCollect, due: F.due,
      cotAll: F.cotAll, cotLeft: F.cotLeft, cotNo: F.cotNo, nCotNo: F.nCotNo, doc: doc,
      stamp: call('_tsStamp', [], ''), by: call('laBy', [], '')
    };
    var html = call('tsV6Head', [H, money], '');
    if(!F.known){
      // Head counts of a pier / route / VAT selection on a day with no-shows: the server has them for the whole day only.
      html = html.replace(/(<div class="h4-count" data-tsv6="count">)[\s\S]*?(<\/div>)/, '$1จอง <em>' + F.booked + '</em> คน <small data-ops-ts-needs="b17" style="font-size:12px;font-weight:600;color:#8a6d1a">· เดินทางจริงของชุดนี้ยังไม่มีจากเซิร์ฟเวอร์</small>$2')
        .replace(/(<li data-tschk="bk"[^>]*>)[\s\S]*?(<\/li>)/, '$1<span class="h4-ic">&#10003;</span><span>Booking <b>' + F.nBk + '</b> ใบ &middot; จอง <b>' + F.booked + '</b> คน</span>$2')
        .replace(/(<li data-tschk="ns"[^>]*>)[\s\S]*?(<\/li>)/, '$1<span class="h4-ic warn">!</span><span>No-show &middot; ยกเลิกหน้างาน ของชุดนี้: เซิร์ฟเวอร์ให้เฉพาะทั้งวัน (No-show <b>' + n(S.no_show) + '</b> &middot; ยกเลิก <b>' + n(S.cxl) + '</b>)</span>$2');
    }
    /* parity X (2026-11-28) · legacy has no pack buttons on the bar: the document and slip packs print behind the sheet (tsPrintSheet,
       answered by tsRefPackList / tsSlipPackList below). Only when the server sent no slip pack (an older server) and slips are still
       unread is the "load slips" step offered, so the print can carry them. */
    if(V.slipPending) html = html.replace('<button class="h4-pri"', '<button class="h4-gh" data-ops-ts-slippack="1" onclick="laOps.travelRows.slipsLoad()" title="อ่านสลิปของ ' + V.slipPending + ' ใบที่มีเงินเข้า">โหลดสลิป <b>' + V.slipPending + '</b></button><button class="h4-pri"');
    return html;
  }

  /* ── 01 ภาพรวมของวัน ── */
  function s01Html(F, S){
    var html = call('tsV6Overview', [{ nBk: F.nBk, booked: F.booked, trav: F.known ? F.trav : F.booked, ns: F.known ? F.ns : 0, cxl: F.known ? F.cxl : 0,
      pend: F.pend, charge: F.charge, nPostpone: F.nPostpone, target: F.target, nCollect: F.nCollect }, money], '');
    if(!F.known) html = html.replace(/(data-tsv6="s01"><div>)[\s\S]*?(<\/div><div class="s5-tiles">)/,
      '$1<div class="s5-lb">ผู้โดยสาร &middot; จอง</div><div class="s5-hero"><b>' + F.booked + '</b><span>คนที่จอง</span></div>'
      + '<div class="s5-lg" data-ops-ts-needs="b17"><span>เดินทางจริง · No-show · ยกเลิกหน้างาน ของชุดที่เลือก: เซิร์ฟเวอร์ให้เฉพาะทั้งวัน (เดินทางจริง <b>' + n(S.travelled) + '</b> / ' + n(S.booked) + ')</span></div>$2');
    return '<div class="ts-sec ts-s01"><div class="ts-sech"><div>'
      + '<div class="ts-sect"><span class="ts-sn">01</span>ภาพรวมของวัน</div>'
      + '<div class="ts-secd">ยอดรวมทุกเส้นทางของวันนี้ · ตัวเลขทั้งหมดคิดจากผู้โดยสารที่เดินทางจริงหลังหักคนที่ไม่มา</div></div></div>'
      + html + '</div>';
  }

  /* ── 02 ตัดสินค่าปรับ · ยกเลิก / เลื่อนวัน ── */
  var DEC = { full: ['เก็บเต็ม','g'], partial: ['เก็บบางส่วน','a'], none: ['ไม่ชาร์จ','n'], postpone: ['เลื่อนวัน','p'] };
  function evChips(r){
    var T = window.CK_EVENT_TYPES || {};
    return r.ev.map(function(x){
      var lb = (T[x.type] || T.no_show || { label: x.type === 'cxl' ? 'CXL' : 'No-show' }).label;
      var w = who(x);
      var why = call('ckReasonLabel', [x.reason_code], text(x.reason_code));
      return '<span class="ts-chip ' + (x.type === 'cxl' ? 'a' : 'r') + '" title="' + esc((x.at ? x.at + ' · ' : '') + why + (x.note ? ' · ' + x.note : '')) + '">' + esc(lb) + ' ' + n(x.pax) + (w ? ' · ' + esc(w) : '') + '</span>';
    }).join('') || '<span class="ts-chip r">ไม่ระบุเหตุ</span>';
  }
  function s02Html(R, F, S, V, date, onlyIssue){
    var e = esc, body = '', cases = R.all.filter(function(r){ return r.isCase; });
    cases.slice().sort(function(x, y){ return (x.ns ? 1 : 0) - (y.ns ? 1 : 0); }).forEach(function(r){
      var b = r.b, id = q(r.id), d = q(date), dec = r.ns, amt = r.amount, half = Math.round(n(amt) / 2);
      /* §tsLostPart · only some of the booking's heads did not travel: the buttons speak of those heads and the suggested charge is the server's
         (noshow_suggestion: full = trip price x lost / booked, half of it); who they are comes from the server's pax_split (booked - left per type) */
      var sug = (r.a && r.a.noshow_suggestion) || (r.sr && r.sr.noshow_suggestion) || null, part = !!(sug && sug.part_lost), est = part ? n(sug.full) : amt, lostW = '', goW = '';
      if(part){
        half = n(sug.half);
        var ps = r.sr && r.sr.pax_split, lostPb = { ad: 0, chd: 0, inf: 0, foc: 0 }, goPb = { ad: 0, chd: 0, inf: 0, foc: 0 };
        if(ps) Object.keys(lostPb).forEach(function(k){ var x = ps[k] || {}; lostPb[k] = Math.max(0, n(x.booked) - n(x.left)); goPb[k] = n(x.left); });
        else { r.ev.forEach(function(x){ Object.keys(lostPb).forEach(function(k){ lostPb[k] += n(x[k]); }); }); Object.keys(goPb).forEach(function(k){ goPb[k] = Math.max(0, n(r.pb[k]) - lostPb[k]); }); }
        lostW = who(lostPb) || (n(sug.lost) + ' คน'); goW = who(goPb) || (Math.max(0, n(sug.booked) - n(sug.lost)) + ' คน');
      }
      var decLbl = function(dc){ if(!part || !dc) return (DEC[dc.decision] || DEC.none)[0];
        return ({ full: 'เก็บเต็ม · คนที่ไม่ไป ' + lostW, partial: 'เก็บบางส่วน · คนที่ไม่ไป ' + lostW, none: 'ไม่ชาร์จคนที่ยกเลิก ' + lostW, postpone: 'เลื่อนวัน' })[dc.decision] || (DEC[dc.decision] || DEC.none)[0]; };
      var why = r.ev.map(function(x){ return call('ckReasonLabel', [x.reason_code], text(x.reason_code)) + (x.note ? ' · ' + x.note : ''); }).filter(Boolean).join(' · ');
      var btn = function(k, lbl, a, fn, cls, onOk){ var on = dec && dec.decision === k && onOk !== false;
        return '<button class="ts-db ' + (cls || '') + (on ? ' on' : '') + '" data-ops-ts-ns="' + k + '" onclick="' + (fn || ("tsPick('" + id + "','" + d + "','" + k + "'," + a + ")")) + '">' + lbl + '</button>'; };
      /* §tsPicked (2026-12-10) · owner: "กดแล้ว อันไหนที่ไม่ได้กด ควรหายไปเลย user จะได้ไม่งง แต่สามารถแก้ไขได้ มีปุ่ม" · a decided row shows
         only the choice made and an แก้ไข button that brings the other choices back (CSS .ts-decd / .ts-editing in tsCSSv6). */
      var isHalf = !!(dec && dec.decision === 'partial' && n(dec.amount) === n(half) && n(half) > 0);
      /* §tsRedo (2026-12-10) · owner picked the redesign: the five buttons sit in one drop-down ("เลือกคำตัดสิน ▾"); a decided row reads as
         plain text with "แก้ไข", which opens the same list. The buttons themselves are unchanged (same data-ops-ts-ns, same onclick). */
      var decTxt = !dec ? '' : dec.decision === 'postpone' ? 'เลื่อนวัน' : dec.decision === 'none' ? 'ไม่ชาร์จ'
        : (dec.decision === 'full' ? 'เก็บเต็ม' : isHalf ? 'เก็บ 50%' : 'เก็บบางส่วน') + ' · ' + money(dec.amount);
      var ddHead = dec ? '<span class="ts-ddv">' + e(decTxt) + '</span><a class="ts-dde" data-ops-ts-edit="1" onclick="tsDdToggle(this)">แก้ไข</a>'
        : '<button type="button" class="ts-ddb" data-ops-ts-edit="1" onclick="tsDdToggle(this)">เลือกคำตัดสิน <i>&#9662;</i></button>';
      body += '<tr class="' + (dec ? '' : 'need') + '">'
        + '<td><span class="ts-vch">' + e(r.voucher) + '</span></td>'
        + '<td>' + agChip(b) + '</td>'
        + '<td><div class="ts-lead">' + e(b.lead_pax || '—') + '</div><div class="ts-tel">' + e(b.lead_phone || '') + '</div></td>'
        + '<td>' + evChips(r) + '</td>'
        + '<td style="max-width:210px;color:var(--zn700)">' + (e(why) || '<span style="color:var(--zn400)">—</span>') + '</td>'
        + '<td class="r ts-mono" style="font-weight:800">' + (amt == null ? '—' : money(amt)) + '<div class="ts-tel" style="font-weight:400;margin-top:3px">จอง ' + e(who(r.pb)) + '</div></td>'
        + '<td class="ts-noprint"><div class="ts-dd' + (dec ? '' : ' todo') + '">' + ddHead + '<div class="ts-ddm"><div style="display:flex;flex-wrap:wrap;max-width:310px">'
          + (amt == null ? '' : part
            ? btn('full', 'เก็บเต็ม · ' + e(lostW), est, "tsFullLost('" + id + "','" + d + "'," + est + ")").replace('<button ', '<button title="เก็บเต็มราคาของคนที่ไม่ได้ไป ' + e(lostW) + ' · ใส่ยอดเอง (เติมยอดประมาณให้)" ')
              + btn('partial', '50% · ' + money(half), half, null, 'warn', isHalf)
            : btn('full', 'เก็บเต็ม ' + money(amt), amt) + btn('partial', '50%', half, null, 'warn', isHalf))
          + (part ? btn('none', 'ไม่ชาร์จ · ' + e(lostW), 0, null, 'mut').replace('<button ', '<button title="ไม่เก็บเงินคนที่ยกเลิก/ไม่มา ' + e(lostW) + ' · คนที่เดินทางจ่ายตามปกติ" ') : btn('none', 'ไม่ชาร์จ', 0, null, 'mut'))
          + btn('partial', 'ระบุเอง', 0, "tsCustom('" + id + "','" + d + "')", 'warn', !isHalf)
          + btn('postpone', 'เลื่อนวัน', 0, "tsPostpone('" + id + "','" + d + "')", 'pp')
          + (dec ? '<button class="ts-db del" onclick="tsClear(\'' + id + '\',\'' + d + '\')">ล้างคำตัดสิน</button>' : '')
          + '</div></div></div>'
          + (part ? '<div class="ts-tel" style="margin:5px 0 4px;line-height:1.45;font-family:inherit">ตัดสินเฉพาะ<b>คนที่ไม่ได้ไป ' + e(lostW) + '</b> &middot; อีก <b>' + e(goW) + '</b> ที่เดินทางจ่ายตามปกติ</div>' : '')
          + '<input id="ts-note-' + e(r.id) + '" class="ts-note" type="text" value="' + e(dec ? dec.note : '') + '" placeholder="+ หมายเหตุ / เลขอ้างอิง">'
          + penRow(r.id, d, e) + '</td>'   /* §tsPenFile (lk-inbox 661db8cc) · the decision's evidence files, from the server's penalty_files */
        + '<td class="c">' + penTag(r.id, d, e) + (dec
          /* §tsClean · on screen the result is one short chip (who / when in its tooltip); the print keeps the full wording (.ts-rfull) */
          ? '<span class="ts-chip g ts-rshort ts-noprint" data-ops-ts-done="1" title="' + e(decLbl(dec) + (dec.by ? ' · ' + dec.by : '') + (dec.at ? ' · ' + text(dec.at).slice(0, 16).replace('T', ' ') : '')) + '">ตัดสินแล้ว' + '</span>'
            + '<span class="ts-rfull"><span class="ts-chip ' + (DEC[dec.decision] || DEC.none)[1] + '">' + e(decLbl(dec)) + (dec.decision === 'postpone' ? '' : ' · ' + money(dec.amount)) + '</span>'
            + '<div class="ts-tel" style="margin-top:3px">' + e(dec.by || '') + (dec.at ? ' · ' + e(text(dec.at).slice(0, 16).replace('T', ' ')) : '') + '</div></span>'
          : '<span class="ts-chip r">รอตัดสิน</span>') + '</td></tr>';
    });
    // Moved-out bookings (server moved_rows, legacy §tsStrand): appended faded, in the same pier/route/VAT scope.
    var nUp = R.mv.filter(function(r){ return r.mvUp; }).length;   // §strandUpgrade
    var nMoved = R.movedListed ? R.mv.length - nUp : n(S.moved_trips);
    /* §tsUpHide (2026-12-10) · owner: "อันนี้ไม่ต้องโชว์ไหม เพราะในหน้า manifest ก็มีอยู่แล้วว่าอัปเกรด" · a route upgrade has nothing to decide
       here (no penalty, its money went with it) and the new route's Manifest already shows "⤴ Upgrade จาก …". Only date moves are listed;
       upgrades stay as the "อัปเกรดไปแล้ว N" count in the header. */
    R.mv.forEach(function(r){
      if(r.mvUp) return;
      body += '<tr class="ts-moved" data-ops-ts-moved="' + e(r.id) + '">'
        + '<td><span class="ts-vch">' + e(r.voucher) + '</span></td>'
        + '<td>' + agChip(r.b) + '</td>'
        + '<td><div class="ts-lead">' + e(r.b.lead_pax || '—') + '</div><div class="ts-tel">' + e(r.b.lead_phone || '') + '</div></td>'
        + '<td><span class="ts-chip p">' + (r.mvUp ? '&#8679; อัปเกรด ' : '&#10007; เลื่อนวัน ') + r.booked + '</span></td>'
        + '<td style="max-width:230px;color:var(--zn700)">' + e(r.mvWhy) + (r.routeId ? '<div class="ts-tel">' + e(routeName(r.routeId)) + '</div>' : '') + '</td>'
        + '<td class="r ts-mono" style="font-weight:800">&mdash;<div class="ts-tel" style="font-weight:400;margin-top:3px">' + (r.mvUp ? 'ยอดเงินไปอยู่กับเส้นทางใหม่แล้ว' : 'ยอดเงินไปอยู่กับวันใหม่แล้ว') + '</div></td>'
        + '<td class="ts-noprint"><button class="ts-db del" onclick="tsMvClear(\'' + q(r.id) + '\',\'' + q(dateOf()) + '\')" '
        + 'title="เอารายการนี้ออกจากใบปิดวัน · ใบจองกับการจัดรถของวันใหม่ไม่ถูกแตะ">ล้างออกจากใบนี้</button></td>'
        + '<td class="c"><span class="ts-chip p">' + (r.mvUp ? 'อัปเกรดแล้ว' : 'เลื่อนวันแล้ว') + '</span></td></tr>';
    });
    if(!R.movedListed && nMoved) body += '<tr class="ts-moved" data-ops-ts-needs="moved"><td colspan="8" style="color:var(--zn700)"><span class="ts-chip p">&#10007; เลื่อนวัน ' + nMoved + ' ใบ</span> '
      + 'ทั้งวัน &middot; รายชื่อใบที่เลื่อนออกไปยังไม่มีจากเซิร์ฟเวอร์</td></tr>';
    var pendList = (F.cases > cases.length) ? '<tr data-ops-ts-needs="cases"><td colspan="8" style="color:var(--am700)">เซิร์ฟเวอร์นับ ' + F.cases + ' เคส · ระบุใบได้ ' + cases.length + ' ใบ</td></tr>' : '';
    return '<div class="ts-sec ts-s02"><div class="ts-sech"><div>'
      + '<div class="ts-sect"><span class="ts-sn">02</span>ตัดสินค่าปรับ &middot; ยกเลิก / เลื่อนวัน'
        + (nMoved ? '<span class="ts-chip p" style="margin-left:9px;vertical-align:middle" title="ทั้งวัน">เลื่อนวันไปแล้ว ' + nMoved + '</span>' : '')
        + (nUp ? '<span class="ts-chip p" style="margin-left:6px;vertical-align:middle" title="ย้ายไปเส้นทางอื่นวันเดียวกัน · ดูรายชื่อได้ที่ Manifest ของเส้นทางใหม่ (⤴ Upgrade จาก …)">อัปเกรดไปแล้ว ' + nUp + '</span>' : '') + '</div>'
      + '<div class="ts-secd">เคสที่คนไม่ครบต้องตัดสินก่อนปิดวัน — เก็บเต็ม · เก็บบางส่วน · ไม่ชาร์จ · เลื่อนวัน</div></div>'
      + '<div class="ts-noprint s5-hd">'
        + (F.cases ? '<span class="ts-scr s5-cnt ' + (F.pend ? 'warn' : 'ok') + '" data-ts02="pend">รอตัดสิน ' + F.pend + '</span>'
          + '<span class="ts-scr s5-cnt" data-ts02="done">ตัดสินแล้ว ' + F.decided + '</span>'
          + '<span class="ts-scr s5-cnt" data-ts02="fine">เก็บค่าปรับได้ ' + money(F.charge) + '</span>' : '')
        + '<button class="ts-btn' + (onlyIssue ? ' on' : '') + '" onclick="tsToggleFilter()">' + (onlyIssue ? 'กำลังดูเฉพาะเคสมีปัญหา' : 'ดูเฉพาะเคสมีปัญหา') + '</button></div></div>'
      + '<div class="ts-card"><div class="ts-scroll"><table class="ts-tbl"><thead><tr>'
      + '<th>Voucher</th><th>Agency</th><th>ลูกค้า (lead)</th><th>เกิดอะไรหน้างาน</th><th>เหตุผล</th>'
      + '<th class="r">ราคาเต็ม</th><th class="ts-noprint">ตัดสิน</th><th class="c">ผล</th></tr></thead><tbody>'
      + (body + pendList || '<tr><td colspan="8" class="ts-empty">วันนี้ทุก booking เดินทางครบ · ไม่มีเคสต้องตัดสิน</td></tr>')
      + '</tbody></table></div></div></div>';
  }

  /* ── 03 เงินที่เก็บหน้างาน ── */
  var PM = { cash: ['เงินสด','e'], transfer: ['โอนเงิน','b'], card: ['บัตรเครดิต','p'] };
  /* §tsSaleItems (2026-11-25, UI parity N11) · section 03 per booking, as legacy tsSaleCell / mchips / the คนเก็บ column:
     one chip per on-tour sale ("Longtail Join ×2 ฿1,000 · คอม ฿300"), the sellers, a chip per pier payment and one per
     method of the collected sales tagged ขายเพิ่ม. All from the day's GET /v1/pier-money row (tour_sales[], payments[]):
     the server's items as they are, nothing worked out here. Without a pier-money row the summary chip stays. */
  function moneyRowOf(r, date){ var P = pierMoney(); return P && P.rowById ? P.rowById(r.id, date) : null; }
  function saleItems(row){
    return ((row && row.tour_sales) || []).map(function(s){
      var dup = !!s.pier_duplicate, cov = !!s.covered_by_pier || dup, done = s.settle === 'done';
      var m = cov ? 'pier' : (s.method || 'cash');
      return { id: s.id, t: text(s.service || 'ขายเพิ่ม'), qty: n(s.qty) || 1, amt: n(s.total), fee: n(s.fee), comm: n(s.commission), toCompany: n(s.to_company),
               method: m, who: text(s.seller), done: done, covered: cov, dup: dup,
               noSlip: done && !cov && m !== 'cash' && m !== 'cot' && !((s.slips || []).length) };
    });
  }
  /* §tsUpItems (2026-11-30) · owner: "หางยาวอัปเกรด มันไม่มีชื่อคนขาย" · an upgrade sold at the pier (Longtail Join → Charter, …)
     is in b.upgrades, not in the pier-money row's tour_sales, so section 03 showed only the server's "ขายเพิ่ม 1 รายการ" summary
     and "—" for the seller. Legacy tsSaleList listed upgrades with their seller (u.seller). One chip per upgrade, the same shape
     as a tour sale, for the sale cell and the seller column only: the money chips already count upgrades (upChips). */
  function upItems(row, b){
    var cov = (row && row.covered_upgrade_ids) || [];
    return ((b && b.upgrades) || []).filter(function(u){ return u && n(u.sell_price) > 0; }).map(function(u){
      /* §upPierPaid (2026-12-07, EXA-32528) · the server also lists an upgrade still "to collect" that the pier's เก็บเงิน already paid:
         it reads as collected at the pier ("เก็บที่ท่า"), not "รอเก็บ" beside "เก็บครบ" */
      var c = cov.indexOf(u.id) >= 0, m = c ? 'pier' : (u.method || 'cash');
      return { id: u.id, kind: 'up', t: text(u.label || 'Upgrade'), qty: 1, amt: n(u.sell_price), fee: c ? 0 : n(u.fee), comm: n(u.commission != null ? u.commission : Math.max(0, n(u.sell_price) - n(u.to_company))), toCompany: n(u.to_company),
               method: m, who: text(u.seller), done: !!u.collected || c, covered: c, dup: false,
               noSlip: !!u.collected && !c && m !== 'cash' && m !== 'cot' && !((u.slips || []).length) };
    });
  }
  function saleCellHtml(L){
    if(!L.length) return '<span style="color:var(--zn400)">&mdash;</span>';
    var PMS = { cash: 'สด', transfer: 'โอน', card: 'บัตร', cot: 'เก็บวันเดินทาง', pier: 'เก็บแล้วที่หน้าท่า (รวมอยู่ในเงินเก็บหน้าท่า)' };
    return '<div class="ts-sls">' + L.map(function(x){
      var tip = (x.qty > 1 ? 'จำนวน ' + x.qty + ' · ' : '') + (PMS[x.method] || x.method)
        + (x.comm > 0 ? ' · บริษัท ' + money(x.toCompany) + ' · คอม ' + money(x.comm) : '')
        + (x.fee > 0 ? ' · ค่าธรรมเนียมบัตร ' + money(x.fee) + ' · รูดจริง ' + money(x.amt + x.fee) : '')
        + (x.who ? ' · ' + x.who : '') + (x.done ? '' : ' · ยังไม่เก็บ') + (x.noSlip ? ' · ยังไม่มีสลิป' : '');
      return '<span class="ts-ao ' + (x.kind === 'up' ? 'ao-up' : 'ao-ex') + '" title="' + esc(tip) + '">' + esc(x.t) + (x.qty > 1 ? ' ×' + x.qty : '')
        + ' <b>' + money(x.amt) + '</b>'
        + (x.comm > 0 ? ' <i style="font-style:normal;opacity:.78">· คอม ' + money(x.comm) + '</i>' : '')
        + (x.fee > 0 ? ' <i style="font-style:normal;opacity:.72">+fee ' + money(x.fee) + '</i>' : '')
        + (x.done ? (x.covered ? ' <i style="font-style:normal;opacity:.75">เก็บที่ท่า</i>' : '') : ' <i style="font-style:normal;opacity:.75">รอเก็บ</i>')
        + (x.noSlip ? ' <i style="font-style:normal;color:#A32D2D">⚠</i>' : '') + '</span>';
    }).join('') + '</div>';
  }
  function whoCellHtml(row, L){
    var w = [];
    ((row && row.payments) || []).forEach(function(p){ var by = text(p.collected_by || p.by || p.recorded_by); if(by && w.indexOf(by) < 0) w.push(by); });
    L.forEach(function(x){ if(x.who && w.indexOf(x.who) < 0) w.push(x.who); });
    return w.length ? esc(w.join(' · ')) : '<span style="color:var(--zn400)">&mdash;</span>';
  }
  /* §tsUpChip (2026-11-28) · an upgrade ticked collected at check-in is money the pier took (the server counts it in
     collect_rows[].received), but it is neither a pier payment nor an on-tour sale, so section 03 showed "ยังไม่เก็บ" for a booking
     whose only money was that upgrade. One chip per method, as the sales'; an upgrade the pier payments already cover
     (covered_upgrade_ids, §exDupPier) is in the payment chips and is skipped; a COT one is not money taken yet. */
  function upChips(row, b){
    var cov = (row && row.covered_upgrade_ids) || [], by = {}, out = '';
    ((b && b.upgrades) || []).forEach(function(u){
      if(!u || !u.collected || !(n(u.sell_price) > 0) || cov.indexOf(u.id) >= 0) return;
      var m = u.method || 'cash'; if(m === 'cot') return;
      by[m] = (by[m] || 0) + n(u.sell_price);
    });
    Object.keys(by).forEach(function(k){ var x = PM[k] || ['อื่นๆ', 'n'];
      out += '<span class="ts-chip ' + x[1] + '" title="อัปเกรดที่เก็บเงินแล้วหน้างาน">' + x[0] + ' ' + money(by[k]) + ' <i style="font-style:normal;opacity:.7">อัปเกรด</i></span>'; });
    return out;
  }
  function rowChips(row, L, date, b){
    var out = upChips(row, b);
    ((row && row.payments) || []).filter(function(p){ return !p.deleted_at && (!p.service_date || p.service_date === date); }).forEach(function(p){
      var x = PM[p.method || 'cash'] || ['อื่นๆ', 'n'];
      out += '<span class="ts-chip ' + x[1] + '">' + x[0] + ' ' + money(p.amount) + (n(p.fee) > 0 ? ' <i style="font-style:normal;opacity:.7">+fee ' + money(p.fee) + '</i>' : '') + '</span>';
    });
    var by = {};
    L.forEach(function(x){ if(!x.done || x.covered) return; by[x.method] = (by[x.method] || 0) + x.amt; });
    Object.keys(by).forEach(function(k){ var x = PM[k] || ['อื่นๆ', 'n'];
      out += '<span class="ts-chip ' + x[1] + '" title="เงินจากของที่ขายเพิ่มหน้างาน">' + x[0] + ' ' + money(by[k]) + ' <i style="font-style:normal;opacity:.7">ขายเพิ่ม</i></span>'; });
    return out;
  }
  /* §tsInvSlip (UI parity N11) · the Manifest's "📎 สลิปบิล" and "Proforma · dd/mm/yyyy": the slips and last payment day of the
     booking's invoice (legacy tsInvSlips / tsProformaPaidDate read SB_PAYMENTS). GET /v1/invoices/{id} carries booking_ids and
     payments[] {paid_on, amount, slips}; each invoice of the day is read once, then the screen is drawn again. Slips are shown
     for an invoice of this booking alone, as legacy does. */
  var INV = {}, invAsked = {};
  function invDetail(b){
    var iv = b && b.invoice; if(!iv || !iv.id) return null;
    if(INV[iv.id]) return INV[iv.id];
    if(!invAsked[iv.id]){
      invAsked[iv.id] = 1;
      O.get('/v1/invoices/' + encodeURIComponent(iv.id)).then(function(j){ INV[iv.id] = j || {}; invRedraw(); }, function(){ INV[iv.id] = {}; });
    }
    return null;
  }
  var invTimer = null;
  function invRepaint(){ if(O.activeView() === 'travelsum' && typeof window.renderTravelSum === 'function'){ last = {}; window.renderTravelSum(); } }
  function invRedraw(){
    if(invTimer) return;
    invTimer = setTimeout(function(){ invTimer = null; if(O.whenFree) O.whenFree(invRepaint); else invRepaint(); }, 250);
  }
  function invPays(d){ return ((d && d.payments) || []).filter(function(p){ return p && !p.deleted_at && n(p.amount) > 0; }); }
  function dTH(v){ var d = text(v).slice(0, 10).split('-'); return d.length === 3 ? d[2] + '/' + d[1] + '/' + d[0] : ''; }
  function proformaDate(b){
    var ps = invPays(invDetail(b)).filter(function(p){ return p.paid_on; }).sort(function(a, z){ return text(a.paid_on).localeCompare(text(z.paid_on)); });
    return ps.length ? dTH(ps[ps.length - 1].paid_on) : '';
  }
  function invSlipChip(b){
    var d = invDetail(b), seen = {}, list = [];
    if(d && Array.isArray(d.booking_ids) && d.booking_ids.length === 1)
      invPays(d).forEach(function(p){ (p.slips || []).forEach(function(f){ if(f && f.id && !seen[f.id]){ seen[f.id] = 1; list.push(f); } }); });
    /* §tsBkSlip (2026-12-10) · owner: "มีสลิปการโอน จะสามารถกดดูได้ยังไง" · a slip attached to the booking itself (POST /v1/bookings/:id/slips,
       e.g. BK-26112683-BPJ5: invoice payment has no slip, the two transfer slips sit on b.slips) was only in the printed slip pack.
       It belongs to this booking whatever the invoice covers, so it joins the same clickable chip. The server keeps no name/mime for it:
       a transfer slip is a photo, so it opens as one (the viewer's "เปิดแท็บใหม่" still opens anything else). */
    var nInv = list.length;
    (b && b.slips || []).forEach(function(s){ var id = s && (s.attachment_id || s.attachmentId); if(id && !seen[id]){ seen[id] = 1; list.push({ id: id, name: 'สลิปแนบใบจอง', mime: 'image/jpeg' }); } });
    if(!list.length) return '';
    var t = nInv ? 'สลิปจ่ายผ่านบิล' + (d && d.number ? ' ' + d.number : '') : 'สลิปที่แนบกับใบจอง', mark = call('laSlipClickAttr', [list, t], '');
    if(!mark) return '';
    return '<span class="ts-slipok ts-invslip" style="cursor:pointer" ' + mark + ' title="' + esc(t + ' · ' + list.length + ' ไฟล์ · กดเพื่อเปิดดู') + '">&#128206; ' + (nInv ? 'สลิปบิล' : 'สลิป') + (list.length > 1 ? ' ' + list.length : '') + '</span>';
  }
  function payChips(c){
    var rc = c.received || {}, out = '';
    ['cash','transfer','card'].forEach(function(k){ if(n(rc[k]) > 0) out += '<span class="ts-chip ' + PM[k][1] + '">' + PM[k][0] + ' ' + money(rc[k]) + '</span>'; });
    return out;
  }
  /* §tsSlipAdd / §cotSlip (2026-10-20) · attach a slip from the Travel Summary.
     Pier payments and on-tour sales: the file goes up through pckSlipUpload (38-ops-attachments, POST /v1/attachments),
     then is named to the server: POST /v1/bookings/:id/pier-payments/:pid/slips {slip_ids} or
     PATCH /v1/bookings/:id/tour-sales/:sid {slip_ids} (the full list: the server replaces it).
     COT decisions: PUT /v1/bookings/:id/cot-decisions/:date with the decision as it stands plus slip_ids.
     The payments and sales (with their ids and slips) come from GET /v1/pier-money?date= (44-ops-pier-money). */
  function pierMoney(){ return window.laOpsPierMoney || null; }
  function enc(v){ return encodeURIComponent(text(v)); }
  function slipIdsOf(list){ return (list || []).map(function(s){ return s && s.id; }).filter(Boolean); }
  function slipLabel(has, lb, kind, bkId, itemId){
    var e = esc;
    return '<label class="ts-slipb" data-ops-ts-slip="' + e(kind) + '" title="' + e('แนบสลิป · ' + lb) + '">&#128206; ' + (has ? 'เพิ่มสลิป' : 'แนบสลิป ' + e(lb))
      + '<input type="file" accept="image/*,application/pdf" style="display:none" onchange="tsSlipPick(\'' + kind + '\',\'' + q(bkId) + '\',\'' + q(itemId) + '\',this)"></label>';
  }
  function slipSeen(slips, lb){
    var mark = call('laSlipClickAttr', [slips, lb], '');
    return '<span class="ts-slipok"' + (mark ? ' style="cursor:pointer" ' + mark : '') + ' title="' + esc('มีสลิปแล้ว ' + slips.length + ' ใบ') + '">&#128206; สลิป ' + slips.length + ' ใบ</span>';
  }
  /* one block per non-cash payment / collected sale of the booking that day */
  function slipCell(r, date){
    var P = pierMoney(), row = P && P.rowById ? P.rowById(r.id, date) : null; if(!row) return '';
    var h = '', PMN = { transfer: 'โอน', card: 'บัตร' };
    (row.payments || []).filter(function(p){ return !p.deleted_at && p.service_date === date && p.method !== 'cash'; }).forEach(function(p){
      var lb = (PMN[p.method] || p.method) + ' ' + money(p.amount), has = (p.slips || []).length > 0;
      h += '<div class="ts-slips" data-ops-ts-payslip="' + esc(p.id) + '">' + (has ? slipSeen(p.slips, lb) : '') + slipLabel(has, lb, 'p', r.id, p.id) + '</div>';
    });
    /* §exDupPier · a sale saved as transfer/card whose money the pier row already holds is counted once; "แก้ให้" sets it back to collected-at-pier */
    (row.tour_sales || []).filter(function(s){ return s.pier_duplicate; }).forEach(function(s){
      h += '<div class="ts-slips" data-ops-ts-exdup="' + esc(s.id) + '"><span class="ts-chip a" title="' + esc('รายการนี้เคยเป็นแบบเก็บวันเดินทาง หน้าท่าเก็บเงินไปแล้ว แล้วถูกแก้เป็น' + (PMN[s.method] || s.method) + 'ซ้ำอีกที ระบบนับเงินก้อนนี้ครั้งเดียว') + '">'
        + esc(s.service || 'Extra') + ' ' + money(s.total) + ' · ซ้ำกับเงินหน้าท่า <a href="javascript:void 0" onclick="tsExDupFix(\'ex\',\'' + esc(s.id) + '\',\'' + esc(r.id) + '\')" style="color:inherit;font-weight:800;text-decoration:underline">แก้ให้</a></span></div>';
    });
    (row.tour_sales || []).filter(function(s){ return s.settle === 'done' && !s.covered_by_pier && !s.pier_duplicate && s.method !== 'cash' && s.method !== 'cot'; }).forEach(function(s){
      var lb = 'ขายเพิ่ม ' + (PMN[s.method] || s.method) + ' ' + money(s.total), has = (s.slips || []).length > 0;
      h += '<div class="ts-slips" data-ops-ts-saleslip="' + esc(s.id) + '">' + (has ? slipSeen(s.slips, lb) : '') + slipLabel(has, lb, 'x', r.id, s.id) + '</div>';
    });
    return h;
  }
  function cotSlipRow(r, dec){
    var ss = (dec && dec.slips) || [], lb = 'สลิป COT', id = q(r.id), date = dateOf();
    var add = '<label class="ts-slipb" data-ops-ts-cotslip="1" title="' + esc('แนบสลิป · ' + lb) + '">&#128206; ' + (ss.length ? 'เพิ่มสลิป' : 'แนบสลิป')
      + '<input type="file" accept="image/*,application/pdf" style="display:none" onchange="tsCotSlipPick(\'' + id + '\',\'' + date + '\',this)"></label>';
    var seen = ss.length ? slipSeen(ss, lb) + '<a class="ts-slipx" onclick="tsCotSlipDrop(\'' + id + '\',\'' + date + '\')" title="ปลดสลิปออก" style="color:var(--rs700);cursor:pointer;font-size:11px;font-weight:800;align-self:center">&times;</a>' : '';
    return '<div class="ts-slips" data-ops-ts-cotslips="1">' + seen + add + '</div>';
  }
  function pickedFile(inp){ var f = (inp && inp.files && inp.files[0]) || null; if(inp) inp.value = ''; return f; }
  function redraw(){ last = {}; var T = O.travelRows; if(T && T.clear) T.clear(); if(typeof window.renderTravelSum === 'function') window.renderTravelSum(); }
  function dropUpload(id){ var A = window.laOpsAttachments; if(A && A.remove) return A.remove(id).then(null, function(){}); return Promise.resolve(); }
  /* upload, then link; a refused link removes the upload again. send(bk, attachmentId, pierMoneyRow) does the server call */
  function uploadAndLink(f, bkId, date, send, kind){
    if(typeof window.pckSlipUpload !== 'function'){ alert('Slips cannot be attached on this page.'); return; }
    window.pckSlipUpload(f, bkId, function(meta){
      var P = pierMoney(), row = P && P.rowById ? P.rowById(bkId, date) : null;
      var bk = { id: bkId, opsId: bkId, opsVersion: row && row.version != null ? row.version : null };
      return O.queue(function(){ return send(bk, meta.id, row); }).then(function(){
        O.wrote(kind);
        return Promise.resolve(P && P.loadDay ? P.loadDay(date, true) : null).then(redraw, redraw);
      }, function(e){
        O.fail('Slip was not attached', e);
        return dropUpload(meta.id).then(function(){ if(P && P.loadDay) P.loadDay(date, true); });
      });
    });
  }
  function slipPick(kind, bkId, itemId, inp){
    var f = pickedFile(inp); if(!f) return;
    var date = dateOf(), base = '/v1/bookings/' + enc(bkId);
    if(kind === 'p') return uploadAndLink(f, bkId, date, function(bk, id){ return O.bookingWrite('POST', base + '/pier-payments/' + enc(itemId) + '/slips', bk, { slip_ids: [id] }); }, 'ts-pier-slip');
    return uploadAndLink(f, bkId, date, function(bk, id, row){
      var sale = ((row && row.tour_sales) || []).filter(function(s){ return s.id === itemId; })[0];
      return O.bookingWrite('PATCH', base + '/tour-sales/' + enc(itemId), bk, { slip_ids: slipIdsOf(sale && sale.slips).concat([id]) });
    }, 'ts-sale-slip');
  }
  function cotDecisionOf(bkId, date){ var T = O.travelRows, a = T && T.afterRow ? T.afterRow(date, bkId) : null; return { row: a, dec: a && a.cot && a.cot.decision || null }; }
  /* the decision as it stands, so the PUT changes the slips only */
  function cotBody(dec, ids){
    var b = { mode: dec.mode, slip_ids: ids };
    if(dec.ref != null && dec.ref !== '') b.ref = dec.ref;
    if(dec.mode === 'part' || dec.mode === 'nocol') b.deduct = n(dec.deduct);
    if(dec.mode === 'part') b.payout = n(dec.payout);
    return b;
  }
  function cotWrite(bkId, date, cur, ids, title){
    var bk = { id: bkId, opsId: bkId, opsVersion: cur.row && cur.row.version != null ? cur.row.version : null };
    return O.queue(function(){ return O.bookingWrite('PUT', '/v1/bookings/' + enc(bkId) + '/cot-decisions/' + enc(date), bk, cotBody(cur.dec, ids)); }).then(function(){
      O.wrote('cot-slip'); redraw();
    }, function(e){ O.fail(title, e); throw e; });
  }
  /* the 20 s change poll empties the roster cache, so the decision is read again first (as afterWrite in 57 does) */
  function cotCurrent(bkId, date){
    var T = O.travelRows;
    return (T && T.load ? T.load(date).catch(function(){}) : Promise.resolve()).then(function(){ return cotDecisionOf(bkId, date); });
  }
  function cotSlipPick(bkId, date, inp){
    var f = pickedFile(inp); if(!f) return;
    return cotCurrent(bkId, date).then(function(cur){
      if(!cur.dec){ alert('Pick how this COT is handled first, then attach the slip.'); return; }
      if(typeof window.pckSlipUpload !== 'function'){ alert('Slips cannot be attached on this page.'); return; }
      window.pckSlipUpload(f, bkId, function(meta){
        return cotWrite(bkId, date, cur, slipIdsOf(cur.dec.slips).concat([meta.id]), 'Slip was not attached').then(null, function(){ return dropUpload(meta.id); });
      });
    });
  }
  function cotSlipDrop(bkId, date){
    return cotCurrent(bkId, date).then(function(cur){
      if(!cur.dec || !(cur.dec.slips || []).length) return;
      if(typeof window.confirm === 'function' && !window.confirm('Remove ' + cur.dec.slips.length + ' slip(s) from this decision? (The files stay in the booking documents.)')) return;
      return cotWrite(bkId, date, cur, [], 'Slip was not removed').then(null, function(){});
    });
  }
  function cotCell(r){
    var c = r.c, cot = managementAmount(c);
    if(!(cot > 0)) return '<span style="color:var(--zn400)">&mdash;</span>';
    var sum = '', e = esc, id = q(r.id), dec = r.dec, mode = dec ? dec.mode : '', a = r.a && r.a.cot;
    var sug = c.not_counted ? 'nocol' : ((a && a.suggested_mode) || 'full');
    var receipt = c.management_source === 'pier_collection';
    var MODES = [['full','หักทั้งก้อน'],['part','บางส่วน'],['none','ไม่หัก'],['payout','โอนออก'],['nocol','เก็บไม่ได้']];
    var h = c.management_source === 'pier_collection' ? '<div class="ts-tel">ยอดรับหน้าท่า ' + money(cot) + ' · ไม่หักบิลเอเยนต์</div>' : '';
    h += MODES.map(function(mm){
      var on = mode === mm[0], isSug = !mode && mm[0] === sug;
      return '<button class="ts-db' + (on ? ' pick' : '') + (isSug ? ' sug' : '') + (mm[0] === 'nocol' ? ' nocol' : '') + '" data-ops-ts-cotmode="' + mm[0] + '"'
        + ' onclick="laOps.travelRows.cotPick(\'' + id + '\',\'' + mm[0] + '\')">' + mm[1] + '</button>';
    }).join('');
    var by = dec ? ' <span class="ts-by"><span style="color:var(--zn400)">&middot; ' + e(dec.by || '') + (dec.at ? ' ' + e(text(dec.at).slice(5, 10)) : '') + '</span>'
      + ' <a onclick="laOps.travelRows.cotClear(\'' + id + '\')" style="color:var(--rs700);cursor:pointer;margin-left:5px">ล้าง</a></span>' : '';
    /* §cotSplit · the split of a "part" decision: in the row while it is not split yet (just picked, typed but not saved, or still deduct-all),
       in the list behind "แก้ไข" once it is saved */
    var splitRow = '';
    if(mode === 'part'){
      var TR = O.travelRows, draft = TR.cotSplitOf(dateOf(), r.id);
      var dv = draft && draft.d != null ? draft.d : n(dec.deduct), pv = draft && draft.p != null ? draft.p : n(dec.payout);
      var on2 = ' style="border:1px solid #AEB6CC !important;border-radius:6px;background:#fff !important;padding:2px 6px !important" inputmode="numeric" oninput="laOps.travelRows.cotSplitType(\'' + id + '\',' + cot + ')" onkeydown="if(event.key===\'Enter\'){event.preventDefault();laOps.travelRows.cotSplitSave(\'' + id + '\',' + cot + ')}"';
      var form = '<span>' + (receipt ? 'จัดสรร' : 'หัก') + '</span><input id="ts-cotd-' + e(r.id) + '" class="ts-cotamt" value="' + e(dv) + '"' + on2 + '>'
        + '<span>โอนออก</span><input id="ts-cotp-' + e(r.id) + '" class="ts-cotamt" value="' + e(pv) + '"' + on2 + '>'
        + '<button type="button" id="ts-cotsv-' + e(r.id) + '" onclick="laOps.travelRows.cotSplitSave(\'' + id + '\',' + cot + ')" style="border:0;background:#000F4C;color:#fff;border-radius:999px;padding:3px 11px;font-size:11px !important;line-height:1.4;font-weight:700;font-family:inherit;cursor:pointer">บันทึก</button>'
        + '<span id="ts-cotl-' + e(r.id) + '" style="flex-basis:100%">' + TR.cotSplitLeft(cot, String(dv).replace(/[^0-9.]/g, ''), String(pv).replace(/[^0-9.]/g, '')) + '</span>';
      if(draft || (n(dec.deduct) >= cot && !(n(dec.payout) > 0))) splitRow = '<div class="ts-noprint" data-ops-ts-split="1" style="flex-basis:100%;display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center;font-size:10.5px;color:var(--zn500)">' + form + '</div>';
      else h += '<div class="ts-cotp">' + form + '</div>';
    }
    if(mode === 'nocol' || (!mode && sug === 'nocol')){
      var why = mode === 'nocol' ? text(dec.ref) : (O.travelRows ? O.travelRows.whySuggestion(r) : '');
      h += '<input id="ts-cotr-' + e(r.id) + '" data-ops-ts-cotreason="1" class="ts-note" type="text" value="' + e(why) + '" placeholder="เก็บไม่ได้เพราะอะไร"'
        + (mode ? ' onchange="laOps.travelRows.cotRef(\'' + id + '\')"' : '') + '>';
    } else if(mode) h += '<input id="ts-cotr-' + e(r.id) + '" class="ts-note" type="text" value="' + e(dec.ref || '') + '" placeholder="เลขอ้างอิงการโอน" onchange="laOps.travelRows.cotRef(\'' + id + '\')">';
    if(mode === 'nocol'){
      /* §cotPart · could not collect may be only part of it: the amount collected (deducted from the bill) is typed, the rest is what was not collected */
      var ncd = Math.min(cot, n(dec.deduct)), nca = Math.max(0, cot - ncd);
      h += '<div class="ts-cotp"><span>' + (receipt ? 'เก็บได้/จัดสรร' : 'เก็บได้/หักบิล') + '</span><input id="ts-cotd-' + e(r.id) + '" class="ts-cotamt" value="' + ncd + '" title="' + (receipt ? 'ยอดที่จัดสรรจากเงินรับหน้าท่า · ไม่หักบิลเอเยนต์' : 'ยอดที่เก็บได้จริง (หักบิล agent) · ที่เหลือของ COT = เก็บไม่ได้') + '" onchange="laOps.travelRows.cotAmt(\'' + id + '\')">'
        + '<span>เก็บไม่ได้</span><b style="color:var(--rs700);font-family:\'DM Mono\',monospace">' + money(nca) + '</b></div>';
    }
    if(mode === 'nocol') sum = '<div class="ts-cotsum">' + (ncd > 0 ? '<b style="color:var(--bl700)">' + (receipt ? 'จัดสรร ' : 'หักบิล ') + money(ncd) + '</b> &middot; ' : '') + '<b style="color:var(--rs700)">&#10007; เก็บไม่ได้ ' + money(nca) + '</b>'
      + (dec.ref ? ' <span style="color:var(--zn700)">&middot; ' + e(dec.ref) + '</span>' : ' <span style="color:var(--am700);font-weight:700">&middot; ยังไม่ระบุเหตุผล</span>') + by + '</div>';
    else if(mode){
      var L = [], keep = n(dec.kept != null ? dec.kept : cot - n(dec.deduct) - n(dec.payout));
      if(n(dec.deduct) > 0) L.push('<b style="color:var(--bl700)">' + (receipt ? 'จัดสรร ' : 'หักบิล ') + money(dec.deduct) + '</b>');
      if(n(dec.payout) > 0) L.push('<b style="color:var(--pu700)">โอนออก ' + money(dec.payout) + '</b>');
      if(keep > 0) L.push('บริษัทรับไว้ ' + money(keep));
      sum = '<div class="ts-cotsum">' + (dec.over ? '<span style="color:var(--rs700);font-weight:800">&#9888; หัก+โอนออก เกินยอด COT</span>' + by : (splitRow ? '<b style="color:var(--am700)">บางส่วน</b> &middot; ' : '') + (L.join(' &middot; ') || 'ไม่หักจากบิล') + by) + '</div>';
    } else sum = '<div class="ts-cotsum' + (c.not_counted ? '' : ' ts-cotwait') + '" style="color:var(--am700);font-weight:700">&#9888; ' + (c.not_counted ? 'ลูกค้าไม่ได้เดินทาง · ต้องระบุว่าเก็บไม่ได้เพราะอะไร' : 'ยังไม่ตัดสิน') + '</div>';
    if(mode) h += cotSlipRow(r, dec) + '<a class="ts-ddclr ts-noprint" onclick="laOps.travelRows.cotClear(\'' + id + '\')">ล้างคำตัดสิน</a>';
    /* §tsRedo · the choices, amounts, reference and slip live in one drop-down; the cell itself shows the outcome and "แก้ไข" */
    var head = mode ? sum + '<a class="ts-dde ts-noprint" data-ops-ts-edit="1" onclick="tsDdToggle(this)">แก้ไข</a>'
      : '<button type="button" class="ts-ddb ts-noprint" data-ops-ts-edit="1" onclick="tsDdToggle(this)">เลือกวิธีจัดการ <i>&#9662;</i></button>' + sum;
    return '<div class="ts-dd' + (mode ? '' : ' todo') + '">' + head + splitRow + '<div class="ts-ddm">' + h + '</div></div>';
    return h;
  }
  /* ── §vsPay (2026-11-29) · เงินจากจุดแวะ (+ จุดแวะ ที่ตั้งเก็บเงินไว้) ──
     Legacy renderTravelSum listed the day's stop charges under section 03 with a "✓ เก็บแล้ว" button, and counted only the
     ones the pier collects: collected → cash / transfer, not yet → ค้าง. A driver's or an office transfer is listed but never
     counted in the pier drawer. This screen had dropped both, so a charge typed on the stop form was saved and seen nowhere.
     The rows are legacy tsStopPays over VAN_STOPS (same scope filter as legacy); this screen loads the day's stops itself,
     since only the van screens did before. The van groups are read first so each stop knows its van's name. */
  var stopRead = {}, stopSig = {};                // date -> { at, ok, busy } · date -> rows signature last painted
  function stopSigOf(P){ return (P || []).map(function(x){ return x.k + ':' + x.amt + ':' + x.who + ':' + x.method + ':' + (x.got ? 1 : 0); }).join('|'); }
  function stopPays(date){ var r = stopRead[date]; if(!r || !r.ok) return null; var P = call('tsStopPays', [date], []); return Array.isArray(P) ? P : []; }
  function loadStopsFor(date){
    var VJ = O.vanJobs; if(!VJ || !VJ.loadStops || !date) return;
    var r = stopRead[date]; if(r && (r.busy || Date.now() - r.at < 30000)) return;
    var had = !!(r && r.ok);
    stopRead[date] = { at: Date.now(), ok: had, busy: true };
    var groups = (O.vans && O.vans.loadDay) ? Promise.resolve(O.vans.loadDay(date)).then(null, function(){}) : Promise.resolve();
    groups.then(function(){ return VJ.loadStops(date); }).then(function(){
      stopRead[date] = { at: Date.now(), ok: true, busy: false };
      if(stopSigOf(stopPays(date)) === stopSig[date]) return;
      if(dateOf() === date && last[date] && O.activeView() === 'travelsum'){ var h = document.getElementById('travelsum-host'); if(h) paint(h, last[date]); }
    }, function(e){
      stopRead[date] = { at: Date.now(), ok: had, busy: false };
      try{ console.warn('[ops] Travel Summary · van stops did not load · ' + (e && e.message)); }catch(_){}
    });
  }
  /* The server's day totals are booking money; if it ever reports stop charges itself, they are not added a second time. */
  function serverCountsStops(S){ var m = (S && S.money) || {}; return Object.keys(m).some(function(k){ return /stop/i.test(k); }) || !!(S && S.stop_pays); }
  function addStops(F, P, S){
    if(!P || !P.length || serverCountsStops(S)) return;
    P.forEach(function(x){
      if(x.who !== 'pier') return;
      if(x.got){ if(x.method === 'transfer') F.tf += x.amt; else F.cash += x.amt; } else F.due += x.amt;
    });
    F.tin = F.cash + F.tf + F.card; F.net = Math.max(0, F.tin - F.out);
  }
  function stopTableHtml(P){
    if(!P || !P.length) return '';
    var e = esc, tot = 0, got = 0, due = 0, other = 0;
    P.forEach(function(x){ tot += x.amt; if(x.who !== 'pier') other += x.amt; else if(x.got) got += x.amt; else due += x.amt; });
    var rows = P.map(function(x){
      var s0 = x.s || {}, pay = s0.pay || {}, vn = s0.vanId ? vanName(s0.vanId) : '—';
      var who = { pier: 'หน้าท่า', driver: 'คนขับ', office: 'โอนเข้าบริษัท' }[x.who] || x.who, mth = { cash: 'เงินสด', transfer: 'โอนเงิน' }[x.method] || x.method;
      var k = e(text(x.k).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
      var st = x.got
        ? '<span class="ts-chip g">เก็บแล้ว' + (pay.gotBy ? ' &middot; ' + e(pay.gotBy) : '') + '</span> <button type="button" class="ts-noprint" onclick="tsStopGot(\'' + k + '\',false)" style="border:0;background:transparent;color:#6B7280;cursor:pointer;font-size:11px">ยกเลิก</button>'
        : '<button type="button" onclick="tsStopGot(\'' + k + '\',true)" style="border:1px solid #0F766E;background:#fff;color:#0F766E;border-radius:7px;padding:3px 10px;font-family:inherit;font-size:12px;font-weight:700;cursor:pointer">&#10003; เก็บแล้ว</button>';
      return '<tr data-ops-ts-stop="' + e(x.k) + '"><td><b>' + e(s0.label || '') + '</b><div class="ts-tel">' + (s0.kind === 'cargo' ? 'ของ' : 'คนติดรถ ' + (+s0.pax || 0) + ' คน')
          + (s0.place ? ' &middot; ' + e(s0.place) : '') + (s0.time ? ' &middot; ' + e(s0.time) : '') + '</div></td>'
        + '<td>' + e(routeName(x.routeId)) + '<div class="ts-tel">' + e(vn) + '</div></td><td>' + e(who) + '</td><td>' + e(mth) + '</td>'
        + '<td class="r ts-mono"><b>' + money(x.amt) + '</b></td><td class="c">' + st + '</td></tr>';
    }).join('');
    return '<div class="ts-card" data-ts-vspay="1" style="margin-top:12px"><div style="padding:10px 14px 4px;font-weight:800;font-size:13px">&#128205; เงินจากจุดแวะ (ไม่ใช่ลูกค้า)'
      + ' <span style="font-weight:600;color:var(--ink3,#6B7280);font-size:12px">&middot; ' + P.length + ' รายการ &middot; ' + money(tot)
      + (got ? ' &middot; หน้าท่าเก็บแล้ว ' + money(got) : '') + (due ? ' &middot; หน้าท่ายังไม่เก็บ ' + money(due) : '') + (other ? ' &middot; คนขับ/โอน ' + money(other) + ' ไม่นับในลิ้นชัก' : '') + '</span></div>'
      + '<div class="ts-scroll"><table class="ts-tbl"><thead><tr><th>จุดแวะ</th><th>เส้นทาง &middot; รถ</th><th>คนเก็บ</th><th>วิธีรับเงิน</th><th class="r">ยอด</th><th class="c">สถานะ</th></tr></thead><tbody>'
      + rows + '</tbody></table></div></div>';
  }
  function s03Html(R, F, S, SP){
    var e = esc, closed = R.all.filter(function(r){ return r.c && r.c.management_closed === true; }).length;
    var rows = R.all.filter(function(r){ return r.c && r.c.management_closed !== true; }), mbody = '', cotNoList = [];
    rows.forEach(function(r){
      var b = r.b, c = r.c, t = r.t, van = vanOf(t), boat = boatOf(t), dec = r.dec;
      var noCol = dec && dec.mode === 'nocol';
      var noColAmt = noCol ? Math.max(0, managementAmount(c) - Math.min(managementAmount(c), n(dec.deduct))) : 0;   /* §cotPart */
      if(noCol && noColAmt > 0) cotNoList.push({ code: r.voucher, amt: noColAmt, why: dec.ref || '' });
      var mrow = moneyRowOf(r, S.date), items = saleItems(mrow), shown = items.concat(upItems(mrow, b));   // §tsSaleItems · §tsUpItems
      var chips = (mrow ? rowChips(mrow, items, S.date, b) : payChips(c)) || (n(c.billed) > 0 ? '<span class="ts-chip g">&#10003; จ่ายผ่านบิล</span>' : '<span class="ts-chip n">ยังไม่เก็บ</span>');
      if(n(c.no_slip) > 0) chips += '<span class="ts-chip a" title="โอน/บัตรที่ยังไม่แนบสลิป · รวมของที่ขายเพิ่ม">ขาดสลิป ' + n(c.no_slip) + '</span>';
      var parts = []; if(n(c.cot) > 0) parts.push('COT ' + money(c.cot)); if(n(c.b2c_balance) > 0) parts.push('ค้าง ' + money(c.b2c_balance)); if(n(c.upgrades_due) > 0) parts.push('upgrade ' + money(c.upgrades_due));
      if(n(c.reschedule_due) > 0) parts.push('ค่าเลื่อนวัน ' + money(c.reschedule_due));
      var sl = c.sales || {}, sale = shown.length ? saleCellHtml(shown) + (!mrow && n(sl.count) > shown.length ? '<span class="ts-ao ao-ex">ขายเพิ่ม ' + (n(sl.count) - shown.length) + ' รายการ</span>' : '') : n(sl.total) > 0 ? '<span class="ts-ao ao-ex">ขายเพิ่ม ' + n(sl.count) + ' รายการ <b>+' + money(sl.total) + '</b></span>' + (n(sl.due) > 0 ? '<div class="ts-tel">รอเก็บ ' + money(sl.due) + '</div>' : '') : '<span style="color:var(--zn400)">&mdash;</span>';
      var cx = !!c.not_counted;
      mbody += '<tr class="' + (cx ? 'ts-cxl' : (n(c.due) > 0 ? 'need' : '')) + '" data-ops-ts-collect="' + e(r.id) + '">'
        + '<td><span class="ts-vch">' + e(r.voucher) + '</span></td>'
        + '<td>' + agChip(b) + '</td>'
        + '<td><div class="ts-lead">' + e(b.lead_pax || '—') + '</div><div class="ts-tel">' + e(b.lead_phone || '') + '</div></td>'
        + '<td><div style="font-size:11px">' + e(b.hotel_name || '—') + '</div><div class="ts-tel">' + (van ? e(vanName(van)) : 'มาเอง') + (boat ? ' · ' + e(boatName(boat)) : '') + '</div></td>'
        + '<td class="ts-aocol">' + sale + '</td>'
        + '<td class="ts-mono" style="font-size:10.5px">' + whoCellHtml(mrow, shown) + '</td>'
        + '<td>' + chips + slipCell(r, S.date) + '</td>'
        + '<td class="r ts-mono" style="font-weight:800">' + (cx ? '<span style="text-decoration:line-through;opacity:.45">' + money(c.target) + '</span>' : money(c.target))
          + '<div class="ts-tel">' + (cx ? 'ไม่นับ · เก็บไม่ได้' : e(parts.join(' · '))) + '</div></td>'
        + '<td>' + (n(c.cot) > 0 ? (text(b.cash_on_tour_note).trim() ? '<div class="ts-cotn">' + e(text(b.cash_on_tour_note).trim()) + '</div>' : '<div class="ts-cotn empty">ไม่มีโน้ต</div>') : '<span style="color:var(--zn400)">—</span>') + '</td>'
        + '<td class="ts-cotcol">' + cotCell(r) + '</td>'
        + '<td class="c">' + (cx
          ? '<span class="ts-chip r">' + (c.not_counted === 'cxl' ? 'ยกเลิกหน้างาน' : 'ไม่มา') + '</span><div class="ts-tel" style="margin-top:3px">ไม่นับเข้ายอดวันนี้</div>'
          : n(c.due) > 0 ? '<span class="ts-chip a">รอเก็บ ' + money(c.due) + '</span>'
          : noCol && noColAmt > 0 ? '<span class="ts-chip r">เก็บไม่ได้ ' + money(noColAmt) + '</span>'
          : (n(c.target) <= 0 && n(c.paid) <= 0 && n(sl.got) > 0) ? '<span class="ts-chip g">ขายเพิ่ม ' + money(sl.got) + '</span>'
          : (n(c.target) <= 0 && n(c.paid) <= 0 && n(sl.due) > 0) ? ''
          : '<span class="ts-chip g">เก็บครบ ' + money(c.paid) + '</span>')
          + (n(sl.due) > 0 ? '<div style="margin-top:3px"><span class="ts-chip a">ขายเพิ่ม รอเก็บ ' + money(sl.due) + '</span></div>' : '') + '</td></tr>';
    });
    var M = { cash: F.cash, tf: F.tf, card: F.card, tin: F.tin, comm: F.comm, out: F.out, net: F.net, due: F.due, saleDue: F.saleDue, fee: F.fee, deduct: F.deduct,
      cotAll: F.cotAll, cotLeft: F.cotLeft, cotNo: F.cotNo, nCotNo: F.nCotNo, cotNoList: cotNoList, nRows: rows.length };
    return '<div class="ts-sec ts-s03"><div class="ts-sech"><div>'
      + '<div class="ts-sect"><span class="ts-sn">03</span>เงินที่เก็บหน้างาน &middot; แยกตามวิธีรับเงิน</div>'
      + '<div class="ts-secd">รวมทุกยอดที่ต้องเก็บวันนี้ — Cash on Tour · ยอดค้าง · upgrade — และของที่ขายเพิ่มหน้างาน · จัดการเงินรวมยอดรับหน้าท่า B2C</div></div>'
      + '<div class="ts-scr ts-noprint s5-hd"><span class="s5-cnt">ต้องเก็บวันนี้ ' + money(F.target) + '</span>'
        + (F.nSale ? '<span class="s5-cnt">ขายเพิ่ม ' + money(F.sales) + ' · ' + F.nSale + ' รายการ</span>' : '')
        + (O.cashMail ? O.cashMail.button(S) : '') + '</div></div>'   // §cashMail
      + call('tsV6Money', [M, money], '')
      + (closed ? '<div class="ts-tel" data-ops-ts-closed="1">ปิดยอดรับหน้าท่าแล้ว ' + closed + ' ใบ · ไม่แสดงในรายการรับเงิน · ยอดเงินจริงและประวัติยังอยู่ครบ</div>' : '')
      + '<div class="ts-card"><div class="ts-scroll"><table class="ts-tbl"><thead><tr>'
      + '<th>Voucher</th><th>Agency</th><th>ลูกค้า (lead)</th><th>จุดรับ · รถ/เรือ</th><th>ขายเพิ่มหน้างาน</th><th>คนเก็บ</th>'
      + '<th>วิธีรับเงิน</th><th class="r">ต้องเก็บ</th><th>โน้ต COT</th><th>จัดการเงิน<span class="ts-thsub">COT / ยอดรับหน้าท่า</span></th><th class="c">สถานะ</th></tr></thead><tbody>'
      + (mbody || '<tr><td colspan="11" class="ts-empty">วันนี้ไม่มียอดที่ต้องเก็บหน้างานและไม่มีของขายเพิ่ม</td></tr>')
      + '</tbody></table></div></div>'
      + stopTableHtml(SP)   // §vsPay
      + '</div>';
  }

  /* ── 04 Manifest ประจำวัน ── */
  var PT = { invoice: ['Invoice','n'], credit: ['Invoice','n'], proforma: ['Proforma','e'], prepaid: ['Proforma','e'], cot: ['COT','a'], bt: ['โอนล่วงหน้า','e'] };
  function payCell(r){
    var b = r.b, c = r.c, L = [], e = esc;
    var B2C = { paid: ['&#10003; Paid','g'], deposit: ['Deposit','b'], unpaid: ['Unpaid','r'] }[text(b.payment_paid_status)] || null;
    // Legacy pckMoney's term: the B2C booking's own payment method, else the agent's pay type.
    var ag = agent(b.agent_id), term = (b.agent_id === 'a_b2c' && b.payment_method) || (ag && ag.payType) || '';
    var pt = PT[text(term)] || null;
    if(B2C && b.payment_paid_status === 'paid') L.push('<span class="ts-chip g" data-tspay="paid">' + B2C[0] + '</span>');
    else if(pt){ var pfd = (term === 'proforma' || term === 'prepaid') ? proformaDate(b) : '';   // §tsInvSlip
      L.push('<span class="ts-chip ' + pt[1] + '">' + pt[0] + (pfd ? ' · ' + e(pfd) : '') + '</span>'); }
    else if(!b.agent_id) L.push('<span class="ts-chip n">Walk-in</span>');
    if(B2C && b.payment_paid_status !== 'paid') L.push('<span class="ts-chip ' + B2C[1] + '">' + B2C[0] + '</span>');
    if(b.invoice && b.invoice.status === 'paid') L.push('<span class="ts-chip g">&#10003; จ่ายผ่านบิลแล้ว</span>');
    /* §tsBillPart (2026-12-19) · owner: "รับมาแบบโอน 1800 ในนี้ก็ควรบอกด้วยนะ" (BK-26124821-EPHN: invoice 8,800, 1,800 received by transfer,
       7,000 cash on tour) · a part-paid invoice showed nothing here, only the money taken at the pier. The amount is the invoice's own
       paid figure; the way it was paid comes from the invoice's payments once read (same GET as §tsInvSlip), and is left out when mixed. */
    else if(b.invoice && n(b.invoice.paid) > 0 && b.invoice.status !== 'void'){
      var bpM = {}, bpL = { transfer: 'โอน', cash: 'เงินสด', card: 'บัตร', credit: 'เครดิต', qr: 'QR', cheque: 'เช็ค' };
      invPays(invDetail(b)).forEach(function(p){ bpM[text(p.method).toLowerCase() || 'transfer'] = 1; });
      var bpK = Object.keys(bpM), bpW = bpK.length === 1 ? (bpL[bpK[0]] || '') : '';
      L.push('<span class="ts-chip b" data-tsbillpart="1" title="' + e('ใบแจ้งหนี้ ' + text(b.invoice.number) + ' ยอด ' + money(b.invoice.total) + ' · รับแล้ว ' + money(b.invoice.paid) + ' · ยังขาด ' + money(b.invoice.balance)) + '">'
        + (bpW ? 'รับ' + bpW + 'ผ่านบิลแล้ว ' : 'รับผ่านบิลแล้ว ') + money(b.invoice.paid) + '</span>');
    }
    var isc = invSlipChip(b); if(isc) L.push(isc);   // §tsInvSlip
    if(r.cxlRow){
      var cc = b.cancellation || {};
      L.push('<span class="ts-pyd">' + (n(cc.charge_amount) > 0 ? 'ค่าปรับ ' + money(cc.charge_amount) : 'ไม่มียอดเก็บ') + '</span>');
      return '<div class="ts-payc">' + L.join('') + '</div>';
    }
    if(c && c.not_counted){
      if(n(c.due) > 0) L.push('<span class="ts-pyd" style="opacity:.55;text-decoration:line-through">ต้องเก็บ ' + money(c.due) + '</span>');
      L.push('<span class="ts-pyn">' + (c.not_counted === 'cxl' ? 'ยกเลิกหน้างาน' : 'ไม่มา') + ' &middot; ไม่นับเข้ายอดวันนี้</span>');
      return '<div class="ts-payc">' + L.join('') + '</div>';
    }
    if(c && n(c.due) > 0){
      var parts = [];
      if(n(c.cot) > 0) parts.push('COT ' + money(c.cot)); if(n(c.b2c_balance) > 0) parts.push('ค้าง ' + money(c.b2c_balance));
      if(n(c.reschedule_due) > 0) parts.push('ค่าเลื่อนวัน ' + money(c.reschedule_due));
      if(n(c.upgrades_due) > 0) parts.push('upgrade ' + money(c.upgrades_due)); if(n(c.billed) > 0) parts.push('จ่ายผ่านบิล ' + money(c.billed)); if(n(c.paid) > 0) parts.push('เก็บแล้ว ' + money(c.paid));
      L.push('<span class="ts-pyd">ต้องเก็บ ' + money(c.due) + '</span>'); if(parts.length) L.push('<span class="ts-pyn">' + e(parts.join(' · ')) + '</span>');
    } else if(c && n(c.paid) > 0) L.push('<span class="ts-pyg">&#10003; เก็บครบ ' + money(c.paid) + '</span>');
    else if(term === 'cot' && b.payment_paid_status !== 'paid' && !(b.invoice && b.invoice.status === 'paid')) L.push('<span class="ts-pyn">COT · ยังไม่ระบุยอด</span>');
    // The cash on tour as the server counts it: the money row's, else the after-trip row's (a COT kept apart from the bill has no money row).
    var cotV = c ? managementAmount(c) : n(r.a && r.a.cot && (r.a.cot.management_amount != null ? r.a.cot.management_amount : r.a.cot.amount));
    if(cotV > 0){
      var d = r.dec, lb, cls, receipt = c && c.management_source === 'pier_collection';
      if(d){ var P = []; if(n(d.deduct) > 0) P.push((receipt ? 'จัดสรร ' : 'หักบิล ') + money(d.deduct)); if(n(d.payout) > 0) P.push('โอนออก ' + money(d.payout));
        if(n(d.kept) > 0) P.push('บริษัทรับไว้ ' + money(d.kept));
        if(d.mode === 'nocol'){ P = []; var ncd2 = Math.min(cotV, n(d.deduct)); if(ncd2 > 0) P.push((receipt ? 'จัดสรร ' : 'หักบิล ') + money(ncd2)); if(cotV - ncd2 > 0) P.push('เก็บไม่ได้ ' + money(cotV - ncd2)); }
        lb = P.join(' &middot; ') || 'ไม่หักบิล'; cls = n(d.payout) > 0 ? 'p' : (n(d.deduct) > 0 ? 'b' : 'e'); }
      else { lb = receipt ? 'รอจัดการยอดรับหน้าท่า' : 'ตั้งไว้ ' + (b.cash_on_tour_handling === 'separate' ? 'แยกจากบิล' : 'หักจากบิล'); cls = b.cash_on_tour_handling === 'separate' ? 'a' : 'n'; }
      L.push('<span class="ts-chip ' + cls + '">' + (c && c.management_source === 'pier_collection' ? 'ยอดรับหน้าท่า ' : 'COT ') + money(cotV) + ' &middot; ' + lb + '</span>');
      if(!d || d.over) L.push('<span class="ts-pyw">&#9888; ' + (receipt ? 'ยังไม่จัดการยอดรับหน้าท่า' : 'ยังไม่ตัดสินการหักบิล') + '</span>');
      if(text(b.cash_on_tour_note).trim()) L.push('<span class="ts-pyn2" title="' + e(b.cash_on_tour_note) + '">&#128221; ' + e(b.cash_on_tour_note) + '</span>');
    }
    if(c){ var pc = payChips(c); if(pc) L.push('<span class="ts-pyms">' + pc + '</span>'); if(n(c.no_slip) > 0) L.push('<span class="ts-pyw">&#9888; รอสลิป ' + n(c.no_slip) + '</span>'); if(n(c.fees) > 0) L.push('<span class="ts-pyn2">ค่าธรรมเนียม ' + money(c.fees) + '</span>'); }
    return '<div class="ts-payc">' + L.join('') + '</div>';
  }
  /* w4-f2 · the Add-on · Upsell cell is legacy's tsAddonCell (same markup, same colours) over tsAddonList, which 74-ops-travel-server.js
     answers from the server's add_on_lines (booked ahead, sold on tour, upgrades, special meals). A booking the server sent no lines for
     keeps the older drawing below. */
  function addonCell(r){
    if(r.sr && Array.isArray(r.sr.add_on_lines) && g('tsAddonCell')) return call('tsAddonCell', [{ b: r.b, t: r.t }, dateOf()], '');
    return addonCellOld(r);
  }
  function addonCellOld(r){
    var b = r.b, e = esc, L = [];
    var shaped = { id: b.external_id || b.id, agentId: b.agent_id || '', rateTypeRef: b.rate_type_ref || null,
      addOns: (b.add_ons || []).map(function(a){ return { type: a.type, label: a.label, note: a.note || '', jAd: a.join_adults, jChd: a.join_children }; }),
      trips: [{ routeId: r.routeId, bookingMode: r.t.booking_mode, bundle: r.t.bundle || null, longtailManual: r.t.longtail_manual || false }] };
    var pre = r.t.ovn_leg ? [] : g('ckAddonList') ? call('ckAddonList', [shaped, r.routeId], []) : (b.add_ons || []).map(function(a){ return { label: a.label || a.type }; });
    (pre || []).forEach(function(a){ L.push('<span class="ts-ao ao-bk" title="จองมาแต่แรก' + (a.note ? ' · ' + e(a.note) : '') + '">' + e(a.label) + '</span>'); });
    (b.upgrades || []).forEach(function(u){ L.push('<span class="ts-ao ao-up' + (u.collected ? '' : ' due') + '" title="อัปเกรด">' + e(u.label || u.name || 'Upgrade') + (n(u.sell_price) ? ' <b>+' + money(u.sell_price) + '</b>' : '') + '</span>'); });
    var sl = r.c && r.c.sales, nUp = (b.upgrades || []).length;
    if(sl && n(sl.count) > nUp) L.push('<span class="ts-ao ao-ex" title="ขายเพิ่มหน้างาน">ขายเพิ่ม ' + (n(sl.count) - nUp) + ' รายการ</span>');
    var ml = []; if(n(b.special_meals_veg)) ml.push('มังสวิรัติ ' + n(b.special_meals_veg)); if(n(b.special_meals_vegan)) ml.push('วีแกน ' + n(b.special_meals_vegan));
    if(n(b.special_meals_halal)) ml.push('ฮาลาล ' + n(b.special_meals_halal)); if(text(b.special_meals_allergies).trim()) ml.push('แพ้: ' + text(b.special_meals_allergies).trim());
    if(ml.length) L.push('<span class="ts-ao ao-bk" title="มากับใบจอง">' + e(ml.join(' · ')) + '</span>');
    return L.length ? '<div class="ts-aos">' + L.join('') + '</div>' : '<span style="color:var(--zn400)">—</span>';
  }
  function sreqOf(b, t){
    var up = t && t.operations && t.operations.upgrade, u = Array.isArray(up) ? up[up.length - 1] : up, bits = [];
    if(u && u.from_route_id) bits.push((u.kind === 'promise' ? '★ ' : '') + '\u2934 Upgrade จาก ' + routeName(u.from_route_id) + (u.reason ? ' \u00b7 ' + u.reason : '') + (n(u.charge) > 0 ? ' \u00b7 +\u0e3f' + n(u.charge).toLocaleString() : ''));
    var note = text(b.special_request || b.notes || b.note).trim(); if(note) bits.push(note);
    return bits.join(' \u00b7 ');
  }
  /* Drop-off (legacy tsSendBack): the same point unless the booking names another; then its return van. */
  function dropCell(r){
    var b = r.b, e = esc, t = r.t, ops = (t && t.operations) || {}, p = (ops.van_parts || [])[0] || {}, gr = p.group || {};
    if(b.dropoff_same !== false) return '<span style="color:var(--zn400)">จุดเดิม</span>';
    var drop = b.dropoff_hotel_name || b.dropoff_area || '—', ret = p.return_van_id || gr.return_van_id;
    var tag = ret ? ['\u21a9 ' + vanName(ret), 'g'] : ops.return_same_van ? ['\u21a9 กลับคันเดิม', 'e'] : ['\u26a0 ยังไม่จัดรถกลับ', 'r'];
    return '<div class="ts-sbk">' + e(drop) + '</div><span class="ts-chip ' + tag[1] + '">' + e(tag[0]) + '</span>';
  }
  /* Zone (legacy §tsManZone): the group the server judged (OWN / PK / KL / the raw zone) and the pickup area under it */
  function zoneCell(r){
    var b = r.b, e = esc, zg = (r.sr && r.sr.zone_group) || (r.cxlSrv && r.cxlSrv.zone_group) || (r.mvRow ? (r.mvZone || '') : call('tsManZoneKey', [b, r.t && { date: dateOf() }], ''));
    if(!zg) return '<td class="ts-zone"><span style="color:var(--zn400)">&mdash;</span></td>';
    var area = text(b.pickup_area || ''), zl = text(r.t && r.t.zone) && g('bookingV2ZoneLabel') ? window.bookingV2ZoneLabel(r.t.zone) : text(r.t && r.t.zone);
    var tag = '<span class="ts-ztag z-' + e(String(zg).toLowerCase()) + '">' + (zg === 'OWN' ? 'Own' : e(zg)) + '</span>';
    if(zg === 'OWN') return '<td class="ts-zone">' + tag + (area && b.hotel_name ? '<div class="ts-tel">' + e(area) + '</div>' : '') + '</td>';
    return '<td class="ts-zone" title="' + e(zl || zg) + '">' + tag + (area ? '<div class="ts-zarea">' + e(area) + '</div>' : '') + '</td>';
  }
  /* Total (legacy tsTotalOf + tsNetOf): what the trip charged plus what was sold on tour, and in brackets what the rate type says
     the trip should cost (the server's net, net_text, net_promo_id) */
  function totalCell(r, total, site){
    // parity G4 · legacy prints the net "(1×2,400)" under a cancelled row's total too (tsNetOf): the server's cancelled row carries it
    var e = esc, sr = r.cxlRow ? r.cxlSrv : r.sr;
    if(r.mvRow) return '<td class="r ts-mono" style="font-weight:800;color:var(--zn400)">&mdash;</td>';
    var nr = '', tip = '';
    if(sr && ('net' in sr)){
      var pl = sr.net_promo_id ? text(call('laPromoLabel', [call('laPromoById', [sr.net_promo_id], null)], sr.net_promo_id)) : '';
      nr = '<span class="ts-net" title="' + (sr.net != null ? ('ยอด Net ' + money(sr.net) + (pl ? (' · โปร: ' + e(pl)) : ' ตาม Rate Type')) : 'ไม่มีเรตใน Rate Type') + '">(' + (sr.net != null ? e(sr.net_text || '') : '&mdash;') + ')</span>'
        + (pl ? '<span class="ts-net" style="color:#9A5410" title="' + e(pl) + '"> PROMO</span>' : '');
      tip = ' title="booking ' + money(r.amount) + (site > 0 ? ' · ขายหน้างาน ' + money(site) : '') + (sr.net != null ? (' · Net ' + money(sr.net) + ' = ' + e(sr.net_text || '')) : ' · ไม่มีเรตใน Rate Type') + (pl ? (' · โปร: ' + e(pl)) : '') + '"';
    }
    return '<td class="r ts-mono ts-totc" style="font-weight:800"' + tip + '>' + (total == null ? '&mdash;' : money(total))
      + (site > 0 && !r.cxlRow ? '<span class="ts-totb">' + money(r.amount) + '<em>+' + money(site) + '</em></span>' : '') + nr + '</td>';
  }
  function s04Html(R, F, date, onlyIssue){
    // Moved/upgrade snapshots belong in section 02, not in the operational manifest (including print).
    // The explicit per-booking Summary visibility flag also applies to this page's manifest.
    var shown = R.all.filter(function(r){ return !(r.c && r.c.management_closed === true); });
    var hidden = R.all.length - shown.length;
    var e = esc, rows = (onlyIssue ? shown.filter(function(r){ return r.isCase; }) : shown).concat(R.cxl).sort(R.cmp);
    var body = '', prev = null, mn = 0, gS = null, dS = { ad: 0, chd: 0, inf: 0, foc: 0, t: 0, b: 0, m: 0, n: 0, unk: false }, mc = { pier: 0, addon: 0, sq: 0, warn: 0, cxl: 0 };
    var pxTd = function(v, col){ return '<td data-col="' + col + '" class="c ts-px' + (v ? '' : ' zero') + '">' + (v || '·') + '</td>'; };
    var sumRow = function(cls, label, S){
      return '<tr class="' + cls + ' ts-scr ts-noprint"><td class="ts-rn"></td><td colspan="3" data-span="1-3">' + label + '</td>'
        + pxTd(S.ad, 4) + pxTd(S.chd, 5) + pxTd(S.inf, 6) + pxTd(S.foc, 7)
        + '<td class="c ts-mono" data-col="8" style="font-weight:800">' + (S.unk ? '?' : S.t) + ' / ' + S.b + '</td><td colspan="7" data-span="9-15"></td>'
        + '<td class="r ts-mono ts-totc" data-col="16" style="font-weight:800">' + money(S.m) + '</td><td colspan="2" data-span="17-18"></td></tr>';
    };
    var gClose = function(){ if(gS){ body += sumRow('ts-gsum', 'รวม ' + e(gS.name) + ' · ' + gS.n + ' ใบ', gS); gS = null; } };
    rows.forEach(function(r){
      var b = r.b, t = r.t;
      if(r.routeId !== prev){
        prev = r.routeId;
        var grp = rows.filter(function(x){ return x.routeId === r.routeId && !x.cxlRow; }), gX = rows.filter(function(x){ return x.routeId === r.routeId && x.cxlRow && !x.mvRow; }), gM = rows.filter(function(x){ return x.routeId === r.routeId && x.mvRow && !x.mvUp; }), gU = rows.filter(function(x){ return x.routeId === r.routeId && x.mvRow && x.mvUp; });
        var gB = grp.reduce(function(a, x){ return a + x.booked; }, 0), gT = grp.every(function(x){ return x.trav != null; }) ? grp.reduce(function(a, x){ return a + x.trav; }, 0) : null, col = routeColor(r.routeId);
        var boats = []; grp.forEach(function(x){ var nm = boatName(boatOf(x.t)); if(nm && boats.indexOf(nm) < 0) boats.push(nm); });
        gClose();
        gS = { name: routeName(r.routeId), ad: 0, chd: 0, inf: 0, foc: 0, t: 0, b: 0, m: 0, n: 0, unk: false };
        body += '<tr class="ts-grow" style="--rc:' + e(col) + '"><td class="ts-rn ts-scr ts-noprint"></td><td colspan="18" data-span="1-18" style="padding:7px 11px"><div class="ts-gw">'
          + '<span style="display:inline-flex;align-items:center;gap:7px;font-size:12px;color:' + e(col) + '"><i class="ts-dot" style="border-radius:50%;background:' + e(col) + '"></i>' + e(routeName(r.routeId)) + '</span>'
          + (boats.length ? '<span class="ts-scr ts-noprint ts-gboat">' + e(boats.join(' · ')) + '</span>' : '')
          + '<span style="float:right" class="ts-tel">' + grp.length + ' booking · จอง ' + gB + ' → เดินทางจริง ' + (gT == null ? '?' : gT) + (gT != null && gB - gT > 0 ? ' · หาย ' + (gB - gT) : '')
          + (gX.length ? ' · <b style="color:var(--rs700)">ยกเลิกทั้งใบ ' + gX.length + ' ใบ</b>' : '')
          + (gM.length ? ' · <b style="color:var(--pu700)">เลื่อนวันไปแล้ว ' + gM.length + ' ใบ</b>' : '')
          + (gU.length ? ' · <b style="color:var(--pu700)">อัปเกรดไปแล้ว ' + gU.length + ' ใบ</b>' : '') + '</span></div></td></tr>';
      }
      var c = r.c, van = r.mvRow ? t.mvVan : r.cxlRow ? '' : vanOf(t), boat = r.mvRow ? t.mvBoat : r.cxlRow ? '' : boatOf(t), pb = r.pb;   // parity G4 · legacy tsCxlRows van:'' boat:'' · tsMvRows the snapshot's
      var total = r.amount == null ? null : r.amount + n(c && c.sales && c.sales.total), site = n(c && c.sales && c.sales.total);
      if(r.cxlRow) total = r.mvRow ? null : n(b.total);
      if(!r.cxlRow && gS){
        ['ad','chd','inf','foc'].forEach(function(k){ gS[k] += pb[k]; dS[k] += pb[k]; });
        var tv = r.trav != null ? r.trav : r.booked;
        gS.t += tv; gS.b += r.booked; gS.m += n(total); gS.n++; dS.t += tv; dS.b += r.booked; dS.m += n(total); dS.n++;
        if(r.trav == null){ gS.unk = true; dS.unk = true; }
      }
      // §tsManMv · the money moved with the booking to its new day: shown here it would read as today's.
      var payH = r.mvRow ? '<span style="color:var(--zn400);font-size:10.5px">' + (r.mvUp ? 'ยอดเงินไปอยู่กับเส้นทางใหม่แล้ว' : 'ยอดเงินไปอยู่กับวันใหม่แล้ว') + '</span>' : payCell(r), aoH = addonCell(r), sq = sreqOf(b, t), tags = [];
      if(r.cxlRow) tags.push('cxl');
      if(!r.cxlRow && c && (n(c.target) > 0 || n(c.paid) > 0)) tags.push('pier');
      if(aoH.indexOf('ts-ao ') >= 0) tags.push('addon');
      if(sq) tags.push('sq');
      if(payH.indexOf('ยังไม่ตัดสิน') >= 0) tags.push('warn');
      tags.forEach(function(k){ mc[k]++; });
      mn++;
      var px = function(k){
        var v = pb[k];
        if(!v) return '<td class="c ts-px zero">·</td>';
        if(r.cxlRow) return '<td class="c ts-px zero" title="' + (r.mvRow ? 'เลื่อนวันออกไปแล้ว' : 'ยกเลิกทั้งใบ') + ' · จอง ' + v + '">' + v + '</td>';
        return '<td class="c ts-px"' + (r.trav != null && r.trav === r.booked ? '' : ' title="จอง ' + v + ' · ไปจริงแยกประเภทยังไม่มีจากเซิร์ฟเวอร์"') + '>' + v + '</td>';
      };
      var stat = r.mvRow ? '<span class="ts-chip p">' + (r.mvUp ? '&#8679; อัปเกรด' : '&#10007; เลื่อนวัน') + '</span>' + (r.mvTo ? '<div class="ts-tel" style="margin-top:3px">ไป ' + e(call('ckDayShortTh', [r.mvTo], r.mvTo)) + '</div>' : '')
        : r.cxlRow ? '<span class="ts-chip r">CXL &middot; ยกเลิก</span>'
        : r.isCase ? (r.ns ? '<span class="ts-chip ' + (DEC[r.ns.decision] || DEC.none)[1] + '">' + (DEC[r.ns.decision] || DEC.none)[0] + (r.ns.decision === 'postpone' ? '' : ' · ' + money(r.ns.amount)) + '</span>' : '<span class="ts-chip r">รอตัดสิน</span>')
        : (c && !c.not_counted && n(c.due) > 0 ? '<span class="ts-chip a">รอเก็บ ' + money(c.due) + '</span>' : '<span class="ts-chip g">&#10003; เรียบร้อย</span>');
      var cxlCell;
      if(r.mvRow) cxlCell = '<span class="ts-chip p">' + (r.mvUp ? 'อัปเกรดแล้ว' : 'เลื่อนวันแล้ว') + '</span>' + (r.mvWhy ? '<div class="ts-tel" style="margin-top:3px">' + e(r.mvWhy) + '</div>' : '');
      else if(r.cxlRow){
        var cc = b.cancellation || {}, ct = cc.charge_type || cc.chargeType;
        var lbl = ct === 'full' ? 'เก็บเต็ม ' + money(cc.charge_amount) : ct === 'partial' ? 'เก็บบางส่วน ' + money(cc.charge_amount) : b.cancellation ? 'ไม่ชาร์จ' : (b.status === 'cancelled_weather' ? 'ยกเลิกเพราะอากาศ' : 'ยกเลิก');   // legacy tsCxlCell: no cancel record = the status
        var why = text(b.cancellation_reason).trim() || text(cc.note).trim();
        cxlCell = '<div class="ts-dcell"><span class="ts-chip r">ยกเลิกทั้งใบ</span><span class="ts-cxc">' + e(lbl) + '</span>' + (why ? '<span class="ts-cxr" title="' + e(why) + '">' + e(why) + '</span>' : '') + '</div>';
      } else if(r.isCase){
        var tally = { no_show: 0, cxl: 0 }; r.ev.forEach(function(x){ tally[x.type === 'cxl' ? 'cxl' : 'no_show'] += n(x.pax); });
        var w = []; if(tally.no_show) w.push('No-show ' + tally.no_show); if(tally.cxl) w.push('CXL หน้างาน ' + tally.cxl);
        cxlCell = '<div class="ts-dcell"><span class="ts-chip r">' + e(w.join(' · ') || 'คนไม่ครบ') + (w.length ? ' คน' : '') + '</span>'
          + (r.ns ? '<span class="ts-chip ' + (DEC[r.ns.decision] || DEC.none)[1] + '">' + (DEC[r.ns.decision] || DEC.none)[0] + (r.ns.decision === 'postpone' ? '' : ' · ' + money(r.ns.amount)) + '</span>' + (r.ns.note ? '<span class="ts-cxr">' + e(r.ns.note) + '</span>' : '')
            : '<span class="ts-cxr">รอตัดสินค่าปรับ</span>') + '</div>';
      } else cxlCell = '<span style="color:var(--zn400)">—</span>';
      var room = text(b.room_number);
      body += '<tr data-tsman="' + tags.join(' ') + '"' + (r.mvRow ? ' class="ts-cxlrow ts-mvrow"' : r.cxlRow ? ' class="ts-cxlrow"' : '') + ' data-ops-ts-man="' + e(r.id) + '">'
        + '<td class="ts-rn ts-scr ts-noprint">' + mn + '</td>'
        + '<td><span class="ts-vch">' + e(r.voucher) + '</span></td>'
        + '<td>' + agChip(b) + '</td>'
        + '<td><div class="ts-lead">' + e(b.lead_pax || '—') + '</div><div class="ts-tel">' + e(b.lead_phone || '') + '</div></td>'
        + px('ad') + px('chd') + px('inf') + px('foc')
        + '<td class="c ts-mono" style="font-weight:800">' + (r.cxlRow ? '<span style="color:var(--rs700)">0</span> / ' + r.booked : ((r.trav == null ? '?' : r.trav) + ' / ' + r.booked)) + '</td>'
        + '<td style="max-width:168px">' + (t.ovn_leg ? '<div><span class="ts-chip" style="background:#EDE7FB;color:#5B289A;font-weight:800" title="ขากลับค้างคืน">&#8617; OVN ขากลับ</span></div>' : '')
          + (r.mvRow && !b.hotel_name ? '<span style="color:var(--zn400)">&mdash;</span>' : b.hotel_name ? e(b.hotel_name) + (room ? '<span class="ts-room">ห้อง ' + e(room) + '</span>' : '')
            : '<span class="ts-chip n" title="ใบนี้ไม่มีจุดรับ · ลูกค้ามาเองที่ท่า">No pickup</span>') + '</td>'
        + zoneCell(r)
        + '<td style="max-width:150px">' + (r.cxlRow ? '<span style="color:var(--zn400)">จุดเดิม</span>' : dropCell(r)) + '</td>'
        + '<td class="ts-aocol">' + aoH + '</td>'
        + '<td>' + (van ? '<span class="ts-chip n">&#128656; ' + e(vanName(van)) + '</span>' : (r.cxlRow ? '' : '<span class="ts-chip p">มาเอง</span>'))
          + (boat ? '<span class="ts-chip g">&#128676; ' + e(boatName(boat)) + '</span>' : (r.cxlRow ? '' : '<span class="ts-chip r">ยังไม่จัดเรือ</span>'))
          + (r.cxlRow && !van && !boat ? '<span style="color:var(--zn400)">—</span>' : '') + '</td>'
        + '<td class="ts-sqcol">' + (sq ? '<span class="ts-sqtx" title="' + e(sq) + '">' + e(sq) + '</span>' : '<span style="color:var(--zn400)">&mdash;</span>') + '</td>'
        + '<td class="ts-paycol">' + payH + '</td>'
        + totalCell(r, total, site)
        + '<td style="max-width:170px">' + cxlCell + '</td>'
        + '<td class="c">' + stat + '</td></tr>';
    });
    gClose();
    if(mn) body += sumRow('ts-gtot', 'รวมทั้งวัน · ' + dS.n + ' ใบ (ไม่นับใบที่ยกเลิก/เลื่อนวัน)', dS);
    var chip = function(f, lbl, cnt){ var F = text(window._tsManF); return '<button type="button" class="ts-mf' + (f === F ? ' on' : '') + '" data-tsmanf="' + f + '" onclick="tsManPick(\'' + f + '\')">' + lbl + (cnt != null ? '<i>' + cnt + '</i>' : '') + '</button>'; };
    var tools = '<div class="ts-scr ts-noprint ts-mtools">'
      + '<label class="ts-msrch"><span>&#128269;</span><input type="text" value="' + e(text(window._tsManQ)) + '" placeholder="ค้นหา voucher · ชื่อลูกค้า · agent · โรงแรม" oninput="tsManQ(this.value)"></label>'
      + chip('', 'ทั้งหมด', mn) + chip('pier', 'มีเงินเก็บหน้าท่า', mc.pier) + chip('addon', 'มี Add-on / อาหาร', mc.addon)
      + chip('sq', 'คำขอพิเศษ', mc.sq) + chip('warn', 'ยังไม่ตัดสินหักบิล', mc.warn) + chip('cxl', 'ยกเลิก / เลื่อนวัน', mc.cxl)
      + call('tsManColsHtml', [], '') + '</div>';
    return '<div class="ts-sec ts-s04"><div class="ts-sech"><div>'
      + '<div class="ts-sect"><span class="ts-sn">04</span>Manifest ประจำวัน</div>'
      + '<div class="ts-secd">รายการทั้งหมดของวันเรียงตามเส้นทาง (Agency A-Z)</div>'
      + (hidden ? '<div class="ts-tel" data-ops-ts-man-hidden="1">ซ่อนรายการที่ระบุ ' + hidden + ' ใบ · ยอดตารางไม่รวมรายการปิดยอดที่ซ่อน · ข้อมูลรับเงินจริงยังเก็บในประวัติ</div>' : '')
      + '<div class="ts-aokey"><span class="ts-ao ao-bk">จองมาแต่แรก</span><span class="ts-ao ao-ex">ขายเพิ่มหน้างาน</span><span class="ts-ao ao-up">อัปเกรด</span><span class="ts-ao ao-pier">สั่งหน้าท่า</span></div></div></div>'
      + tools
      + '<div class="ts-card"><div class="ts-scroll"><table class="ts-tbl ts-man"><thead><tr>'
      + '<th class="ts-rn ts-scr ts-noprint">#</th><th>Voucher</th><th>Agency</th><th>Customer (lead)</th>'
      + '<th class="c ts-px">AD</th><th class="c ts-px">CHD</th><th class="c ts-px">INF</th><th class="c ts-px">FOC</th>'
      + '<th class="c">Actual<br>/ Booked</th><th>Pickup point &middot; Room</th><th>Zone</th><th>Drop-off</th>'
      + '<th>Add-on &middot; Upsell</th><th>Van &middot; Boat</th><th>คำขอพิเศษ<span class="ts-thsub">Special request</span></th><th>Pay</th><th class="r">Total<br><span class="ts-thsub">จำนวน &times; Net</span></th>'
      + '<th>Cancel &middot; Charge</th><th class="c">Status</th></tr></thead><tbody>'
      + (body || '<tr><td colspan="19" class="ts-empty">' + (onlyIssue ? 'ไม่มีเคสที่ต้องตัดสินในวันนี้' : 'ไม่มี booking ในวันนี้') + '</td></tr>')
      + '</tbody></table></div><div class="ts-scr ts-noprint ts-mnone" data-tsman-none style="display:none">ไม่พบใบที่ตรงกับที่ค้นหา</div></div>'
      + '<div class="ts-sign"><div class="ts-sg"><i></i><b>ผู้จัดทำ · Operations</b><span>เจ้าหน้าที่ปฏิบัติการ</span></div>'
      + '<div class="ts-sg"><i></i><b>ผู้ตรวจสอบ · Finance</b><span>เจ้าหน้าที่การเงิน / แคชเชียร์</span></div>'
      + '<div class="ts-sg"><i></i><b>ผู้อนุมัติ · Management</b><span>ผู้จัดการฝ่ายปฏิบัติการ</span></div></div>'
      + '<div class="ts-foot"><span>LOVE ANDAMAN &middot; OPERATIONS</span><span>' + e(date) + '</span></div></div>';
  }

  /* ── the whole screen ── */
  function html(d){
    var TR = O.travelRows, date = d.date;
    var V = TR && TR.model ? TR.model(d) : null;
    if(!V){
      // No roster (its read failed): the day's own totals and money rows still show; scope and manifest wait for it.
      V = { state: { pier: '', route: '', vat: '' }, scoped: false, docNo: TR ? TR.docNo(date, { pier: '', route: '', vat: '' }) : '', keep: {}, inScope: [], kept: [], cancelled: [],
        nVat: 0, nNoVat: 0, vatGap: [], after: null, moved: d.moved_rows || [], movedListed: Array.isArray(d.moved_rows), ref: [], nRefFiles: 0, slips: [], nSlipFiles: 0, slipPending: 0, noSlipRows: 0, noRoster: true };
      (d.collect_rows || []).forEach(function(c){ V.inScope.push({ id: c.booking_id, voucher: c.voucher_ref || c.booking_id, agentId: '', routeId: c.route_id, b: { id: c.booking_id, voucher_ref: c.voucher_ref || c.booking_id }, t: { pax_total: 0 } }); });
      V.kept = V.inScope;
    }
    V.hasVat = TR && TR.hasVat ? TR.hasVat : function(){ return false; };
    VANS = V.vans || {};
    var allRows = d._roster ? d._roster.rows : V.inScope;
    var R = rowsOf(d, { after: V.after, inScope: V.kept, cancelled: V.cancelled, moved: V.moved, movedListed: V.movedListed });
    var F = figures(d, R.all, V.scoped, R.clean, V.serverScope);
    var SP = stopPays(date); addStops(F, SP, d); stopSig[date] = stopSigOf(SP);   // §vsPay
    var onlyIssue = !!window._tsOnlyIssue;
    var empty = (!n(d.bookings) && !(d.collect_rows || []).length)
      ? '<div data-ops-ts-empty="1" class="ts-scr ts-noprint" style="margin:12px 0;padding:12px 15px;background:#fdf8ee;border:0.5px solid #e8dcc0;border-radius:12px;font-size:12px;color:#8a6d1a">operation-backend reports no bookings for ' + esc(date) + '. The sheet below is genuinely empty, not still loading.</div>' : '';
    var noRoster = V.noRoster ? '<div data-ops-ts-noroster="1" class="ts-scr ts-noprint" style="margin:12px 0;padding:12px 15px;background:#fdf1f1;border:0.5px solid #e6c9c3;border-radius:12px;font-size:12px;color:#A32D2D">The day\'s booking list did not load: the totals below are the server\'s whole-day figures; scope, cases and the manifest need the list.</div>' : '';
    V.allRows = allRows;
    return '<style id="ts-style">' + call('tsCSS', [], '') + call('tsCSSv6', [], '') + '</style>'
      + '<div class="ts-wrap" data-ops-ts-view="1" data-ops-ts-docno="' + esc(V.docNo) + '">' + headHtml(d, V, R, F, date) + empty + noRoster
      + s01Html(F, d) + s02Html(R, F, d, V, date, onlyIssue) + s03Html(R, F, d, SP) + s04Html(R, F, date, onlyIssue) + '</div>';
  }
  var pmSeen = {};                                // date -> pier-money signature the last paint was drawn from
  /* §tsKeep (2026-11-30) · ผู้ใช้ส่งวิดีโอ: กดปุ่ม "หักทั้งก้อน" (จัดการเงิน COT) แล้วทั้งหน้าขาวเป็น "Loading Travel Summary…" ~2-3 วิ
     แล้วเด้งกลับไปบนสุด ต้องเลื่อนลงไปหาแถวเดิมทุกครั้ง. ทุกการบันทึกล้าง last{} แล้ว renderTravelSum เอา spinner ทับทั้งหน้า
     (หน้าเตี้ยลง scroll หลุดไปบนสุด). ตอนนี้: ถ้าหน้าวันเดียวกันวาดอยู่แล้ว เก็บของเดิมไว้ (จางลงนิดหนึ่ง) ระหว่างโหลดใหม่ แล้ววาดทับ
     โดยคืนตำแหน่ง scroll เดิม. spinner เต็มหน้ายังใช้ตอนเปิดครั้งแรก / เปลี่ยนวัน. */
  function scrollBoxes(host){
    var se = document.scrollingElement, main = host.closest ? host.closest('.main') : null, out = [];
    if(se) out.push([se, se.scrollTop]);
    if(main && main !== se) out.push([main, main.scrollTop]);
    return out;
  }
  var shownOn = { host: null, date: '' };          // §tsKeep · the host and day the sheet on screen was painted for
  function isShown(host, date){ return shownOn.host === host && shownOn.date === date && !!host.firstChild; }
  function busy(host, on){ var st = host.style; if(!st) return; st.opacity = on ? '0.6' : ''; st.transition = on ? 'opacity .15s' : ''; }
  /* §cotSplit · "บางส่วน" just picked: the cursor goes to its first box; a redraw while an amount is being typed keeps the cursor there */
  function splitBox(){
    var a = document.activeElement; if(!a || !/^ts-cot[dp]-/.test(a.id || '')) return null;
    var at = null; try{ at = [a.selectionStart, a.selectionEnd]; }catch(_){}
    return { id: a.id, at: at };
  }
  function splitBoxBack(was){
    var T = O.travelRows, want = T && T.cotSplitWantsFocus ? T.cotSplitWantsFocus() : '';
    var el = want ? document.getElementById('ts-cotd-' + want) : was ? document.getElementById(was.id) : null;
    if(!el || !el.focus) return;
    try{ el.focus({ preventScroll: true }); if(want) el.select(); else if(was.at) el.setSelectionRange(was.at[0], was.at[1]); }catch(_){}
  }
  function paint(host, d){
    var P = pierMoney(), date = d && d.date;
    var keep = shownOn.host === host && shownOn.date === date ? scrollBoxes(host) : [];
    var typing = splitBox();
    host.innerHTML = html(d);
    shownOn = { host: host, date: date || '' };
    busy(host, false);
    keep.forEach(function(k){ k[0].scrollTop = k[1]; });
    splitBoxBack(typing);
    if(P && P.loadDay && P.sigOf && date){
      pmSeen[date] = P.sigOf(date);
      Promise.resolve(P.loadDay(date, false)).then(function(){
        if(P.sigOf(date) !== pmSeen[date] && dateOf() === date && last[date] === d){ pmSeen[date] = P.sigOf(date); var h = document.getElementById('travelsum-host'); if(h) paint(h, d); }
      }, function(){});
    }
    call('tsV6Bleed', [], null);
    call('tsManApply', [], null);
    loadStopsFor(date);   // §vsPay
  }

  /* ── wiring ── */
  function wrap(name, fn){
    var orig = window[name]; if(typeof orig !== 'function' || orig.__opsTsView) return;
    var w = function(){ if(!O.enabled()) return orig.apply(this, arguments); return fn.apply(this, [orig].concat([].slice.call(arguments))); };
    w.__opsTsView = true; window[name] = w;
  }
  /* §tsScopeNow (2026-11-30) · with a pier / route / VAT chip on, the scoped answer (74-ops-travel-server) used to be asked
     only while the sheet was drawn, i.e. after the whole-day read, and its arrival drew the whole sheet a second time:
     every COT / no-show click waited for two travel-summary reads one after the other (server log 30 Nov: ~0.45 s + ~0.45 s).
     It is now asked together with the whole-day read; when it lands before that, the pending read draws once. */
  var pending = {};                               // date -> the whole-day read still out
  function load(date){
    var MR = O.moneyReports;
    if(!MR || !MR.loadTravel) return Promise.reject(new Error('travel summary loader missing'));
    var TSV = O.travelServer;
    if(TSV && TSV.state && TSV.get && TSV.load){
      var st = TSV.state();
      if((st.pier || st.route || st.vat) && !TSV.get(date, st)) Promise.resolve(TSV.load(date, st)).catch(function(){});
    }
    var p = MR.loadTravel(date).then(function(d){ if(pending[date] === p) delete pending[date]; last[date] = d; if(O.travelServer) O.travelServer.seed(date, d); return d; },
      function(e){ if(pending[date] === p) delete pending[date]; throw e; });
    pending[date] = p;
    return p;
  }
  /* the scoped answer landed: draw from what is held, or leave it to the whole-day read still out */
  function refresh(){
    var date = dateOf();
    if(!last[date] && pending[date]) return;
    if(typeof window.renderTravelSum === 'function') window.renderTravelSum();
  }
  wrap('renderTravelSum', function(){
    var host = document.getElementById('travelsum-host'), date = dateOf();
    if(!host) return;
    if(last[date]){ paint(host, last[date]); return Promise.resolve(); }
    var shown = isShown(host, date);   // §tsKeep
    if(shown) busy(host, true);
    else { shownOn = { host: null, date: '' }; host.innerHTML = O.loadingHtml('Loading Travel Summary…'); }
    // §tsWait (2026-11-28) · a failed or timed-out read, or a paint that throws, ends on a message with "Try again",
    // never on the spinner (a throw inside the success handler used to skip the error handler and leave "Loading…").
    return load(date).then(function(d){ if(dateOf() === date) paint(host, d); }).then(null, function(e){
      O.fail('Travel Summary did not load', e);
      if(dateOf() !== date) return;
      if(shown && shownOn.host === host && shownOn.date === date){ busy(host, false); return; }   // §tsKeep · keep the sheet on screen, the toast says it failed
      shownOn = { host: null, date: '' };
      var why = e && e.timeout ? 'operation-backend did not answer in time (the server is busy).' : 'Travel Summary did not load from operation-backend.';
      host.innerHTML = '<div data-ops-ts-error="1" style="padding:32px;text-align:center;color:#A32D2D">' + esc(why)
        + '<div style="margin-top:12px"><button type="button" onclick="renderTravelSum()" style="padding:6px 14px;border-radius:8px;border:0.5px solid #e6c9c3;background:#fff;color:#A32D2D;cursor:pointer">Try again</button></div></div>';
    });
  });
  // parity X (2026-11-28) · the document and slip packs print behind the sheet, as legacy's (57-ops-travelsum-rows refPackList / slipPackList).
  wrap('tsRefPackList', function(orig, date){ return T() && T().refPackList ? T().refPackList(date) : []; });
  wrap('tsSlipPackList', function(orig, date){ return T() && T().slipPackList ? T().slipPackList(date) : []; });
  // Section 02 buttons: the no-show decision goes to the server.
  function T(){ return O.travelRows; }
  wrap('tsPick', function(orig, bkId, date, kind, amt){ return T().nsPick(bkId, kind, amt); });
  wrap('tsClear', function(orig, bkId){ return T().nsClear(bkId); });
  /* §tsLostPart · charge in full for the guests who did not travel: the prompt starts from the server's suggestion (noshow_suggestion.full), the amount is the person's */
  wrap('tsFullLost', function(orig, bkId, date, est){
    var after = T().afterRow ? T().afterRow(date || dateOf(), bkId) : null, cur = after && after.noshow, srv = null;
    if(after && after.noshow_suggestion) srv = n(after.noshow_suggestion.full);
    var v = typeof window.prompt === 'function' ? window.prompt('Full charge for the guests who did not travel (THB). Suggested from booking price x guests missing / guests booked; edit if the real price differs.',
      String(cur && cur.decision === 'full' ? n(cur.amount) : (srv != null ? srv : (+est || 0)))) : null;
    if(v == null) return Promise.resolve();
    return T().nsPick(bkId, 'full', Math.max(0, Math.round(parseFloat(String(v).replace(/[^0-9.]/g, '')) || 0)), true);
  });
  wrap('tsCustom', function(orig, bkId){
    var v = typeof window.prompt === 'function' ? window.prompt('ยอดที่จะเก็บ (บาท)', '0') : null;
    if(v == null) return Promise.resolve();
    return T().nsPick(bkId, 'partial', Math.max(0, Math.round(parseFloat(String(v).replace(/[^0-9.]/g, '')) || 0)));
  });
  wrap('tsPostpone', function(orig, bkId){
    return T().nsPick(bkId, 'postpone').then(function(){
      // The new date is set through the booking's own reschedule flow (client ids are the server's external id).
      var row = (last[dateOf()] && last[dateOf()]._roster && last[dateOf()]._roster.rows || []).filter(function(r){ return r.id === bkId; })[0];
      var cid = row ? (row.b.external_id || row.id) : bkId;
      var have = (typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS) ? SB_BOOKINGS : []).some(function(b){ return b && (b.id === cid || b.opsId === bkId); });
      if(have && g('bookingV2RescheduleModal')) window.bookingV2RescheduleModal(cid);
      else if(O.toast) O.toast({ kind: 'info', title: 'Saved as postponed', sub: 'Set the new date on the booking page.', dur: 6000 });
    });
  });
  wrap('tsSlipPick', function(orig, kind, bkId, itemId, inp){ return slipPick(kind, bkId, itemId, inp); });
  /* legacy tsExDupFix (lk 960339db): a duplicate extra goes back to "collected at the pier"; the money and slips stay on the pier row */
  window.tsExDupFix = function(kind, saleId, bkId){
    if(!O.enabled()) return;
    var date = dateOf(), P = pierMoney(), row = P && P.rowById ? P.rowById(bkId, date) : null;
    var s = row && (row.tour_sales || []).filter(function(x){ return x.id === saleId; })[0];
    if(!s){ alert('This extra is not covered by a pier payment any more'); return; }
    if(!window.confirm('"' + (s.service || '') + '" ' + money(s.total) + '\n\nThe money is already on the pier payment row (' + s.method + ').\nThe extra goes back to "collected at the pier" so it is not counted twice.\n\nContinue?')) return;
    var bk = { id: bkId, opsId: bkId, opsVersion: row && row.version != null ? row.version : null };
    return O.queue(function(){ return O.bookingWrite('PATCH', '/v1/bookings/' + enc(bkId) + '/tour-sales/' + enc(saleId), bk, { method: 'cot' }); }).then(function(){
      O.wrote('ts-exdup');
      return Promise.resolve(P && P.loadDay ? P.loadDay(date, true) : null).then(redraw, redraw);
    }, function(e){ O.fail('Could not reset the extra', e); });
  };
  /* §tsMvClear (2026-11-25) · "ล้างออกจากใบนี้" on a moved-out row (legacy ckStrandClear → ckStrandMvDrop): the server's moved_rows come
     from the moved-away rows, so DELETE /operations/van-strands/{booking}/{date} takes it off this sheet (and off the van sheets).
     The booking and the new day's arrangements are not touched. 404 = already gone on the server: the sheet is read again anyway.
     The booking is often not loaded here (it moved to another day), so this does not go through ckStrandClear's booking lookup. */
  window.tsMvClear = function(bkId, date){
    if(!O.enabled()) return typeof window.ckStrandClear === 'function' ? window.ckStrandClear(bkId, date) : null;
    var row = ((last[date] && last[date].moved_rows) || []).filter(function(m){ return m.booking_id === bkId; })[0];
    var nm = (row && (row.lead_pax || row.voucher_ref || row.code)) || bkId;
    if(!window.confirm('ล้างรายการค้างของ ' + nm + ' ออกจากวันที่ ' + date + ' ?\n\n' + 'ใบนี้ถูกเลื่อนวันไปแล้ว · การจัดรถ/เรือของวันใหม่ไม่ถูกแตะ')) return Promise.resolve();
    return O.queue(function(){ return O.call('DELETE', '/operations/van-strands/' + enc(bkId) + '/' + enc(date)); }).then(null, function(e){
      if(e && e.status === 404) return null;
      throw e;
    }).then(function(){
      O.wrote('van-strands');
      if(typeof window.ckStrandMvDrop === 'function') window.ckStrandMvDrop(bkId + '|' + date);
      if(typeof window.laSaveToast === 'function') window.laSaveToast({ kind: 'neutral', title: 'ล้างรายการค้างแล้ว', id: bkId, status: 'CLEARED', sub: nm + ' · ' + date });
      redraw();
    }, function(e){ O.fail('Moved row not cleared', e); });
  };
  /* §tsPenFile (lk-inbox 661db8cc) · evidence files of a penalty / cancel decision. Legacy keeps them on bk.paymentSlips (kind
     'penalty:<date>'); the server keeps them apart (operation-backend migration 680), per booking and date, listed in /v1/after-trip's
     penalty_files. Attach: POST /v1/bookings/:id/penalty-files/:date {attachment_id} (no If-Match: evidence added after the fact);
     remove: DELETE /v1/bookings/:id/penalty-files/:date/:attachment_id, then the file itself (DELETE /v1/attachments/:id).
     The legacy markup builders (tsPenFileRow, tsPenFileTag) are reused; they read tsPenFiles, answered here from the server. */
  function penFiles(bkId, date){
    var a = T() && T().afterRow ? T().afterRow(date, bkId) : null;
    return ((a && a.penalty_files) || []).map(function(f){ return { id: f.id, name: f.name || f.id, mime: f.mime || '', size: n(f.size), by: f.by || '', at: f.at || '', kind: 'penalty:' + date }; });
  }
  /* §tsRedo · one drop-down open at a time; it is placed with position:fixed so the table's scroll box cannot clip it */
  window.tsDdToggle = function(el){
    var d = el && el.closest ? el.closest('.ts-dd') : null; if(!d) return;
    var was = d.classList.contains('open');
    Array.prototype.forEach.call(document.querySelectorAll('.ts-dd.open'), function(x){ x.classList.remove('open'); });
    if(was) return;
    d.classList.add('open');
    var m = d.querySelector('.ts-ddm'), r = el.getBoundingClientRect(); if(!m) return;
    m.style.left = Math.max(8, Math.min(r.left, window.innerWidth - m.offsetWidth - 8)) + 'px';
    var below = window.innerHeight - r.bottom, h = m.offsetHeight;
    m.style.top = (below < h + 12 && r.top > h + 12 ? r.top - h - 4 : r.bottom + 4) + 'px';
  };
  if(!window._tsDdOn && typeof document !== 'undefined' && typeof document.addEventListener === 'function'){ window._tsDdOn = 1;
    var shut = function(ev){ if(ev && ev.target && ev.target.closest && ev.target.closest('.ts-dd')) return;
      Array.prototype.forEach.call(document.querySelectorAll('.ts-dd.open'), function(x){ x.classList.remove('open'); }); };
    document.addEventListener('click', shut);
    document.addEventListener('scroll', function(ev){ if(ev.target && ev.target.closest && ev.target.closest('.ts-ddm')) return; shut(); }, true);
  }
  function penRow(bkId, date, e){ return call('tsPenFileRow', [bkId, date, e], ''); }
  function penTag(bkId, date, e){ return call('tsPenFileTag', [bkId, date, e], '').replace(/^<div style="margin-top:4px">/, '<div style="margin-bottom:4px">'); }
  function penPick(bkId, date, inp){
    if(typeof window.laGuardEdit === 'function' && !window.laGuardEdit('operations')){ if(inp) inp.value = ''; return; }
    var fs = Array.prototype.slice.call((inp && inp.files) || []); if(inp) inp.value = '';
    if(!fs.length) return;
    if(typeof window.pckSlipUpload !== 'function'){ alert('แนบไฟล์ไม่ได้ในหน้านี้'); return; }
    fs.forEach(function(f){ window.pckSlipUpload(f, bkId, function(meta){
      return O.queue(function(){ return O.call('POST', '/v1/bookings/' + enc(bkId) + '/penalty-files/' + enc(date), { attachment_id: meta.id }); })
        .then(function(){ O.wrote('penalty-files'); redraw(); }, function(e){ O.fail('Evidence file was not attached', e); return dropUpload(meta.id); });
    }); });
  }
  function penDrop(bkId, date, fid){
    if(typeof window.laGuardEdit === 'function' && !window.laGuardEdit('operations')) return;
    var f = penFiles(bkId, date).filter(function(x){ return x.id === fid; })[0]; if(!f) return;
    if(!window.confirm('ลบไฟล์ "' + (f.name || fid) + '" ทิ้งถาวร?\n\nไฟล์จะถูกลบออกจากระบบ · คำตัดสินไม่เปลี่ยน')) return;
    return O.queue(function(){ return O.call('DELETE', '/v1/bookings/' + enc(bkId) + '/penalty-files/' + enc(date) + '/' + enc(fid)); })
      .then(function(){ O.wrote('penalty-files'); return dropUpload(fid); }, function(e){ O.fail('Evidence file was not removed', e); })
      .then(redraw);
  }
  wrap('tsPenFiles', function(orig, bkId, date){ return penFiles(bkId, date); });
  wrap('tsPenFilePick', function(orig, bkId, date, inp){ return penPick(bkId, date, inp); });
  wrap('tsPenFileDrop', function(orig, bkId, date, fid){ return penDrop(bkId, date, fid); });
  /* §tsPenPack (lk-inbox c0a2f5c6) · the evidence pages print at the end of the sheet's own print, as legacy; no button of their own */
  wrap('tsPenPackList', function(orig, date){ return T() && T().penPackList ? T().penPackList(date) : []; });
  wrap('tsCotSlipPick', function(orig, bkId, date, inp){ return cotSlipPick(bkId, date, inp); });
  wrap('tsCotSlipDrop', function(orig, bkId, date){ return cotSlipDrop(bkId, date); });
  O.onWrite(function(kind){ var days = O.writeDays ? O.writeDays(kind) : null; if(!days){ last = {}; return; } days.forEach(function(d){ delete last[d]; }); }, { doc_check: 1 });   // §remoteDays
  window.laOps.travelSlips = { pick: slipPick, cotPick: cotSlipPick, cotDrop: cotSlipDrop };
  window.laOps.travelView = { html: html, figures: figures, refresh: refresh, clear: function(){ last = {}; } };
})();
