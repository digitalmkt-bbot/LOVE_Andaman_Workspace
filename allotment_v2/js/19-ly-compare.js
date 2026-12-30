/* ══ §lyCmp (2026-12-20) · Sales › เทียบปีที่แล้ว ══
   owner "อยากเอาข้อมูลเก็บเป็นฐานข้อมูลในระบบเลย … สร้างอีกหน้าต่างนึงเป็นเรื่องของการเปรียบเทียบ ยอดคนเดินทางเปรียบเทียบกันที่เท่าไหร่
          และสามารถเอารายเอเจ้นมาเปรียบเทียบได้ด้วย · ใน google sheet จะมีทั้ง B2B B2C · B2C จะใช้ชื่อ Love แล้วตามด้วยชื่อพนักงาน"
   ข้อมูลปีที่แล้ว = Google Sheet ของฝ่ายขาย (1 ไฟล์ = 1 โปรแกรม 1 เดือน, แท็บ 1–31 = วันเดินทาง) อัปโหลดเป็น Excel แล้วเก็บที่ server
   (operation-backend §lyHist, migration 776: history_sheets / history_rows / history_agent_map) · ไม่ใช่ booking ไม่ไปปนที่นั่ง รถ บิล รายงานเงิน
   API: GET/PUT/DELETE /v1/history/sheets/{program}/{month} · GET /v1/history/agent-names · PUT /v1/history/agent-map
        GET /v1/history/compare?month=&program=  (นับคนไม่รวมทารก · ly_otb = จองไว้ ณ วันเดียวกันปีที่แล้ว)
   อ่านชีท: แถวหัวที่ช่อง A = "Voucher" · A Voucher, B Agency, F AD, G CHD, H INF, I FOC · คอลัมน์ "Date" ที่อยู่ถัดจาก "Confirmed" = วันที่จอง
   แถวที่ไม่มีวันที่จองนับเฉพาะที่มี Voucher และไม่เกิน 80 คน (กันแถวรวมยอดที่ซ้ำ) · server นับแถวไม่มีวันที่ว่าจองวันเดินทาง
   หน้าตาแบบ snow (Re-confirm): พื้น #F6F8FB, กรม #000F4C, ฟ้า #00BCDF, Inter */
