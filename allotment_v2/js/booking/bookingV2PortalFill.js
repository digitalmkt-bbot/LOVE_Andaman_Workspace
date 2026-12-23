/* §portalFill (2026-12-23) · owner: "กลายเป็นว่า User ต้องเข้าไปกดแก้ไข ข้างในเองอีกเหรอ" · a booking from the Agent Portal arrives with a
   hotel but no pickup area, so no zone, no price (฿0) and no pickup time. The Approve sheet (bookingV2ApprAsk) now fills them:
     area   suggested from earlier bookings of the same hotel, else a very similar name, else an area named in the hotel text;
            the sheet says which, the person can change it, and nothing is approved without one
     price  POST /v1/quote at the agent's rate for that zone; no rate = no approve
     time   the pickup time set up for that programme and area
   On Approve: PATCH the booking first (only what changed), then the normal /approve. A refused PATCH approves nothing.
   §agentMade · bookingV2MadeChip: who made the booking, kept after it is approved (the server keeps approvals[].reason agent_portal). */
function bookingV2AgentMade(b){ return !!(b && (b.agentMade || (b.approval && b.approval.reason === 'agent_portal'))); }
function bookingV2MadeChip(b, both){
  var T = function(s){ return (typeof laT === 'function') ? laT(s) : s; };
  var css = 'display:inline-block;vertical-align:middle;margin-left:5px;border-radius:5px;padding:1px 6px;font:700 10.5px/1.5 Inter,\'Noto Sans Thai\',sans-serif;white-space:nowrap;';
  if(bookingV2AgentMade(b)) return '<span class="bk-made ag" style="' + css + 'background:#0098BA;color:#fff" title="' + T('Agent ลงใบนี้เองผ่านระบบออนไลน์') + '">' + T('Agent จองเอง') + '</span>';
  if(!both || !b || /^b2c_/.test(String(b.id || ''))) return '';
  return '<span class="bk-made st" style="' + css + 'background:#E8ECF3;color:#334155">' + T('พนักงานลงเอง') + '</span>';
}
function bookingV2PortalAreaGuess(b){
  var hotel = String((b && b.hotelName) || '').trim(), areas = (typeof SB_PICKUP_AREAS !== 'undefined' && SB_PICKUP_AREAS) || [];
  if(!hotel) return null;
  var idx = {}; try{ idx = bkImpHotelIndex(); }catch(_){}
  var top = function(e){ var id = null, n = 0, all = 0; Object.keys(e.areas).forEach(function(a){ all += e.areas[a]; if(e.areas[a] > n){ n = e.areas[a]; id = a; } }); return { areaId: id, n: n, all: all }; };
  var hit = idx[bookingV2HotelKey(hotel)];
  if(hit) return Object.assign(top(hit), { how: 'same' });
  var best = null, bs = 0; Object.keys(idx).forEach(function(k){ var s = bookingV2HotelSim(hotel, idx[k].name); if(s > bs){ bs = s; best = idx[k]; } });
  if(best && bs >= 0.86) return Object.assign(top(best), { how: 'near', name: best.name });
  var txt = ' ' + hotel.toLowerCase().replace(/[^a-z0-9฀-๿]+/g, ' ') + ' ', named = null;
  areas.forEach(function(a){ if(!a || a.active === false || a.zone === 'NoTransfer') return;
    var nm = String(a.name || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    if(nm.length > 3 && txt.indexOf(' ' + nm + ' ') >= 0 && (!named || nm.length > named.len)) named = { areaId: a.id, len: nm.length }; });
  return named ? { areaId: named.areaId, how: 'name' } : null;
}
/* the filler of one Approve sheet, or null when the booking needs nothing · {html, mount(root, onReady), save()} */
function bookingV2PortalFill(b){
  var O = window.laOps;
  if(!O || !O.enabled || !O.enabled() || !O.bookings || !b || !b.opsId || b.pickupAreaId || b.pickupSelf === true) return null;
  if((b.trips || []).some(function(t){ return t && t.bookingMode === 'charter'; })) return null;
  var esc = function(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); };
  var areas = ((typeof SB_PICKUP_AREAS !== 'undefined' && SB_PICKUP_AREAS) || []).filter(function(a){ return a && a.active !== false; });
  var g = bookingV2PortalAreaGuess(b), pick = (g && g.areaId) || '', draft = null, seq = 0, root = null, ready = function(){};
  var note = !g ? '<span class="pf-w">Hotel not seen before &middot; choose the area</span>'
    : g.how === 'same' ? '<span class="pf-g">Same hotel in ' + g.n + (g.all > g.n ? ' of ' + g.all : '') + ' earlier booking' + (g.all === 1 ? '' : 's') + '</span>'
    : g.how === 'near' ? '<span class="pf-w">Suggested from &ldquo;' + esc(g.name) + '&rdquo; &middot; please check</span>'
    : '<span class="pf-w">Suggested from the hotel name &middot; please check</span>';
  var opts = [['PK','Phuket'],['KL','Khao Lak'],['RN','Ranong'],['NoTransfer','Self-arrive at the pier']].map(function(z){
    var L = areas.filter(function(a){ return a.zone === z[0]; }).sort(function(x, y){ return String(x.name).localeCompare(String(y.name)); });
    return L.length ? '<optgroup label="' + z[1] + '">' + L.map(function(a){ return '<option value="' + esc(a.id) + '"' + (a.id === pick ? ' selected' : '') + '>' + esc(a.name) + '</option>'; }).join('') + '</optgroup>' : ''; }).join('');
  var html = '<style>#apk-ov .pf{background:#F3FAFC;border-radius:10px;padding:4px 12px;margin:8px -12px}#apk-ov .pf .apk-r:last-child{border-bottom:0}'
    + '#apk-ov .pf select{width:100%;box-sizing:border-box;border:1px solid #CBD5E1;border-radius:8px;padding:8px 10px;font:inherit;font-size:14px;font-weight:700;color:#000F4C;background:#fff}'
    + '#apk-ov .pf select:focus{outline:none;border-color:#00BCDF;box-shadow:0 0 0 3px rgba(0,188,223,.18)}'
    + '#apk-ov .pf-g,#apk-ov .pf-w{display:block;font-size:12px;margin-top:4px;color:#0C6B4A}#apk-ov .pf-w{color:#A15C00}'
    + '#apk-ov .pf-p{font-size:18px;font-weight:800;color:#000F4C}#apk-ov .pf-e{color:#B42318;font-weight:700}#apk-ov .pf small{color:#64748B}</style>'
    + '<div class="pf"><div class="apk-r"><span>Pickup area</span><div><select id="pf-area" aria-label="Pickup area"><option value="">Choose the area</option>' + opts + '</select>' + note + '</div></div>'
    + '<div class="apk-r"><span>Price</span><div id="pf-price"></div></div><div class="apk-r"><span>Pickup time</span><div id="pf-time"></div></div></div>';
  function build(id){
    var a = bookingV2GetArea(id); if(!a) return null;
    var n = O.clone(b);
    n.pickupAreaId = a.id; n.pickupArea = a.name; n.pickupZone = a.zone;
    if(n.dropoffSame == null && !n.dropoffAreaId){ n.dropoffSame = true; n.dropoffAreaId = a.id; n.dropoffArea = a.name; n.dropoffHotelName = n.hotelName || ''; }   // as bookingV2CommitBooking saves "same place"
    (n.trips || []).forEach(function(t){ t.zone = a.zone; if(!t.pickupTime) t.pickupTime = bookingV2GetPickupTime(t.routeId, a.id, t.date) || ''; });
    return n;
  }
  function draw(){
    var mine = ++seq, P = root.querySelector('#pf-price'), M = root.querySelector('#pf-time'); draft = null; ready(false);
    var n = pick ? build(pick) : null;
    if(!n){ P.innerHTML = M.innerHTML = '<small>Choose the area first</small>'; return; }
    M.innerHTML = '<b>' + ((n.trips || []).map(function(t){ return esc(t.pickupTime); }).filter(Boolean).join(', ') || '<small>Not set up for this area</small>') + '</b>';
    P.innerHTML = '<small>Working out the price&hellip;</small>';
    var req = window.laOpsQuote && window.laOpsQuote.buildRequest(n, { editing: { opsId: b.opsId } });
    if(!req){ P.innerHTML = '<span class="pf-e">Cannot price this one here &middot; open the booking to edit</span>'; return; }
    O.post('/v1/quote', req.body).then(function(q){
      if(mine !== seq || !root.isConnected) return;
      var bad = (q.warnings || []).filter(function(w){ return w && (w.code === 'no_rate' || w.code === 'not_offered'); })[0];
      if(bad || !(+q.total > 0)){ P.innerHTML = '<span class="pf-e">' + esc((bad && bad.message) || 'The agent\'s rate gives 0 for this zone') + '</span>'; return; }
      P.innerHTML = '<span class="pf-p">&#3647;' + (+q.total).toLocaleString() + '</span> <small>at this agent\'s rate</small>';
      draft = n; ready(true);
    }, function(e){ if(mine === seq && root.isConnected) P.innerHTML = '<span class="pf-e">Price not available: ' + esc(e && e.message) + '</span>'; });
  }
  return { html: html,
    mount: function(el, onReady){ root = el; ready = onReady; var s = el.querySelector('#pf-area'); s.onchange = function(){ pick = s.value; draw(); }; draw(); },
    save: function(){
      if(!draft) return Promise.reject(new Error('Choose the pickup area first'));
      var body = O.bookings.toServer(draft, false); body.rate = 'agent';      // price it at the agent's rate: the portal saved 0
      var patch = O.bookings.planEdit(draft, body);
      var send = patch.item ? body : patch.patch; send.rate = 'agent';
      return O.queue(function(){ return O.bookingWrite('PATCH', '/v1/bookings/' + encodeURIComponent(b.opsId), b, send); })
        .then(function(j){ if(j && j.id) O.bookings.upsert(j); return j; });
    } };
}
