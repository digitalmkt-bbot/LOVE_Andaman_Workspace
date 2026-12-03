/* §agentPortal · the agent booking page. A display client: prices, seats, rules and the agent's identity all come from
 * operation-backend's /v1/portal/* (same origin: static-server.js forwards /v1/*). No staff code, no business rule here.
 * §agentLang · English / Thai. Page text comes from L below; server errors use `message` (Thai) or `message_en`. */
(function () {
  'use strict';
  var TOKEN_KEY = 'la_agent_token';
  var LANG_KEY = 'la_agent_lang';
  var API = (window.LA_AGENT_API || '').replace(/\/+$/, '');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  var baht = function (n) { return typeof n === 'number' ? '฿' + Math.round(n).toLocaleString('en-US') : '–'; };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var ymd = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  // Today in Thailand, whatever the agent's own time zone.
  var bkkToday = function () { var d = new Date(Date.now() + (7 * 60 + new Date().getTimezoneOffset()) * 60000); return ymd(d); };

  // ── language ──
  var L = {
    en: {
      brand_sub: 'Agent booking', username: 'Username', password: 'Password', login: 'Log in',
      login_hint: 'Need a login? Contact your LOVE Andaman sales representative.',
      tab_book: 'New booking', tab_list: 'My bookings', logout: 'Log out',
      s_trip: 'Trip', s_guests: 'Guests', s_pickup: 'Pickup', s_lead: 'Lead guest',
      pick_hotel: 'Hotel pickup', pick_self: 'No transfer · guests come to the pier',
      f_area: 'Pickup area', f_hotel: 'Hotel name', f_room: 'Room number', ph_hotel: 'e.g. Kata Beach Resort',
      f_lead: 'Full name *', f_nat: 'Nationality *', ph_nat: 'e.g. Sweden', f_phone: 'Phone', f_email: 'Email',
      f_guide: 'Guide language *', g_en: 'English', g_ru: 'Russian', g_zh: 'Chinese', ph_other: 'Other language',
      f_voucher: 'Your reference / voucher no.', f_notes: 'Notes for our team', ph_notes: 'Allergies, special requests…',
      l_from: 'Travel from', l_to: 'to', l_latest: 'Latest',
      err_session: 'Your session ended. Please log in again.', err_login: 'Wrong username or password.',
      err_not_agent: 'This login is not an agent booking login. Staff use the staff app.', err_failed: 'Request failed ({0})',
      no_routes: 'No trips are open to your account yet. Please contact your sales representative.',
      pier_panwa: 'Phi Phi · from Visit Panwa pier', pier_tublamu: 'Similan / Surin · from Tub Lamu pier', pier_ranong: 'Myanmar · from Ranong',
      loading: 'loading…', dows: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun',
      d_closed: 'Closed', d_full: 'Full', d_open: 'Open', d_more: '{0}+ seats', d_left: '{0} left',
      cal_note: 'Same-day and past dates are closed online · seats shown are what you can book now',
      p_ad_fr: 'Adults', p_ad_fr_sub: 'Foreign · 12+ yrs', p_chd_fr: 'Children', p_chd_fr_sub: 'Foreign · 4–11 yrs',
      p_inf_fr: 'Infants', p_inf_fr_sub: 'Under 4 yrs', p_ad_th: 'Thai adults', p_ad_th_sub: 'Thai nationals · 12+ yrs',
      p_chd_th: 'Thai children', p_chd_th_sub: 'Thai nationals · 4–11 yrs',
      no_pickup: 'No pickup on this trip', sel_area: 'Select area…',
      m_trip: 'Choose a trip', m_date: 'Choose a date', m_guest: 'Add at least one guest', m_hotel: 'Pickup area and hotel (or choose No transfer)',
      m_lead: 'Lead guest name', m_nat: 'Lead guest nationality', m_guide: 'A guide language',
      sent: 'Booking sent', sent_note: 'LOVE Andaman will confirm it shortly. You can follow it under <b>My bookings</b>.',
      total: 'Total', again: 'Make another booking', your_booking: 'Your booking', trip: 'Trip', date: 'Date', guests: 'Guests', pickup: 'Pickup',
      no_transfer: 'No transfer', hotel_pickup: 'Hotel pickup', add_ons: 'Add-ons', discount: 'Discount', total_rate: 'Total (your rate)',
      no_price: 'This trip has no price on your contract for this pickup. Please contact your sales representative.',
      sum_note: 'Bookings are confirmed by LOVE Andaman. Price shown is your contract rate in Thai baht.',
      sending: 'Sending…', send: 'Send booking', toast_sent: 'Booking {0} sent for confirmation', complete: 'Please complete: ',
      st_pending: 'Awaiting confirmation', st_confirmed: 'Confirmed', st_cancelled: 'Cancelled', st_weather: 'Cancelled · weather', st_rejected: 'Declined', st_quote: 'Quote',
      no_bookings: 'No bookings yet.', loading_list: 'Loading…',
      th_booking: 'Booking', th_date: 'Travel date', th_trip: 'Trip', th_lead: 'Lead guest', th_guests: 'Guests', th_total: 'Total', th_status: 'Status',
      pick_tbc: 'Time to be confirmed', pickup_at: 'Pickup: {0}', room: 'room {0}',
      k_lead: 'Lead guest', k_contact: 'Contact', k_hotel: 'Hotel', k_guide: 'Guide', k_ref: 'Your reference', k_notes: 'Notes', k_total: 'Total', k_booked: 'Booked',
      change_note: 'To change or cancel this booking, please contact LOVE Andaman reservations.',
    },
    th: {
      brand_sub: 'ระบบจองสำหรับเอเจนต์', username: 'ชื่อผู้ใช้', password: 'รหัสผ่าน', login: 'เข้าสู่ระบบ',
      login_hint: 'ยังไม่มีบัญชี? ติดต่อเซลส์ LOVE Andaman ที่ดูแลคุณ',
      tab_book: 'จองใหม่', tab_list: 'รายการจองของฉัน', logout: 'ออกจากระบบ',
      s_trip: 'ทริป', s_guests: 'ผู้เดินทาง', s_pickup: 'การรับส่ง', s_lead: 'ผู้เดินทางหลัก',
      pick_hotel: 'รับจากโรงแรม', pick_self: 'ไม่ใช้รถรับส่ง · ลูกค้ามาที่ท่าเรือเอง',
      f_area: 'พื้นที่รับ', f_hotel: 'ชื่อโรงแรม', f_room: 'หมายเลขห้อง', ph_hotel: 'เช่น Kata Beach Resort',
      f_lead: 'ชื่อ-นามสกุล *', f_nat: 'สัญชาติ *', ph_nat: 'เช่น Sweden', f_phone: 'โทรศัพท์', f_email: 'อีเมล',
      f_guide: 'ภาษาไกด์ *', g_en: 'อังกฤษ', g_ru: 'รัสเซีย', g_zh: 'จีน', ph_other: 'ภาษาอื่น',
      f_voucher: 'เลขอ้างอิง / เลข Voucher ของคุณ', f_notes: 'หมายเหตุถึงทีมงาน', ph_notes: 'แพ้อาหาร, คำขอพิเศษ…',
      l_from: 'วันเดินทางตั้งแต่', l_to: 'ถึง', l_latest: 'ล่าสุด',
      err_session: 'หมดเวลาการใช้งาน กรุณาเข้าสู่ระบบอีกครั้ง', err_login: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
      err_not_agent: 'บัญชีนี้ไม่ใช่บัญชีจองของเอเจนต์ พนักงานให้ใช้ระบบของพนักงาน', err_failed: 'ทำรายการไม่สำเร็จ ({0})',
      no_routes: 'ยังไม่มีทริปที่เปิดให้บัญชีของคุณ กรุณาติดต่อเซลส์ที่ดูแลคุณ',
      pier_panwa: 'พีพี · ออกจากท่าเรือวิชิตพันวา', pier_tublamu: 'สิมิลัน / สุรินทร์ · ออกจากท่าเรือทับละมุ', pier_ranong: 'เมียนมา · ออกจากระนอง',
      loading: 'กำลังโหลด…', dows: 'จ.,อ.,พ.,พฤ.,ศ.,ส.,อา.',
      d_closed: 'ปิด', d_full: 'เต็ม', d_open: 'ว่าง', d_more: '{0}+ ที่', d_left: 'เหลือ {0}',
      cal_note: 'วันนี้และวันที่ผ่านมาแล้วจองออนไลน์ไม่ได้ · จำนวนที่นั่งคือที่จองได้ตอนนี้',
      p_ad_fr: 'ผู้ใหญ่', p_ad_fr_sub: 'ต่างชาติ · 12 ปีขึ้นไป', p_chd_fr: 'เด็ก', p_chd_fr_sub: 'ต่างชาติ · 4–11 ปี',
      p_inf_fr: 'ทารก', p_inf_fr_sub: 'ต่ำกว่า 4 ปี', p_ad_th: 'ผู้ใหญ่ไทย', p_ad_th_sub: 'สัญชาติไทย · 12 ปีขึ้นไป',
      p_chd_th: 'เด็กไทย', p_chd_th_sub: 'สัญชาติไทย · 4–11 ปี',
      no_pickup: 'ทริปนี้ไม่มีรถรับ', sel_area: 'เลือกพื้นที่…',
      m_trip: 'เลือกทริป', m_date: 'เลือกวันที่', m_guest: 'เพิ่มผู้เดินทางอย่างน้อย 1 คน', m_hotel: 'พื้นที่รับและโรงแรม (หรือเลือก ไม่ใช้รถรับส่ง)',
      m_lead: 'ชื่อผู้เดินทางหลัก', m_nat: 'สัญชาติผู้เดินทางหลัก', m_guide: 'ภาษาไกด์',
      sent: 'ส่งการจองแล้ว', sent_note: 'LOVE Andaman จะยืนยันการจองให้เร็วๆ นี้ ติดตามได้ที่ <b>รายการจองของฉัน</b>',
      total: 'ยอดรวม', again: 'จองรายการใหม่', your_booking: 'การจองของคุณ', trip: 'ทริป', date: 'วันที่', guests: 'ผู้เดินทาง', pickup: 'การรับส่ง',
      no_transfer: 'ไม่ใช้รถรับส่ง', hotel_pickup: 'รับจากโรงแรม', add_ons: 'บริการเสริม', discount: 'ส่วนลด', total_rate: 'ยอดรวม (ราคาสัญญาของคุณ)',
      no_price: 'ทริปนี้ยังไม่มีราคาในสัญญาของคุณสำหรับการรับส่งแบบนี้ กรุณาติดต่อเซลส์ที่ดูแลคุณ',
      sum_note: 'การจองจะได้รับการยืนยันโดย LOVE Andaman ราคาที่แสดงคือราคาตามสัญญาของคุณ เป็นเงินบาท',
      sending: 'กำลังส่ง…', send: 'ส่งการจอง', toast_sent: 'ส่งการจอง {0} เพื่อรอยืนยันแล้ว', complete: 'กรุณากรอก: ',
      st_pending: 'รอยืนยัน', st_confirmed: 'ยืนยันแล้ว', st_cancelled: 'ยกเลิก', st_weather: 'ยกเลิก · สภาพอากาศ', st_rejected: 'ไม่รับการจอง', st_quote: 'ใบเสนอราคา',
      no_bookings: 'ยังไม่มีการจอง', loading_list: 'กำลังโหลด…',
      th_booking: 'การจอง', th_date: 'วันเดินทาง', th_trip: 'ทริป', th_lead: 'ผู้เดินทางหลัก', th_guests: 'จำนวนคน', th_total: 'ยอดรวม', th_status: 'สถานะ',
      pick_tbc: 'รอแจ้งเวลารับ', pickup_at: 'เวลารับ: {0}', room: 'ห้อง {0}',
      k_lead: 'ผู้เดินทางหลัก', k_contact: 'ติดต่อ', k_hotel: 'โรงแรม', k_guide: 'ไกด์', k_ref: 'เลขอ้างอิงของคุณ', k_notes: 'หมายเหตุ', k_total: 'ยอดรวม', k_booked: 'จองเมื่อ',
      change_note: 'หากต้องการแก้ไขหรือยกเลิกการจอง กรุณาติดต่อฝ่ายจองของ LOVE Andaman',
    },
  };
  var lang = (function () { var s = localStorage.getItem(LANG_KEY); if (s === 'en' || s === 'th') return s; return /^th\b/i.test(navigator.language || '') ? 'th' : 'en'; })();
  function t(key) { var s = (L[lang] && L[lang][key]) || L.en[key] || key; for (var i = 1; i < arguments.length; i++) s = s.replace('{' + (i - 1) + '}', arguments[i]); return s; }
  // Dates stay in the Gregorian calendar in both languages, as on vouchers and in the staff app.
  function locale() { return lang === 'th' ? 'th-TH-u-ca-gregory' : 'en-GB'; }
  var fmtDate = function (s) { if (!s) return '–'; var p = s.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); return d.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };

  var NATIONS = ['Thailand', 'China', 'Russia', 'India', 'Malaysia', 'Singapore', 'South Korea', 'Japan', 'Australia', 'United Kingdom', 'Germany', 'France',
    'Sweden', 'Norway', 'Denmark', 'Finland', 'Netherlands', 'Switzerland', 'Italy', 'Spain', 'Israel', 'United States', 'Canada', 'Kazakhstan', 'Vietnam',
    'Indonesia', 'Philippines', 'Taiwan', 'Hong Kong', 'Saudi Arabia', 'United Arab Emirates', 'Poland', 'Czech Republic', 'Austria', 'Belgium', 'Ireland', 'New Zealand'];
  var PAX = [{ key: 'ad_fr', def: 2 }, { key: 'chd_fr', def: 0 }, { key: 'inf_fr', def: 0 }, { key: 'ad_th', def: 0 }, { key: 'chd_th', def: 0 }];
  var paxLabel = function (k) { return t('p_' + k); };
  var STATUS = {
    pending_approval: ['st_pending', 'wait'], pending_foc: ['st_pending', 'wait'], confirmed: ['st_confirmed', 'ok'],
    cancelled: ['st_cancelled', 'off'], cancelled_weather: ['st_weather', 'off'], rejected: ['st_rejected', 'no'], quote: ['st_quote', 'off'],
  };

  var S = { me: null, routes: [], route: null, month: null, days: {}, daysLoading: false, date: null, pax: {}, mode: 'hotel', areas: {}, quote: null, quoteErr: null, busy: false, done: null, tab: 'book', loginMsg: '' };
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
          if (!res.ok) {
            var msg = lang === 'th' ? (data.message || data.message_en) : (data.message_en || data.message);
            var err = new Error(msg || t('err_failed', res.status)); err.status = res.status; err.code = data.code; err.data = data; throw err;
          }
          return data;
        });
      });
  }
  var toastTimer;
  function toast(msg, bad) { var el = $('toast'); el.textContent = msg; el.className = 'toast' + (bad ? ' bad' : ''); el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 4500); }

  // ── static text + switcher ──
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-tp]').forEach(function (el) { el.placeholder = t(el.dataset.tp); });
    document.querySelectorAll('.lang button').forEach(function (b) { b.classList.toggle('on', b.dataset.lang === lang); });
  }
  function setLang(next) {
    if (next === lang) return;
    lang = next; localStorage.setItem(LANG_KEY, lang);
    applyLang();
    if (S.loginMsg) $('login-err').textContent = t(S.loginMsg);
    if (!$('app').hidden) {
      renderRoutes(); renderPax(); renderSummary(); fillAreas();
      if (S.route) renderCal(S.daysLoading);
      if (S.tab === 'list') loadList();
      if (!$('modal').hidden && S.openId) openBooking(S.openId);
    }
  }
  document.querySelectorAll('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang); }); });

  // ── login ──
  /** `key` is a dictionary key (redrawn on a language switch); `raw` a server message as it came. */
  function showLogin(key, raw) { $('app').hidden = true; $('login').hidden = false; S.loginMsg = key || ''; $('login-err').textContent = key ? t(key) : (raw || ''); }
  function logout(expired) {
    if (sessionStorage.getItem(TOKEN_KEY) && !expired) api('/v1/logout', { method: 'POST' }).catch(function () {});
    sessionStorage.removeItem(TOKEN_KEY);
    showLogin(expired ? 'err_session' : '');
  }
  $('login-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector('button[type=submit]');
    btn.disabled = true; $('login-err').textContent = ''; S.loginMsg = '';
    api('/v1/login', { method: 'POST', body: { username: f.username.value.trim(), password: f.password.value } })
      .then(function (r) { sessionStorage.setItem(TOKEN_KEY, r.access_token); f.password.value = ''; return start(); })
      .catch(function (err) { if (err.status === 401) showLogin('err_login'); else showLogin('', err.message); })
      .then(function () { btn.disabled = false; });
  });
  $('logout').addEventListener('click', function () { logout(false); });

  function start() {
    return api('/v1/portal/me').then(function (me) {
      S.me = me;
      $('agent-name').textContent = me.agent.name + (me.agent.code ? ' · ' + me.agent.code : '');
      $('user-name').textContent = me.user.name || me.user.username;
      $('login').hidden = true; $('app').hidden = false; S.loginMsg = '';
      showTab('book');
      return api('/v1/portal/routes');
    }).then(function (r) { S.routes = r.routes || []; renderRoutes(); renderPax(); renderSummary(); })
      .catch(function (err) {
        if (err.status === 403) { sessionStorage.removeItem(TOKEN_KEY); showLogin('err_not_agent'); }
        else if (err.status !== 401) showLogin('', err.message);
      });
  }

  // ── tabs ──
  function showTab(name) {
    S.tab = name;
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === name); });
    $('tab-book').hidden = name !== 'book'; $('tab-list').hidden = name !== 'list';
    if (name === 'list') loadList();
  }
  document.querySelectorAll('.tab').forEach(function (b) { b.addEventListener('click', function () { showTab(b.dataset.tab); }); });

  // ── 1 · trip ──
  function routeName(id) { var r = S.routes.find(function (x) { return x.id === id; }); return r ? r.name : id; }
  function pierLabel(p) { return p === 'panwa' || p === 'tublamu' || p === 'ranong' ? t('pier_' + p) : ''; }
  function renderRoutes() {
    var box = $('routes');
    if (!S.routes.length) { box.innerHTML = '<p class="empty">' + esc(t('no_routes')) + '</p>'; return; }
    box.innerHTML = S.routes.map(function (r) {
      return '<button type="button" class="route' + (S.route && S.route.id === r.id ? ' on' : '') + '" data-id="' + esc(r.id) + '"><b>' + esc(r.name) + '</b><small>'
        + esc(pierLabel(r.pier)) + (r.times && r.times.length ? ' · ' + esc(r.times.join(', ')) : '') + '</small></button>';
    }).join('');
    box.querySelectorAll('.route').forEach(function (b) { b.addEventListener('click', function () { pickRoute(b.dataset.id); }); });
  }
  function pickRoute(id) {
    S.route = S.routes.find(function (r) { return r.id === id; }) || null;
    S.date = null; S.days = {}; S.done = null;
    if (!S.month) { var td = bkkToday().split('-'); S.month = new Date(+td[0], +td[1] - 1, 1); }
    renderRoutes(); loadMonth(); loadAreas(); renderSummary(); requote();
  }
  function loadMonth() {
    var m = S.month, from = ymd(m), to = ymd(new Date(m.getFullYear(), m.getMonth() + 1, 0)), key = S.route.id + '|' + from;
    S.daysLoading = true; renderCal(true);
    api('/v1/portal/availability?' + new URLSearchParams({ route_id: S.route.id, from: from, to: to }))
      .then(function (r) { if (key !== S.route.id + '|' + ymd(S.month)) return; S.days = {}; (r.days || []).forEach(function (d) { S.days[d.service_date] = d; }); S.daysLoading = false; renderCal(false); })
      .catch(function (err) { S.daysLoading = false; toast(err.message, true); });
  }
  function renderCal(loading) {
    var cal = $('cal'); cal.hidden = !S.route; if (!S.route) return;
    var m = S.month, first = new Date(m.getFullYear(), m.getMonth(), 1), last = new Date(m.getFullYear(), m.getMonth() + 1, 0), today = bkkToday();
    var thisMonth = today.slice(0, 7) === ymd(m).slice(0, 7);
    var html = '<div class="cal-head"><button type="button" class="btn ghost sm" id="cal-prev"' + (thisMonth ? ' disabled' : '') + '>‹</button><b>'
      + esc(m.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })) + (loading ? ' · ' + esc(t('loading')) : '') + '</b><button type="button" class="btn ghost sm" id="cal-next">›</button></div><div class="cal-grid">';
    t('dows').split(',').forEach(function (d) { html += '<div class="cal-dow">' + esc(d) + '</div>'; });
    for (var i = 0; i < (first.getDay() + 6) % 7; i++) html += '<div class="day blank"></div>';
    for (var day = 1; day <= last.getDate(); day++) {
      var ds = ymd(new Date(m.getFullYear(), m.getMonth(), day)), a = S.days[ds], cls = 'day', s = '';
      if (ds <= today) { cls += ' past'; }
      else if (!a) { cls += loading ? '' : ' closed'; s = loading ? '' : t('d_closed'); }
      else if (!a.bookable) { cls += a.seats === 0 && a.more === false ? ' full' : ' closed'; s = a.seats === 0 ? t('d_full') : t('d_closed'); }
      else if (a.seats === null || a.more) { cls += ' open'; s = a.seats === null ? t('d_open') : t('d_more', a.seats); }
      else { cls += a.seats <= 5 ? ' low' : ' open'; s = t('d_left', a.seats); }
      if (S.date === ds) cls += ' on';
      html += '<button type="button" class="' + cls + '" data-d="' + ds + '"><span class="d">' + day + '</span><span class="s">' + esc(s) + '</span></button>';
    }
    html += '</div><div class="legend"><span>' + esc(t('cal_note')) + '</span></div>';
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
      return '<div class="pax-row"><div><b>' + esc(paxLabel(p.key)) + '</b><small>' + esc(t('p_' + p.key + '_sub')) + '</small></div><div class="stepper">'
        + '<button type="button" data-k="' + p.key + '" data-d="-1"' + (S.pax[p.key] ? '' : ' disabled') + '>−</button><span>' + S.pax[p.key] + '</span>'
        + '<button type="button" data-k="' + p.key + '" data-d="1">+</button></div></div>';
    }).join('');
    $('pax').querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () { S.pax[b.dataset.k] = Math.max(0, Math.min(99, S.pax[b.dataset.k] + Number(b.dataset.d))); S.done = null; renderPax(); renderSummary(); requote(); });
    });
  }
  function paxText(pax) {
    return Object.keys(pax).filter(function (k) { return pax[k]; }).map(function (k) { var lbl = PAX.some(function (p) { return p.key === k; }) ? paxLabel(k) : k; return pax[k] + ' ' + (lang === 'en' ? lbl.toLowerCase() : lbl); }).join(', ');
  }

  // ── 3 · pickup ──
  function hotelZone() { var z = S.route && S.route.rate_zones ? S.route.rate_zones.filter(function (x) { return x !== 'NoTransfer'; }) : []; return (S.route && S.route.zone && z.indexOf(S.route.zone) >= 0) ? S.route.zone : z[0] || null; }
  function zone() { return S.mode === 'self' ? 'NoTransfer' : hotelZone(); }
  /** Draws the pickup-area list for the chosen trip from what is already loaded (also on a language switch). */
  function fillAreas() {
    var sel = $('f-area'), keep = sel.value;
    if (!S.route) { sel.innerHTML = '<option value="">' + esc(t('sel_area')) + '</option>'; return; }
    var z = hotelZone();
    if (!z) { sel.innerHTML = '<option value="">' + esc(t('no_pickup')) + '</option>'; return; }
    sel.innerHTML = '<option value="">' + esc(t('sel_area')) + '</option>' + (S.areas[z] || []).filter(function (a) { return !a.no_transfer; }).map(function (a) { return '<option value="' + esc(a.id) + '">' + esc(a.name) + (a.region ? ' · ' + esc(a.region) : '') + '</option>'; }).join('');
    if (keep) sel.value = keep;
  }
  function loadAreas() {
    var z = hotelZone();
    fillAreas();
    if (!z || S.areas[z]) return;
    api('/v1/portal/pickup-areas?zone=' + encodeURIComponent(z)).then(function (r) { S.areas[z] = r.areas || []; fillAreas(); }).catch(function (err) { toast(err.message, true); });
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
    if (!S.route) out.push(t('m_trip')); else if (!S.date) out.push(t('m_date'));
    if (!paxTotal()) out.push(t('m_guest'));
    if (S.mode === 'hotel' && (!$('f-area').value || !$('f-hotel').value.trim())) out.push(t('m_hotel'));
    if (!$('f-lead').value.trim()) out.push(t('m_lead'));
    if (!$('f-nat').value.trim()) out.push(t('m_nat'));
    if (!($('g-en').checked || $('g-ru').checked || $('g-zh').checked || $('g-other').value.trim())) out.push(t('m_guide'));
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
      box.innerHTML = '<div class="done"><div class="tick">✓</div><b>' + esc(t('sent')) + '</b><div class="code">' + esc(b.code) + '</div>'
        + '<p class="sum-note">' + t('sent_note') + '</p>'
        + '<div class="sum-row"><span>' + esc(t('total')) + '</span><b class="num">' + baht(b.total) + '</b></div>'
        + '<button class="btn primary" id="again">' + esc(t('again')) + '</button></div>';
      $('again').onclick = function () { S.done = null; S.date = null; ['f-lead', 'f-phone', 'f-email', 'f-voucher', 'f-notes', 'f-room'].forEach(function (id) { $(id).value = ''; }); if (S.route) renderCal(false); renderSummary(); };
      return;
    }
    var q = S.quote, todo = missing(), guests = paxText(S.pax);
    var html = '<div class="sum"><h3>' + esc(t('your_booking')) + '</h3>'
      + '<div class="sum-row"><span>' + esc(t('trip')) + '</span><b>' + (S.route ? esc(S.route.name) : '–') + '</b></div>'
      + '<div class="sum-row"><span>' + esc(t('date')) + '</span><b>' + (S.date ? esc(fmtDate(S.date)) : '–') + '</b></div>'
      + '<div class="sum-row"><span>' + esc(t('guests')) + '</span><b>' + (guests ? esc(guests) : '–') + '</b></div>'
      + '<div class="sum-row"><span>' + esc(t('pickup')) + '</span><b>' + esc(S.mode === 'self' ? t('no_transfer') : t('hotel_pickup')) + '</b></div>';
    if (q && q.add_on) html += '<div class="sum-row"><span>' + esc(t('add_ons')) + '</span><b class="num">' + baht(q.add_on) + '</b></div>';
    if (q && q.discount) html += '<div class="sum-row"><span>' + esc(t('discount')) + '</span><b class="num">' + baht(q.discount) + '</b></div>';
    html += '<div class="sum-total"><span>' + esc(t('total_rate')) + '</span><b>' + (q ? baht(q.total) : (S.route && S.date && paxTotal() && !S.quoteErr ? '…' : '–')) + '</b></div>';
    if (q && q.warnings) q.warnings.forEach(function (w) { html += '<div class="warn">' + esc(w.code === 'no_rate' || w.code === 'not_offered' ? t('no_price') : (lang === 'th' ? w.message || w.message_en : w.message_en || w.message)) + '</div>'; });
    if (S.quoteErr) html += '<div class="bad">' + esc(S.quoteErr) + '</div>';
    var noPrice = q && q.warnings && q.warnings.some(function (w) { return w.code === 'no_rate' || w.code === 'not_offered'; });
    html += '<p class="sum-note">' + esc(t('sum_note')) + '</p>';
    if (todo.length) html += '<ul class="todo">' + todo.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><br>';
    html += '<button class="btn primary" id="submit"' + (todo.length || !q || noPrice || S.busy ? ' disabled' : '') + '>' + esc(S.busy ? t('sending') : t('send')) + '</button></div>';
    box.innerHTML = html;
    $('submit').onclick = submit;
  }

  function submit() {
    if (S.busy || missing().length) return;
    S.busy = true; renderSummary();
    api('/v1/portal/bookings', { method: 'POST', body: draft() })
      .then(function (b) { S.done = b; toast(t('toast_sent', b.code)); loadMonth(); })
      .catch(function (err) {
        var list = err.data && err.data.incomplete;
        toast(list && list.length ? t('complete') + list.map(function (i) { return i.message; }).join('; ') : err.message, true);
      })
      .then(function () { S.busy = false; renderSummary(); });
  }

  // ── my bookings ──
  function chip(status) { var s = STATUS[status]; return '<span class="chip ' + (s ? s[1] : 'off') + '">' + esc(s ? t(s[0]) : status) + '</span>'; }
  function paxOf(b) { return (b.trips || []).reduce(function (n, tr) { return Math.max(n, tr.pax_total || 0); }, 0); }
  var listSeq = 0;
  function loadList() {
    var from = $('l-from').value, to = $('l-to').value, qs = new URLSearchParams({ limit: '100' }), seq = ++listSeq;
    if (from && to) { qs.set('from', from); qs.set('to', to); }
    $('list').innerHTML = '<p class="empty">' + esc(t('loading_list')) + '</p>';
    api('/v1/portal/bookings?' + qs).then(function (r) {
      if (seq !== listSeq) return;
      var rows = r.bookings || [];
      if (!rows.length) { $('list').innerHTML = '<p class="empty">' + esc(t('no_bookings')) + '</p>'; return; }
      $('list').innerHTML = '<table><thead><tr><th>' + esc(t('th_booking')) + '</th><th>' + esc(t('th_date')) + '</th><th>' + esc(t('th_trip')) + '</th><th>' + esc(t('th_lead'))
        + '</th><th class="r">' + esc(t('th_guests')) + '</th><th class="r">' + esc(t('th_total')) + '</th><th>' + esc(t('th_status')) + '</th></tr></thead><tbody>'
        + rows.map(function (b, i) {
          var tr = (b.trips || [])[0] || {};
          return '<tr data-i="' + i + '"><td class="mono">' + esc(b.code) + (b.voucher_ref ? '<br><small>' + esc(b.voucher_ref) + '</small>' : '') + '</td><td>' + esc(fmtDate(tr.service_date)) + '</td><td>'
            + esc(routeName(tr.route_id)) + '</td><td>' + esc(b.lead_pax || '') + '</td><td class="r num">' + paxOf(b) + '</td><td class="r num">' + baht(b.total) + '</td><td>' + chip(b.status) + '</td></tr>';
        }).join('') + '</tbody></table>';
      $('list').querySelectorAll('tbody tr').forEach(function (row) { row.addEventListener('click', function () { openBooking(rows[+row.dataset.i].id); }); });
    }).catch(function (err) { if (seq === listSeq) $('list').innerHTML = '<p class="bad">' + esc(err.message) + '</p>'; });
  }
  ['l-from', 'l-to'].forEach(function (id) { $(id).addEventListener('change', function () { if ($('l-from').value && $('l-to').value) loadList(); }); });
  $('l-clear').addEventListener('click', function () { $('l-from').value = ''; $('l-to').value = ''; loadList(); });

  function openBooking(id) {
    S.openId = id;
    api('/v1/portal/bookings/' + encodeURIComponent(id)).then(function (b) {
      var guides = [b.guide_english && t('g_en'), b.guide_russian && t('g_ru'), b.guide_chinese && t('g_zh'), b.guide_other_lang].filter(Boolean).join(', ');
      var trips = (b.trips || []).map(function (tr) {
        var pick = tr.pickup_time ? tr.pickup_time + (tr.pickup_time_end ? '–' + tr.pickup_time_end : '') : (tr.zone === 'NoTransfer' ? t('no_transfer') : t('pick_tbc'));
        return '<dt>' + esc(fmtDate(tr.service_date)) + '</dt><dd><b>' + esc(routeName(tr.route_id)) + '</b><br>' + esc(paxText(tr.pax || {})) + '<br><small>' + esc(t('pickup_at', pick)) + '</small></dd>';
      }).join('');
      $('modal-body').innerHTML = '<h2 class="mono">' + esc(b.code) + '</h2>' + chip(b.status) + '<dl class="kv">' + trips
        + '<dt>' + esc(t('k_lead')) + '</dt><dd>' + esc(b.lead_pax || '–') + (b.lead_nationality ? ' · ' + esc(b.lead_nationality) : '') + '</dd>'
        + '<dt>' + esc(t('k_contact')) + '</dt><dd>' + esc([b.lead_phone, b.lead_email].filter(Boolean).join(' · ') || '–') + '</dd>'
        + '<dt>' + esc(t('k_hotel')) + '</dt><dd>' + esc([b.hotel_name, b.room_number && t('room', b.room_number), b.pickup_area].filter(Boolean).join(' · ') || '–') + '</dd>'
        + '<dt>' + esc(t('k_guide')) + '</dt><dd>' + esc(guides || '–') + '</dd>'
        + '<dt>' + esc(t('k_ref')) + '</dt><dd>' + esc(b.voucher_ref || '–') + '</dd>'
        + '<dt>' + esc(t('k_notes')) + '</dt><dd>' + esc(b.notes || '–') + '</dd>'
        + '<dt>' + esc(t('k_total')) + '</dt><dd class="num"><b>' + baht(b.total) + '</b></dd>'
        + '<dt>' + esc(t('k_booked')) + '</dt><dd>' + esc(b.created_at ? new Date(b.created_at).toLocaleString(locale()) : '–') + '</dd></dl>'
        + '<p class="sum-note">' + esc(t('change_note')) + '</p>';
      $('modal').hidden = false;
    }).catch(function (err) { toast(err.message, true); });
  }
  function closeModal() { $('modal').hidden = true; S.openId = null; }
  $('modal-x').addEventListener('click', closeModal);
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  applyLang();
  if (sessionStorage.getItem(TOKEN_KEY)) start(); else showLogin('');
})();
