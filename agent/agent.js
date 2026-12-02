/* §agentPortal · the agent booking page. A display client: prices, seats, rules and the agent's identity all come from
 * operation-backend's /v1/portal/* (same origin: static-server.js forwards /v1/*). No staff code, no business rule here. */
(function () {
  'use strict';
  var TOKEN_KEY = 'la_agent_token';
  var API = (window.LA_AGENT_API || '').replace(/\/+$/, '');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  var baht = function (n) { return typeof n === 'number' ? '฿' + Math.round(n).toLocaleString('en-US') : '–'; };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  // Today in Thailand, whatever the agent's own time zone.
  var bkkToday = function () { var d = new Date(Date.now() + (7 * 60 + new Date().getTimezoneOffset()) * 60000); return ymd(d); };
  var fmtDate = function (s) { if (!s) return '–'; var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };

  var NATIONS = ['Thailand', 'China', 'Russia', 'India', 'Malaysia', 'Singapore', 'South Korea', 'Japan', 'Australia', 'United Kingdom', 'Germany', 'France',
    'Sweden', 'Norway', 'Denmark', 'Finland', 'Netherlands', 'Switzerland', 'Italy', 'Spain', 'Israel', 'United States', 'Canada', 'Kazakhstan', 'Vietnam',
    'Indonesia', 'Philippines', 'Taiwan', 'Hong Kong', 'Saudi Arabia', 'United Arab Emirates', 'Poland', 'Czech Republic', 'Austria', 'Belgium', 'Ireland', 'New Zealand'];
  var PAX = [
    { key: 'ad_fr', label: 'Adults', sub: 'Foreign · 12+ yrs', def: 2 },
    { key: 'chd_fr', label: 'Children', sub: 'Foreign · 4–11 yrs', def: 0 },
    { key: 'inf_fr', label: 'Infants', sub: 'Under 4 yrs', def: 0 },
    { key: 'ad_th', label: 'Thai adults', sub: 'Thai nationals · 12+ yrs', def: 0 },
    { key: 'chd_th', label: 'Thai children', sub: 'Thai nationals · 4–11 yrs', def: 0 },
  ];
  var STATUS = {
    pending_approval: ['Awaiting confirmation', 'wait'], pending_foc: ['Awaiting confirmation', 'wait'], confirmed: ['Confirmed', 'ok'],
    cancelled: ['Cancelled', 'off'], cancelled_weather: ['Cancelled · weather', 'off'], rejected: ['Declined', 'no'], quote: ['Quote', 'off'],
  };

  var S = { me: null, routes: [], route: null, month: null, days: {}, date: null, pax: {}, mode: 'hotel', areas: {}, quote: null, quoteErr: null, busy: false, done: null };
  PAX.forEach(function (p) { S.pax[p.key] = p.def; });

  // ── server ──
  function api(path, opts) {
    opts = opts || {};
    var headers = { Accept: 'application/json' };
    var token = sessionStorage.getItem(TOKEN_KEY);
    if (token) headers.Authorization = 'Bearer ' + token;
    if (opts.body !== undefined) headers['Content-Type'] = 'application/json';
    return fetch(API + path, { method: opts.method || 'GET', headers: headers, body: opts.body === undefined ? undefined : JSON.stringify(opts.body) })
      .then(function (res) {
        return res.text().then(function (text) {
          var data = {}; try { data = text ? JSON.parse(text) : {}; } catch (e) { data = { message: text }; }
          if (res.status === 401 && path !== '/v1/login') { logout(true); }
          if (!res.ok) { var err = new Error(data.message_en || data.message || ('Request failed (' + res.status + ')')); err.status = res.status; err.code = data.code; err.data = data; throw err; }
          return data;
        });
      });
  }
  var toastTimer;
  function toast(msg, bad) { var t = $('toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 4500); }

  // ── login ──
  function showLogin(msg) { $('app').hidden = true; $('login').hidden = false; $('login-err').textContent = msg || ''; }
  function logout(expired) {
    if (sessionStorage.getItem(TOKEN_KEY) && !expired) api('/v1/logout', { method: 'POST' }).catch(function () {});
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin(expired ? 'Your session ended. Please log in again.' : '');
  }
  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector('button');
    btn.disabled = true; $('login-err').textContent = '';
    api('/v1/login', { method: 'POST', body: { username: f.username.value.trim(), password: f.password.value } })
      .then(function (r) { sessionStorage.setItem(TOKEN_KEY, r.access_token); f.password.value = ''; return start(); })
      .catch(function (err) { $('login-err').textContent = err.status === 401 ? 'Wrong username or password.' : err.message; })
      .then(function () { btn.disabled = false; });
  });
  $('logout').addEventListener('click', function () { logout(false); });

  function start() {
    return api('/v1/portal/me').then(function (me) {
      S.me = me;
      $('agent-name').textContent = me.agent.name + (me.agent.code ? ' · ' + me.agent.code : '');
      $('user-name').textContent = me.user.name || me.user.username;
      $('login').hidden = true; $('app').hidden = false;
      showTab('book');
      return api('/v1/portal/routes');
    }).then(function (r) { S.routes = r.routes || []; renderRoutes(); renderPax(); renderSummary(); })
      .catch(function (err) {
        if (err.status === 403) { sessionStorage.removeItem(TOKEN_KEY); showLogin('This login is not an agent booking login. Staff use the staff app.'); }
        else if (err.status !== 401) showLogin(err.message);
      });
  }

  // ── tabs ──
  function showTab(name) {
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === name); });
    $('tab-book').hidden = name !== 'book'; $('tab-list').hidden = name !== 'list';
    if (name === 'list') loadList();
  }
  document.querySelectorAll('.tab').forEach(function (b) { b.addEventListener('click', function () { showTab(b.dataset.tab); }); });

  // ── 1 · trip ──
  function routeName(id) { var r = S.routes.find(function (x) { return x.id === id; }); return r ? r.name : id; }
  var PIERS = { panwa: 'Phi Phi · from Visit Panwa pier', tublamu: 'Similan / Surin · from Tub Lamu pier', ranong: 'Myanmar · from Ranong' };
  function renderRoutes() {
    var box = $('routes');
    if (!S.routes.length) { box.innerHTML = '<p class="empty">No trips are open to your account yet. Please contact your sales representative.</p>'; return; }
    box.innerHTML = S.routes.map(function (r) {
      return '<button type="button" class="route' + (S.route && S.route.id === r.id ? ' on' : '') + '" data-id="' + esc(r.id) + '"><b>' + esc(r.name) + '</b><small>'
        + esc(PIERS[r.pier] || '') + (r.times && r.times.length ? ' · ' + esc(r.times.join(', ')) : '') + '</small></button>';
    }).join('');
    box.querySelectorAll('.route').forEach(function (b) { b.addEventListener('click', function () { pickRoute(b.dataset.id); }); });
  }
  function pickRoute(id) {
    S.route = S.routes.find(function (r) { return r.id === id; }) || null;
    S.date = null; S.days = {}; S.done = null;
    if (!S.month) { var t = bkkToday().split('-'); S.month = new Date(+t[0], +t[1] - 1, 1); }
    renderRoutes(); loadMonth(); loadAreas(); renderSummary(); requote();
  }
  function loadMonth() {
    var m = S.month, from = ymd(m), to = ymd(new Date(m.getFullYear(), m.getMonth() + 1, 0)), key = S.route.id + '|' + from;
    renderCal(true);
    api('/v1/portal/availability?' + new URLSearchParams({ route_id: S.route.id, from: from, to: to }))
      .then(function (r) { if (key !== S.route.id + '|' + ymd(S.month)) return; S.days = {}; (r.days || []).forEach(function (d) { S.days[d.service_date] = d; }); renderCal(false); })
      .catch(function (err) { toast(err.message, true); });
  }
  function renderCal(loading) {
    var cal = $('cal'); cal.hidden = !S.route; if (!S.route) return;
    var m = S.month, first = new Date(m.getFullYear(), m.getMonth(), 1), last = new Date(m.getFullYear(), m.getMonth() + 1, 0), today = bkkToday();
    var thisMonth = today.slice(0, 7) === ymd(m).slice(0, 7);
    var html = '<div class="cal-head"><button type="button" class="btn ghost sm" id="cal-prev"' + (thisMonth ? ' disabled' : '') + '>‹</button><b>'
      + m.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + (loading ? ' · loading…' : '') + '</b><button type="button" class="btn ghost sm" id="cal-next">›</button></div><div class="cal-grid">';
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach(function (d) { html += '<div class="cal-dow">' + d + '</div>'; });
    for (var i = 0; i < (first.getDay() + 6) % 7; i++) html += '<div class="day blank"></div>';
    for (var day = 1; day <= last.getDate(); day++) {
      var ds = ymd(new Date(m.getFullYear(), m.getMonth(), day)), a = S.days[ds], cls = 'day', s = '';
      if (ds <= today) { cls += ' past'; }
      else if (!a) { cls += loading ? '' : ' closed'; s = loading ? '' : 'Closed'; }
      else if (!a.bookable) { cls += a.seats === 0 && a.more === false ? ' full' : ' closed'; s = a.seats === 0 ? 'Full' : 'Closed'; }
      else if (a.seats === null || a.more) { cls += ' open'; s = a.seats === null ? 'Open' : a.seats + '+ seats'; }
      else { cls += a.seats <= 5 ? ' low' : ' open'; s = a.seats + ' left'; }
      if (S.date === ds) cls += ' on';
      html += '<button type="button" class="' + cls + '" data-d="' + ds + '"><span class="d">' + day + '</span><span class="s">' + s + '</span></button>';
    }
    html += '</div><div class="legend"><span>Same-day and past dates are closed online · seats shown are what you can book now</span></div>';
    cal.innerHTML = html;
    $('cal-prev').onclick = function () { S.month = new Date(m.getFullYear(), m.getMonth() - 1, 1); loadMonth(); };
    $('cal-next').onclick = function () { S.month = new Date(m.getFullYear(), m.getMonth() + 1, 1); loadMonth(); };
    cal.querySelectorAll('.day:not(.blank)').forEach(function (b) {
      b.addEventListener('click', function () {
        var a = S.days[b.dataset.d];
        if (b.classList.contains('past') || !a || !a.bookable) return;
        S.date = b.dataset.d; S.done = null; renderCal(false); renderSummary(); requote();
      });
    });
  }

  // ── 2 · guests ──
  function paxTotal() { return PAX.reduce(function (n, p) { return n + (S.pax[p.key] || 0); }, 0); }
  function renderPax() {
    $('pax').innerHTML = PAX.map(function (p) {
      return '<div class="pax-row"><div><b>' + esc(p.label) + '</b><small>' + esc(p.sub) + '</small></div><div class="stepper">'
        + '<button type="button" data-k="' + p.key + '" data-d="-1"' + (S.pax[p.key] ? '' : ' disabled') + '>−</button><span>' + S.pax[p.key] + '</span>'
        + '<button type="button" data-k="' + p.key + '" data-d="1">+</button></div></div>';
    }).join('');
    $('pax').querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { S.pax[b.dataset.k] = Math.max(0, Math.min(99, S.pax[b.dataset.k] + Number(b.dataset.d))); S.done = null; renderPax(); renderSummary(); requote(); });
    });
  }

  // ── 3 · pickup ──
  function hotelZone() { var z = S.route && S.route.rate_zones ? S.route.rate_zones.filter(function (x) { return x !== 'NoTransfer'; }) : []; return (S.route && S.route.zone && z.indexOf(S.route.zone) >= 0) ? S.route.zone : z[0] || null; }
  function zone() { return S.mode === 'self' ? 'NoTransfer' : hotelZone(); }
  function loadAreas() {
    var z = hotelZone(), sel = $('f-area');
    if (!z) { sel.innerHTML = '<option value="">No pickup on this trip</option>'; return; }
    var fill = function (list) {
      var keep = sel.value;
      sel.innerHTML = '<option value="">Select area…</option>' + list.filter(function (a) { return !a.no_transfer; }).map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + (a.region ? ' · ' + esc(a.region) : '') + '</option>'; }).join('');
      if (keep) sel.value = keep;
    };
    if (S.areas[z]) return fill(S.areas[z]);
    api('/v1/portal/pickup-areas?zone=' + encodeURIComponent(z)).then(function (r) { S.areas[z] = r.areas || []; fill(S.areas[z]); }).catch(function (err) { toast(err.message, true); });
  }
  document.querySelectorAll('#pickup-mode button').forEach(function (b) {
    b.addEventListener('click', function () {
      S.mode = b.dataset.mode; S.done = null;
      document.querySelectorAll('#pickup-mode button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('pickup-hotel').hidden = S.mode === 'self'; renderSummary(); requote();
    });
  });

  // ── 4 · lead guest ──
  $('nat-list').innerHTML = NATIONS.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
  ['f-area', 'f-hotel', 'f-room', 'f-lead', 'f-nat', 'f-phone', 'f-email', 'g-en', 'g-ru', 'g-zh', 'g-other', 'f-voucher', 'f-notes'].forEach(function (id) {
    $(id).addEventListener('input', function () { if (S.done) { S.done = null; } renderSummary(); });
  });

  function draft() {
    var pax = {}; PAX.forEach(function (p) { if (S.pax[p.key]) pax[p.key] = S.pax[p.key]; });
    var trip = { route_id: S.route.id, service_date: S.date, pax: pax }; var z = zone(); if (z) trip.zone = z;
    var body = { trips: [trip] };
    var put = function (k, v) { v = (v || '').trim(); if (v) body[k] = v; };
    put('lead_pax', $('f-lead').value); put('lead_nationality', $('f-nat').value); put('lead_phone', $('f-phone').value); put('lead_email', $('f-email').value);
    put('voucher_ref', $('f-voucher').value); put('notes', $('f-notes').value); put('guide_other_lang', $('g-other').value);
    body.guide_english = $('g-en').checked; body.guide_russian = $('g-ru').checked; body.guide_chinese = $('g-zh').checked;
    if (S.mode === 'hotel') { put('pickup_area_id', $('f-area').value); put('hotel_name', $('f-hotel').value); put('room_number', $('f-room').value); }
    return body;
  }
  /** What is still missing, in the agent's words. The server checks again on save. */
  function missing() {
    var out = [];
    if (!S.route) out.push('Choose a trip'); else if (!S.date) out.push('Choose a date');
    if (!paxTotal()) out.push('Add at least one guest');
    if (S.mode === 'hotel' && (!$('f-area').value || !$('f-hotel').value.trim())) out.push('Pickup area and hotel (or choose No transfer)');
    if (!$('f-lead').value.trim()) out.push('Lead guest name');
    if (!$('f-nat').value.trim()) out.push('Lead guest nationality');
    if (!($('g-en').checked || $('g-ru').checked || $('g-zh').checked || $('g-other').value.trim())) out.push('A guide language');
    return out;
  }

  // ── price ──
  var qTimer, qSeq = 0;
  function requote() {
    clearTimeout(qTimer); S.quote = null; S.quoteErr = null;
    if (!S.route || !S.date || !paxTotal()) { renderSummary(); return; }
    renderSummary();
    qTimer = setTimeout(function () {
      var seq = ++qSeq;
      api('/v1/portal/quote', { method: 'POST', body: draft() })
        .then(function (q) { if (seq === qSeq) { S.quote = q; renderSummary(); } })
        .catch(function (err) { if (seq === qSeq) { S.quoteErr = err.message; renderSummary(); } });
    }, 250);
  }

  function renderSummary() {
    var box = $('summary');
    if (S.done) {
      var b = S.done;
      box.innerHTML = '<div class="done"><div class="tick">✓</div><b>Booking sent</b><div class="code">' + esc(b.code) + '</div>'
        + '<p class="sum-note">LOVE Andaman will confirm it shortly. You can follow it under <b>My bookings</b>.</p>'
        + '<div class="sum-row"><span>Total</span><b class="num">' + baht(b.total) + '</b></div>'
        + '<button class="btn primary" id="again">Make another booking</button></div>';
      $('again').onclick = function () { S.done = null; S.date = null; ['f-lead', 'f-phone', 'f-email', 'f-voucher', 'f-notes', 'f-room'].forEach(function (id) { $(id).value = ''; }); if (S.route) renderCal(false); renderSummary(); };
      return;
    }
    var q = S.quote, todo = missing(), guests = PAX.filter(function (p) { return S.pax[p.key]; }).map(function (p) { return S.pax[p.key] + ' ' + p.label.toLowerCase(); }).join(', ');
    var html = '<div class="sum"><h3>Your booking</h3>'
      + '<div class="sum-row"><span>Trip</span><b>' + (S.route ? esc(S.route.name) : '–') + '</b></div>'
      + '<div class="sum-row"><span>Date</span><b>' + (S.date ? esc(fmtDate(S.date)) : '–') + '</b></div>'
      + '<div class="sum-row"><span>Guests</span><b>' + (guests ? esc(guests) : '–') + '</b></div>'
      + '<div class="sum-row"><span>Pickup</span><b>' + (S.mode === 'self' ? 'No transfer' : 'Hotel pickup') + '</b></div>';
    if (q && q.add_on) html += '<div class="sum-row"><span>Add-ons</span><b class="num">' + baht(q.add_on) + '</b></div>';
    if (q && q.discount) html += '<div class="sum-row"><span>Discount</span><b class="num">' + baht(q.discount) + '</b></div>';
    html += '<div class="sum-total"><span>Total (your rate)</span><b>' + (q ? baht(q.total) : (S.route && S.date && paxTotal() && !S.quoteErr ? '…' : '–')) + '</b></div>';
    if (q && q.warnings) q.warnings.forEach(function (w) { html += '<div class="warn">' + esc(w.code === 'no_rate' || w.code === 'not_offered' ? 'This trip has no price on your contract for this pickup. Please contact your sales representative.' : w.message) + '</div>'; });
    if (S.quoteErr) html += '<div class="bad">' + esc(S.quoteErr) + '</div>';
    var noPrice = q && q.warnings && q.warnings.some(function (w) { return w.code === 'no_rate' || w.code === 'not_offered'; });
    html += '<p class="sum-note">Bookings are confirmed by LOVE Andaman. Price shown is your contract rate in Thai baht.</p>';
    if (todo.length) html += '<ul class="todo">' + todo.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul><br>';
    html += '<button class="btn primary" id="submit"' + (todo.length || !q || noPrice || S.busy ? ' disabled' : '') + '>' + (S.busy ? 'Sending…' : 'Send booking') + '</button></div>';
    box.innerHTML = html;
    $('submit').onclick = submit;
  }

  function submit() {
    if (S.busy || missing().length) return;
    S.busy = true; renderSummary();
    api('/v1/portal/bookings', { method: 'POST', body: draft() })
      .then(function (b) { S.done = b; toast('Booking ' + b.code + ' sent for confirmation'); loadMonth(); })
      .catch(function (err) {
        var list = err.data && err.data.incomplete;
        toast(list && list.length ? 'Please complete: ' + list.map(function (i) { return i.message; }).join('; ') : err.message, true);
      })
      .then(function () { S.busy = false; renderSummary(); });
  }

  // ── my bookings ──
  function chip(status) { var s = STATUS[status] || [status, 'off']; return '<span class="chip ' + s[1] + '">' + esc(s[0]) + '</span>'; }
  function paxOf(b) { return (b.trips || []).reduce(function (n, t) { return Math.max(n, t.pax_total || 0); }, 0); }
  function loadList() {
    var from = $('l-from').value, to = $('l-to').value, qs = new URLSearchParams({ limit: '100' });
    if (from && to) { qs.set('from', from); qs.set('to', to); }
    $('list').innerHTML = '<p class="empty">Loading…</p>';
    api('/v1/portal/bookings?' + qs).then(function (r) {
      var rows = r.bookings || [];
      if (!rows.length) { $('list').innerHTML = '<p class="empty">No bookings yet.</p>'; return; }
      $('list').innerHTML = '<table><thead><tr><th>Booking</th><th>Travel date</th><th>Trip</th><th>Lead guest</th><th class="r">Guests</th><th class="r">Total</th><th>Status</th></tr></thead><tbody>'
        + rows.map(function (b, i) {
          var t = (b.trips || [])[0] || {};
          return '<tr data-i="' + i + '"><td class="mono">' + esc(b.code) + (b.voucher_ref ? '<br><small>' + esc(b.voucher_ref) + '</small>' : '') + '</td><td>' + esc(fmtDate(t.service_date)) + '</td><td>'
            + esc(routeName(t.route_id)) + '</td><td>' + esc(b.lead_pax || '') + '</td><td class="r num">' + paxOf(b) + '</td><td class="r num">' + baht(b.total) + '</td><td>' + chip(b.status) + '</td></tr>';
        }).join('') + '</tbody></table>';
      $('list').querySelectorAll('tbody tr').forEach(function (tr) { tr.addEventListener('click', function () { openBooking(rows[+tr.dataset.i].id); }); });
    }).catch(function (err) { $('list').innerHTML = '<p class="bad">' + esc(err.message) + '</p>'; });
  }
  ['l-from', 'l-to'].forEach(function (id) { $(id).addEventListener('change', function () { if ($('l-from').value && $('l-to').value) loadList(); }); });
  $('l-clear').addEventListener('click', function () { $('l-from').value = ''; $('l-to').value = ''; loadList(); });

  function openBooking(id) {
    api('/v1/portal/bookings/' + encodeURIComponent(id)).then(function (b) {
      var guides = [b.guide_english && 'English', b.guide_russian && 'Russian', b.guide_chinese && 'Chinese', b.guide_other_lang].filter(Boolean).join(', ');
      var trips = (b.trips || []).map(function (t) {
        var pax = Object.keys(t.pax || {}).map(function (k) { var p = PAX.find(function (x) { return x.key === k; }); return t.pax[k] + ' ' + (p ? p.label.toLowerCase() : k); }).join(', ');
        var pick = t.pickup_time ? t.pickup_time + (t.pickup_time_end ? '–' + t.pickup_time_end : '') : (t.zone === 'NoTransfer' ? 'No transfer' : 'Time to be confirmed');
        return '<dt>' + esc(fmtDate(t.service_date)) + '</dt><dd><b>' + esc(routeName(t.route_id)) + '</b><br>' + esc(pax) + '<br><small>Pickup: ' + esc(pick) + '</small></dd>';
      }).join('');
      $('modal-body').innerHTML = '<h2 class="mono">' + esc(b.code) + '</h2>' + chip(b.status) + '<dl class="kv">' + trips
        + '<dt>Lead guest</dt><dd>' + esc(b.lead_pax || '–') + (b.lead_nationality ? ' · ' + esc(b.lead_nationality) : '') + '</dd>'
        + '<dt>Contact</dt><dd>' + esc([b.lead_phone, b.lead_email].filter(Boolean).join(' · ') || '–') + '</dd>'
        + '<dt>Hotel</dt><dd>' + esc([b.hotel_name, b.room_number && 'room ' + b.room_number, b.pickup_area].filter(Boolean).join(' · ') || '–') + '</dd>'
        + '<dt>Guide</dt><dd>' + esc(guides || '–') + '</dd>'
        + '<dt>Your reference</dt><dd>' + esc(b.voucher_ref || '–') + '</dd>'
        + '<dt>Notes</dt><dd>' + esc(b.notes || '–') + '</dd>'
        + '<dt>Total</dt><dd class="num"><b>' + baht(b.total) + '</b></dd>'
        + '<dt>Booked</dt><dd>' + esc(b.created_at ? new Date(b.created_at).toLocaleString('en-GB') : '–') + '</dd></dl>'
        + '<p class="sum-note">To change or cancel this booking, please contact LOVE Andaman reservations.</p>';
      $('modal').hidden = false;
    }).catch(function (err) { toast(err.message, true); });
  }
  $('modal-x').addEventListener('click', function () { $('modal').hidden = true; });
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) $('modal').hidden = true; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('modal').hidden = true; });

  if (sessionStorage.getItem(TOKEN_KEY)) start(); else showLogin('');
})();
