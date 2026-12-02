/* ════════════════════════════════════════════════════════════════════════
   §flEquip (2026-12-02) · Company Asset → Equipment ⇄ operation-backend
   ────────────────────────────────────────────────────────────────────────
   Gear bought for a boat that is not a Safety item (GPS, radar, speakers, lights …): what each boat has,
   when it was bought, the price, the supplier, the memo, the warranty end and the price comparison.
   Radios and other regulatory items stay in Safety; Safety items get the same purchase block (feSf*).

   Where an item comes from, the same choices as Safety's ⇄ เปลี่ยนชิ้น:
     📄 จาก Memo  · an approved memo: boat, supplier, price of the line, MO number and date come from the memo
     📦 เบิกจากคลัง · one taken out of a warehouse (a withdraw movement), the price is the stock cost
     🛒 ซื้อใหม่  · opens the usual Memo form (boat, item, supplier, price, quotes in the note); register here once approved
     ✎ กรอกเอง  · bought before the system

   GET    /v1/fleet/equipment                → FL_EQUIPMENT (server shape, snake_case; warranty state is the server's)
   GET    /v1/fleet/equipment/memos?boat_id= → the memos an item can be registered from
   POST   /v1/fleet/equipment                · PATCH /v1/fleet/equipment/{id} · POST …/{id}/remove {reason}
   Photos: kind 'eq' in 99-ops-fleet-photos.js → /v1/fleet/equipment/{id}/photos.
   Classic script · after 25-ops-fleet-batteries.js. A refusal shows the server's message and changes nothing on screen.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps;

  var TYPES = {
    radio: ['วิทยุ / สื่อสาร', '#0E5E73'], antenna: ['เสา / สาย', '#5F5E5A'], nav: ['GPS / เรดาร์', '#185FA5'], electric: ['ไฟฟ้า / ไฟ', '#854F0B'],
    av: ['เสียง / จอ', '#7B2D63'], deck: ['ดาดฟ้า / เก้าอี้', '#0F6E56'], other: ['อื่น ๆ', '#5B6170']
  };
  var WS = { ok: ['ในประกัน', '#DDF1EA', '#0B5A43'], soon: ['ใกล้หมดประกัน', '#FAEEDA', '#854F0B'], expired: ['หมดประกัน', '#F1EFE8', '#5B6170'],
    none: ['ไม่มีประกัน', '#F1EFE8', '#8A8F9C'], removed: ['ถอดแล้ว', '#F1EFE8', '#8A8F9C'] };
  var FE = window.FE = window.FE || { boat: null, q: '', sel: null, modal: null, memos: null };
  if(!Array.isArray(window.FL_EQUIPMENT)) window.FL_EQUIPMENT = [];
  var state = { loaded: false, loading: null };

  function E(s){ return (typeof window.faE === 'function') ? window.faE(s) : String(s == null ? '' : s).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function enc(v){ return encodeURIComponent(v == null ? '' : String(v)); }
  function enabled(){ return !!(O && O.enabled && O.enabled()); }
  function list(){ return window.FL_EQUIPMENT; }
  function get(id){ return list().filter(function(x){ return x && x.id === id; })[0] || null; }
  function baht(n){ return n == null || n === '' ? '—' : '฿' + Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 }); }
  function FD(d){ return d ? (typeof window.faFmtD === 'function' ? window.faFmtD(d, 1) : d) : '—'; }
  function can(){ try{ return typeof window.flBoardCanEdit !== 'function' || window.flBoardCanEdit(); }catch(_){ return true; } }
  function boatName(id){ var b = id && typeof window.getBoat === 'function' ? window.getBoat(id) : null; return b ? b.name : (id || '—'); }
  function boats(){ return (typeof window.faCompanyBoats === 'function' ? window.faCompanyBoats() : (window.BOATS || [])).slice().sort(function(a, b){ return String(a.name).localeCompare(String(b.name)); }); }
  function wstate(o){ return (o.warranty && o.warranty.state) || (o.status === 'removed' ? 'removed' : 'none'); }
  function toast(m){ try{ if(typeof window.flShowToast === 'function') window.flShowToast(m); }catch(_){} }
  function photoFrom(p){ return O && typeof O.fleetPhotoFrom === 'function' ? O.fleetPhotoFrom(p) : p; }
  function mapRow(r){ r = r || {}; r.photos = (r.photos || []).map(photoFrom); return r; }
  function upsert(r){ var m = mapRow(r), L = list(), i = L.findIndex(function(x){ return x && x.id === m.id; }); if(i < 0) L.push(m); else L[i] = m; return m; }

  function load(force){
    if(!enabled()) return Promise.resolve(false);
    if(state.loaded && !force) return Promise.resolve(true);
    if(state.loading) return state.loading;
    state.loading = O.get('/v1/fleet/equipment').then(function(res){
      var L = list(); L.length = 0;
      Array.prototype.push.apply(L, ((res && res.equipment) || []).map(mapRow));
      state.loaded = true; after(); return true;
    }).catch(function(e){ O.fail('Could not load boat equipment from operation-backend', e); throw e; })
      .finally(function(){ state.loading = null; });
    return state.loading;
  }
  function after(){
    try{ if(typeof window.flAssetTab !== 'undefined' && window.flAssetTab === 'equipment' && document.getElementById('fl-equip-pink-wrap')) feRender(); }catch(e){ console.error('[flEquip] redraw', e); }
  }
  function write(title, send){
    return O.queue(send).then(function(res){
      O.wrote('fleet-equipment');
      if(res && res.id) upsert(res);
      after(); return res;
    }, function(e){ O.fail(title, e); return null; });
  }

  /* ── the tab ─────────────────────────────────────────────────────────── */
  function feRender(){
    var wrap = document.getElementById('fl-equip-pink-wrap'); if(!wrap) return;
    if(typeof window.faPartsCSS === 'function') window.faPartsCSS();
    wrap.classList.add('fa-pad');
    if(enabled() && !state.loaded && !state.loading) load(false).catch(function(){});
    var FA = window.FA, st = (FA.st.equipment == null ? -1 : FA.st.equipment);
    var all = list().filter(Boolean), act = all.filter(function(o){ return o.status !== 'removed'; });
    var cnt = function(k){ return all.filter(function(o){ return wstate(o) === k; }).length; };
    var stages = [
      { t: 'All equipment', s: 'ติดเรืออยู่', v: act.length, f: null },
      { t: 'ในประกัน', s: 'เกิน 90 วัน', v: cnt('ok'), f: 'ok' },
      { t: 'ใกล้หมดประกัน', s: 'ภายใน 90 วัน', v: cnt('soon'), f: 'soon', red: cnt('soon') > 0 },
      { t: 'หมดประกันแล้ว', s: '', v: cnt('expired'), f: 'expired' },
      { t: 'ไม่มีประกัน', s: 'ไม่ได้กรอก', v: cnt('none'), f: 'none' },
      { t: 'ถอดแล้ว', s: 'removed', v: cnt('removed'), f: 'removed' }
    ];
    var flt = st >= 0 && stages[st] ? stages[st].f : null;
    var shown = all.filter(function(o){ return flt ? wstate(o) === flt : o.status !== 'removed'; });
    var B = boats();
    var onBoat = function(id){ return shown.filter(function(o){ return o.boat_id === id; }); };
    var sum = function(L){ return L.reduce(function(s, o){ return s + (Number(o.price) || 0); }, 0); };
    var bl = '<div class="fa-card"><div style="padding:12px 14px 10px"><div class="fa-kick">กรองตามเรือ</div><div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">'
      + '<button type="button" class="fa-fc' + (!FE.boat ? ' on' : '') + '" onclick="fePickBoat(null)">All ' + shown.length + '</button>'
      + '<button type="button" class="fa-fc" style="border-color:#D9952B;color:#854F0B" onclick="faStage(\'equipment\',2)">ใกล้หมดประกัน ' + cnt('soon') + '</button></div></div><div class="fa-sc">'
      + B.map(function(b){ var L = onBoat(b.id), soon = L.some(function(o){ return wstate(o) === 'soon'; });
          return '<div class="fa-boat' + (FE.boat === b.id ? ' on' : '') + '" onclick="fePickBoat(\'' + E(b.id) + '\')">' + (typeof window.faAv === 'function' ? window.faAv(b, 26) : '')
            + '<span class="fa-el" style="flex:1;min-width:0;font-size:13px;font-weight:600">' + E(b.name) + (soon ? '<i style="display:inline-block;width:6px;height:6px;border-radius:3px;background:#D9952B;margin-left:6px;vertical-align:2px"></i>' : '') + '</span>'
            + '<b class="mono" style="font-size:12.5px;font-weight:500;width:20px;text-align:right;' + (L.length ? '' : 'color:#C5C8CF') + '">' + L.length + '</b></div>'; }).join('')
      + '</div></div>';
    var groups = []; B.forEach(function(b){ if(FE.boat && FE.boat !== b.id) return; var L = onBoat(b.id); if(L.length) groups.push({ b: b, rows: L }); });
    var ids = shown.map(function(o){ return o.id; });
    if(!FE.sel || ids.indexOf(FE.sel) < 0) FE.sel = groups.length ? groups[0].rows[0].id : null;
    var row = function(o){ var S = WS[wstate(o)] || WS.none, t = TYPES[o.type] || TYPES.other, on = o.id === FE.sel;
      return '<div data-q="' + E([o.name, o.brand, o.model, o.supplier, o.memo_no, o.serial].join(' ').toLowerCase()) + '"><div class="fa-prow' + (on ? ' on' : '') + '" style="background:' + (on ? '#E8F3FB' : 'transparent') + '" onclick="fePick(\'' + E(o.id) + '\')">'
        + '<span class="fa-bdg" style="color:#fff;background:' + t[1] + ';border-color:' + t[1] + ';min-width:74px;text-align:center">' + E(t[0]) + '</span>'
        + '<div style="flex:1;min-width:0"><div class="fa-el" style="font-size:12.5px;font-weight:600">' + E(o.name) + '</div>'
        + '<div class="fa-el" style="font-size:10.5px;color:#8A8F9C;margin-top:2px">' + E([[o.brand, o.model].filter(Boolean).join(' '), o.supplier || '', o.memo_no || ''].filter(Boolean).join(' · ') || '—') + '</div>'
        + '<div style="display:flex;align-items:center;gap:6px;margin-top:3px"><span class="fa-st" style="background:' + S[1] + ';color:' + S[2] + '">' + S[0] + '</span><span style="font-size:10.5px;color:#8A8F9C">'
        + (o.warranty_until ? 'ถึง ' + E(FD(o.warranty_until)) : '') + '</span><b class="mono" style="margin-left:auto;font-size:12px;font-weight:500">' + (o.price != null ? baht(o.price) : '') + '</b></div></div></div></div>'; };
    var mid = '<div class="fa-card"><div style="padding:12px 14px 10px"><div style="display:flex;align-items:baseline;gap:6px"><b style="font-size:14px;font-weight:800">อุปกรณ์ประจำเรือ</b><span style="font-size:11.5px;color:#8A8F9C">'
      + shown.length + ' รายการ · ตามเรือ · วิทยุ/ของตามกฎอยู่ที่แท็บ Safety</span></div>'
      + '<input class="fa-q" style="width:100%;margin-top:8px" placeholder="ค้นหา ชื่อ / ยี่ห้อ / ร้าน / MO…" value="' + E(FE.q || '') + '" oninput="feFilter(this.value)"></div>'
      + '<div class="fa-sc" id="fl-equip-listpanel">' + (groups.length ? groups.map(function(g){
          return '<div class="fa-grp">' + (typeof window.faAv === 'function' ? window.faAv(g.b, 22) : '') + '<span>' + E(g.b.name) + '</span><em class="mono" style="color:#5B6170;font-weight:500">' + baht(sum(g.rows)) + '</em></div>' + g.rows.map(row).join(''); }).join('')
        : '<div style="padding:28px;text-align:center;color:#8A8F9C;font-size:12.5px">' + (state.loading ? 'กำลังโหลด…' : 'ยังไม่มีอุปกรณ์ในกลุ่มนี้ · กด + Add equipment') + '</div>') + '</div></div>';
    var sel = get(FE.sel);
    var det = '<div class="fa-card" id="fe-detail">' + (sel ? feDetail(sel) : '<div style="padding:40px;text-align:center;color:#8A8F9C">เลือกรายการทางซ้าย หรือกด + Add equipment</div>') + '</div>';
    if(typeof window.faShell === 'function') window.faShell({ big: act.length, bigT: 'Equipment on boats', bigS: 'มูลค่า ' + baht(sum(act)) + ' · ' + new Set(act.map(function(o){ return o.boat_id; })).size + ' ลำ',
      badges: { docs: (typeof window.faDocAlertCount === 'function') ? window.faDocAlertCount() : 0 }, stages: stages,
      chips: cnt('soon') ? ('<span class="fa-chip amb"><b>' + cnt('soon') + '</b>ใกล้หมดประกัน</span>') : '', add: ['Add equipment', 'feOpenForm(null)'] });
    var keep = document.getElementById('fl-equip-listpanel'), kt = keep ? keep.scrollTop : 0;
    wrap.innerHTML = '<div class="fa-3">' + bl + mid + det + '</div>';
    var lp = document.getElementById('fl-equip-listpanel'); if(lp) lp.scrollTop = kt;
    if(FE.q) feFilter(FE.q);
  }
  function fePickBoat(id){ FE.boat = (FE.boat === id) ? null : id; feRender(); }
  function fePick(id){ FE.sel = id; feRender(); }
  function feFilter(v){ FE.q = v; var q = String(v || '').toLowerCase(), lp = document.getElementById('fl-equip-listpanel'); if(!lp) return;
    lp.querySelectorAll('[data-q]').forEach(function(d){ d.style.display = (!q || d.getAttribute('data-q').indexOf(q) >= 0) ? '' : 'none'; }); }

  /* the purchase block, shared with Safety items (§flEquip) */
  function quotesTable(o){
    var Q = (o.quotes || []).slice();
    if(!Q.length) return '';
    if(o.supplier && !Q.some(function(q){ return q.supplier === o.supplier; }) && o.price != null) Q.unshift({ supplier: o.supplier, price: o.price, chosen: true });
    Q.forEach(function(q){ if(!Q.some(function(x){ return x.chosen; }) && q.supplier === o.supplier) q.chosen = true; });
    var chosen = Q.filter(function(q){ return q.chosen; })[0], others = Q.filter(function(q){ return !q.chosen; }).map(function(q){ return Number(q.price) || 0; });
    var save = chosen && others.length ? Math.min.apply(null, others) - Number(chosen.price) : null;
    return '<div class="fa-sec fa-kick">ใบเทียบราคา · ' + Q.length + ' ร้าน</div><div style="padding:0 18px 12px"><table style="width:100%;border-collapse:collapse;font-size:12.5px">'
      + Q.map(function(q){ return '<tr style="border-bottom:1px solid #F0F0EC;' + (q.chosen ? 'background:#F2F8FD' : '') + '"><td style="padding:8px 6px">' + (q.chosen ? '<b>✓ ' + E(q.supplier) + '</b> <span style="font-size:10.5px;color:#185FA5;font-weight:700;margin-left:4px">เลือก</span>' : E(q.supplier)) + '</td>'
        + '<td class="mono" style="padding:8px 6px;text-align:right;' + (q.chosen ? 'font-weight:600' : 'color:#5B6170') + '">' + baht(q.price) + '</td></tr>'; }).join('')
      + '</table>' + (save != null ? '<div style="font-size:11.5px;color:' + (save >= 0 ? '#0B5A43' : '#A32D2D') + ';margin-top:6px">' + (save >= 0 ? 'ถูกกว่าร้านถัดไป ' + baht(save) : 'แพงกว่าร้านที่ถูกที่สุด ' + baht(-save)) + '</div>' : '') + '</div>';
  }
  function purchaseTiles(o){
    var S = WS[wstate(o)] || WS.none, n = o.warranty && o.warranty.days_left;
    return '<div style="display:flex;border-top:1px solid #ECEBE6;border-bottom:1px solid #ECEBE6;flex-wrap:wrap">'
      + '<div class="fa-tile" style="flex:1"><div class="fa-kick">ซื้อเมื่อ</div><b style="font-size:16px">' + E(FD(o.buy_date)) + '</b><i>ติดตั้ง ' + E(FD(o.install_date)) + '</i></div>'
      + '<div class="fa-tile" style="flex:1"><div class="fa-kick">ราคา · ร้าน</div><b style="font-size:16px" class="mono">' + baht(o.price) + '</b><i>' + E([o.supplier || 'ไม่ได้กรอกร้าน', o.memo_no].filter(Boolean).join(' · ')) + '</i></div>'
      + '<div class="fa-tile" style="flex:1"><div class="fa-kick">ประกันถึง</div><b style="font-size:16px">' + E(FD(o.warranty_until)) + '</b><i style="color:' + S[2] + '">'
      + (o.warranty_until ? (n == null ? S[0] : n < 0 ? 'หมดแล้ว ' + (-n) + ' วัน' : 'อีก ' + n + ' วัน') : 'ไม่มีประกัน') + '</i></div></div>';
  }
  function feDetail(o){
    var S = WS[wstate(o)] || WS.none, t = TYPES[o.type] || TYPES.other, removed = o.status === 'removed';
    var btns = removed ? '' : '<button type="button" class="fa-btn" onclick="feRemove(\'' + E(o.id) + '\')">ถอดออก</button>';
    btns += '<button type="button" class="fa-btn pri" onclick="feOpenForm(\'' + E(o.id) + '\')">Edit</button>';
    var src = o.source === 'memo' ? '📄 จาก ' + E(o.memo_no || 'Memo') : o.source === 'stock' ? '📦 เบิกจากคลัง' : '✎ กรอกเอง';
    var head = '<div style="display:flex;align-items:center;gap:14px;padding:16px 20px;flex-wrap:wrap"><span style="font-size:11px;font-weight:700;color:#fff;background:' + t[1] + ';padding:6px 8px;border-radius:6px;min-width:64px;text-align:center">' + E(t[0]) + '</span>'
      + '<div style="flex:1;min-width:240px"><div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><b style="font-size:20px;font-weight:700">' + E(o.name) + '</b><span style="background:' + S[1] + ';color:' + S[2] + ';padding:2px 9px;border-radius:7px;font-size:11px;font-weight:700">' + S[0] + '</span></div>'
      + '<div style="font-size:13px;color:#5B6170;margin-top:2px">' + E([[o.brand, o.model].filter(Boolean).join(' '), o.serial ? 'S/N ' + o.serial : '', o.qty > 1 ? '×' + o.qty : ''].filter(Boolean).join(' · ') || '—') + ' · <b style="color:#0F1B3D">' + E(boatName(o.boat_id)) + '</b> · ' + src + '</div></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + btns + '</div></div>';
    var alert = '';
    if(wstate(o) === 'soon') alert = '<div class="fa-alert amb" style="border-top:1px solid #EBD3A6"><b>!</b><span style="flex:1">ประกันจะหมด ' + E(FD(o.warranty_until)) + ' · ถ้ามีอาการให้เคลมกับ ' + E(o.supplier || 'ร้าน') + ' ก่อนหมด</span></div>';
    if(removed) alert = '<div class="fa-alert amb" style="border-top:1px solid #EBD3A6"><b>!</b><span style="flex:1">ถอดออกแล้ว ' + E(FD(o.removed_date)) + ' · ' + E(o.removed_reason || '') + '</span></div>';
    var photos = (typeof window.flpCard === 'function') ? ('<div style="padding:10px 14px;border-top:1px solid #ECEBE6">' + window.flpCard('eq', o.id, { cols: 3, title: 'รูป · ใบเสนอราคา / ใบเสร็จ / ป้ายรุ่น' }) + '</div>') : '';
    var log = (o.log || []).slice().reverse();
    var logH = '<div class="fa-sec fa-kick">ประวัติ · ใหม่ → เก่า · ' + log.length + ' รายการ</div>' + (log.length ? log.map(function(l){
      return '<div class="fa-log"><span class="mono" style="flex:none;width:86px;font-size:11px;color:#5B6170">' + E(l.date ? window.faFmtD(l.date) : '') + '</span><span style="flex:1;font-size:12.5px">' + E(l.desc || l.type || '') + (l.by ? ' <span style="color:#8A8F9C">· ' + E(l.by) + '</span>' : '') + '</span></div>'; }).join('')
      : '<div style="padding:14px 18px;color:#8A8F9C;font-size:12px">ยังไม่มีประวัติ</div>');
    var note = o.note ? '<div style="padding:10px 18px;font-size:12px;color:#5B6170;border-top:1px solid #ECEBE6">หมายเหตุ: ' + E(o.note) + '</div>' : '';
    return head + alert + purchaseTiles(o) + quotesTable(o) + photos + logH + note;
  }

  /* ── the form ────────────────────────────────────────────────────────── */
  var INP = 'width:100%;box-sizing:border-box;border:1px solid #DCE2E8;border-radius:8px;padding:7px 10px;font-size:12.5px;font-family:inherit;margin-top:3px;background:#fff';
  var LB = 'font-size:10px;color:#6B7280;font-weight:700';
  var BTN = 'border:1px solid #DCE2E8;background:#fff;color:#0F1B3D;border-radius:8px;padding:8px 16px;font-size:12.5px;font-weight:700;font-family:inherit;cursor:pointer';
  function F(l, h){ return '<div><label style="' + LB + '">' + l + '</label>' + h + '</div>'; }
  function quotesInputs(prefix, Q){
    Q = (Q || []).filter(function(q){ return !q.chosen; });
    while(Q.length < 2) Q.push({ supplier: '', price: '' });
    return '<div id="' + prefix + '-quotes" style="display:grid;grid-template-columns:1fr 120px;gap:6px">' + Q.map(function(q, i){
      return '<input data-qs style="' + INP + ';margin:0" placeholder="ร้านที่ ' + (i + 2) + '" value="' + E(q.supplier) + '"><input data-qp inputmode="decimal" style="' + INP + ';margin:0;text-align:right;font-family:\'DM Mono\',monospace" placeholder="ราคา" value="' + E(q.price) + '">'; }).join('') + '</div>';
  }
  function readQuotes(prefix, chosenSupplier, chosenPrice){
    var box = document.getElementById(prefix + '-quotes'); if(!box) return undefined;
    var S = box.querySelectorAll('[data-qs]'), P = box.querySelectorAll('[data-qp]'), out = [];
    for(var i = 0; i < S.length; i++){
      var s = String(S[i].value || '').trim(), p = parseFloat(String(P[i].value || '').replace(/,/g, ''));
      if(s && p >= 0) out.push({ supplier: s, price: p, chosen: false });
    }
    if(out.length && chosenSupplier) out.unshift({ supplier: chosenSupplier, price: Number(chosenPrice) || 0, chosen: true });
    return out;
  }
  function memoOptions(boatId){
    var M = (FE.memos || []).filter(function(m){ return !boatId || !m.boat_id || m.boat_id === boatId; });
    if(!M.length) return '<option value="">' + (FE.memos ? 'ไม่มี Memo ที่อนุมัติแล้วของเรือลำนี้' : 'กำลังโหลด…') + '</option>';
    return '<option value="">— เลือก Memo —</option>' + M.map(function(m){
      return '<option value="' + E(m.id) + '">' + E([m.no, m.boat_id ? boatName(m.boat_id) : 'ไม่ระบุเรือ', m.supplier || '', m.title || '', baht(m.amount), m.received_date ? 'รับของ ' + FD(m.received_date) : 'อนุมัติ ' + FD(m.approved_date), m.registered ? '(ลงแล้ว ' + m.registered + ')' : ''].filter(Boolean).join(' · ')) + '</option>'; }).join('');
  }
  function stockOptions(){
    var L = (typeof window.FL_INVENTORY !== 'undefined' ? window.FL_INVENTORY : []).filter(function(x){ return x && !x.deletedAt && (x.stocks || []).some(function(s){ return s.qty > 0; }); });
    if(!L.length) return '<option value="">ไม่มีของในคลัง</option>';
    return '<option value="">— เลือกของในคลัง —</option>' + L.map(function(x){ return (x.stocks || []).filter(function(s){ return s.qty > 0; }).map(function(s){
      return '<option value="' + E(x.id + '|' + s.warehouse) + '">' + E([x.name, x.partNo || '', s.location + ' เหลือ ' + s.qty, baht(x.cost)].filter(Boolean).join(' · ')) + '</option>'; }).join(''); }).join('');
  }
  function feOpenForm(id, opt){
    if(!can()){ window.alert('No permission to edit fleet assets'); return; }
    opt = opt || {};
    var o = id ? get(id) : null;
    var src = o ? o.source : (FE.modal && FE.modal.src) || 'memo';
    var boatId = o ? o.boat_id : (opt.boatId || FE.boat || '');
    var v = function(k, d){ return E(o && o[k] != null ? o[k] : (d == null ? '' : d)); };
    var B = boats();
    var tog = o ? '' : '<div><label style="' + LB + '">ที่มาของอุปกรณ์ (แบบเดียวกับปุ่ม เปลี่ยนชิ้น ในแท็บ Safety)</label><div style="display:flex;background:#F5F4EE;border-radius:19px;padding:3px;gap:2px;margin-top:4px;flex-wrap:wrap">'
      + [['memo', '📄 จาก Memo'], ['stock', '📦 เบิกจากคลัง'], ['buy', '🛒 ซื้อใหม่ (สร้าง MO)'], ['none', '✎ กรอกเอง']].map(function(s){
          var on = s[0] === src; return '<button type="button" onclick="feSetSrc(\'' + s[0] + '\')" style="flex:1;border:none;cursor:pointer;font-family:inherit;border-radius:16px;padding:6px 10px;font-size:11.5px;font-weight:' + (on ? 700 : 600) + ';background:' + (on ? '#16265C' : 'transparent') + ';color:' + (on ? '#fff' : '#6B7280') + '">' + s[1] + '</button>'; }).join('') + '</div></div>';
    var fromMemo = !o && src === 'memo', lockMemo = (o && o.source === 'memo') || fromMemo;
    var srcBox = '';
    if(fromMemo) srcBox = F('เลือก Memo (อนุมัติแล้ว)', '<select id="fe-memo" style="' + INP + '" onchange="feMemoPicked()">' + memoOptions(boatId) + '</select>')
      + '<div id="fe-line-row" style="display:none">' + F('รายการใน Memo', '<select id="fe-line" style="' + INP + '" onchange="feMemoPicked(1)"></select>') + '</div>'
      + '<div style="font-size:11.5px;color:#185FA5;background:#E3EEF9;border-radius:8px;padding:6px 10px">ดึง เรือ · ร้าน · ราคา · วันที่ · เลข MO มาจาก Memo ให้ (แก้ที่ Memo เท่านั้น)</div>';
    if(!o && src === 'stock') srcBox = F('ของในคลัง', '<select id="fe-stock" style="' + INP + '" onchange="feStockPicked()">' + stockOptions() + '</select>')
      + '<div style="font-size:11.5px;color:#7A4300;background:#FFF8EC;border-radius:8px;padding:6px 10px">ตัดสต็อก 1 ชิ้นจากคลังที่เลือก · ราคา = ต้นทุนในคลัง</div>';
    if(!o && src === 'buy') srcBox = '<div style="font-size:11.5px;color:#7A4300;background:#FFF8EC;border-radius:8px;padding:8px 10px;line-height:1.6"><b>🛒 จะเปิดฟอร์ม Memo ตามปกติ</b> พร้อมเรือ ชื่อของ ร้าน ราคา และใบเทียบราคาในหมายเหตุ ให้ผู้อนุมัติเห็น<br>อนุมัติแล้วกลับมากด + Add equipment → 📄 จาก Memo เพื่อลงทะเบียนเข้าเรือ</div>';
    var ro = lockMemo ? ';background:#F4F5F8" readonly title="มาจาก Memo · แก้ที่ Memo' : '';
    var typeSel = '<select id="fe-type" style="' + INP + '">' + Object.keys(TYPES).map(function(k){ return '<option value="' + k + '"' + ((o ? o.type : 'other') === k ? ' selected' : '') + '>' + E(TYPES[k][0]) + '</option>'; }).join('') + '</select>';
    var h = '<div style="padding:12px 16px;border-bottom:1px solid #EEF1F4;display:flex;align-items:center;gap:8px"><b style="font-size:14px">' + (o ? 'แก้ไขอุปกรณ์' : 'เพิ่มอุปกรณ์ประจำเรือ') + '</b><span style="font-size:11px;color:#6B7280">' + (o ? E(o.name) : 'ของที่ซื้อมาติดเรือ 1 รายการ · วิทยุ/ของตามกฎ ใช้แท็บ Safety') + '</span><span style="flex:1"></span><button type="button" onclick="feClose()" style="border:none;background:transparent;font-size:18px;color:#6B7280;cursor:pointer">&times;</button></div>'
      + '<div style="padding:12px 16px;display:flex;flex-direction:column;gap:10px;overflow:auto;max-height:72vh">' + tog + srcBox
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + F('เรือ', '<select id="fe-boat" style="' + INP + '" onchange="feBoatChanged()">' + '<option value="">— เลือกเรือ —</option>' + B.map(function(b){ return '<option value="' + E(b.id) + '"' + (b.id === boatId ? ' selected' : '') + '>' + E(b.name) + '</option>'; }).join('') + '</select>') + F('ประเภท', typeSel) + '</div>'
      + F('ชื่อรายการ', '<input id="fe-name" style="' + INP + '" value="' + v('name') + '" placeholder="เช่น GPS / Fish finder">')
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 70px;gap:8px">' + F('ยี่ห้อ', '<input id="fe-brand" style="' + INP + '" value="' + v('brand') + '">') + F('รุ่น', '<input id="fe-model" style="' + INP + '" value="' + v('model') + '">')
      + F('Serial (ถ้ามี)', '<input id="fe-serial" style="' + INP + ';font-family:\'DM Mono\',monospace" value="' + v('serial') + '">') + F('จำนวน', '<input id="fe-qty" type="number" min="1" style="' + INP + '" value="' + v('qty', 1) + '">') + '</div>'
      + (src === 'buy' && !o ? '' : '<div style="border-top:1px solid #EEF1F4;padding-top:10px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">'
        + F('วันติดตั้ง', '<input id="fe-inst" type="date" style="' + INP + '" value="' + v('install_date', (typeof TODAY_STR !== 'undefined' ? TODAY_STR : '')) + '">')
        + F('ราคา ฿' + (lockMemo ? ' (จาก MO)' : ''), '<input id="fe-price" inputmode="decimal" style="' + INP + ';text-align:right;font-family:\'DM Mono\',monospace' + ro + '" value="' + v('price') + '">')
        + F('ร้าน' + (lockMemo ? ' (จาก MO)' : ''), '<input id="fe-supplier" style="' + INP + ro + '" value="' + v('supplier') + '">') + '</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:8px">'
        + F('วันซื้อ' + (lockMemo ? ' (จาก MO)' : ''), '<input id="fe-buy" type="date" style="' + INP + ro + '" value="' + v('buy_date') + '">')
        + F('เลข MO' + (lockMemo ? '' : ' (ถ้ามี)'), '<input id="fe-memono" style="' + INP + ';font-family:\'DM Mono\',monospace' + ro + '" value="' + v('memo_no') + '">')
        + F('ประกัน (เดือน)', '<input id="fe-wm" type="number" min="0" style="' + INP + '" placeholder="12" oninput="feWarrantySync()">')
        + F('ประกันถึง', '<input id="fe-wu" type="date" style="' + INP + '" value="' + v('warranty_until') + '">') + '</div>'
        + '<div style="font-size:11px;color:#8A8F9C">กรอกเดือนหรือวันที่อย่างใดอย่างหนึ่ง · ระบบเตือนในแท็บ Equipment ล่วงหน้า 90 วัน</div>')
      + '<div style="border-top:1px solid #EEF1F4;padding-top:10px"><div style="' + LB + ';margin-bottom:4px">ใบเทียบราคา (ถ้ามี) · ร้านอื่นที่ขอราคา</div>' + quotesInputs('fe', o && o.quotes) + '</div>'
      + F('หมายเหตุ', '<input id="fe-note" style="' + INP + '" value="' + v('note') + '">')
      + (o ? '' : '<div style="font-size:11px;color:#8A8F9C">บันทึกแล้วแนบรูปใบเทียบราคา / ใบเสร็จ / ป้ายรุ่นได้ที่แผงรายละเอียด</div>')
      + '</div><div style="padding:10px 16px;border-top:1px solid #EEF1F4;display:flex;gap:8px;justify-content:flex-end"><button type="button" onclick="feClose()" style="' + BTN + '">ยกเลิก</button>'
      + '<button type="button" onclick="feSave()" style="' + BTN + ';background:#16265C;border-color:#16265C;color:#fff">' + (src === 'buy' && !o ? 'เปิดฟอร์ม Memo' : 'บันทึก') + '</button></div>';
    feClose(true);
    var ov = document.createElement('div'); ov.id = 'fe-modal';
    ov.style.cssText = 'position:fixed;inset:0;z-index:10060;background:rgba(15,27,61,.45);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;font-family:\'DM Sans\',\'IBM Plex Sans Thai\',sans-serif;color:#0F1B3D';
    ov.innerHTML = '<div style="background:#fff;border-radius:14px;width:600px;max-width:100%;box-shadow:0 20px 50px rgba(2,10,30,.3)">' + h + '</div>';
    ov.addEventListener('click', function(e){ if(e.target === ov) feClose(); });
    document.body.appendChild(ov);
    FE.modal = { id: id || null, src: src };
    if(fromMemo && !FE.memos) loadMemos().then(function(){ var s = document.getElementById('fe-memo'); if(s) s.innerHTML = memoOptions(gv('fe-boat')); });
  }
  function gv(k){ var el = document.getElementById(k); return el ? String(el.value || '').trim() : ''; }
  function loadMemos(){
    if(!enabled()){ FE.memos = []; return Promise.resolve([]); }
    return O.get('/v1/fleet/equipment/memos').then(function(r){ FE.memos = (r && r.memos) || []; return FE.memos; }, function(e){ O.fail('Could not load memos', e); FE.memos = []; return []; });
  }
  function feSetSrc(s){
    var keep = { boat: gv('fe-boat'), name: gv('fe-name'), type: gv('fe-type') };
    FE.modal = { id: null, src: s };
    feOpenForm(null, { boatId: keep.boat });
    if(keep.name && document.getElementById('fe-name')) document.getElementById('fe-name').value = keep.name;
    if(keep.type && document.getElementById('fe-type')) document.getElementById('fe-type').value = keep.type;
  }
  function feBoatChanged(){ var s = document.getElementById('fe-memo'); if(s){ var cur = s.value; s.innerHTML = memoOptions(gv('fe-boat')); s.value = cur; } }
  function setv(k, val){ var el = document.getElementById(k); if(el) el.value = val == null ? '' : val; }
  function feMemoPicked(lineOnly){
    var m = (FE.memos || []).filter(function(x){ return x.id === gv('fe-memo'); })[0], lr = document.getElementById('fe-line-row'), ls = document.getElementById('fe-line');
    if(!m){ if(lr) lr.style.display = 'none'; return; }
    if(!lineOnly && ls){
      ls.innerHTML = m.lines.map(function(l){ return '<option value="' + E(l.id) + '">' + E(l.name + ' · ' + l.qty + ' × ' + baht(l.price)) + '</option>'; }).join('');
      if(lr) lr.style.display = m.lines.length > 1 ? '' : 'none';
    }
    var l = m.lines.filter(function(x){ return x.id === gv('fe-line'); })[0] || m.lines[0];
    if(m.boat_id) setv('fe-boat', m.boat_id);
    if(l){ setv('fe-name', l.name); setv('fe-price', Math.round(l.qty * l.price * (1 - (l.discount_pct || 0) / 100) * 100) / 100); }
    setv('fe-supplier', m.supplier || ''); setv('fe-memono', m.no); setv('fe-buy', m.received_date || m.approved_date || m.memo_date || '');
    feWarrantySync();
  }
  function feStockPicked(){
    var p = gv('fe-stock').split('|'), x = (window.FL_INVENTORY || []).filter(function(i){ return i.id === p[0]; })[0];
    if(x){ setv('fe-name', x.name); setv('fe-price', x.cost || ''); setv('fe-supplier', x.supplier || ''); }
  }
  function addMonths(ymd, n){ var d = new Date(ymd + 'T12:00:00'); if(isNaN(d)) return ''; d.setMonth(d.getMonth() + n); return typeof window.bookingV2LocalYMD === 'function' ? window.bookingV2LocalYMD(d) : d.toISOString().slice(0, 10); }
  function feWarrantySync(){ var m = parseInt(gv('fe-wm'), 10), base = gv('fe-buy') || gv('fe-inst'); if(m > 0 && base) setv('fe-wu', addMonths(base, m)); }
  function feClose(quiet){ var m = document.getElementById('fe-modal'); if(m) m.remove(); if(!quiet) FE.modal = null; }

  function feSave(){
    var M = FE.modal; if(!M) return null;
    var cur = M.id ? get(M.id) : null;
    var num = function(k){ var s = gv(k).replace(/,/g, ''); return s === '' ? null : parseFloat(s); };
    var body = { boat_id: gv('fe-boat') || null, type: gv('fe-type'), name: gv('fe-name'), brand: gv('fe-brand'), model: gv('fe-model'), serial: gv('fe-serial'),
      qty: parseInt(gv('fe-qty'), 10) || 1, note: gv('fe-note') };
    if(!cur && M.src === 'buy') return openBuyMemo(body);
    if(!body.boat_id && !(M.src === 'memo' && !cur)){ window.alert('Pick a boat'); return null; }
    body.install_date = gv('fe-inst') || null;
    body.warranty_until = gv('fe-wu') || null;
    var lock = (cur && cur.source === 'memo') || (!cur && M.src === 'memo');
    if(!lock){ body.price = num('fe-price'); body.supplier = gv('fe-supplier'); body.buy_date = gv('fe-buy') || null; body.memo_no = gv('fe-memono'); }
    body.quotes = readQuotes('fe', lock ? gv('fe-supplier') : body.supplier, lock ? num('fe-price') : body.price);
    if(!cur){
      body.source = M.src;
      if(M.src === 'memo'){ body.memo_id = gv('fe-memo'); var ls = document.getElementById('fe-line'); if(ls && ls.value) body.memo_line_id = ls.value; if(!body.memo_id){ window.alert('Pick a memo'); return null; } }
      if(M.src === 'stock'){ var p = gv('fe-stock').split('|'); if(!p[0]){ window.alert('Pick a stock item'); return null; } body.stock_item_id = p[0]; body.warehouse = p[1]; }
    }
    var send = cur ? function(){ return O.patch('/v1/fleet/equipment/' + enc(cur.id), body); } : function(){ return O.post('/v1/fleet/equipment', body); };
    return write(cur ? 'Equipment not updated' : 'Equipment not saved', send).then(function(res){
      if(!res) return null;
      feClose(); FE.sel = res.id; FE.memos = null;
      toast(cur ? 'Equipment updated' : 'Equipment saved');
      if(M.src === 'stock' && O.fleetStock && typeof O.fleetStock.reload === 'function'){ try{ O.fleetStock.reload(); }catch(_){} }
      after(); return res;
    });
  }
  /* 🛒 ซื้อใหม่: the usual Memo form, filled; the boat rides along to its save (25-ops-fleet-stock.js reads window._feMemoBoatId) */
  function openBuyMemo(body){
    if(!body.boat_id){ window.alert('Pick a boat'); return null; }
    if(typeof window.flOpenMemoFromInventory !== 'function'){ window.alert('Memo form not available'); return null; }
    var Q = readQuotes('fe', null, null) || [];
    feClose();
    window.flOpenMemoFromInventory();
    window._feMemoBoatId = body.boat_id;
    setv('memo-subject', 'สั่งซื้อ ' + (body.name || 'อุปกรณ์') + ' · ' + boatName(body.boat_id));
    var note = 'อุปกรณ์ประจำเรือ ' + boatName(body.boat_id) + (Q.length ? ' · เทียบราคา: ' + Q.map(function(q){ return q.supplier + ' ' + baht(q.price); }).join(', ') : '');
    setv('memo-note', note);
    var rb = document.getElementById('memo-ref-box'); if(rb) rb.innerHTML = '<div style="font-size:11px;color:var(--ink-soft)">⚓ อุปกรณ์ประจำเรือ · ' + E(boatName(body.boat_id)) + ' · อนุมัติแล้วลงทะเบียนที่ Company Asset → Equipment</div>';
    try{ if(Array.isArray(window._memoItems) && body.name){ window._memoItems.push({ name: [body.name, body.brand, body.model].filter(Boolean).join(' '), qty: body.qty || 1, price: 0, fromInventory: false, category: 'parts' }); if(typeof window.memoRenderItems === 'function') window.memoRenderItems(); } }catch(_){}
    return null;
  }
  function feRemove(id){
    if(!can()) return null;
    var o = get(id); if(!o) return null;
    var why = window.prompt('เหตุผลที่ถอดออก (เสีย / ขาย / ย้ายเข้าคลัง / เคลม)', 'เสีย'); if(why == null || !String(why).trim()) return null;
    return write('Equipment not removed', function(){ return O.post('/v1/fleet/equipment/' + enc(id) + '/remove', { reason: String(why).trim() }); });
  }

  /* ── Safety items: the same purchase block (§flEquip) ───────────────── */
  function sfPurchase(it){
    return { price: it.price, supplier: it.supplier, memo_no: it.memoNo, buy_date: it.buyDate, install_date: it.installDate, warranty_until: it.warrantyUntil,
      warranty: it.warrantyUntil ? { state: (function(){ var n = Math.ceil((new Date(it.warrantyUntil) - new Date(typeof TODAY_STR !== 'undefined' ? TODAY_STR : new Date())) / 864e5); return n < 0 ? 'expired' : n <= 90 ? 'soon' : 'ok'; })(),
        days_left: Math.ceil((new Date(it.warrantyUntil) - new Date(typeof TODAY_STR !== 'undefined' ? TODAY_STR : new Date())) / 864e5) } : { state: 'none' }, quotes: it.quotes || [], status: it.status };
  }
  /* the detail panel's block: nothing until something was entered, then the same tiles and comparison as Equipment */
  function feSfDetailBlock(it){
    var p = sfPurchase(it);
    if(p.price == null && !p.supplier && !p.memo_no && !p.warranty_until && !(p.quotes || []).length)
      return '<div class="fa-sec fa-kick">การซื้อ · ประกัน</div><div style="padding:10px 20px 14px;color:#8A8F9C;font-size:12px">ยังไม่ได้กรอกราคา ร้าน หรือประกัน · กด Edit เพื่อเพิ่ม</div>';
    return '<div class="fa-sec fa-kick">การซื้อ · ประกัน</div>' + purchaseTiles(p) + quotesTable(p);
  }
  function feSfFormFill(it){
    var body = document.querySelector('#fl-modal-safety .modal-body') || document.querySelector('#fl-modal-safety .modal-footer');
    if(!body) return;
    var box = document.getElementById('fe-sf-purchase');
    if(!box){ box = document.createElement('div'); box.id = 'fe-sf-purchase'; box.style.cssText = 'border-top:1px solid #EEF1F4;margin-top:10px;padding-top:10px;display:flex;flex-direction:column;gap:8px'; body.appendChild(box); }
    var v = function(k){ return E(it && it[k] != null ? it[k] : ''); };
    box.innerHTML = '<div style="' + LB + '">การซื้อ · ประกัน (ถ้ามี)</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">' + F('ราคา ฿', '<input id="fe-sf-price" inputmode="decimal" style="' + INP + ';text-align:right;font-family:\'DM Mono\',monospace" value="' + v('price') + '">')
      + F('ร้าน', '<input id="fe-sf-supplier" style="' + INP + '" value="' + v('supplier') + '">') + F('เลข MO', '<input id="fe-sf-memono" style="' + INP + ';font-family:\'DM Mono\',monospace" value="' + v('memoNo') + '">') + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + F('วันซื้อ', '<input id="fe-sf-buy" type="date" style="' + INP + '" value="' + v('buyDate') + '">') + F('ประกันถึง', '<input id="fe-sf-wu" type="date" style="' + INP + '" value="' + v('warrantyUntil') + '">') + '</div>'
      + '<div><div style="' + LB + ';margin-bottom:4px">ใบเทียบราคา · ร้านอื่นที่ขอราคา</div>' + quotesInputs('fe-sf', it && it.quotes) + '</div>';
  }
  function feSfFormRead(){
    if(!document.getElementById('fe-sf-purchase')) return {};
    var p = gv('fe-sf-price').replace(/,/g, ''), price = p === '' ? null : parseFloat(p), sup = gv('fe-sf-supplier');
    return { price: price, supplier: sup, memo_no: gv('fe-sf-memono'), buy_date: gv('fe-sf-buy') || null, warranty_until: gv('fe-sf-wu') || null, quotes: readQuotes('fe-sf', sup, price) || [] };
  }

  window.feRender = feRender; window.fePickBoat = fePickBoat; window.fePick = fePick; window.feFilter = feFilter; window.feDetail = feDetail;
  window.feOpenForm = feOpenForm; window.feSetSrc = feSetSrc; window.feBoatChanged = feBoatChanged; window.feMemoPicked = feMemoPicked; window.feStockPicked = feStockPicked;
  window.feWarrantySync = feWarrantySync; window.feClose = feClose; window.feSave = feSave; window.feRemove = feRemove;
  window.feSfDetailBlock = feSfDetailBlock; window.feSfFormFill = feSfFormFill; window.feSfFormRead = feSfFormRead;
  window.feAfter = after;
  if(O){
    O.fleetEquipment = {
      load: function(){ return load(true); }, ensureLoaded: function(){ return load(false); },
      reload: function(id){ return O.get('/v1/fleet/equipment/' + enc(id)).then(function(r){ upsert(r); after(); return r; }); }
    };
    if(enabled()){
      if(O.later) O.later('fleet equipment', function(){ return load(false); }, 5, ['fl-asset']);
      else load(false).catch(function(){});
    }
  }
})();
