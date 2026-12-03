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
      brand_sub: 'Agent booking', username: 'Email', password: 'Password', login: 'Log in',
      login_hint: 'Need a login? Contact your LOVE Andaman sales representative.',
      tab_book: 'New booking', tab_list: 'My bookings', logout: 'Log out',
      s_trip: 'Trip', s_guests: 'Guests', s_pickup: 'Pickup', s_lead: 'Lead guest',
      pick_hotel: 'Hotel pickup', pick_self: 'No transfer · guests come to the pier',
      f_area: 'Pickup area', f_hotel: 'Hotel name', f_room: 'Room number', ph_hotel: 'e.g. Kata Beach Resort',
      f_lead: 'Full name *', f_nat: 'Nationality *', ph_nat: 'e.g. Sweden', f_phone: 'Phone', f_email: 'Email',
      f_guide: 'Guide language *', g_en: 'English', g_ru: 'Russian', g_zh: 'Chinese', ph_other: 'Other language',
      f_voucher: 'Your reference / voucher no.', f_notes: 'Notes for our team', ph_notes: 'Allergies, special requests…',
      l_from: 'Travel from', l_to: 'to', l_latest: 'Latest',
      err_session: 'Your session ended. Please log in again.', err_login: 'Wrong email or password.',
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
      brand_sub: 'ระบบจองสำหรับเอเจนต์', username: 'อีเมล', password: 'รหัสผ่าน', login: 'เข้าสู่ระบบ',
      login_hint: 'ยังไม่มีบัญชี? ติดต่อเซลส์ LOVE Andaman ที่ดูแลคุณ',
      tab_book: 'จองใหม่', tab_list: 'รายการจองของฉัน', logout: 'ออกจากระบบ',
      s_trip: 'ทริป', s_guests: 'ผู้เดินทาง', s_pickup: 'การรับส่ง', s_lead: 'ผู้เดินทางหลัก',
      pick_hotel: 'รับจากโรงแรม', pick_self: 'ไม่ใช้รถรับส่ง · ลูกค้ามาที่ท่าเรือเอง',
      f_area: 'พื้นที่รับ', f_hotel: 'ชื่อโรงแรม', f_room: 'หมายเลขห้อง', ph_hotel: 'เช่น Kata Beach Resort',
      f_lead: 'ชื่อ-นามสกุล *', f_nat: 'สัญชาติ *', ph_nat: 'เช่น Sweden', f_phone: 'โทรศัพท์', f_email: 'อีเมล',
      f_guide: 'ภาษาไกด์ *', g_en: 'อังกฤษ', g_ru: 'รัสเซีย', g_zh: 'จีน', ph_other: 'ภาษาอื่น',
      f_voucher: 'เลขอ้างอิง / เลข Voucher ของคุณ', f_notes: 'หมายเหตุถึงทีมงาน', ph_notes: 'แพ้อาหาร, คำขอพิเศษ…',
      l_from: 'วันเดินทางตั้งแต่', l_to: 'ถึง', l_latest: 'ล่าสุด',
      err_session: 'หมดเวลาการใช้งาน กรุณาเข้าสู่ระบบอีกครั้ง', err_login: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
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
  // §agentAvail · the seats-tomorrow bubble
  Object.assign(L.en, {
    av_title: 'Seats tomorrow', av_live: 'Live', av_last: 'Last known', av_at: 'updated {0}', av_loading: 'Checking seats…',
    av_seats: '{0} seats', av_seat1: '1 seat', av_more: '{0}+ seats', av_open: 'Available',
    av_none: 'Every trip tomorrow is full.', av_fail: 'Could not get the seat numbers. Tap the bubble to try again.',
    av_adult: 'Adult', av_child: 'Child', av_note: 'Price per guest at your rate, with hotel pickup. Tap a trip to book it.', av_close: 'Close',
    per_guest: '{0} / guest', p_free: 'Free',
  });
  Object.assign(L.th, {
    av_title: 'ที่นั่งว่างพรุ่งนี้', av_live: 'ข้อมูลสด', av_last: 'ข้อมูลล่าสุดที่มี', av_at: 'อัปเดต {0}', av_loading: 'กำลังเช็กที่นั่ง…',
    av_seats: '{0} ที่นั่ง', av_seat1: '1 ที่นั่ง', av_more: '{0}+ ที่นั่ง', av_open: 'ว่าง',
    av_none: 'ทริปพรุ่งนี้เต็มทุกทริปแล้ว', av_fail: 'ดึงจำนวนที่นั่งไม่ได้ แตะปุ่มเพื่อลองใหม่',
    av_adult: 'ผู้ใหญ่', av_child: 'เด็ก', av_note: 'ราคาต่อท่านตามเรทของคุณ รวมรถรับจากโรงแรม แตะทริปเพื่อจอง', av_close: 'ปิด',
    per_guest: '{0} / ท่าน', p_free: 'ฟรี',
  });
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

  var S = { unit: {}, unitKey: '', me: null, routes: [], route: null, month: null, days: {}, daysLoading: false, date: null, pax: {}, mode: 'hotel', areas: {}, quote: null, quoteErr: null, busy: false, done: null, tab: 'book', loginMsg: '' };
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
      avDraw();
    }
  }
  document.querySelectorAll('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang); }); });

  // ── login ──
  /** `key` is a dictionary key (redrawn on a language switch); `raw` a server message as it came. */
  function showLogin(key, raw) { $('av').hidden = true; $('app').hidden = true; $('login').hidden = false; S.loginMsg = key || ''; $('login-err').textContent = key ? t(key) : (raw || ''); }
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
    }).then(function (r) { S.routes = r.routes || []; renderRoutes(); renderPax(); renderSummary(); avStart(); })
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
      var u = S.unit[p.key], price = u === 0 ? t('p_free') : typeof u === 'number' ? t('per_guest', baht(u)) : '';
      return '<div class="pax-row"><div><b>' + esc(paxLabel(p.key)) + '</b><small>' + esc(t('p_' + p.key + '_sub')) + '</small>'
        + (price ? '<small class="pax-price num">' + esc(price) + '</small>' : '') + '</div><div class="stepper">'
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
  function routeHotelZone(r) { var z = r && r.rate_zones ? r.rate_zones.filter(function (x) { return x !== 'NoTransfer'; }) : []; return (r && r.zone && z.indexOf(r.zone) >= 0) ? r.zone : z[0] || null; }
  function hotelZone() { return routeHotelZone(S.route); }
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
  // §agentPaxPrice · the price of one guest of each type for the chosen trip, date and pickup (the agent's rate), shown in
  // Guests. One portal quote per type, cached per trip|date|zone|type (shared with the seats bubble). Errors are not cached.
  var PRICE = {}, unitSeq = 0;
  function unitPrice(routeId, date, z, key) {
    var k = [routeId, date, z || '', key].join('|');
    if (PRICE[k] !== undefined) return Promise.resolve(PRICE[k]);
    var trip = { route_id: routeId, service_date: date, pax: {} }; trip.pax[key] = 1; if (z) trip.zone = z;
    return api('/v1/portal/quote', { method: 'POST', body: { trips: [trip] } }).then(function (q) {
      var v = null;
      if (!(q.warnings || []).some(function (w) { return w.code === 'no_rate' || w.code === 'not_offered'; })) {
        var t0 = q.trips && q.trips[0]; v = t0 && typeof t0.subtotal === 'number' ? t0.subtotal : q.total;
        if (typeof v !== 'number' || v < 0) v = null;
      }
      PRICE[k] = v; return v;
    }, function () { return null; });
  }
  function loadUnitPrices() {
    var key = S.route && S.date ? [S.route.id, S.date, zone() || ''].join('|') : '';
    if (key === S.unitKey) return;
    S.unitKey = key; S.unit = {}; renderPax();
    if (!key) return;
    var seq = ++unitSeq, r = S.route.id, d = S.date, z = zone();
    Promise.all(PAX.map(function (p) { return unitPrice(r, d, z, p.key); })).then(function (vals) {
      if (seq !== unitSeq) return;
      PAX.forEach(function (p, i) { S.unit[p.key] = vals[i]; }); renderPax();
    });
  }
  function requote() {
    loadUnitPrices();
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

  // ── §agentAvail · seats-tomorrow bubble (bottom right) ──
  // Always tomorrow (Bangkok). The server decides which days are sellable (portal availability: the day is open, a boat is
  // assigned and not broken, seats left > 0); the routes are this agent's programme. Prices per guest come from the portal quote
  // at the agent's own rate, with hotel pickup. The last good answer is kept in localStorage and shown as "Last known"
  // when the server cannot be reached; with nothing kept, the badge is a grey "!" (not "full").
  var AV_KEY = 'la_agent_avail';
  var AV = { open: false, loading: false, data: null, live: false, failed: false, seq: 0, prices: {} };
  function bkkTomorrow() { var p = bkkToday().split('-'); return ymd(new Date(+p[0], +p[1] - 1, +p[2] + 1)); }
  function avStoreKey() { return AV_KEY + ':' + (S.me && S.me.agent ? S.me.agent.id : ''); }
  function avSaved(date) { try { var v = JSON.parse(localStorage.getItem(avStoreKey()) || 'null'); return v && v.date === date && Array.isArray(v.rows) ? v : null; } catch (e) { return null; } }
  function avSave(v) { try { localStorage.setItem(avStoreKey(), JSON.stringify(v)); } catch (e) { /* private mode: no fallback copy */ } }

  /** One guest of one type on one trip, at the agent's rate; null when the server has no price for it. */
  function avPrice(r, date, key) {
    return unitPrice(r.id, date, routeHotelZone(r), key).then(function (v) { return v > 0 ? v : null; });
  }
  function avPrices(rows, date) {
    return Promise.all(rows.map(function (row) {
      var k = date + '|' + row.id;
      if (AV.prices[k]) { row.price = AV.prices[k]; return null; }
      var r = S.routes.find(function (x) { return x.id === row.id; });
      return Promise.all([avPrice(r, date, 'ad_fr'), avPrice(r, date, 'chd_fr')]).then(function (p) {
        row.price = { ad: p[0], chd: p[1] };
        if (p[0] !== null || p[1] !== null) AV.prices[k] = row.price;
      });
    }));
  }
  function avLoad() {
    if (!S.me) return;
    var date = bkkTomorrow(), seq = ++AV.seq, routes = S.routes.slice();
    AV.loading = true; avDraw();
    Promise.all(routes.map(function (r) {
      return api('/v1/portal/availability?' + new URLSearchParams({ route_id: r.id, from: date, to: date })).then(function (res) {
        return { r: r, d: (res.days || []).find(function (x) { return x.service_date === date; }) };
      });
    })).then(function (list) {
      var rows = list.filter(function (x) { return x.d && x.d.bookable; })
        .map(function (x) { return { id: x.r.id, name: x.r.name, seats: x.d.seats, more: !!x.d.more }; });
      return avPrices(rows, date).then(function () {
        if (seq !== AV.seq) return;
        AV.data = { date: date, rows: rows, at: Date.now() }; AV.live = true; AV.failed = false; avSave(AV.data);
      });
    }).catch(function (err) {
      if (seq !== AV.seq || err.status === 401) return;
      var kept = avSaved(date);
      if (kept) { AV.data = kept; AV.live = false; AV.failed = false; }
      else { AV.data = null; AV.failed = true; }
    }).then(function () { if (seq === AV.seq) { AV.loading = false; avDraw(); } });
  }
  function avTotal(rows) {
    var n = 0, more = false;
    rows.forEach(function (r) { if (r.seats === null) more = true; else { n += r.seats; if (r.more) more = true; } });
    return { n: n, more: more };
  }
  function avSeatsText(r) {
    if (r.seats === null) return t('av_open');
    if (r.more) return t('av_more', r.seats);
    return r.seats === 1 ? t('av_seat1') : t('av_seats', r.seats);
  }
  function avDraw() {
    var badge = $('av-badge'), card = $('av-card');
    if (!badge || $('av').hidden) return;
    if (AV.data) {
      var tot = avTotal(AV.data.rows), zero = !tot.n && !tot.more;
      badge.textContent = tot.n + (tot.more ? '+' : '');
      badge.className = 'av-badge ' + (zero ? 'zero' : 'some');
    } else if (AV.failed) { badge.textContent = '!'; badge.className = 'av-badge fail'; }
    else { badge.textContent = '…'; badge.className = 'av-badge fail'; }
    $('av-btn').setAttribute('aria-label', t('av_title'));
    card.hidden = !AV.open;
    if (!AV.open) return;
    var d = AV.data, html = '<div class="av-head"><div><b>' + esc(t('av_title')) + '</b><small>' + esc(fmtDate(d ? d.date : bkkTomorrow())) + '</small></div>'
      + '<button type="button" class="av-x" id="av-x" aria-label="' + esc(t('av_close')) + '">×</button></div>';
    if (d) {
      var at = new Date(d.at).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
      html += '<div class="av-state"><span class="av-dot ' + (AV.live ? 'live' : 'old') + '"></span>' + esc(AV.live ? t('av_live') : t('av_last')) + ' · ' + esc(t('av_at', at))
        + (AV.loading ? ' · ' + esc(t('av_loading')) : '') + '</div>';
      if (!d.rows.length) html += '<p class="av-msg">' + esc(t('av_none')) + '</p>';
      else {
        html += '<div class="av-rows">' + d.rows.map(function (r) {
          var p = r.price || {}, price = [p.ad != null ? t('av_adult') + ' ' + baht(p.ad) : '', p.chd != null ? t('av_child') + ' ' + baht(p.chd) : ''].filter(Boolean).join(' · ');
          return '<button type="button" class="av-row" data-id="' + esc(r.id) + '"><span class="av-name"><b>' + esc(r.name) + '</b>' + (price ? '<small class="num">' + esc(price) + '</small>' : '') + '</span>'
            + '<span class="av-seats' + (r.seats !== null && !r.more && r.seats <= 5 ? ' low' : '') + '">' + esc(avSeatsText(r)) + '</span></button>';
        }).join('') + '</div><p class="av-note">' + esc(t('av_note')) + '</p>';
      }
    } else html += '<p class="av-msg">' + esc(AV.failed && !AV.loading ? t('av_fail') : t('av_loading')) + '</p>';
    card.innerHTML = html;
    $('av-x').onclick = function () { AV.open = false; avDraw(); };
    card.querySelectorAll('.av-row').forEach(function (b) { b.addEventListener('click', function () { avBook(b.dataset.id); }); });
  }
  /** A trip in the card: start a booking for it, tomorrow. */
  function avBook(id) {
    var r = S.routes.find(function (x) { return x.id === id; }); if (!r) return;
    var date = bkkTomorrow(), p = date.split('-');
    showTab('book');
    S.route = r; S.date = date; S.days = {}; S.done = null; S.month = new Date(+p[0], +p[1] - 1, 1);
    renderRoutes(); loadMonth(); loadAreas(); renderSummary(); requote();
    AV.open = false; avDraw();
    var cal = $('cal'); if (cal && cal.scrollIntoView) cal.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function avStart() {
    AV.seq++; AV.data = null; AV.failed = false; AV.prices = {}; // §agentAvail · on a phone the card would cover the page: start with the bubble only (tap it to open).
    AV.open = !(window.matchMedia && window.matchMedia("(max-width: 600px)").matches);
    $('av').hidden = false; avLoad();
  }
  $('av-btn').addEventListener('click', function () { AV.open = !AV.open; avLoad(); });

  applyLang();
  if (sessionStorage.getItem(TOKEN_KEY)) start(); else showLogin('');
})();