(function(){
  'use strict';
  var C = { bg:'#F6F8FB', ink:'#000F4C', cyan:'#00BCDF', sub:'#5B6B8C', line:'#E3E8F1', grey:'#9AA6BD', up:'#11A36A', dn:'#E0445A' };
  var TH_M = ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'];
  var PIER = { panwa: 'Panwa', tublamu: 'Tub Lamu', ranong: 'Ranong',rawai: 'Rawai' };
  var TH_MS = ['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
  var S = window._lyc = window._lyc || { month: '', prog: '', tab: 'overview', data: null, loading: false, err: '', agKind: 'all', agQ: '', agSort: 'ly',
    sheets: null, names: null, agents: null, up: null, nameQ: '', nameOnlyOpen: true, open: {} };

  function O(){ return window.laOps; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function fmt(n){ return Number(n || 0).toLocaleString('en-US'); }
  function pct(a, b){ if(!b) return '<span style="color:'+C.grey+'">–</span>'; var p = Math.round((a - b) / b * 100); return '<b style="color:'+(p >= 0 ? C.up : C.dn)+'">'+(p >= 0 ? '+' : '')+p+'%</b>'; }
  function todayYmd(){ var o = O(); return o && o.today ? o.today() : new Date().toISOString().slice(0, 10); }
  function monthOf(d){ return d.slice(0, 7); }
  function shiftMonth(m, k){ var y = +m.slice(0, 4), mo = +m.slice(5) - 1 + k; y += Math.floor(mo / 12); mo = ((mo % 12) + 12) % 12; return y + '-' + String(mo + 1).padStart(2, '0'); }
  function monthTh(m){ return TH_M[+m.slice(5) - 1] + ' ' + m.slice(0, 4); }
  function dShort(d){ return (+d.slice(8)) + ' ' + TH_MS[+d.slice(5, 7) - 1]; }
  function canEdit(){ try{ return typeof window.laCanEditArea !== 'function' || window.laCanEditArea('sales'); }catch(_){ return true; } }
  function host(){ return document.getElementById('lycompare-host'); }
  function isOpen(){ var o = O(); return !o || !o.activeView || o.activeView() === 'lycompare'; }
  function fail(t, e){ var o = O(); if(o && o.fail) o.fail(t, e); else alert(t + ': ' + (e && e.message || e)); }
  function toast(t, sub){ var o = O(); if(o && o.toast) o.toast({ kind: 'success', title: t, status: 'OK', sub: sub || '', dur: 3500 }); }

  /* ───────── loading ───────── */
  function loadCompare(){
    var o = O(); if(!o || !o.enabled || !o.enabled()){ S.err = 'หน้านี้ใช้ได้เมื่อเชื่อมกับระบบใหม่ (operation backend) เท่านั้น'; draw(); return; }
    S.loading = true; S.err = ''; draw();
    var q = { month: S.month }; if(S.prog) q.program = S.prog;
    o.get('/v1/history/compare', q).then(function(j){ houseAsB2C(j); S.data = j; S.loading = false; if(!S.prog) noteStaff(j); if(!S.prog || !S.progList || S.progMonth !== S.month){ if(!S.prog){ S.progList = (j.programs || []).map(function(p){ return { program: p.program, name: p.name }; }); S.progMonth = S.month; } } if(isOpen()) draw(); },
      function(e){ S.loading = false; S.err = (e && e.message) || 'โหลดไม่สำเร็จ'; if(isOpen()) draw(); });
  }
  function loadData(){
    var o = O(); if(!o || !o.enabled || !o.enabled()) return;
    Promise.all([o.get('/v1/history/sheets'), o.get('/v1/history/agent-names', S.nameMonth ? { month: S.nameMonth } : undefined), S.agents ? Promise.resolve(null) : o.get('/v1/agents', { active: 'all' })]).then(function(r){
      S.sheets = r[0].sheets || []; S.names = r[1];
      if(S.nameMonth && !S.sheets.some(function(x){ return x.month === S.nameMonth; })){ S.nameMonth = ''; return loadData(); }
      if(r[2]){ var list = r[2].agents || r[2].items || r[2] || []; S.agents = (Array.isArray(list) ? list : []).map(function(a){ return { id: a.id, name: a.name || a.id, color: a.color || '', market: a.market_id || '' }; }).sort(function(a, b){ return a.name.localeCompare(b.name); }); }
      if(isOpen()) draw();
    }, function(e){ fail('โหลดข้อมูลปีที่แล้วไม่สำเร็จ', e); });
  }

  /* ───────── §lyDeck (2026-12-20) · owner "เอาดีไซน์ Rate Type มาใช้ แล้วเอากราฟแบบ Fleet Dashboard มาใส่"
     หัวแบบ Rate Types (§rtSnow): เลขใหญ่ซ้าย + ชื่อหน้าแบบเว้นตัวอักษรตรงกลาง + ป้าย SALES สีทอง · แถบตัวเลข (ช่องแรกฟ้า)
     ซ้าย = รายการแบบ Rate Types (แถบสีตามท่า + การ์ดโปรแกรมมีแถบสีโปรแกรม) · ขวา = การ์ดกราฟแท่งแคปซูลแบบ Fleet Dashboard (Profit by boat) */
  var GOLD = '#F7B538', NAVY = '#000F4C', CYAN = '#00BCDF', GRN = '#0B9A5A', RED = '#DE3B22';
  var BLUE = '#2B4C9B', GRNS = '#2DBE7E', HATR = 'repeating-linear-gradient(135deg,#D9431A 0 6px,#F3A48C 6px 10px)', REST = '#F7B538';
  /* Fleet Dashboard capsule: stacked pieces. blue = as many as last year had by the same day, green = ahead of it,
     red hatch = behind it, grey = what last year still added before the month closed. k = px per head. */
  function stack(ty, lo, lf, k, w, dim, baseCol){
    var base = Math.min(ty, lo), up = Math.max(0, ty - lo), dn = Math.max(0, lo - ty), rest = Math.max(0, lf - Math.max(ty, lo));
    var pc = function(v, bg){ return v > 0 ? '<u style="height:' + Math.max(w > 20 ? 8 : 4, v * k).toFixed(0) + 'px;background:' + bg + '"></u>' : ''; };
    return '<div class="stk' + (dim ? ' dim' : '') + '" style="--w:' + w + 'px">' + pc(rest, REST) + pc(up, GRNS) + pc(dn, HATR) + pc(base, baseCol || BLUE) + (ty + lo + lf ? '' : '<u style="height:8px;background:' + REST + '"></u>') + '</div>';
  }
  /* an agent's own colour (the one the booking screens show); B2C staff and sheet-only names have none */
  function agCol(a){
    if(!a || a.kind !== 'b2b') return '';
    var c = ''; try{ if(typeof bookingV2AgentColor === 'function') c = bookingV2AgentColor(a.key) || ''; }catch(e){}
    if(!c){ var g = (S.agents || []).filter(function(x){ return x.id === a.key; })[0]; c = (g && g.color) || ''; }
    return /^#[0-9a-f]{3,8}$/i.test(c) ? c : '';
  }
  function inkOn(c){ try{ if(typeof bookingV2ContrastInk === 'function') return bookingV2ContrastInk(c); }catch(e){}
    var h = c.replace('#', ''); if(h.length === 3) h = h.replace(/./g, '$&$&'); var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150 ? NAVY : '#fff'; }
  function agName(a, short){ var c = agCol(a), t = esc(short ? String(a.label).replace(/^B2C · /, '') : a.label); return c ? '<span class="agn" style="background:' + c + ';color:' + inkOn(c) + '">' + t + '</span>' : t; }
  function dif(a, b){ var v = a - b; return (v >= 0 ? '+' : '−') + fmt(Math.abs(v)); }
  function lgd(col){ return '<span class="lg"><span><i style="background:' + (col === 'prog' ? 'linear-gradient(90deg,#00BCDF 0 33%,#2B4C9B 33% 66%,#8E5BD9 66%)' : (col || BLUE)) + '"></i>' + (col === 'prog' ? 'สีของโปรแกรม = ' : '') + 'เท่ากับปีที่แล้ว ณ วันเดียวกัน</span><span><i style="background:' + GRNS + '"></i>มากกว่าปีที่แล้ว</span><span><i style="background:' + HATR + '"></i>น้อยกว่าปีที่แล้ว</span><span><i style="background:' + REST + '"></i>ปีที่แล้วเข้าเพิ่มจนจบเดือน</span></span>'; }
  var PIER_PILL = { tublamu: ['#E6F8FC', '#006E86'], panwa: [NAVY, '#fff'], ranong: ['#EDEAFB', '#4B3FB0'] };
  function famCol(id, dflt){ var f = (typeof _BKV2_FAMILIES !== 'undefined' ? _BKV2_FAMILIES : []).filter(function(x){ return x.id === id; })[0]; return (f && f.color) || dflt || '#8A91A3'; }
  function css(){
    if(document.getElementById('lyc-css')) return;
    var W = '#lycompare-host ', st = document.createElement('style'); st.id = 'lyc-css';
    st.textContent = ''
      + W + '.ly{background:#F6F8FB;min-height:100%;padding:18px;font-family:Inter,Sarabun,system-ui,sans-serif;color:#1F2A44}'
      + W + '.ly button,' + W + '.ly input,' + W + '.ly select{font-family:inherit}'
      + W + '.top{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:-4px 0 12px}'
      + W + '.now{flex:1 1 0;display:flex;align-items:center;gap:10px;min-width:260px}'
      + W + '.num{font-size:32px;font-weight:800;letter-spacing:-1px;color:' + NAVY + ';line-height:1;font-variant-numeric:tabular-nums}'
      + W + '.nn{display:block;font-size:15px;font-weight:800;line-height:1.05;color:#1F2A44}' + W + '.nd{display:block;font-size:9px;font-weight:800;letter-spacing:.13em;color:#8d8880;margin-top:3px}'
      + W + '.pill{display:inline-flex;font-size:10px;font-weight:800;letter-spacing:.12em;color:' + NAVY + ';background:' + GOLD + ';border-radius:999px;padding:4px 12px;margin-left:6px}'
      + W + '.mid{flex:none;text-align:center;white-space:nowrap}' + W + '.brand{display:block;font-size:9px;font-weight:700;letter-spacing:.34em;color:#8d8880;margin-bottom:2px}'
      + W + '.page{display:block;font-size:20px;font-weight:800;letter-spacing:.42em;padding-left:.42em;color:' + NAVY + '}'
      + W + '.page::after{content:"";display:block;height:2px;width:46%;margin:5px auto 0;background:linear-gradient(90deg,' + CYAN + ',' + GOLD + ');border-radius:2px}'
      + W + '.mon{display:inline-flex;align-items:center;gap:8px;margin-top:6px;font-size:12.5px;font-weight:700;color:#4A5368}'
      + W + '.mon button{width:24px;height:24px;border-radius:12px;border:1px solid #DFE3E9;background:#fff;color:' + NAVY + ';font-weight:800;cursor:pointer;line-height:1}'
      + W + '.right{flex:1 1 0;display:flex;justify-content:flex-end;gap:7px;flex-wrap:wrap}'
      + W + '.tab{height:30px;padding:0 16px;border-radius:15px;border:1px solid #DFE3E9;background:#fff;color:#4A4F63;font-size:12px;font-weight:700;cursor:pointer;white-space:nowrap}'
      + W + '.tab:hover{border-color:' + NAVY + '}' + W + '.tab.on{background:' + NAVY + ';border-color:' + NAVY + ';color:#fff}'
      + W + '.strip{display:flex;align-items:stretch;background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -10px rgba(0,15,76,.2);overflow:hidden;margin:0 0 12px;flex-wrap:wrap}'
      + W + '.nm{flex:1 1 130px;padding:11px 16px;border-right:1px solid #EEF1F6;text-align:center;display:flex;flex-direction:column;justify-content:center}'
      + W + '.nm:last-child{border-right:0}' + W + '.nm b{font-size:25px;font-weight:800;color:' + NAVY + ';line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}'
      + W + '.nm b small{font-size:13px;font-weight:700;color:#8A91A3;margin-left:3px}'
      + W + '.nm span{font-size:9.5px;font-weight:800;letter-spacing:.12em;color:#5B6478;margin-top:3px;text-transform:uppercase}'
      + W + '.nm em{font-style:normal;font-size:11px;color:#6B7285;margin-top:2px;white-space:nowrap}'
      + W + '.nm.hero{flex:1.3 1 160px}' + W + '.nm.hero b{color:#00A9CC;font-size:36px}' + W + '.nm.hero span{color:' + NAVY + '}'
      + W + '.nm.g{box-shadow:inset 0 3px 0 ' + GOLD + '}' + W + '.nm b.pos{color:' + GRN + '}' + W + '.nm b.neg{color:' + RED + '}' + W + '.nm.pos{background:#EFFAF4}' + W + '.nm.neg{background:#FDF1EE}'
      + W + '.wrap{display:grid;grid-template-columns:300px minmax(0,1fr);gap:16px;align-items:start}'
      + W + '.side{background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -8px rgba(0,15,76,.18);padding:10px 8px 8px;position:sticky;top:10px}'
      + W + '.side-hd{display:flex;align-items:center;justify-content:space-between;padding:0 4px 6px;font-size:10px;font-weight:800;letter-spacing:.1em;color:#8d8880;text-transform:uppercase}'
      + W + '.band{display:flex;align-items:baseline;gap:7px;border-radius:8px;padding:6px 11px;margin:8px 0 6px;font-size:12px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;background:#FDF1D6;color:' + NAVY + '}'
      + W + '.band.navy{background:' + NAVY + ';color:#fff}' + W + '.band small{font-size:10.5px;letter-spacing:0;opacity:.85;margin-left:auto;font-weight:600}'
      + W + '.row{display:flex;align-items:stretch;border:1px solid #E3E8EF;background:#fff;border-radius:10px;margin:0 0 5px;overflow:hidden;cursor:pointer}'
      + W + '.row:hover{background:#F8FAFC}' + W + '.row.sel{border-color:' + NAVY + ';box-shadow:0 0 0 1px ' + NAVY + ',0 6px 16px -8px rgba(0,15,76,.45);background:#F3F6FB}'
      + W + '.row i{width:5px;flex:none}' + W + '.row .rw{flex:1;min-width:0;padding:8px 10px 8px 11px}'
      + W + '.row .rn{font-size:14px;font-weight:500;color:' + NAVY + ';line-height:1.25}' + W + '.row .rm{font-size:11px;color:#6B7285;font-variant-numeric:tabular-nums;margin-top:2px;white-space:nowrap}'
      + W + '.row .rp{align-self:center;margin-right:9px;font-size:10.5px;font-weight:800;border-radius:999px;padding:2px 8px;font-variant-numeric:tabular-nums}'
      + W + '.rp.pos{background:#E2F6EB;color:' + GRN + '}' + W + '.rp.neg{background:#FDE7E2;color:' + RED + '}'
      + W + '.card{background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -10px rgba(0,15,76,.2);margin-bottom:12px;overflow:hidden}'
      + W + '.fh{display:flex;align-items:center;gap:10px;padding:12px 18px 0;font-size:11px;font-weight:800;letter-spacing:.14em;color:' + NAVY + ';text-transform:uppercase;flex-wrap:wrap}'
      + W + '.fh .k{display:inline-flex;width:22px;height:22px;border-radius:6px;background:' + GOLD + ';color:' + NAVY + ';align-items:center;justify-content:center;font-size:11px;letter-spacing:0}'
      + W + '.fh .s{font-size:12px;font-weight:700;letter-spacing:0;text-transform:none;color:#2F3A52}'
      + W + '.fh .lg{margin-left:auto;display:flex;gap:12px;font-size:11.5px;font-weight:700;letter-spacing:0;text-transform:none;color:#2F3A52}'
      + W + '.lg i{display:inline-block;width:10px;height:10px;border-radius:5px;margin-right:5px;vertical-align:-1px}'
      + W + '.cb{padding:8px 18px 14px}'
      + W + '.grp{display:flex;gap:22px;padding:10px 18px 2px;overflow-x:auto}' + W + '.g{flex:none}' + W + '.grp.fill .cap{flex:1;width:auto;min-width:86px}' + W + '.grp.col{flex-direction:column;gap:12px}' + W + '.grp.col .g+.g{border-left:0;padding-left:0;border-top:1px dashed #C9D2DF;padding-top:12px}' + W + '.g+.g{border-left:1px dashed #C9D2DF;padding-left:22px}'
      + W + '.gh{display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;color:#2F3A52;white-space:nowrap;margin-bottom:4px}'
      + W + '.pp{font-size:10.5px;font-weight:800;letter-spacing:.08em;border-radius:999px;padding:3px 10px;text-transform:uppercase}'
      + W + '.caps{display:flex;align-items:flex-end;gap:10px}'
      + W + '.cap{width:92px;display:flex;flex-direction:column;align-items:center;cursor:pointer}' + W + '.cap.sm{width:auto;flex:1;min-width:16px;cursor:default}'
      + W + '.cap .top{font-size:22px;font-weight:800;line-height:1;margin:0 0 6px;font-variant-numeric:tabular-nums;white-space:nowrap}' + W + '.cap .top small{display:block;font-size:11px;font-weight:700;color:#3D4760;margin-top:2px}'
      + W + '.stk{display:flex;flex-direction:column;align-items:center;gap:4px}' + W + '.stk u{display:block;width:var(--w);border-radius:calc(var(--w) / 2);text-decoration:none;box-shadow:inset 0 0 0 1px rgba(0,15,76,.22)}' + W + '.stk.dim{opacity:.72}'
      + W + '.cap .pc{font-size:12.5px;font-weight:800;margin:7px 0 6px;font-variant-numeric:tabular-nums}' + W + '.lg i{width:14px;border-radius:3px}'
      + W + '.strip .view{margin-left:auto;display:flex;align-items:center;gap:8px;padding:0 20px;border-left:1px solid #EEF1F6}' + W + '.strip .view>span{font-size:10px;font-weight:800;letter-spacing:.16em;color:#6B7285}'
      + W + '.cap .tube{position:relative;width:30px;border-radius:15px;background:#E3E8EF;overflow:hidden}' + W + '.cap.sm .tube{width:100%;max-width:16px;border-radius:8px}'
      + W + '.cap .fill{position:absolute;left:0;right:0;bottom:0;border-radius:15px;background:' + CYAN + '}' + W + '.cap.sm .fill{border-radius:8px}'
      + W + '.cap .mk{position:absolute;left:-3px;right:-3px;height:3px;border-radius:2px;background:' + NAVY + ';opacity:.55}'
      + W + '.cap .ft{align-self:stretch;border-top:1.5px solid #8894AB;padding:8px 0 4px;display:flex;flex-direction:column;align-items:center;text-align:center;margin-top:0}'
      + W + '.cap .ft i{width:20px;height:4px;border-radius:2px;margin-bottom:6px}' + W + '.cap .ft span{font-size:12px;font-weight:800;color:' + NAVY + ';line-height:1.2;height:2.4em;overflow:hidden}'
      + W + '.cap .ft small{font-size:11px;font-weight:700;color:#2F3A52;white-space:nowrap}' + W + '.cap.sm .ft{padding:5px 0 0;border-top:0}' + W + '.cap.sm .ft small{font-size:10.5px;color:#4A5368}' + W + '.cap.sm .ft small.b{color:' + NAVY + ';font-weight:800}'
      + W + '.days{display:flex;align-items:flex-end;gap:4px;border-bottom:1.5px solid #8894AB;padding-bottom:0;position:relative}' + W + '.cut{position:absolute;top:0;bottom:-18px;border-left:1.5px dashed ' + NAVY + ';opacity:.85}'
      + W + 'table.t{width:100%;border-collapse:collapse;font-size:13px}' + W + 'table.t th{text-align:right;font-size:9.5px;font-weight:800;letter-spacing:.12em;color:#5B6478;padding:8px 10px;border-bottom:1px solid #E3E8EF;text-transform:uppercase;background:#F8FAFC;white-space:nowrap}'
      + W + 'table.t td{text-align:right;padding:8px 10px;border-bottom:1px solid #EEF1F6;font-variant-numeric:tabular-nums}' + W + 'table.t th:first-child,' + W + 'table.t td:first-child{text-align:left}'
      + W + 'table.t td.pos{background:#E2F6EB;color:' + GRN + ';font-weight:800}' + W + 'table.t td.neg{background:#FDE7E2;color:' + RED + ';font-weight:800}' + W + 'table.t tr.tot td{font-weight:800;background:#F8FAFC}'
      + W + 'table.t tr.click{cursor:pointer}' + W + 'table.t tr.click:hover td{background:#F8FAFC}'
      + W + '.btn{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 16px;border-radius:18px;border:0;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer;white-space:nowrap}' + W + '.btn.navy{background:' + NAVY + ';color:#fff}' + W + '.btn.cyan{background:' + CYAN + ';color:#fff;height:28px;border-radius:14px;font-size:11.5px}'
      + W + '.row .del{border:1px solid #F3C4B8;background:#fff;color:' + RED + ';border-radius:12px;height:24px;padding:0 10px;font:inherit;font-size:11px;font-weight:700;cursor:pointer;margin:0 9px 0 6px;align-self:center;flex:none;line-height:1}'
      + W + '.drop{display:flex;flex-direction:column;align-items:center;gap:4px;border:1.5px dashed #B9C4D6;border-radius:12px;padding:18px;background:#F8FAFC;cursor:pointer;text-align:center}' + W + '.drop b{font-size:14px;color:' + NAVY + '}' + W + '.drop span{font-size:12px;color:#5B6478}' + W + '.drop:hover{border-color:' + CYAN + ';background:#F0FBFE}'
      + W + '.seg{display:inline-flex;border:1px solid #D5DCE7;border-radius:14px;overflow:hidden;background:#fff}' + W + '.seg button{border:0;background:none;height:26px;padding:0 11px;font:inherit;font-size:11.5px;font-weight:700;color:#4A5368;cursor:pointer}' + W + '.seg button+button{border-left:1px solid #E3E8EF}' + W + '.seg button.on{background:' + NAVY + ';color:#fff}'
      + W + '.lnk{border:0;background:none;padding:0 4px;font:inherit;font-size:11.5px;font-weight:700;color:#0089A6;text-decoration:underline;cursor:pointer}' + W + 'select.in{padding:0 6px;cursor:pointer}'
      + W + '.in{border:1px solid #D5DCE7;border-radius:8px;height:28px;padding:0 9px;font:inherit;font-size:12.5px;color:' + NAVY + ';background:#fff}' + W + '.in:focus{outline:0;border-color:' + CYAN + ';box-shadow:0 0 0 3px rgba(0,188,223,.15)}'
      + W + '.st{display:inline-block;border-radius:10px;padding:2px 9px;font-size:11px;font-weight:700;white-space:nowrap}' + W + '.st.ok{background:#E6F6EE;color:' + GRN + '}' + W + '.st.gs{background:#E6F8FC;color:#006E86}' + W + '.st.no{background:#FDF1D6;color:#8A5A00}'
      + W + 'table.t th.l,' + W + 'table.t td.l{text-align:left}' + W + 'table.nmt td{padding:6px 10px;vertical-align:middle}' + W + 'table.nmt .bar{display:inline-block;width:4px;height:16px;border-radius:2px;margin-right:8px;vertical-align:-3px}' + W + 'table.nmt .alt{font-size:11px;color:#6B7285;margin-left:12px}'
      + W + '.up{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid #EEF1F6}' + W + '.up:last-child{border-bottom:0}'
      + W + '.agn{display:inline-block;border-radius:6px;padding:1px 7px;line-height:1.35}' + W + '.cap .ft span .agn{padding:1px 4px;font-size:11px;letter-spacing:-.02em}' + W + '.cap.pick{background:#F1F5FB;border-radius:12px;box-shadow:0 0 0 2px ' + NAVY + ' inset}' + W + 'table.t tr.pick td{background:#F1F5FB}'
      + W + '.grp.col.fill .cap{min-width:72px}' + W + '.gh .ghs{font-weight:600;color:#5B6478;font-size:12px}' + W + '.cap .pc.soft{font-size:10.5px;font-weight:700;white-space:nowrap}'
      + W + '.grp.col.fill .cap.tot{flex:none;width:120px;cursor:default;margin-right:8px;padding-right:14px;border-right:1px dashed #C9D2DF}' + W + '.cap.tot .ft span{font-size:13.5px;height:28.8px}' + W + '.cap.tot .pc{margin:5px 0 6px}' + W + '.cap.tot .ft small{font-size:12px}'
      + W + '.cap.ch .ft span{color:#7A4A00}' + W + '.cap.ch .ft{border-top-color:' + GOLD + '}'
      + W + '.cap .ft a.tw{margin-top:4px;font-size:10.5px;font-weight:800;color:#7A4A00;background:#FDF1D6;border-radius:999px;padding:1px 7px;text-decoration:none;white-space:nowrap}' + W + '.cap .ft a.tw:hover{background:' + GOLD + '}' + W + '.fh .agn{letter-spacing:0;text-transform:none;font-size:13px}'
      + W + '.chips .lbl{font-size:10px;font-weight:800;letter-spacing:.14em;color:#6B7285;margin-right:4px}' + W + '.chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center;padding:12px 18px 4px}'
      + W + '.chip{height:28px;padding:0 13px;border-radius:14px;border:1px solid #DFE3E9;background:#fff;color:#3C3B37;font-size:11.5px;font-weight:700;cursor:pointer}' + W + '.chip.on{background:' + NAVY + ';border-color:' + NAVY + ';color:#fff}'
      + W + '.srch{margin-left:auto;background:#F6F8FB;border:1px solid #DFE3E9;height:28px;padding:0 12px;width:200px;font-size:11.5px;border-radius:14px}'
      + W + '.tag{font-size:10px;font-weight:700;border-radius:6px;padding:1px 6px;margin-left:6px}'
      + W + '.note{font-size:11.5px;color:#6B7285;margin:2px 4px}'
      + W + '.warn{background:#FDF1D6;border:1px solid #F3D9A0;border-radius:10px;padding:9px 14px;margin:0 0 12px;font-size:12.5px;color:' + NAVY + '}'
      + W + '.chips.one{padding:10px 18px;gap:6px;row-gap:8px}' + W + '.chips.one .sep{width:1px;height:20px;background:#D5DCE7;margin:0 6px}' + W + '.chips.one .chip{height:26px;padding:0 11px}' + W + '.chips.one .lbl{margin-right:2px}' + W + '.chips.one .srch{width:170px}' + W + '.chips.one .btn{height:28px;padding:0 12px;font-size:11.5px}'
      + W + '.fh .lg a.unm{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 11px;border-radius:12px;background:#FDF1D6;color:#7A4A00;font-size:11.5px;font-weight:700;text-decoration:none;white-space:nowrap}' + W + '.fh .lg a.unm:hover{background:#FBE6B5}'
      + W + '.card.nmc{overflow:visible}' + W + '.nmhd{position:sticky;top:0;z-index:3;background:#fff;border-radius:12px 12px 0 0;border-bottom:1px solid #E3E8EF;box-shadow:0 6px 10px -8px rgba(0,15,76,.25)}'
      + W + '.ly.pin{display:flex;flex-direction:column;overflow:hidden;box-sizing:border-box;padding-top:4px;padding-bottom:0;min-height:0}' + W + '.ly.pin>*{flex:none}'
      + W + '.ly.pin>.wrap{flex:1 1 0;min-height:0;grid-template-rows:minmax(0,1fr);align-items:stretch}'
      + W + '.ly.pin .side{position:static;align-self:start;max-height:100%;overflow-y:auto;box-sizing:border-box}'
      + W + '.ly.pin .pane{min-height:0;overflow-y:auto;padding:0 2px 18px 0}'
      + '@media (max-width:1100px){' + W + '.wrap{display:block}' + W + '.side{position:static;margin-bottom:12px}}';
    document.head.appendChild(st);
  }
  function pctTxt(a, b){ if(!b) return ''; var p = Math.round((a - b) / b * 100); return (p >= 0 ? '+' : '') + p + '%'; }
  function cls(a, b){ return !b ? '' : a >= b ? 'pos' : 'neg'; }

  function draw(){
    var h = host(); if(!h) return;
    css();
    var base = shiftMonth(S.month, -12), d = S.data, s = d ? scope() : null;
    var tabs = [['overview','Overview'],['agents','Agents'],['data','ข้อมูลปีที่แล้ว']];
    var html = '<div class="ly"><div class="top">'
      + '<div class="now">' + (s ? '<span class="num">' + fmt(s.ty) + '</span>' : '') + '<span><span class="nn">' + (S.prog && s && s.name ? esc(s.name) : 'Year vs Last Year') + '</span><span class="nd">BOOKED NOW · HEADS</span></span><span class="pill">SALES</span></div>'
      + '<div class="mid"><span class="brand">LOVE ANDAMAN</span><span class="page">YEAR VS LAST YEAR</span>'
      + '<span class="mon"><button data-lyc="mon" data-v="-1">‹</button>' + monthTh(S.month) + ' <span style="color:#8A91A3">vs</span> ' + monthTh(base) + '<button data-lyc="mon" data-v="1">›</button></span></div>'
      + '<div class="right">' + (S.tab === 'data' ? '<button class="tab" data-lyc="tab" data-v="overview">‹ กลับไปหน้าเทียบ</button>' : '') + '<button class="tab' + (S.tab === 'data' ? ' on' : '') + '" data-lyc="tab" data-v="data">ข้อมูลปีที่แล้ว</button></div></div>';
    if(S.err) html += '<div class="warn" style="background:#FDE7E2;border-color:#F6B9A6">' + esc(S.err) + '</div>';
    else if(S.tab === 'data') html += dataTab();
    else if(S.loading && !d) html += '<div class="card"><div class="cb" style="padding:30px;text-align:center;color:#6B7285">กำลังโหลด…</div></div>';
    else if(!d || !d.programs || !d.programs.length) html += '<div class="card"><div class="cb" style="padding:26px"><b>ยังไม่มีข้อมูลของ ' + monthTh(base) + '</b><div class="note">ไปที่แท็บ "ข้อมูลปีที่แล้ว" แล้วอัปโหลด Excel ของชีทแต่ละโปรแกรม</div></div></div>';
    else html += strip(s, d) + '<div class="wrap">' + side(d) + '<div class="pane">' + (S.tab === 'agents' ? agentsTab() : S.tab === 'markets' ? marketsTab() : overview()) + '</div></div>';
    html += '</div>';
    /* §lyPin · keep where the reader was inside the two scrolling columns, unless the view itself changed */
    var vk = [S.tab, S.prog, S.month, S.agent || '', S.mkPick || ''].join('|'), po = h.querySelector('.pane'), so = h.querySelector('.side');
    var pt = po && vk === S.pinKey ? po.scrollTop : 0, sd = so ? so.scrollTop : 0; S.pinKey = vk;
    h.innerHTML = html;
    pinFit(); clearTimeout(window.__lycPinT); window.__lycPinT = setTimeout(pinFit, 120);   /* once more when the frame has settled */
    var pn = h.querySelector('.pane'), sn = h.querySelector('.side'); if(pn && pt) pn.scrollTop = pt; if(sn && sd) sn.scrollTop = sd;
  }
  /* §lyPin · on a wide screen the page takes exactly the window: title, number strip and the left list stay put,
     only the right column (charts and tables) scrolls. Narrow screens keep the plain scrolling page. */
  function pinFit(){
    var h = host(), el = h && h.querySelector('.ly'); if(!el) return;
    el.style.marginTop = ''; el.style.marginBottom = '';
    if(window.innerWidth <= 1100 || !el.offsetParent){ el.classList.remove('pin'); el.style.height = ''; return; }
    /* the page frame keeps some air above and a lot below; pull the block up level with the app menu (8px from the
       window's top) and let it run to 8px above the window's bottom, taking the frame's spare padding back */
    var GAP = 8, top = el.getBoundingClientRect().top, lift = top > GAP && top < 80 ? top - GAP : 0;
    if(lift){ el.style.marginTop = -lift + 'px'; top -= lift; }
    top = Math.max(0, top);
    el.style.height = Math.max(460, window.innerHeight - top - GAP) + 'px'; el.classList.add('pin');
    var over = 0; for(var e = el.parentElement; e; e = e.parentElement){ var sc = e === document.scrollingElement || /(auto|scroll)/.test(getComputedStyle(e).overflowY); if(sc) over = Math.max(over, e.scrollHeight - e.clientHeight); }
    if(over > 0) el.style.marginBottom = -over + 'px';
  }
  if(!window.__lycPinRs){ window.__lycPinRs = 1; window.addEventListener('resize', function(){ clearTimeout(window.__lycPinT); window.__lycPinT = setTimeout(pinFit, 80); }); }
  function box(inner, extra){ return '<div class="card"><div class="cb" style="padding:14px 18px;' + (extra || '') + '">' + inner + '</div></div>'; }
  function scope(){
    var d = S.data; if(!d) return null;
    if(!S.prog) return d.total;
    return (d.programs || []).filter(function(p){ return p.program === S.prog; })[0] || d.total;
  }
  function cutOf(d){ return d.as_of.slice(0, 7) === S.month ? +d.as_of.slice(8) : (d.as_of > S.month ? 99 : 0); }
  function strip(s, d){
    var days = s.days || [], cut = cutOf(d), fut = days.filter(function(x){ return x.day >= cut; });
    var tyF = fut.reduce(function(n, x){ return n + x.ty; }, 0), lyF = fut.reduce(function(n, x){ return n + x.ly_otb; }, 0), proj = s.ty + s.ly_final - s.ly_otb;
    var m = TH_MS[+S.month.slice(5) - 1], p = pctTxt(s.ty, s.ly_otb);
    return '<div class="strip">'
      + '<div class="nm hero"><b>' + fmt(s.ty) + '</b><span>Booked now</span><em>ณ ' + dShort(d.as_of) + ' ทั้งเดือน</em></div>'
      + '<div class="nm"><b>' + fmt(s.ly_otb) + '</b><span>Last year same day</span><em>ณ ' + dShort(d.base_as_of) + '</em></div>'
      + '<div class="nm ' + cls(s.ty, s.ly_otb) + '"><b class="' + cls(s.ty, s.ly_otb) + '">' + (p || '–') + '</b><span>Change</span><em>' + (s.ty - s.ly_otb >= 0 ? '+' : '') + fmt(s.ty - s.ly_otb) + ' คน</em></div>'
      + (cut > 0 && cut < 99 ? '<div class="nm"><b>' + fmt(tyF) + '<small class="' + cls(tyF, lyF) + '" style="color:' + (tyF >= lyF ? GRN : RED) + '">' + pctTxt(tyF, lyF) + '</small></b><span>Trips ' + cut + '–' + days.length + ' ' + m + '</span><em>ปีที่แล้ว ' + fmt(lyF) + '</em></div>' : '')
      + '<div class="nm g"><b style="color:#7A879F">' + fmt(s.ly_final) + '</b><span>Last year final</span><em>เข้าเพิ่มหลังวันนี้ ' + fmt(s.ly_final - s.ly_otb) + '</em></div>'
      + '<div class="nm ' + cls(proj, s.ly_final) + '"><b>' + fmt(proj) + '<small style="color:' + (proj >= s.ly_final ? GRN : RED) + '">' + pctTxt(proj, s.ly_final) + '</small></b><span>Projection</span><em>ถ้าเข้าเพิ่มเท่าปีที่แล้ว</em></div>'
      + '<div class="view"><span>VIEW</span>' + [['overview','Overview'],['agents','Agents'],['markets','Markets']].map(function(t){ return '<button class="tab' + (S.tab === t[0] ? ' on' : '') + '" data-lyc="tab" data-v="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>'
      + '</div>';
  }
  function side(d){
    var t = d.total, all = S.data._progs || d.programs;
    if(!S.prog) S.data._progs = d.programs;
    var piers = {}; (S.progList || []).forEach(function(p){ piers[p.pier || ''] = 1; });
    var full = !S.prog ? d.programs : (S.full || d.programs);
    if(!S.prog) S.full = d.programs;
    var row = function(p, sel){ var c = cls(p.ty, p.ly_otb);
      return '<div class="row' + (sel ? ' sel' : '') + '" data-lyc="prog" data-v="' + esc(p.program) + '"><i style="background:' + famCol(p.program) + '"></i><div class="rw"><div class="rn">' + esc(p.name) + '</div><div class="rm">' + fmt(p.ty) + ' vs ' + fmt(p.ly_otb) + ' · last year ' + fmt(p.ly_final) + '</div></div>'
        + (c ? '<span class="rp ' + c + '">' + pctTxt(p.ty, p.ly_otb) + '</span>' : '') + '</div>'; };
    var html = '<div class="side"><div class="side-hd"><span>Programmes</span><span style="color:' + NAVY + ';letter-spacing:0">' + full.length + '</span></div>';
    var tot = S.full ? S.full.reduce(function(o, p){ o.ty += p.ty; o.ly_otb += p.ly_otb; o.ly_final += p.ly_final; return o; }, { ty: 0, ly_otb: 0, ly_final: 0 }) : t;
    html += '<div class="band navy">All programmes<small>' + fmt(tot.ty) + ' · ' + pctTxt(tot.ty, tot.ly_otb) + '</small></div>'
      + '<div class="row' + (!S.prog ? ' sel' : '') + '" data-lyc="prog" data-v=""><i style="background:' + NAVY + '"></i><div class="rw"><div class="rn">ทุกโปรแกรม</div><div class="rm">' + fmt(tot.ty) + ' vs ' + fmt(tot.ly_otb) + ' · last year ' + fmt(tot.ly_final) + '</div></div>'
      + (cls(tot.ty, tot.ly_otb) ? '<span class="rp ' + cls(tot.ty, tot.ly_otb) + '">' + pctTxt(tot.ty, tot.ly_otb) + '</span>' : '') + '</div>';
    var byPier = {}; full.forEach(function(p){ (byPier[p.pier || ''] = byPier[p.pier || ''] || []).push(p); });
    Object.keys(byPier).sort().reverse().forEach(function(pr){
      var L = byPier[pr], a = L.reduce(function(n, p){ return n + p.ty; }, 0), b = L.reduce(function(n, p){ return n + p.ly_otb; }, 0);
      html += '<div class="band">' + esc(PIER[pr] || pr || 'Other') + '<small>' + fmt(a) + ' · ' + pctTxt(a, b) + '</small></div>' + L.map(function(p){ return row(p, S.prog === p.program); }).join('');
    });
    if(d.not_compared && d.not_compared.length) html += '<div class="note" style="margin-top:8px">ยังไม่มีชีทปีที่แล้ว: ' + d.not_compared.map(function(x){ return esc(x.name) + ' ' + fmt(x.heads); }).join(' · ') + ' คน</div>';
    return html + '</div>';
  }

  /* ───────── overview ───────── */
  function overview(){
    var d = S.data, s = scope(), cut = cutOf(d), html = '';
    if(!S.prog) html += progCaps(d);
    html += '<div class="card"><div class="fh"><span class="k">' + (S.prog ? '1' : '2') + '</span>Travel days<span class="s">' + monthTh(S.month) + '</span>'
      + lgd(S.prog ? famCol(S.prog, BLUE) : '') + '</div>'
      + '<div class="cb">' + dayCaps(s.days || [], cut) + '</div></div>';
    html += '<div class="card"><div class="fh"><span class="k">' + (S.prog ? '2' : '3') + '</span>Booking pace<span class="s">ยอดสะสมของคนที่จองไว้สำหรับเดือนนี้ ณ แต่ละวัน</span>'
      + '<span class="lg"><span><i style="background:' + CYAN + '"></i>ปีนี้</span><span><i style="background:#5D6B87"></i>ปีที่แล้ว ณ วันเดียวกัน</span><span><i style="background:' + GOLD + '"></i>ปีที่แล้วเข้าเพิ่มจนจบเดือน</span><span><i style="background:' + GRNS + ';opacity:.5"></i>ส่วนที่มากกว่า</span><span><i style="background:#BDEFF8"></i>คาดว่าจบ</span></span></div><div class="cb">' + curveSvg(s.pace || [], d.as_of) + '</div></div>';
    if(!S.prog) html += '<div class="card"><div class="fh"><span class="k">4</span>By programme</div><div class="cb">' + progTable(d) + '</div></div>';
    if(d.total && d.total.undated) html += '<div class="note">* ปีที่แล้วมี ' + fmt(d.total.undated) + ' คนที่ชีทไม่มีวันที่จอง นับว่าจองวันเดินทาง</div>';
    return html;
  }
  /* แคปซูลต่อโปรแกรม แยกท่า (แบบ Fleet Dashboard · Profit by boat): หลอดเทา = ปีที่แล้วจบที่ · ฟ้า = ปีนี้จองแล้ว · ขีดกรม = ปีที่แล้ว ณ วันเดียวกัน */
  function progCaps(d, o){
    o = o || {};
    var max = Math.max.apply(null, d.programs.map(function(p){ return Math.max(p.ly_final, p.ty); })) || 1, H = 190;
    var byPier = {}; d.programs.forEach(function(p){ (byPier[p.pier || ''] = byPier[p.pier || ''] || []).push(p); });
    var groups = Object.keys(byPier).sort().reverse().map(function(pr){
      var L = byPier[pr], a = L.reduce(function(n, p){ return n + p.ty; }, 0), b = L.reduce(function(n, p){ return n + p.ly_otb; }, 0), pc = PIER_PILL[pr] || ['#EEF1F6', NAVY];
      return '<div class="g" style="flex:' + L.length + ' 1 0"><div class="gh"><span class="pp" style="background:' + pc[0] + ';color:' + pc[1] + '">' + esc(PIER[pr] || pr || 'Other') + '</span>' + L.length + ' programmes · <b style="color:' + (a >= b ? GRN : RED) + '">' + pctTxt(a, b) + '</b> vs last year</div><div class="caps" style="height:' + (H + 150) + 'px">'
        + L.map(function(p){
          return '<div class="cap"' + (o.agent ? ' style="cursor:default"' : ' data-lyc="prog" data-v="' + esc(p.program) + '"') + ' title="' + esc(p.name) + ' · ปีนี้ ' + fmt(p.ty) + ' · ปีที่แล้ว ณ วันเดียวกัน ' + fmt(p.ly_otb) + ' · ปีที่แล้วจบ ' + fmt(p.ly_final) + '">'
            + '<div class="top" style="color:' + (p.ty >= p.ly_otb ? GRN : RED) + '">' + dif(p.ty, p.ly_otb) + '</div>' + stack(p.ty, p.ly_otb, p.ly_final, H / max, 34, false, famCol(p.program, o.col || BLUE))
            + '<div class="pc" style="color:' + (p.ty >= p.ly_otb ? GRN : RED) + '">' + pctTxt(p.ty, p.ly_otb) + '</div>'
            + '<div class="ft"><i style="background:' + famCol(p.program) + '"></i><span>' + esc(p.name) + '</span><small>' + fmt(p.ty) + ' vs ' + fmt(p.ly_otb) + '</small></div></div>';
        }).join('') + '</div></div>';
    }).join('');
    return '<div class="card"><div class="fh"><span class="k">' + (o.agent ? '★' : '1') + '</span>' + (o.title || 'Each programme') + '<span class="s">' + (o.sub || 'ปีนี้จองแล้ว เทียบปีที่แล้ว ณ วันเดียวกัน') + '</span>'
      + lgd('prog') + '</div>' + (o.head || '')
      + '<div class="grp fill" style="padding-bottom:10px">' + groups + '</div></div>';
  }
  function dayCaps(days, cut){
    if(!days.length) return '';
    var max = Math.max.apply(null, days.map(function(x){ return Math.max(x.ly_final, x.ty); })) || 1, H = 170;
    var cols = days.map(function(x){
      var past = x.day < cut;
      return '<div class="cap sm" title="' + x.day + ' · ปีนี้ ' + fmt(x.ty) + ' · ปีที่แล้ว ณ วันเดียวกัน ' + fmt(x.ly_otb) + ' · ปีที่แล้วจบ ' + fmt(x.ly_final) + '">'
        + stack(x.ty, past ? x.ly_final : x.ly_otb, x.ly_final, H / max, 16, past, S.prog ? famCol(S.prog, BLUE) : '')
        + '<div class="ft"><small class="' + (x.day === cut ? 'b' : '') + '">' + x.day + '</small></div></div>';
    }).join('');
    var cx = cut > 0 && cut <= days.length ? '<div class="cut" style="left:calc(' + ((cut - 1) / days.length * 100).toFixed(2) + '% - 2px)"></div>' : '';
    return '<div style="position:relative"><div class="days" style="border-bottom:0">' + cols + '</div>' + cx + '</div>';
  }
  function legend(){ return ''; }
  function curveSvg(pts, asOf){
    if(!pts.length) return '';
    var W = 1180, H = 330, L = 56, R = 172, T = 40, B = 30, n = pts.length;
    var tyI = []; pts.forEach(function(p, i){ if(p.ty != null) tyI.push(i); });
    var ai = tyI.length ? tyI[tyI.length - 1] : -1, tyNow = ai >= 0 ? pts[ai].ty : 0, lyNow = ai >= 0 ? pts[ai].ly : 0, last = pts[n - 1];
    var proj = ai >= 0 && ai < n - 1 ? tyNow + (last.ly - lyNow) : 0;
    var top = Math.max.apply(null, pts.map(function(p){ return Math.max(p.ly, p.ty || 0); }).concat([proj])) || 1;
    /* round steps on the scale: 1 / 2 / 2.5 / 5 x 10^n, four to six lines */
    var raw = top / 5, pw = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), st = [1, 2, 2.5, 5, 10].map(function(x){ return x * pw; }).filter(function(x){ return x >= raw; })[0] || raw;
    var m = Math.ceil(top / st) * st;
    var X = function(i){ return L + i * (W - L - R) / Math.max(1, n - 1); }, Y = function(v){ return T + (H - T - B) * (1 - v / m); };
    var P = function(i, v){ return X(i).toFixed(1) + ',' + Y(v).toFixed(1); };
    var s = '<defs><linearGradient id="lyc-g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + CYAN + '" stop-opacity=".30"/><stop offset="1" stop-color="' + CYAN + '" stop-opacity=".02"/></linearGradient></defs>';
    for(var v = 0; v <= m + 1e-6; v += st)
      s += '<line x1="'+L+'" x2="'+(W - R)+'" y1="'+Y(v)+'" y2="'+Y(v)+'" stroke="'+(v ? '#E1E6EF' : '#8894AB')+'" stroke-width="'+(v ? 1 : 1.5)+'"/><text x="'+(L - 8)+'" y="'+(Y(v) + 4)+'" text-anchor="end" font-size="11" font-weight="600" fill="#4A5368">'+fmt(Math.round(v))+'</text>';
    pts.forEach(function(p, i){
      var first = p.date.slice(8) === '01';
      if(first && i) s += '<line x1="'+X(i)+'" x2="'+X(i)+'" y1="'+T+'" y2="'+Y(0)+'" stroke="#EEF1F6"/>';
      if(first || i === n - 1) s += '<text x="'+X(i)+'" y="'+(H - 8)+'" font-size="11" font-weight="700" fill="#4A5368" text-anchor="middle">'+dShort(p.date)+'</text>';
    });
    var J = ' stroke-linejoin="round" stroke-linecap="round"';
    if(ai >= 0){
      var tyL = tyI.map(function(i){ return P(i, pts[i].ty); }).join(' ');
      /* soft cyan under this year, then the gap to last year: green when ahead, red when behind */
      s += '<polygon points="'+X(tyI[0])+','+Y(0)+' '+tyL+' '+X(ai)+','+Y(0)+'" fill="url(#lyc-g)"/>';
      s += '<polygon points="'+tyL+' '+tyI.slice().reverse().map(function(i){ return P(i, pts[i].ly); }).join(' ')+'" fill="'+(tyNow >= lyNow ? GRNS : RED)+'" opacity=".22"/>';
    }
    /* last year: grey up to the same day, gold for what it still added until the month closed */
    var cut = ai >= 0 ? ai : n - 1;
    s += '<polyline points="'+pts.slice(0, cut + 1).map(function(p, i){ return P(i, p.ly); }).join(' ')+'" fill="none" stroke="#5D6B87" stroke-width="2.5" stroke-dasharray="2 6"'+J+'/>';
    if(cut < n - 1) s += '<polyline points="'+pts.slice(cut).map(function(p, i){ return P(cut + i, p.ly); }).join(' ')+'" fill="none" stroke="'+REST+'" stroke-width="3.5"'+J+'/>';
    var pill = function(x, y, txt, bg, ink, anchor){
      var w = txt.length * 7.3 + 20, x0 = anchor === 'end' ? x - w : anchor === 'mid' ? x - w / 2 : x;
      return '<rect x="'+x0.toFixed(1)+'" y="'+(y - 11)+'" width="'+w.toFixed(1)+'" height="22" rx="11" fill="'+bg+'"/><text x="'+(x0 + w / 2).toFixed(1)+'" y="'+(y + 4.5)+'" text-anchor="middle" font-size="12" font-weight="800" fill="'+ink+'">'+txt+'</text>';
    };
    var yEnd = Y(last.ly);
    if(ai >= 0){
      var x = X(ai), yT = Y(tyNow), yL = Y(lyNow), yP = Y(proj), df = tyNow - lyNow;
      if(proj){
        /* where this year lands if the rest of the month fills like last year */
        s += '<polyline points="'+pts.slice(ai).map(function(p, i){ return P(ai + i, tyNow + (p.ly - lyNow)); }).join(' ')+'" fill="none" stroke="'+CYAN+'" stroke-width="2.5" stroke-dasharray="2 6"'+J+'/>';
        if(Math.abs(yP - yEnd) < 24){ var mid = (yP + yEnd) / 2; yP = mid + (yP <= yEnd ? -12 : 12); yEnd = mid + (yP <= yEnd ? 12 : -12); }
        s += '<circle cx="'+X(n - 1)+'" cy="'+Y(proj)+'" r="4.5" fill="#fff" stroke="'+CYAN+'" stroke-width="2.5"/>' + pill(X(n - 1) + 10, yP, 'คาดว่า ' + fmt(proj), '#E3F8FC', '#006E86');
      }
      s += '<line x1="'+x+'" x2="'+x+'" y1="'+(T - 6)+'" y2="'+Y(0)+'" stroke="'+NAVY+'" stroke-width="1.5" stroke-dasharray="3 4" opacity=".7"/>' + pill(x, T - 20, 'ณ ' + dShort(pts[ai].date), NAVY, '#fff', 'mid');
      s += '<polyline points="'+tyL+'" fill="none" stroke="'+CYAN+'" stroke-width="4"'+J+'/>';
      s += '<circle cx="'+x+'" cy="'+yL+'" r="5" fill="#fff" stroke="#5D6B87" stroke-width="2.5"/><circle cx="'+x+'" cy="'+yT+'" r="6.5" fill="'+CYAN+'" stroke="#fff" stroke-width="2.5"/>';
      var up = yT <= yL, yA = up ? yT - 8 : yT + 8, yB = up ? yL + 8 : yL - 8;
      if(Math.abs(yA - yB) < 26){ var c = (yA + yB) / 2; yA = c + (up ? -13 : 13); yB = c + (up ? 13 : -13); }
      s += pill(x - 12, yA, 'ปีนี้ ' + fmt(tyNow), '#0089A6', '#fff', 'end') + pill(x + 12, yL + (up ? 20 : -20), 'ปีที่แล้ว ' + fmt(lyNow), '#EEF1F6', '#2F3A52');
      if(lyNow) s += pill(x - 12, up ? yA - 26 : yA + 26, (df >= 0 ? '+' : '−') + fmt(Math.abs(df)) + ' · ' + pctTxt(tyNow, lyNow), df >= 0 ? '#E6F6EE' : '#FDE9E4', df >= 0 ? GRN : RED, 'end');
    }
    s += '<circle cx="'+X(n - 1)+'" cy="'+Y(last.ly)+'" r="4.5" fill="'+REST+'" stroke="#fff" stroke-width="2"/>' + pill(X(n - 1) + 10, yEnd, 'ปีที่แล้วจบ ' + fmt(last.ly), '#FDF1D6', '#7A4A00');
    return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;height:auto;display:block">'+s+'</svg>';
  }
  function progTable(d){
    var rows = d.programs.map(function(p){ var proj = p.ty + p.ly_final - p.ly_otb;
      return '<tr class="click" data-lyc="prog" data-v="'+esc(p.program)+'"><td><i style="display:inline-block;width:5px;height:14px;border-radius:2px;background:'+famCol(p.program)+';vertical-align:-2px;margin-right:8px"></i><b>'+esc(p.name)+'</b> <span style="color:#8A91A3;font-size:11.5px">'+esc(PIER[p.pier] || p.pier || '')+'</span></td>'
        + '<td><b>'+fmt(p.ty)+'</b></td><td>'+fmt(p.ly_otb)+'</td><td class="'+cls(p.ty, p.ly_otb)+'">'+pctTxt(p.ty, p.ly_otb)+'</td><td style="color:#7A879F">'+fmt(p.ly_final)+'</td><td>'+fmt(proj)+'</td><td class="'+cls(proj, p.ly_final)+'">'+pctTxt(proj, p.ly_final)+'</td></tr>'; }).join('');
    var t = d.total, tp = t.ty + t.ly_final - t.ly_otb;
    return '<table class="t"><tr><th>Programme</th><th>Booked now</th><th>Last year same day</th><th>Change</th><th>Last year final</th><th>Projection</th><th>vs final</th></tr>'
      + rows + '<tr class="tot"><td>Total</td><td>'+fmt(t.ty)+'</td><td>'+fmt(t.ly_otb)+'</td><td class="'+cls(t.ty, t.ly_otb)+'">'+pctTxt(t.ty, t.ly_otb)+'</td><td>'+fmt(t.ly_final)+'</td><td>'+fmt(tp)+'</td><td class="'+cls(tp, t.ly_final)+'">'+pctTxt(tp, t.ly_final)+'</td></tr></table>';
  }

  /* ───────── agents ───────── */
  function agentsTab(){
    var d = S.data; if(!d || !d.agents) return box('ยังไม่มีข้อมูล');
    var q = S.agQ.toLowerCase();
    var list = d.agents.filter(function(a){
      if(S.agKind === 'b2b' && a.kind !== 'b2b') return false;
      if(S.agKind === 'b2c' && a.kind !== 'b2c') return false;
      if(S.agKind === 'new' && !(a.ly_final === 0 && a.ty > 0)) return false;
      if(S.agKind === 'lost' && !(a.ty === 0 && a.ly_final > 0)) return false;
      if(S.agKind === 'unmatched' && a.kind !== 'unmatched') return false;
      return !q || String(a.label).toLowerCase().indexOf(q) >= 0;
    });
    var key = { ly: function(a){ return a.ly_final; }, ty: function(a){ return a.ty; }, diff: function(a){ return a.ty - a.ly_otb; } }[S.agSort] || function(a){ return a.ly_final; };
    list.sort(function(a, b){ return key(b) - key(a) || String(a.label).localeCompare(String(b.label)); });
    var unmatched = d.agents.filter(function(a){ return a.kind === 'unmatched'; });
    var html = '';
    /* §lyUnmTag · the unmatched-names notice is a small tag in the table's header, not a band across the page */
    var unmTag = unmatched.length ? '<span class="lg"><a href="#" class="unm" data-lyc="tab" data-v="data" title="ชื่อในชีทปีที่แล้วที่ยังไม่ได้จับคู่กับเอเจนต์ในระบบ">ยังไม่จับคู่ <b>' + unmatched.length + '</b> ชื่อ · ' + fmt(unmatched.reduce(function(n, a){ return n + a.ly_final; }, 0)) + ' คน ›</a></span>' : '';
    var sel = S.agent ? d.agents.filter(function(a){ return a.key === S.agent; })[0] : null;
    var pickList = d.agents.slice().sort(function(a, b){ return Math.max(b.ty, b.ly_final) - Math.max(a.ty, a.ly_final); });
    var picker = '<div class="chips" style="padding-top:10px"><span class="lbl">ดูตามเอเจนต์</span><select class="in" data-lyc-in="agpick" style="height:30px;min-width:260px"><option value="">ทุกเอเจนต์ (เลือกเพื่อดูรายโปรแกรม)</option>'
      + pickList.map(function(a){ return '<option value="' + esc(a.key) + '"' + (a.key === S.agent ? ' selected' : '') + '>' + esc(a.label) + ' · ' + fmt(a.ty) + ' vs ' + fmt(a.ly_otb) + '</option>'; }).join('') + '</select>'
      + (sel ? '<button class="chip" data-lyc="agsel" data-v="">✕ กลับไปดูทุกเอเจนต์</button>' : '<span class="note" style="margin:0">หรือกดที่แท่งกราฟ / ชื่อในตาราง</span>') + '</div>';
    if(sel){
      var meta = {}; (S.full || d.programs || []).forEach(function(p){ meta[p.program] = p; });
      var progs = Object.keys(sel.by_program || {}).map(function(p){ var c = sel.by_program[p], m = meta[p] || {}; return { program: p, name: m.name || p, pier: m.pier || '', ty: c.ty || 0, ly_otb: c.ly_otb || 0, ly_final: c.ly_final || 0 }; })
        .sort(function(a, b){ return String(a.name).localeCompare(String(b.name)); });
      var ac = agCol(sel);
      html += progs.length ? progCaps({ programs: progs }, { agent: true, col: ac, title: agName(sel) + ' <span style="margin-left:8px">by programme</span>',
        sub: fmt(sel.ty) + ' vs ' + fmt(sel.ly_otb) + ' · <b style="color:' + (sel.ty >= sel.ly_otb ? GRN : RED) + '">' + (sel.ly_otb ? pctTxt(sel.ty, sel.ly_otb) : 'new') + '</b> · ปีที่แล้วจบ ' + fmt(sel.ly_final), head: picker })
        : '<div class="card">' + picker + '<div class="cb note">เอเจนต์นี้ยังไม่มียอดในเดือนนี้</div></div>';
    }
    html += agentCaps(d.agents, sel ? '' : picker);
    var chip = function(v, label){ return '<button class="chip' + (S.agKind === v ? ' on' : '') + '" data-lyc="agk" data-v="' + v + '">' + label + '</button>'; };
    var th = function(label, k){ var on = S.agSort === k; return '<th' + (k ? ' data-lyc="ags" data-v="' + k + '" style="cursor:pointer;' + (on ? 'color:' + NAVY : '') + '"' : '') + '>' + label + (on ? ' ▾' : '') + '</th>'; };
    var names = {}; (S.full || d.programs || []).forEach(function(p){ names[p.program] = p.name; });
    var rows = list.slice(0, 400).map(function(a){
      var badge = a.kind === 'b2c' ? '<span class="tag" style="background:#FDF1D6;color:#9A5B00">B2C</span>' : a.kind === 'unmatched' ? '<span class="tag" style="background:#EEF1F6;color:#5B6478">ชื่อจากชีท</span>' : '';
      var tag = a.ly_final === 0 && a.ty > 0 ? '<span class="tag" style="background:#E2F6EB;color:' + GRN + '">ใหม่</span>' : a.ty === 0 && a.ly_final > 0 ? '<span class="tag" style="background:#FDE7E2;color:' + RED + '">ปีนี้ยังไม่มา</span>' : '';
      var open = S.open[a.key];
      var r = '<tr class="click' + (S.agent === a.key ? ' pick' : '') + '" data-lyc="agopen" data-v="' + esc(a.key) + '"><td>' + (open ? '▾ ' : '▸ ') + '<b>' + agName(a) + '</b>' + badge + tag + '</td><td><b>' + fmt(a.ty) + '</b></td><td>' + fmt(a.ly_otb) + '</td><td class="' + cls(a.ty, a.ly_otb) + '">' + pctTxt(a.ty, a.ly_otb) + '</td><td style="color:#7A879F">' + fmt(a.ly_final) + '</td></tr>';
      if(open) r += Object.keys(a.by_program || {}).map(function(p){ var c = a.by_program[p];
        return '<tr style="font-size:12.5px"><td style="padding-left:30px;color:#5B6478"><i style="display:inline-block;width:4px;height:12px;border-radius:2px;background:' + famCol(p) + ';margin-right:7px;vertical-align:-1px"></i>' + esc(names[p] || p) + '</td><td>' + fmt(c.ty) + '</td><td>' + fmt(c.ly_otb) + '</td><td class="' + cls(c.ty, c.ly_otb) + '">' + pctTxt(c.ty, c.ly_otb) + '</td><td style="color:#7A879F">' + fmt(c.ly_final) + '</td></tr>'; }).join('');
      return r; }).join('');
    html += '<div class="card"><div class="fh"><span class="k">2</span>Agents<span class="s">' + list.length + ' รายการ · กดชื่อเพื่อดูรายโปรแกรม</span>' + unmTag + '</div>'
      + '<div class="chips">' + chip('all', 'ทั้งหมด') + chip('b2b', 'B2B') + chip('b2c', 'B2C ตามพนักงาน') + chip('new', 'ใหม่ปีนี้') + chip('lost', 'ปีนี้ยังไม่มา') + (unmatched.length ? chip('unmatched', 'ยังไม่จับคู่') : '')
      + '<input class="srch" data-lyc-in="agq" value="' + esc(S.agQ) + '" placeholder="ค้นหาเอเจนต์"></div>'
      + '<div class="cb"><table class="t"><tr><th>Agent</th>' + th('Booked now', 'ty') + th('Last year same day', '') + th('Change', 'diff') + th('Last year final', 'ly') + '</tr>' + rows + '</table>'
      + (list.length > 400 ? '<div class="note">แสดง 400 แถวแรก ใช้ช่องค้นหาเพื่อดูที่เหลือ</div>' : '') + '</div></div>';
    return html;
  }
  /* ───────── §lyMarket (2026-12-30) · owner (Agents view): "ถ้าเพิ่ม Market ด้วยได้ไหม"
     มุมมองที่สาม: รวมเอเจนต์ตาม Market ของระบบ (Config › Markets: Russian, OTA, Hotel, Counter Tour ...) ทั้งปีนี้และปีที่แล้ว
     ชีทปีที่แล้วไม่มี Market ต่อบุคกิ้ง: ยอดปีที่แล้วตามชื่อที่จับคู่กับเอเจนต์ในระบบแล้ว จึงใช้ Market ปัจจุบันของเอเจนต์นั้นทั้งสองปี
     B2C (พนักงานขาย + ช่องทางบริษัท) เป็นก้อนของตัวเอง · ชื่อจากชีทที่ยังไม่จับคู่ และเอเจนต์ที่ยังไม่ตั้ง Market แยกเป็นก้อนท้าย ไม่เดาให้ */
  function marketList(){ var m = []; try{ if(typeof SB_MARKETS !== 'undefined' && Array.isArray(SB_MARKETS)) m = SB_MARKETS; }catch(e){} return m; }
  function marketOf(a){
    if(a.kind === 'b2c') return 'b2c';
    if(a.kind !== 'b2b') return 'unm';
    var g = null; try{ if(typeof SB_AGENTS !== 'undefined' && Array.isArray(SB_AGENTS)) g = SB_AGENTS.filter(function(x){ return x.id === a.key; })[0]; }catch(e){}
    var mk = g && g.market; if(!mk){ var h = (S.agents || []).filter(function(x){ return x.id === a.key; })[0]; mk = h && h.market; }
    return mk || 'none';
  }
  function marketGroups(all){
    var M = {}, order = [];
    marketList().forEach(function(m){ M[m.id] = { id: m.id, name: m.name, color: m.color || BLUE, ty: 0, ly_otb: 0, ly_final: 0, agents: [] }; order.push(m.id); });
    var extra = { b2c: ['B2C · Love Andaman', GOLD], none: ['ยังไม่ตั้ง Market', '#8A91A3'], unm: ['ยังไม่จับคู่ · ชื่อจากชีท', '#B6BECC'] };
    (all || []).forEach(function(a){
      var id = marketOf(a), g = M[id];
      if(!g){ var x = extra[id] || [id, '#8A91A3']; g = M[id] = { id: id, name: x[0], color: x[1], ty: 0, ly_otb: 0, ly_final: 0, agents: [], extra: !!extra[id] }; }
      g.ty += a.ty; g.ly_otb += a.ly_otb; g.ly_final += a.ly_final; g.agents.push(a);
    });
    var rank = function(g){ return g.id === 'unm' ? 3 : g.id === 'none' ? 2 : 0; };
    return Object.keys(M).map(function(k){ return M[k]; }).filter(function(g){ return g.agents.length; })
      .sort(function(a, b){ return rank(a) - rank(b) || Math.max(b.ty, b.ly_final) - Math.max(a.ty, a.ly_final); });
  }
  /* a login whose agent list is scoped (sales) does not hold every agent's market: read the light list once (id, name, colour, market) */
  function ensureMarkets(){
    if(S.mkAsked) return; S.mkAsked = 1;
    var o = O(); if(!o || !o.get) return;
    o.get('/v1/agents', { active: 'all', names: 'all' }).then(function(r){
      var list = (r && (r.agents || r.items)) || r || []; if(!Array.isArray(list)) return;
      var have = {}; (S.agents = S.agents || []).forEach(function(a){ have[a.id] = a; });
      list.forEach(function(a){ if(!a || !a.id) return; if(have[a.id]){ if(!have[a.id].market) have[a.id].market = a.market_id || ''; } else S.agents.push({ id: a.id, name: a.name || a.id, color: a.color || '', market: a.market_id || '' }); });
      if(isOpen() && S.tab === 'markets') draw();
    }, function(){});
  }
  function marketsTab(){
    var d = S.data; if(!d || !d.agents) return box('ยังไม่มีข้อมูล');
    ensureMarkets();
    var G = marketGroups(d.agents), H = 190, max = Math.max.apply(null, G.map(function(g){ return Math.max(g.ty, g.ly_final); }).concat([1]));
    var tot = G.reduce(function(n, g){ return n + g.ty; }, 0) || 1, open = S.mkOpen || {};
    var caps = G.map(function(g){
      return '<div class="cap' + (S.mkPick === g.id ? ' pick' : '') + '" data-lyc="mkpick" data-v="' + esc(g.id) + '" title="' + esc(g.name) + ' · ' + g.agents.length + ' ราย · ปีนี้ ' + fmt(g.ty) + ' · ปีที่แล้ว ณ วันเดียวกัน ' + fmt(g.ly_otb) + ' · ปีที่แล้วจบ ' + fmt(g.ly_final) + '">'
        + '<div class="top" style="color:' + (g.ty >= g.ly_otb ? GRN : RED) + '">' + dif(g.ty, g.ly_otb) + '</div>' + stack(g.ty, g.ly_otb, g.ly_final, H / max, 34, false, g.color)
        + '<div class="pc" style="color:' + (g.ty >= g.ly_otb ? GRN : RED) + '">' + (g.ly_otb ? pctTxt(g.ty, g.ly_otb) : 'new') + '</div>'
        + '<div class="ft"><i style="background:' + g.color + '"></i><span>' + esc(g.name) + '</span><small>' + fmt(g.ty) + ' vs ' + fmt(g.ly_otb) + '</small></div></div>'; }).join('');
    /* §lyMarketProg (2026-12-30) · owner: "ถ้ากดแท่ง Market ก็มีรายละเอียดตามโปรแกรมให้ใช่ไหม" · the picked market by programme,
       summed from its agents' by_program, drawn like the picked agent's card */
    var pick = S.mkPick ? G.filter(function(g){ return g.id === S.mkPick; })[0] : null, pickHtml = '';
    if(pick){
      var meta = {}; (S.full || d.programs || []).forEach(function(p){ meta[p.program] = p; });
      var bp = {}; pick.agents.forEach(function(a){ Object.keys(a.by_program || {}).forEach(function(p){ var c = a.by_program[p], x = bp[p] || (bp[p] = { ty: 0, ly_otb: 0, ly_final: 0 }); x.ty += c.ty || 0; x.ly_otb += c.ly_otb || 0; x.ly_final += c.ly_final || 0; }); });
      var progs = Object.keys(bp).map(function(p){ var m = meta[p] || {}; return { program: p, name: m.name || famName(p) || p, pier: m.pier || '', ty: bp[p].ty, ly_otb: bp[p].ly_otb, ly_final: bp[p].ly_final }; })
        .sort(function(a, b){ return String(a.name).localeCompare(String(b.name)); });
      var back = '<div class="chips" style="padding-top:10px"><button class="chip" data-lyc="mkpick" data-v="">✕ กลับไปดูทุก Market</button><span class="note" style="margin:0">' + pick.agents.length + ' เอเจนต์ในตลาดนี้ · ดูรายชื่อในตารางด้านล่าง</span></div>';
      pickHtml = progs.length ? progCaps({ programs: progs }, { agent: true, col: pick.color, title: '<span class="agn" style="background:' + pick.color + ';color:' + inkOn(pick.color) + '">' + esc(pick.name) + '</span> <span style="margin-left:8px">by programme</span>',
        sub: fmt(pick.ty) + ' vs ' + fmt(pick.ly_otb) + ' · <b style="color:' + (pick.ty >= pick.ly_otb ? GRN : RED) + '">' + (pick.ly_otb ? pctTxt(pick.ty, pick.ly_otb) : 'new') + '</b> · ปีที่แล้วจบ ' + fmt(pick.ly_final), head: back }) : '';
    }
    var html = pickHtml + '<div class="card"><div class="fh"><span class="k">1</span>Each market<span class="s">ปีนี้จองแล้ว เทียบปีที่แล้ว ณ วันเดียวกัน · กดแท่งเพื่อดูตลาดนั้นแยกตามโปรแกรม</span>'
      + '<span class="lg"><span><i style="background:linear-gradient(90deg,#c43a2e 0 33%,#2196be 33% 66%,#6c5ce7 66%)"></i>สีของ Market = เท่ากับปีที่แล้ว ณ วันเดียวกัน</span><span><i style="background:' + GRNS + '"></i>มากกว่าปีที่แล้ว</span><span><i style="background:' + HATR + '"></i>น้อยกว่าปีที่แล้ว</span><span><i style="background:' + REST + '"></i>ปีที่แล้วเข้าเพิ่มจนจบเดือน</span></span></div>'
      + '<div class="grp fill" style="padding-bottom:10px"><div class="g" style="flex:1 1 0"><div class="caps" style="height:' + (H + 150) + 'px">' + caps + '</div></div></div></div>';
    var rows = G.map(function(g){
      var r = '<tr class="click' + (open[g.id] ? ' pick' : '') + '" data-lyc="mkopen" data-v="' + esc(g.id) + '"><td>' + (open[g.id] ? '▾ ' : '▸ ') + '<i style="display:inline-block;width:5px;height:14px;border-radius:2px;background:' + g.color + ';margin-right:8px;vertical-align:-2px"></i><b>' + esc(g.name) + '</b></td>'
        + '<td>' + g.agents.length + '</td><td><b>' + fmt(g.ty) + '</b></td><td style="color:#5B6478">' + Math.round(g.ty / tot * 100) + '%</td><td>' + fmt(g.ly_otb) + '</td><td class="' + cls(g.ty, g.ly_otb) + '">' + (g.ly_otb ? pctTxt(g.ty, g.ly_otb) : (g.ty ? 'new' : '')) + '</td><td style="color:#7A879F">' + fmt(g.ly_final) + '</td></tr>';
      if(open[g.id]) r += g.agents.slice().sort(function(a, b){ return Math.max(b.ty, b.ly_final) - Math.max(a.ty, a.ly_final); }).map(function(a){
        return '<tr class="click" style="font-size:12.5px" data-lyc="mkagent" data-v="' + esc(a.key) + '" title="กดเพื่อดูเอเจนต์นี้รายโปรแกรม"><td style="padding-left:34px">' + agName(a) + '</td><td></td><td>' + fmt(a.ty) + '</td><td></td><td>' + fmt(a.ly_otb) + '</td><td class="' + cls(a.ty, a.ly_otb) + '">' + (a.ly_otb ? pctTxt(a.ty, a.ly_otb) : (a.ty ? 'new' : '')) + '</td><td style="color:#7A879F">' + fmt(a.ly_final) + '</td></tr>'; }).join('');
      return r; }).join('');
    var T = G.reduce(function(t, g){ t.ty += g.ty; t.lo += g.ly_otb; t.lf += g.ly_final; t.n += g.agents.length; return t; }, { ty: 0, lo: 0, lf: 0, n: 0 });
    var none = G.filter(function(g){ return g.id === 'none'; })[0], unm = G.filter(function(g){ return g.id === 'unm'; })[0];
    html += '<div class="card"><div class="fh"><span class="k">2</span>Markets<span class="s">' + G.length + ' กลุ่ม · กดชื่อเพื่อดูเอเจนต์</span></div>'
      + '<div class="cb"><table class="t"><tr><th>Market</th><th>Agents</th><th>Booked now</th><th>Share</th><th>Last year same day</th><th>Change</th><th>Last year final</th></tr>' + rows
      + '<tr class="tot"><td>รวม</td><td>' + T.n + '</td><td>' + fmt(T.ty) + '</td><td>100%</td><td>' + fmt(T.lo) + '</td><td class="' + cls(T.ty, T.lo) + '">' + pctTxt(T.ty, T.lo) + '</td><td>' + fmt(T.lf) + '</td></tr></table>'
      + '<div class="note">Market ของทั้งสองปีมาจาก Market ที่ตั้งไว้ให้เอเจนต์ในระบบตอนนี้ ชีทปีที่แล้วไม่ได้เก็บ Market ต่อบุคกิ้ง'
      + (none ? ' · เอเจนต์ ' + none.agents.length + ' รายยังไม่ได้ตั้ง Market (ตั้งได้ที่ Agent List)' : '') + (unm ? ' · ชื่อจากชีท ' + unm.agents.length + ' ชื่อยังไม่ได้จับคู่ (ไปที่ ข้อมูลปีที่แล้ว)' : '') + '</div></div></div>';
    return html;
  }
  /* แคปซูลเอเจนต์ใหญ่ 12 รายแรก แยก B2B / B2C */
  function agentCaps(all, head){
    var H = 150, grp = function(kind, title, pc, chan){
      var isIn = function(a){ return a.kind === kind && (chan == null || !!a.chan === chan); };
      /* staff and company channels share one scale, so a channel's bar is not drawn bigger than a staff bar of the same size */
      var max = Math.max.apply(null, all.filter(function(a){ return a.kind === kind; }).map(function(a){ return Math.max(a.ly_final, a.ty); }).concat([1]));
      var anyTw = kind === 'b2c' && all.some(function(a){ return isIn(a) && twinOf(a, all); });
      /* §lyB2COne · B2C is one lump again: staff first, the company's channels after them, and a total capsule in front */
      var L = all.filter(isIn).sort(function(a, b){ return (kind === 'b2c' ? (a.chan ? 1 : 0) - (b.chan ? 1 : 0) : 0) || Math.max(b.ty, b.ly_final) - Math.max(a.ty, a.ly_final); }).slice(0, 16);
      if(!L.length) return '';
      var a0 = all.filter(isIn), ty = a0.reduce(function(n, a){ return n + a.ty; }, 0), lo = a0.reduce(function(n, a){ return n + a.ly_otb; }, 0), lf = a0.reduce(function(n, a){ return n + a.ly_final; }, 0);
      var totCap = kind !== 'b2c' ? '' : '<div class="cap tot" title="B2C รวมทุกชื่อ · ปีนี้ ' + fmt(ty) + ' · ปีที่แล้ว ณ วันเดียวกัน ' + fmt(lo) + ' · ปีที่แล้วจบ ' + fmt(lf) + '">'
        + '<div class="top" style="font-size:22px;color:' + (ty >= lo ? GRN : RED) + '">' + dif(ty, lo) + '</div>' + stack(ty, lo, lf, H / (Math.max(ty, lf) || 1), 46, false, NAVY)
        + '<div class="pc" style="font-size:14px;color:' + (ty >= lo ? GRN : RED) + '">' + (lo ? pctTxt(ty, lo) : 'new') + '</div>'
        + '<div class="ft"><i style="background:' + GOLD + '"></i><span>B2C รวม</span><small>' + fmt(ty) + ' vs ' + fmt(lo) + '</small>' + (anyTw ? '<a class="tw" style="visibility:hidden">·</a>' : '') + '</div></div>';
      var SHORT = { 'a_walkin': 'Walk-in', 'a_staff': 'Staff / Welfare', 'a_company': 'LA · Company' };
      var capName = function(a){ return a.chan ? esc(SHORT[a.key] || 'LA เว็บ / ขายตรง') : agName(a, true); };
      return '<div class="g"><div class="gh"><span class="pp" style="background:' + pc[0] + ';color:' + pc[1] + '">' + title + '</span><span class="ghs">ปีนี้</span> ' + fmt(ty) + ' <span class="ghs">· ปีที่แล้ว ณ วันเดียวกัน</span> ' + fmt(lo) + ' · <b style="color:' + (ty >= lo ? GRN : RED) + '">' + pctTxt(ty, lo) + '</b></div><div class="caps" style="height:' + (H + 150) + 'px">' + totCap
        + L.map(function(a){
          var gone = a.ty === 0 && a.ly_final > 0, fresh = a.ly_final === 0 && a.ty > 0, tw = kind === 'b2c' ? twinOf(a, all) : null;
          var pcTxt = kind === 'b2c' && !a.chan && gone ? 'ปีนี้ไม่มีชื่อนี้' : kind === 'b2c' && !a.chan && fresh ? 'ปีที่แล้วไม่มีชื่อนี้' : a.ly_otb ? pctTxt(a.ty, a.ly_otb) : 'new';
          var soft = kind === 'b2c' && !a.chan && (gone || fresh);
          var twin = tw ? '<a href="#" class="tw" data-lyc="tab" data-v="data" title="ชื่อสะกดคล้ายกัน น่าจะเป็นคนเดียวกัน · ถ้าใช่ ให้ไปที่ ข้อมูลปีที่แล้ว › จับคู่ชื่อ แล้วเลือกพนักงานให้ตรงกับชื่อปีนี้">≈ ' + esc(String(tw.label).replace(/^B2C · /, '')) + ' ?</a>' : anyTw ? '<a class="tw" style="visibility:hidden">·</a>' : '';
          return '<div class="cap' + (a.chan ? ' ch' : '') + (S.agent === a.key ? ' pick' : '') + '" data-lyc="agsel" data-v="' + esc(a.key) + '" title=""' + esc(a.label) + ' · ปีนี้ ' + fmt(a.ty) + ' · ปีที่แล้ว ณ วันเดียวกัน ' + fmt(a.ly_otb) + ' · ปีที่แล้วจบ ' + fmt(a.ly_final) + '">'
            + '<div class="top" style="font-size:17px;color:' + (soft ? '#7A879F' : a.ty >= a.ly_otb ? GRN : RED) + '">' + dif(a.ty, a.ly_otb) + '</div>' + stack(a.ty, a.ly_otb, a.ly_final, H / max, 30, false, agCol(a))
            + '<div class="pc' + (soft ? ' soft' : '') + '" style="color:' + (soft ? '#7A879F' : a.ty >= a.ly_otb ? GRN : RED) + '">' + pcTxt + '</div>'
            + '<div class="ft"><i style="background:' + (agCol(a) || (kind === 'b2c' ? GOLD : NAVY)) + '"></i><span>' + capName(a) + '</span><small>' + fmt(a.ty) + ' vs ' + fmt(a.ly_otb) + '</small>' + twin + '</div></div>'; }).join('') + '</div></div>';
    };
    return '<div class="card"><div class="fh"><span class="k">1</span>Top agents<span class="s">ปีนี้จองแล้ว เทียบปีที่แล้ว ณ วันเดียวกัน</span>'
      + lgd() + '</div>' + (head || '')
      + '<div class="grp col fill" style="padding-bottom:10px">' + grp('b2b', 'B2B', [NAVY, '#fff']) + grp('b2c', 'B2C · รวมพนักงานขายและช่องทางบริษัท', [GOLD, NAVY]) + '</div></div>';
  }

  /* ───────── data: sheets, upload, name matching ───────── */
  function dataTab(){
    if(!S.sheets){ loadData(); return box('กำลังโหลด…'); }
    var edit = canEdit(), n = S.names, base = shiftMonth(S.month, -12);
    var heads = S.sheets.reduce(function(a, s){ return a + (s.heads || 0); }, 0), rows = S.sheets.reduce(function(a, s){ return a + (s.rows || 0); }, 0);
    var open = n ? n.names.filter(function(x){ return !x.saved; }) : [], sugg = open.filter(function(x){ return x.suggested; }), saved = n ? n.names.length - open.length : 0;
    var up = edit ? '<label class="btn navy">⬆ เลือกไฟล์ Excel<input type="file" accept=".xlsx,.xls" multiple data-lyc-file="1" style="display:none"></label>' : '<span class="note">ต้องมีสิทธิ์แก้ฝ่ายขาย</span>';
    var html = '<div class="strip">'
      + '<div class="nm hero"><b>' + fmt(S.sheets.length) + '</b><span>Sheets stored</span><em>1 ไฟล์ = 1 โปรแกรม 1 เดือน</em></div>'
      + '<div class="nm"><b>' + fmt(heads) + '</b><span>Heads</span><em>' + fmt(rows) + ' แถว · ไม่รวมทารก</em></div>'
      + '<div class="nm"><b>' + fmt(n ? n.total : 0) + '</b><span>Names in sheets</span><em>' + (S.nameMonth ? 'เฉพาะ ' + monthTh(S.nameMonth) : 'ทุกเดือน') + '</em></div>'
      + '<div class="nm pos"><b class="pos">' + fmt(saved) + '</b><span>Matched</span><em>บันทึกแล้ว</em></div>'
      + '<div class="nm"><b style="color:#0089A6">' + fmt(sugg.length) + '</b><span>Guessed</span><em>รอกดยืนยัน</em></div>'
      + '<div class="nm g"><b style="color:#B26B00">' + fmt(n ? n.unmatched : 0) + '</b><span>Not matched</span><em>ยังต้องจับคู่เอง</em></div>'
      + '</div>';
    var PIER_OF = { similan: 'tublamu', surin: 'tublamu', phiphi: 'panwa', whaleshark: 'panwa', krabi: 'panwa' };
    (S.progList || []).forEach(function(p){ if(p.pier) PIER_OF[p.program] = p.pier; });
    var side = '<div class="side"><div class="side-hd"><span>Sheets stored</span><span style="color:' + NAVY + ';letter-spacing:0">' + S.sheets.length + '</span></div>';
    var byM = {}; S.sheets.forEach(function(s){ (byM[s.month] = byM[s.month] || []).push(s); });
    Object.keys(byM).sort().reverse().forEach(function(m){
      var L = byM[m];
      side += '<div class="band' + (m === base ? ' navy' : '') + '">' + monthTh(m) + '<small>' + fmt(L.reduce(function(a, s){ return a + (s.heads || 0); }, 0)) + ' คน</small></div>';
      L.forEach(function(s){
        side += '<div class="row" style="cursor:default" title="' + esc(s.file_name || '') + ' · ' + esc(s.imported_by || '') + ' · ' + esc(String(s.imported_at || '').slice(0, 10)) + '"><i style="background:' + famCol(s.program) + '"></i><div class="rw"><div class="rn">' + esc(famName(s.program)) + '</div>'
          + '<div class="rm">' + fmt(s.heads) + ' คน · ' + fmt(s.rows) + ' แถว' + (s.undated ? ' · ไม่มีวันที่จอง ' + fmt(s.undated) : '') + '</div><div class="rm" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(PIER[PIER_OF[s.program]] || '') + ' · ' + esc(s.imported_by || '') + ' · ' + esc(String(s.imported_at || '').slice(0, 10)) + '</div></div>'
          + (edit ? '<button class="del" data-lyc="delsheet" data-v="' + esc(s.program + '|' + s.month) + '">ลบ</button>' : '') + '</div>';
      });
    });
    if(!S.sheets.length) side += '<div class="note" style="padding:10px 12px">ยังไม่มีชีท</div>';
    side += '<div class="note" style="padding:8px 12px 4px">ข้อมูลนี้ใช้เทียบอย่างเดียว ไม่สร้างบุคกิ้ง</div></div>';
    var main = '<div class="card"><div class="fh"><span class="k">1</span>Upload last year\'s sheet<span class="s">ใน Google Sheet กด ไฟล์ › ดาวน์โหลด › Microsoft Excel (.xlsx) แล้วเลือกไฟล์ · อัปโหลดซ้ำได้ ระบบแทนที่ของเดิม ไม่นับซ้ำ</span></div>'
      + '<div class="cb">' + (S.up ? upPreview() + '<div style="margin-top:10px">' + up + '</div>' : '<label class="drop">' + (edit ? '<b>⬆ เลือกไฟล์ Excel</b><span>เลือกได้หลายไฟล์พร้อมกัน · ระบบเดาโปรแกรมและเดือนจากชื่อไฟล์ให้</span><input type="file" accept=".xlsx,.xls" multiple data-lyc-file="1" style="display:none">' : '<span>ต้องมีสิทธิ์แก้ฝ่ายขาย</span>') + '</label>') + '</div></div>';
    return html + '<div class="wrap">' + side + '<div class="pane">' + main + namesBox(edit) + '</div></div>';
  }
  function famName(id){
    var f = (typeof _BKV2_FAMILIES !== 'undefined' ? _BKV2_FAMILIES : []).filter(function(x){ return x.id === id; })[0];
    if(f) return f.name;
    var known = { similan: 'Similan Islands', surin: 'Surin Islands', phiphi: 'Phi Phi', whaleshark: 'Whale Shark Phi Phi Maiton', krabi: 'Krabi + Phang Nga' };
    return known[id] || id;
  }
  /* §lyStaff · B2C names pick a staff member from a list, the way B2B names pick an agent. This year's B2C bookings are
     counted by the staff member who keyed them, so a sheet name only lines up with this year when it is given that same name. */
  function foldName(v){ var t = String(v || '').toLowerCase(); try{ t = t.normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, ''); }catch(e){ t = t.replace(/[^a-z0-9\u0E00-\u0E7F]+/g, ''); } return t; }
  function noteStaff(j){
    var m = {}; (j.agents || []).forEach(function(a){ if(a.kind === 'b2c' && a.ty > 0 && a.key !== 'b2c:' && a.key.indexOf('b2c:') === 0) m[foldName(String(a.label || '').replace(/^B2C\s*·\s*/, ''))] = { name: String(a.label || '').replace(/^B2C\s*·\s*/, ''), ty: a.ty }; });
    S.staffTY = m;
  }
  function staffLists(){
    var ty = S.staffTY || {}, now = Object.keys(ty).map(function(k){ return ty[k]; }).sort(function(a, b){ return b.ty - a.ty; });
    var seen = {}, old = []; now.forEach(function(x){ seen[foldName(x.name)] = 1; });
    ((S.names && S.names.names) || []).forEach(function(x){ var c = x.saved || x.suggested, k = c && c.kind === 'b2c' && c.staff ? foldName(c.staff) : ''; if(k && !seen[k]){ seen[k] = 1; old.push(c.staff); } });
    return { now: now, old: old.sort() };
  }
  /* §lyHouse · the company's own selling channels are agents of the system too (Walk-in, Staff, Company guest) next to
     "Love Andaman" (web / direct, counted by staff). On this page they belong with B2C, not with the trade agents. */
  var HOUSE = { a_walkin: 'Walk-in / Direct', a_staff: 'Staff / Welfare', a_company: 'Love Andaman · Company' };
  function isHouse(c){ return !!(c && c.kind === 'b2b' && c.agent_id && HOUSE[c.agent_id]); }
  function houseAsB2C(j){ (j && j.agents || []).forEach(function(a){ if(HOUSE[a.key]){ a.kind = 'b2c'; a.label = 'B2C · ' + HOUSE[a.key]; a.chan = 1; }
    /* §lyB2CClear · the company's own web / direct sales (no staff name) is a channel too, not a person */
    else if(a.kind === 'b2c' && (a.key === 'b2c:' || /^B2C · Love Andaman$/i.test(String(a.label)))){ a.chan = 1; a.label = 'B2C · Love Andaman (เว็บ / ขายตรง)'; } }); }
  /* §lyB2CClear · two spellings of one staff name (Nun / Noon, Powpiao / Paopiao) show as one name that vanished and one
     that is new. Same first letter + same consonants = "probably the same person": a hint only, nothing is merged. */
  function skel(a){ return String(a.label).replace(/^B2C · /, '').toLowerCase().replace(/[^a-z]/g, '').replace(/(?!^)[aeiouwyh]/g, ''); }
  function twinOf(a, all){
    if(a.kind !== 'b2c' || a.chan) return null;
    var one = function(x){ return (x.ty === 0 && x.ly_final > 0) || (x.ly_final === 0 && x.ty > 0); }, k = skel(a); if(k.length < 2) return null;
    var c = all.filter(function(x){ return x !== a && x.kind === 'b2c' && !x.chan && skel(x) === k && (one(a) || one(x)); });
    c.sort(function(x, y){ return Math.max(y.ty, y.ly_final) - Math.max(x.ty, x.ly_final); });
    return c[0] || null;
  }
  function staffField(x, cur, edit){
    var k = esc(x.key), hs = isHouse(cur) ? cur.agent_id : '', val = hs ? '' : (cur && cur.staff) || '', dis = edit ? '' : 'disabled ';
    if(S.staffType && S.staffType[x.key]) return '<input class="in" data-lyc-in="staff" data-k="'+k+'" value="'+esc(val)+'" placeholder="พิมพ์ชื่อพนักงาน แล้วกด Enter" '+dis+'style="width:200px"> <button class="lnk" data-lyc="stlist" data-v="'+k+'">เลือกจากรายการ</button>';
    var L = staffLists(), fv = foldName(val), hit = !!(S.staffTY || {})[fv];
    var op = function(v, label){ return '<option value="'+esc(v)+'"'+(foldName(v) === fv ? ' selected' : '')+'>'+esc(label)+'</option>'; };
    var known = !val || L.now.some(function(o){ return foldName(o.name) === fv; }) || L.old.some(function(o){ return foldName(o) === fv; });
    return '<select class="in" data-lyc-in="staffsel" data-k="'+k+'" '+dis+'style="width:200px">'
      + (known ? '' : op(val, val))
      + '<optgroup label="ช่องทางของบริษัทในระบบ">' + '<option value=""'+(!val && !hs ? ' selected' : '')+'>Love Andaman · เว็บไซต์ / ขายตรง</option>'
      + Object.keys(HOUSE).map(function(id){ return '<option value="@'+id+'"'+(hs === id ? ' selected' : '')+'>'+esc(HOUSE[id])+'</option>'; }).join('') + '</optgroup>'
      + (L.now.length ? '<optgroup label="Love Andaman · แยกตามพนักงาน (มีบุคกิ้งปีนี้)">' + L.now.map(function(o){ return op(o.name, o.name + ' · ' + fmt(o.ty) + ' คน'); }).join('') + '</optgroup>' : '')
      + (L.old.length ? '<optgroup label="ชื่อจากชีทปีที่แล้ว (ปีนี้ไม่มีบุคกิ้ง)">' + L.old.map(function(o){ return op(o, o); }).join('') + '</optgroup>' : '')
      + '<optgroup label="อื่นๆ"><option value="__new">พิมพ์ชื่อพนักงานใหม่…</option></optgroup></select>'
      + (hs ? ' <span class="st ok">ช่องทางในระบบ</span>' : '') + (val ? (hit ? ' <span class="st ok">ตรงกับปีนี้</span>' : ' <span class="st no">ปีนี้ไม่มีชื่อนี้</span>') : '');
  }
  function namesBox(edit){
    var n = S.names; if(!n) return '';
    var q = S.nameQ.toLowerCase();
    var keep = S.nameKeep = S.nameKeep || {}, pick = S.namePick = S.namePick || {};
    /* §lyNameKind · filter by what a name is counted as; a row just touched stays in view until the filter changes */
    var kindOf = function(x){ if(pick[x.key]) return 'b2b'; var c = x.saved || x.suggested; return c ? (isHouse(c) ? 'b2c' : c.kind) : 'open'; };
    var nk = S.nameKind || '', cnt = { '': n.names.length, b2b: 0, b2c: 0, skip: 0, open: 0 };
    n.names.forEach(function(x){ var kd = kindOf(x); if(cnt[kd] != null) cnt[kd]++; });
    var list = n.names.filter(function(x){ return (!S.nameOnlyOpen || !x.saved || keep[x.key]) && (!nk || kindOf(x) === nk || keep[x.key]) && (!q || x.name.toLowerCase().indexOf(q) >= 0); });
    var kchips = '<span class="lbl">ประเภท</span>' + [['', 'ทั้งหมด'], ['b2b', 'เอเจนต์'], ['b2c', 'B2C'], ['open', 'ยังไม่จับคู่'], ['skip', 'ไม่นับ']].map(function(o){ return '<button class="chip' + (nk === o[0] ? ' on' : '') + '" data-lyc="nkind" data-v="' + o[0] + '">' + o[1] + ' <b style="font-weight:800;opacity:.7">' + fmt(cnt[o[0]]) + '</b></button>'; }).join('');
    var dl = '<datalist id="lyc-agents">' + (S.agents || []).map(function(a){ return '<option value="'+esc(a.name)+'">'; }).join('') + '</datalist>';
    var rows = list.slice(0, 300).map(function(x){
      var pk = pick[x.key], cur = pk ? { kind: 'b2b', agent_name: '' } : (x.saved || x.suggested), kind = cur ? (isHouse(cur) ? 'b2c' : cur.kind) : '';
      var st = pk ? '<span class="st gs">เลือกชื่อในระบบก่อน แล้วระบบจะบันทึก</span>' : x.saved ? '<span class="st ok">✓ บันทึกแล้ว</span>' : x.suggested ? '<span class="st gs">ระบบเดาให้</span>' : '<span class="st no">ยังไม่จับคู่</span>';
      var k = esc(x.key);
      var kb = function(v, label){ return '<button '+(edit ? '' : 'disabled ')+'class="' + (kind === v ? 'on' : '') + '" data-lyc="nk" data-v="'+k+'|'+v+'">'+label+'</button>'; };
      var field = kind === 'b2c' ? staffField(x, cur, edit)
        : kind === 'skip' ? '<span class="note" style="margin:0">ไม่นับในตารางเอเจนต์</span>'
        : '<input class="in" list="lyc-agents" data-lyc-in="agent" data-k="'+k+'" value="'+esc(cur && cur.agent_name || '')+'" placeholder="พิมพ์ชื่อเอเจนต์ในระบบ" '+(edit ? '' : 'disabled ')+'style="width:260px">';
      return '<tr><td class="l"><i class="bar" style="background:' + (kind === 'b2c' ? GOLD : kind === 'skip' ? '#C9D2DF' : NAVY) + '"></i><b>'+esc(x.name)+'</b>'+(x.spellings.length > 1 ? '<div class="alt">เขียนแบบอื่น: '+esc(x.spellings.slice(1, 4).join(' · '))+'</div>' : '')+'</td><td><b>'+fmt(x.heads)+'</b></td>'
        + '<td class="l"><span class="seg">'+kb('b2b', 'เอเจนต์')+kb('b2c', 'B2C')+kb('skip', 'ไม่นับ')+'</span></td><td class="l">'+field+'</td><td class="l">'+st+'</td></tr>';
    }).join('');
    var open = n.names.filter(function(x){ return !x.saved; });
    var sugg = open.filter(function(x){ return x.suggested; });
    return '<div class="card nmc"><div class="nmhd"><div class="fh"><span class="k">2</span>Match agent names<span class="s">เอเจนต์เลือกชื่อในระบบ · B2C เลือกช่องทางของบริษัท (Love Andaman / Walk-in / Staff / Company) หรือพนักงาน · จับคู่ครั้งเดียว ระบบจำไว้ใช้ทุกเดือน</span></div>'
      + '<div class="chips one"><span class="lbl">เดือน</span>' + [''].concat(Object.keys((S.sheets || []).reduce(function(o, x){ o[x.month] = 1; return o; }, {})).sort().reverse()).map(function(m){ return '<button class="chip' + ((S.nameMonth || '') === m ? ' on' : '') + '" data-lyc="nmon" data-v="' + m + '">' + (m ? monthTh(m) : 'ทุกเดือน') + '</button>'; }).join('')
      + '<i class="sep"></i>' + kchips + '<i class="sep"></i>'
      + (edit && sugg.length ? '<button class="btn cyan" data-lyc="acceptall">ยืนยันที่ระบบเดาให้ทั้งหมด ('+sugg.length+')</button>' : '')
      + '<label class="chip" style="display:inline-flex;align-items:center;gap:6px"><input type="checkbox" data-lyc-in="onlyopen" '+(S.nameOnlyOpen ? 'checked' : '')+'> ซ่อนที่บันทึกแล้ว</label>'
      + '<input class="srch" data-lyc-in="nameq" value="'+esc(S.nameQ)+'" placeholder="ค้นหาชื่อ"></div></div>'
      + '<div class="cb">' + dl + '<table class="t nmt"><tr><th class="l">Name in sheet</th><th>Heads</th><th class="l">Count as</th><th class="l">In the system</th><th class="l">Status</th></tr>' + rows + '</table>'
      + (list.length > 300 ? '<div class="note">แสดง 300 ชื่อแรก (คนมากสุดก่อน)</div>' : '') + '</div></div>';
  }
  function saveMap(entries, done){
    var o = O(); if(!o) return;
    o.call('PUT', '/v1/history/agent-map', { entries: entries }).then(function(){ S.data = null; done && done(); loadData(); }, function(e){ fail('บันทึกการจับคู่ไม่สำเร็จ', e); });
  }
  function agentByName(name){ var n = String(name || '').trim().toLowerCase(); return (S.agents || []).filter(function(a){ return a.name.toLowerCase() === n; })[0] || null; }

  /* ───────── Excel → rows ───────── */
  var PROG_GUESS = [[/whale/i, 'whaleshark'], [/krabi|phang\s*nga/i, 'krabi'], [/surin/i, 'surin'], [/similan/i, 'similan'], [/phi\s*phi/i, 'phiphi']];
  var MON_EN = ['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
  function guessFromName(name){
    var prog = ''; PROG_GUESS.some(function(g){ if(g[0].test(name)){ prog = g[1]; return true; } return false; });
    var m = /(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s*(20\d\d)/i.exec(name);
    var month = m ? m[2] + '-' + String(MON_EN.indexOf(m[1].slice(0, 3).toLowerCase()) + 1).padStart(2, '0') : '';
    return { program: prog, month: month };
  }
  function cellDate(v){
    if(v == null || v === '') return null;
    if(v instanceof Date && !isNaN(v)) return v.getFullYear() + '-' + String(v.getMonth() + 1).padStart(2, '0') + '-' + String(v.getDate()).padStart(2, '0');
    if(typeof v === 'number' && v > 20000 && v < 80000){ var d = new Date(Math.round((v - 25569) * 86400000)); return d.toISOString().slice(0, 10); }
    var m = String(v).trim().match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/); if(!m) return null;
    var y = +m[3]; if(y < 100) y += 2000; if(y > 2500) y -= 543;
    var mo = +m[2], da = +m[1]; if(mo < 1 || mo > 12 || da < 1 || da > 31) return null;
    return y + '-' + String(mo).padStart(2, '0') + '-' + String(da).padStart(2, '0');
  }
  function num(v){ if(v == null || v === '') return null; var n = typeof v === 'number' ? v : (/^\s*\d+\s*$/.test(String(v)) ? +v : NaN); return isFinite(n) && n >= 0 && n < 1000 && Math.floor(n) === n ? n : null; }
  function parseWorkbook(wb, month){
    var rows = [], skipped = { nodate: 0, total: 0 }, tabs = 0, fixed = 0;
    var last = new Date(Date.UTC(+month.slice(0, 4), +month.slice(5), 0)).getUTCDate();
    wb.SheetNames.forEach(function(name){
      var day = /^\s*(\d{1,2})\s*$/.exec(name); if(!day) return;
      var dd = +day[1]; if(dd < 1 || dd > last) return;
      var travel = month + '-' + String(dd).padStart(2, '0');
      var R = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: true, defval: '' });
      var h = -1; for(var i = 0; i < Math.min(R.length, 40); i++) if(String(R[i][0] || '').trim() === 'Voucher'){ h = i; break; }
      if(h < 0) return;
      var hdr = R[h], bi = -1;
      for(var c = 1; c < hdr.length; c++) if(String(hdr[c] || '').trim() === 'Date' && String(hdr[c - 1] || '').trim() === 'Confirmed'){ bi = c; break; }
      tabs++;
      for(var r = h + 1; r < R.length; r++){
        var x = R[r], ad = num(x[5]), chd = num(x[6]), inf = num(x[7]), foc = num(x[8]);
        if(ad == null && chd == null && foc == null) continue;
        var voucher = String(x[0] == null ? '' : x[0]).trim(), agent = String(x[1] == null ? '' : x[1]).trim().replace(/\s+/g, ' ');
        if(!agent && !String(x[2] || '').trim()) continue;
        var heads = (ad || 0) + (chd || 0) + (foc || 0);
        if(!heads && !inf) continue;
        var booked = bi >= 0 ? cellDate(x[bi]) : null;
        if(booked){ var bp = booked.split('-'), yr = +month.slice(0, 4);
          if(+bp[0] !== yr && +bp[0] !== yr - 1){ booked = (bp[1] > month.slice(5) ? yr - 1 : yr) + '-' + bp[1] + '-' + bp[2]; fixed++; }  /* ปีพิมพ์ผิด (2026, 2028, 202, 55…) */
        }
        /* §lyNoDate · no day booked: a row with a voucher is a real traveller whose date box was left empty or mistyped (15/12/52025):
           kept with no booked day (the server counts it as booked on its travel day, so it is in the month's final total).
           No voucher / a huge count / a number as agency = the sheets' own summary and cost blocks: still left out. */
        if(!booked){ if(!voucher || heads > 80 || /^[\d.,\s-]*$/.test(agent)){ skipped.total++; continue; } skipped.nodate++; }
        rows.push({ travel: travel, booked: booked, voucher: voucher.slice(0, 80) || null, agent: (agent || '(ไม่ระบุเอเจนต์)').slice(0, 120), ad: ad || 0, chd: chd || 0, inf: inf || 0, foc: foc || 0 });
      }
    });
    return { rows: rows, tabs: tabs, skipped: skipped, fixed: fixed };
  }
  function readFiles(files){
    if(typeof XLSX === 'undefined'){ alert('ยังโหลดตัวอ่าน Excel ไม่เสร็จ ลองใหม่อีกครั้ง'); return; }
    var list = Array.prototype.slice.call(files || []);
    S.up = { files: [] }; draw();
    list.forEach(function(f){
      var g = guessFromName(f.name), item = { name: f.name, program: g.program, month: g.month, wb: null, parsed: null, err: '', saving: false, done: false };
      S.up.files.push(item);
      var fr = new FileReader();
      fr.onload = function(){
        try{
          item.wb = XLSX.read(new Uint8Array(fr.result), { type: 'array', cellDates: true });
          if(!item.month){ var t = String(((item.wb.Sheets[item.wb.SheetNames[0]] || {}).A1 || {}).v || ''); item.month = guessFromName(t).month; }
          if(item.month) item.parsed = parseWorkbook(item.wb, item.month);
        }catch(e){ item.err = 'อ่านไฟล์ไม่ได้: ' + (e && e.message || e); }
        draw();
      };
      fr.readAsArrayBuffer(f);
    });
  }
  function upPreview(){
    var progs = ['similan','surin','phiphi','whaleshark','krabi'];
    (typeof _BKV2_FAMILIES !== 'undefined' ? _BKV2_FAMILIES : []).forEach(function(f){ if(progs.indexOf(f.id) < 0 && !/transfer|citytour|activity/.test(f.id)) progs.push(f.id); });
    return '<div style="margin-top:12px;border-top:1px solid '+C.line+';padding-top:10px">' + S.up.files.map(function(it, i){
      var p = it.parsed, heads = p ? p.rows.reduce(function(n, r){ return n + r.ad + r.chd + r.foc; }, 0) : 0;
      var agents = p ? Object.keys(p.rows.reduce(function(o, r){ o[r.agent] = 1; return o; }, {})).length : 0;
      var sel = '<select data-lyc-in="upprog" data-i="'+i+'" style="border:1px solid '+C.line+';border-radius:8px;padding:5px 8px;font:13px Inter,Sarabun"><option value="">— โปรแกรม —</option>'
        + progs.map(function(id){ return '<option value="'+id+'"'+(it.program === id ? ' selected' : '')+'>'+esc(famName(id))+'</option>'; }).join('') + '</select>';
      var mon = '<input type="month" data-lyc-in="upmonth" data-i="'+i+'" value="'+esc(it.month)+'" style="border:1px solid '+C.line+';border-radius:8px;padding:4px 8px;font:13px Inter,Sarabun">';
      var info = it.err ? '<span style="color:'+C.dn+'">'+esc(it.err)+'</span>' : !it.wb ? 'กำลังอ่าน…' : !p ? 'เลือกเดือนก่อน'
        : '<b>'+fmt(p.rows.length)+'</b> แถว · <b>'+fmt(heads)+'</b> คน · '+p.tabs+' วัน · '+agents+' เอเจนต์'+(p.skipped.nodate ? ' · ไม่มีวันที่จอง '+p.skipped.nodate+' แถว (นับว่าจองวันเดินทาง)' : '')+(p.skipped.total ? ' · ข้ามแถวรวมยอด '+p.skipped.total : '')+(p.fixed ? ' · แก้ปีที่พิมพ์ผิด '+p.fixed : '');
      var exists = (S.sheets || []).some(function(s){ return s.program === it.program && s.month === it.month; });
      var btn = it.done ? '<span style="color:'+C.up+';font-weight:700">✓ บันทึกแล้ว</span>' : p && it.program && p.rows.length ? '<button data-lyc="upsave" data-v="'+i+'" '+(it.saving ? 'disabled ' : '')+'style="background:'+C.ink+';color:#fff;border:0;border-radius:9px;padding:7px 14px;font:700 12.5px Inter,Sarabun;cursor:pointer">'+(it.saving ? 'กำลังบันทึก…' : exists ? 'บันทึกแทนของเดิม' : 'บันทึก')+'</button>' : '';
      return '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:6px 0"><div style="min-width:240px;font-weight:600;font-size:13px">'+esc(it.name)+'</div>'+sel+mon+'<div style="flex:1;font-size:12.5px;color:'+C.sub+'">'+info+'</div>'+btn+'</div>';
    }).join('') + '</div>';
  }
  function saveUpload(i){
    var it = S.up && S.up.files[i], o = O(); if(!it || !it.parsed || !o) return;
    it.saving = true; draw();
    o.call('PUT', '/v1/history/sheets/' + encodeURIComponent(it.program) + '/' + it.month, { file_name: it.name, rows: it.parsed.rows }).then(function(v){
      it.saving = false; it.done = true; S.data = null; toast('บันทึกชีทแล้ว', famName(it.program) + ' ' + monthTh(it.month) + ' · ' + fmt(v.heads) + ' คน'); loadData();
    }, function(e){ it.saving = false; draw(); fail('บันทึกชีทไม่สำเร็จ', e); });
  }

  /* ───────── events ───────── */
  function onClick(ev){
    var t = ev.target.closest && ev.target.closest('[data-lyc]'); if(!t || !host() || !host().contains(t)) return;
    var a = t.getAttribute('data-lyc'), v = t.getAttribute('data-v');
    if(t.tagName === 'A') ev.preventDefault();
    if(a === 'tab'){ S.tab = v; if(v !== 'data' && !S.data) loadCompare(); else draw(); }
    else if(a === 'mon'){ S.month = shiftMonth(S.month, +v); S.prog = ''; S.data = null; loadCompare(); }
    else if(a === 'prog'){ S.prog = v; S.data = null; loadCompare(); }
    else if(a === 'agk'){ S.agKind = v; draw(); }
    else if(a === 'nkind'){ S.nameKind = v; S.nameKeep = {}; draw(); }
    else if(a === 'nmon'){ S.nameMonth = v; loadData(); draw(); }
    else if(a === 'ags'){ if(v) { S.agSort = v; draw(); } }
    else if(a === 'agopen'){ S.open[v] = !S.open[v]; draw(); }
    else if(a === 'mkopen'){ (S.mkOpen = S.mkOpen || {})[v] = !S.mkOpen[v]; draw(); }
    else if(a === 'mkpick'){ S.mkPick = S.mkPick === v ? '' : v; S.mkOpen = {}; if(S.mkPick) S.mkOpen[S.mkPick] = true; draw(); }
    else if(a === 'mkagent'){ S.agent = v; S.tab = 'agents'; draw(); }
    else if(a === 'agsel'){ S.agent = S.agent === v ? '' : v; draw(); var hh = host(); if(hh && hh.scrollIntoView && S.agent && !hh.querySelector('.ly.pin')) hh.scrollIntoView({ block: 'start' }); }
    else if(a === 'upsave') saveUpload(+v);
    else if(a === 'delsheet'){
      var pm = v.split('|'); if(!confirm('ลบชีท ' + famName(pm[0]) + ' ' + monthTh(pm[1]) + ' ? (ลบเฉพาะข้อมูลเทียบ ไม่กระทบบุคกิ้ง)')) return;
      O().del('/v1/history/sheets/' + encodeURIComponent(pm[0]) + '/' + pm[1]).then(function(){ S.data = null; loadData(); }, function(e){ fail('ลบไม่สำเร็จ', e); });
    }
    else if(a === 'stlist'){ if(S.staffType) delete S.staffType[v]; draw(); }
    else if(a === 'nk'){
      var kv = v.split('|'), x = S.names.names.filter(function(n){ return n.key === kv[0]; })[0]; if(!x) return;
      if(kv[1] !== 'b2b'){ (S.nameKeep = S.nameKeep || {})[x.key] = 1; if(S.namePick) delete S.namePick[x.key]; }
      if(kv[1] === 'b2c') saveMap([{ key: x.key, kind: 'b2c', staff: (x.saved || x.suggested || {}).staff || (/^\s*love\s+(.+)$/i.exec(x.name) || [])[1] || null }]);
      else if(kv[1] === 'skip') saveMap([{ key: x.key, kind: 'skip' }]);
      else { var cur = x.saved || x.suggested; (S.nameKeep = S.nameKeep || {})[x.key] = 1;
             if(cur && cur.kind === 'b2b' && cur.agent_id){ if(!x.saved) saveMap([{ key: x.key, kind: 'b2b', agent_id: cur.agent_id }]); }
             else { (S.namePick = S.namePick || {})[x.key] = 1; draw(); var inp = host().querySelector('input[data-lyc-in="agent"][data-k="' + x.key + '"]'); if(inp) inp.focus(); }  /* nothing is saved until a system agent is picked */
             return; }
    }
    else if(a === 'acceptall'){
      var es = S.names.names.filter(function(n){ return !n.saved && n.suggested; }).map(function(n){ return { key: n.key, kind: n.suggested.kind, agent_id: n.suggested.agent_id, staff: n.suggested.staff }; });
      if(es.length) saveMap(es, function(){ toast('ยืนยันแล้ว', es.length + ' ชื่อ'); });
    }
  }
  function onChange(ev){
    var t = ev.target; if(!host() || !host().contains(t)) return;
    if(t.getAttribute && t.getAttribute('data-lyc-file')){ readFiles(t.files); t.value = ''; return; }
    var k = t.getAttribute && t.getAttribute('data-lyc-in'); if(!k) return;
    if(k === 'upprog'){ S.up.files[+t.getAttribute('data-i')].program = t.value; draw(); }
    else if(k === 'upmonth'){ var it = S.up.files[+t.getAttribute('data-i')]; it.month = t.value; if(it.wb && it.month) it.parsed = parseWorkbook(it.wb, it.month); draw(); }
    else if(k === 'agpick'){ S.agent = t.value; draw(); }
    else if(k === 'onlyopen'){ S.nameOnlyOpen = t.checked; S.nameKeep = {}; draw(); }
    else if(k === 'agent'){ var ag = agentByName(t.value); if(!ag){ if(t.value.trim()) alert('ไม่พบเอเจนต์ชื่อ "' + t.value + '" ในระบบ เลือกจากรายการ'); return; } (S.nameKeep = S.nameKeep || {})[t.getAttribute('data-k')] = 1; if(S.namePick) delete S.namePick[t.getAttribute('data-k')]; saveMap([{ key: t.getAttribute('data-k'), kind: 'b2b', agent_id: ag.id }], function(){ toast('บันทึกแล้ว', ag.name); }); }
    else if(k === 'staff'){ var sk = t.getAttribute('data-k'); if(S.staffType) delete S.staffType[sk]; (S.nameKeep = S.nameKeep || {})[sk] = 1; saveMap([{ key: sk, kind: 'b2c', staff: t.value.trim() || null }]); }
    else if(k === 'staffsel'){ var ky = t.getAttribute('data-k'); (S.nameKeep = S.nameKeep || {})[ky] = 1;
      if(t.value === '__new'){ (S.staffType = S.staffType || {})[ky] = 1; draw(); var si = host().querySelector('input[data-lyc-in="staff"][data-k="' + ky + '"]'); if(si) si.focus(); }
      else if(t.value.charAt(0) === '@') saveMap([{ key: ky, kind: 'b2b', agent_id: t.value.slice(1) }], function(){ toast('บันทึกแล้ว', 'B2C · ' + (HOUSE[t.value.slice(1)] || '')); });
      else saveMap([{ key: ky, kind: 'b2c', staff: t.value || null }], function(){ toast('บันทึกแล้ว', t.value ? 'B2C · ' + t.value : 'B2C · Love Andaman'); }); }
  }
  var typing = null;
  function onInput(ev){
    var t = ev.target; if(!host() || !host().contains(t)) return;
    var k = t.getAttribute && t.getAttribute('data-lyc-in'); if(k !== 'agq' && k !== 'nameq') return;
    if(k === 'agq') S.agQ = t.value; else S.nameQ = t.value;
    clearTimeout(typing); typing = setTimeout(function(){ var pos = t.selectionStart; draw(); var n = host().querySelector('[data-lyc-in="' + k + '"]'); if(n){ n.focus(); try{ n.setSelectionRange(pos, pos); }catch(_){} } }, 250);
  }
  if(!window.__lycBound){ window.__lycBound = true;
    document.addEventListener('click', onClick); document.addEventListener('change', onChange); document.addEventListener('input', onInput); }

  window.renderLyCompare = function(){
    if(!S.month) S.month = monthOf(todayYmd());
    if(S.tab === 'data'){ draw(); return; }
    if(!S.data) loadCompare(); else draw();
  };
})();
