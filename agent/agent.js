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
      ai_title: 'Autofill from voucher', ai_cancel: 'Cancel', ai_read: 'Read voucher', ai_apply: 'Replace draft',
      ai_help: 'One day trip per file. PDF, JPG or PNG up to 5 MB. Upload only the voucher, without passports or payment details.',
      ai_ok: 'I have permission to send this voucher to OpenRouter and its AI provider for processing. Their retention policies apply.',
      ai_wait: 'Reading…', ai_error: 'Could not read this voucher. Enter the details manually.',
      ai_limit: 'Reader busy or hourly limit reached. Try later or enter manually.', ai_dup: 'This reference already exists. Check My bookings.',
      ai_review: 'Check the date, guest counts, nationalities and requests against the voucher. Select pickup and guide language. Missing details need manual entry.',
      ai_replace: 'This replaces the form and clears any attached passports. Nothing will be booked yet.',
      ai_check: 'I checked the booking against the original voucher. Submit now?',
      brand_sub: 'Agent booking', username: 'Email', password: 'Password', login: 'Log in',
      hero_kicker: 'Agent partner portal', tagline: 'Your experience, Our passion',
      perk_rate: 'Your own contract rates, priced as you book', perk_seats: 'Live seats for every trip and date', perk_track: 'Follow each booking until it is confirmed',
      login_title: 'Welcome back', login_sub: 'Log in to book trips for your guests.', show_pw: 'Show password', hide_pw: 'Hide password',
      book_title: 'Book a trip', book_sub: 'Four quick steps. Your price updates as you go.', list_sub: 'Tap a booking to see its details and pickup time.',
      s_trip_sub: 'Choose a trip, then a day with seats.', s_guests_sub: 'How many people are travelling?', s_pickup_sub: 'Where do we collect your guests?', s_lead_sub: 'The person we contact on the day.',
      pick_hotel_sub: 'Our van collects guests at their hotel', pick_self_sub: 'Guests come to the pier themselves', ph_voucher: 'Your order or voucher no.',
      lg_open: 'Seats available', lg_low: 'Few seats left', lg_closed: 'Full / closed', departs: 'Departs',
      hello: 'Hi {0} 👋', hello_sub: 'Where are your guests heading? Four quick steps, and your price updates as you go.',
      almost: 'Almost there! Just a few more details', ticket: 'Trip ticket', step_n: 'Step {0}',
      v_day: 'Day', v_week: 'Week', v_month: 'Month', v_range: 'Date range', r_from: 'From', r_to: 'To', r_only: 'Open days only',
      r_7: 'Next 7 days', r_30: 'Next 30 days', r_90: 'Next 3 months', r_count: '{0} open days of {1}', r_max: 'Up to 6 months at a time', r_none: 'No open days in this range',
      pick_day: 'Choose this day', picked: 'Selected', day_off: 'This day can’t be booked online', select: 'Select',
      cal_hint: 'Tap a day to choose it · the number is open seats', seats_n: '{0} seats open', chip_full: 'Full', chip_off: 'Closed',
      quick: 'Quick pick', today: 'Today', pick_great: 'Great pick!', pick_seats: '{0} available', departs_at: 'Departs {0}', no_days: 'No open days left this month',
      todo_hd: 'Still needed', ready: 'Everything is filled in', review: 'Review', no_total: 'Price appears here',
      login_hint: 'Need a login? Contact your LOVE Andaman sales representative.',
      tab_book: 'New booking', tab_list: 'My bookings', logout: 'Log out',
      s_trip: 'Trip & date', s_guests: 'Guests', s_pickup: 'Pickup', s_lead: 'Lead guest',
      pick_hotel: 'Hotel pickup', pick_self: 'No transfer',
      f_area: 'Pickup area *', f_hotel: 'Hotel name *', f_room: 'Room number', ph_hotel: 'e.g. Kata Beach Resort',
      f_lead: 'Full name *', f_nat: 'Nationality *', ph_nat: 'e.g. Sweden', f_phone: 'Phone', f_email: 'Email',
      f_guide: 'Guide language *', g_en: 'English', g_ru: 'Russian', g_zh: 'Chinese', ph_other: 'Other language',
      f_voucher: 'Your booking reference (optional)', f_notes: 'Notes for our team', ph_notes: 'Allergies, special requests…',
      passports: 'Passport documents (optional)', passport_help: 'Attach passport copies for national park tickets. JPEG, PNG or PDF, up to 6 MB each; maximum 20 files. Only upload documents you are authorised to share.',
      passport_add: 'Add passport documents', passport_limit: 'Maximum 20 passport documents.', passport_invalid: 'Use a non-empty JPEG, PNG or PDF file up to 6 MB.',
      passport_read_error: 'Could not read the passport file.', download: 'Download', remove: 'Remove',
      edit_booking: 'Edit booking', save_changes: 'Save changes', cancel_edit: 'Cancel', details: 'Booking details',
      edit_help: 'The server checks availability and recalculates the price for trip changes. Staff-only fields cannot be edited.',
      edit_availability_note: 'Current unsold seats. Your existing confirmed seats are already reserved; availability is checked again when saving.',
      edit_saved: 'Booking changes saved.', edit_stale: 'This booking changed since you opened it. Close and reopen it before saving.',
      p_inf_th: 'Thai infants', p_ad: 'Adults', p_chd: 'Children', p_inf: 'Infants',
      cot_on: 'Guest pays cash at the pier (cash on tour)', cot_amt: 'Amount the guest pays at the pier (THB) *', cot_note: 'What it is for (optional)', ph_cot_note: 'e.g. the full tour / 1 child',
      cot_help: 'Our pier team collects this amount from the guest on the travel day. It may differ from your net price, including a higher amount. Staff confirm the invoice deduction or payout through the usual cash-on-tour process after collection.',
      cot_pier: 'Guest pays at the pier', cot_settlement: 'Invoice deduction / payout is confirmed by staff after collection.', m_cot: 'Cash at the pier (whole baht, more than 0)', k_cot: 'Guest pays at the pier',
      l_from: 'Travel from', l_to: 'to', l_latest: 'Latest',
      err_session: 'Your session ended. Please log in again.', err_login: 'Wrong email or password.',
      err_not_agent: 'This login is not an agent booking login. Staff use the staff app.', err_failed: 'Request failed ({0})',
      no_routes: 'No trips are open to your account yet. Please contact your sales representative.',
      pier_panwa: 'Phi Phi · from Visit Panwa pier', pier_tublamu: 'Similan / Surin · from Tub Lamu pier', pier_ranong: 'Myanmar · from Ranong',
      loading: 'loading…', dows: 'Sun,Mon,Tue,Wed,Thu,Fri,Sat',
      d_closed: 'Closed', d_full: 'Full', d_open: 'Open', d_more: '{0}+ seats', d_left: '{0} left',
      cal_note: 'Same-day and past dates are closed online · seats shown are what you can book now',
      p_ad_fr: 'Adults', p_ad_fr_sub: 'Foreign · 12+ yrs', p_chd_fr: 'Children', p_chd_fr_sub: 'Foreign · 4–11 yrs',
      p_inf_fr: 'Infants', p_inf_fr_sub: 'Under 4 yrs', p_ad_th: 'Thai adults', p_ad_th_sub: 'Thai nationals · 12+ yrs',
      p_chd_th: 'Thai children', p_chd_th_sub: 'Thai nationals · 4–11 yrs',
      no_pickup: 'No pickup on this trip', sel_area: 'Select area…', ph_area: 'Type to search, e.g. Patong', no_area: 'No area matches',
      z_PK: 'Phuket', z_KL: 'Khao Lak', z_RN: 'Ranong',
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
      change_note: 'For cancellations or changes not available here, please contact LOVE Andaman reservations.',
      vc_back: '← My bookings', vc_pill: 'Voucher', vc_use: 'Use this voucher', vc_use_sub: 'Send it to your guest, or keep a copy',
      vc_agent: 'Agent copy', vc_agent_sub: 'with Billing total', vc_guest: 'Guest copy', vc_guest_sub: 'no Billing box',
      vc_copy: 'Copy as image', vc_paste: 'then paste into LINE, WhatsApp or email', vc_png: 'Save PNG', vc_pdf: 'Save PDF', vc_print: 'Print',
      vc_note: 'Agent copy shows the Billing total only. Guest copy has no prices: only the cash to pay at the pier, if any.',
      vc_working: 'Working…', vc_copied: 'Copied', vc_saved: 'Saved', vc_failed: 'Failed', vc_saved_file: 'Saved as file',
      vc_no_clip: 'This browser did not allow copying an image. The voucher was saved as a PNG file instead.',
      vc_err: 'Could not make the voucher image: {0}', vc_popup: 'The browser blocked the print window. Allow pop-ups for this site and try again.',
    },
    th: {
      ai_title: 'กรอกข้อมูลจากวอเชอร์', ai_cancel: 'ยกเลิก', ai_read: 'อ่านวอเชอร์', ai_apply: 'แทนที่ข้อมูลในฟอร์ม',
      ai_help: 'หนึ่งทริปแบบไปเช้าเย็นกลับต่อไฟล์ PDF, JPG หรือ PNG ไม่เกิน 5 MB ส่งเฉพาะวอเชอร์ ไม่มีพาสปอร์ตหรือข้อมูลการชำระเงิน',
      ai_ok: 'ฉันได้รับอนุญาตให้ส่งวอเชอร์ไปยัง OpenRouter และผู้ให้บริการ AI เพื่อประมวลผลตามนโยบายการเก็บข้อมูลของผู้ให้บริการ',
      ai_wait: 'กำลังอ่าน…', ai_error: 'อ่านวอเชอร์ไม่ได้ กรุณากรอกข้อมูลเอง',
      ai_limit: 'ระบบไม่ว่างหรือครบจำนวนครั้งต่อชั่วโมง ลองใหม่ภายหลังหรือกรอกเอง', ai_dup: 'เลขอ้างอิงซ้ำ กรุณาตรวจสอบรายการจองของฉัน',
      ai_review: 'ตรวจสอบวันที่ จำนวนผู้เดินทาง สัญชาติ และคำขอพิเศษกับวอเชอร์ เลือกจุดรับและภาษาไกด์ แล้วเติมข้อมูลที่ขาด',
      ai_replace: 'ข้อมูลในฟอร์มจะถูกแทนที่และล้างไฟล์พาสปอร์ตที่แนบไว้ ยังไม่มีการส่งจอง',
      ai_check: 'ตรวจสอบข้อมูลการจองกับวอเชอร์ต้นฉบับแล้ว ส่งจองเลยหรือไม่?',
      brand_sub: 'ระบบจองสำหรับเอเจนต์', username: 'อีเมล', password: 'รหัสผ่าน', login: 'เข้าสู่ระบบ',
      hero_kicker: 'พอร์ทัลสำหรับเอเจนต์', tagline: 'Your experience, Our passion',
      perk_rate: 'ราคาตามสัญญาของคุณ คำนวณให้ทันทีขณะจอง', perk_seats: 'ดูที่นั่งว่างของทุกทริปแบบเรียลไทม์', perk_track: 'ติดตามทุกการจองจนได้รับการยืนยัน',
      login_title: 'ยินดีต้อนรับ', login_sub: 'เข้าสู่ระบบเพื่อจองทริปให้ลูกค้าของคุณ', show_pw: 'แสดงรหัสผ่าน', hide_pw: 'ซ่อนรหัสผ่าน',
      book_title: 'จองทริป', book_sub: 'เพียง 4 ขั้นตอน ราคาอัปเดตให้ทันที', list_sub: 'แตะที่การจองเพื่อดูรายละเอียดและเวลารับ',
      s_trip_sub: 'เลือกทริป แล้วเลือกวันที่ยังมีที่นั่ง', s_guests_sub: 'มีผู้เดินทางกี่คน?', s_pickup_sub: 'ให้เรารับลูกค้าที่ไหน?', s_lead_sub: 'ผู้ที่เราจะติดต่อในวันเดินทาง',
      pick_hotel_sub: 'รถตู้ของเรารับลูกค้าที่โรงแรม', pick_self_sub: 'ลูกค้าเดินทางมาที่ท่าเรือเอง', ph_voucher: 'เลขออเดอร์หรือเลข Voucher ของคุณ',
      lg_open: 'มีที่นั่งว่าง', lg_low: 'ที่นั่งใกล้เต็ม', lg_closed: 'เต็ม / ปิด', departs: 'ออกเดินทาง',
      hello: 'สวัสดี คุณ{0} 👋', hello_sub: 'วันนี้จะพาลูกค้าไปเที่ยวที่ไหนดี? แค่ 4 ขั้นตอน ราคาอัปเดตให้ทันที',
      almost: 'ใกล้เสร็จแล้ว! เหลืออีกนิดเดียว', ticket: 'ตั๋วทริป', step_n: 'ขั้นตอนที่ {0}',
      v_day: 'วัน', v_week: 'สัปดาห์', v_month: 'เดือน', v_range: 'ช่วงวันที่', r_from: 'ตั้งแต่', r_to: 'ถึง', r_only: 'เฉพาะวันที่ว่าง',
      r_7: '7 วันข้างหน้า', r_30: '30 วันข้างหน้า', r_90: '3 เดือนข้างหน้า', r_count: 'ว่าง {0} วัน จาก {1} วัน', r_max: 'เลือกได้ครั้งละไม่เกิน 6 เดือน', r_none: 'ไม่มีวันว่างในช่วงนี้',
      pick_day: 'เลือกวันนี้', picked: 'เลือกแล้ว', day_off: 'วันนี้จองออนไลน์ไม่ได้', select: 'เลือก',
      cal_hint: 'แตะวันที่เพื่อเลือก · ตัวเลขคือจำนวนที่นั่งว่าง', seats_n: 'ว่าง {0} ที่', chip_full: 'เต็ม', chip_off: 'ปิด',
      quick: 'เลือกด่วน', today: 'วันนี้', pick_great: 'เยี่ยมเลย!', pick_seats: '{0}', departs_at: 'ออกเรือ {0}', no_days: 'เดือนนี้ไม่มีวันว่างเหลือแล้ว',
      todo_hd: 'ยังต้องกรอก', ready: 'กรอกข้อมูลครบแล้ว', review: 'ตรวจสอบ', no_total: 'ราคาจะแสดงที่นี่',
      login_hint: 'ยังไม่มีบัญชี? ติดต่อเซลส์ LOVE Andaman ที่ดูแลคุณ',
      tab_book: 'จองใหม่', tab_list: 'รายการจองของฉัน', logout: 'ออกจากระบบ',
      s_trip: 'ทริปและวันที่', s_guests: 'ผู้เดินทาง', s_pickup: 'การรับส่ง', s_lead: 'ผู้เดินทางหลัก',
      pick_hotel: 'รับจากโรงแรม', pick_self: 'ไม่ใช้รถรับส่ง',
      f_area: 'พื้นที่รับ *', f_hotel: 'ชื่อโรงแรม *', f_room: 'หมายเลขห้อง', ph_hotel: 'เช่น Kata Beach Resort',
      f_lead: 'ชื่อ-นามสกุล *', f_nat: 'สัญชาติ *', ph_nat: 'เช่น Sweden', f_phone: 'โทรศัพท์', f_email: 'อีเมล',
      f_guide: 'ภาษาไกด์ *', g_en: 'อังกฤษ', g_ru: 'รัสเซีย', g_zh: 'จีน', ph_other: 'ภาษาอื่น',
      f_voucher: 'เลขอ้างอิงการจองของคุณ (ไม่บังคับ)', f_notes: 'หมายเหตุถึงทีมงาน', ph_notes: 'แพ้อาหาร, คำขอพิเศษ…',
      passports: 'เอกสารพาสปอร์ต (ไม่บังคับ)', passport_help: 'แนบสำเนาพาสปอร์ตเพื่อออกตั๋วอุทยาน JPEG, PNG หรือ PDF ไม่เกิน 6 MB ต่อไฟล์ สูงสุด 20 ไฟล์ กรุณาแนบเฉพาะเอกสารที่คุณมีสิทธิ์ส่งให้บริษัท',
      passport_add: 'เพิ่มเอกสารพาสปอร์ต', passport_limit: 'แนบเอกสารได้สูงสุด 20 ไฟล์', passport_invalid: 'กรุณาเลือก JPEG, PNG หรือ PDF ที่มีข้อมูลและขนาดไม่เกิน 6 MB',
      passport_read_error: 'ไม่สามารถอ่านไฟล์พาสปอร์ตได้', download: 'ดาวน์โหลด', remove: 'นำออก',
      edit_booking: 'แก้ไขการจอง', save_changes: 'บันทึกการแก้ไข', cancel_edit: 'ยกเลิก', details: 'รายละเอียดการจอง',
      edit_help: 'ระบบจะตรวจสอบที่นั่งและคำนวณราคาใหม่เมื่อแก้ไขทริป ไม่สามารถแก้ไขข้อมูลเฉพาะของพนักงานได้',
      edit_availability_note: 'จำนวนที่นั่งว่างที่ยังขายได้ ที่นั่งเดิมของการจองที่ยืนยันแล้วถูกสำรองไว้แล้ว ระบบจะตรวจสอบอีกครั้งเมื่อบันทึก',
      edit_saved: 'บันทึกการแก้ไขแล้ว', edit_stale: 'มีการแก้ไขการจองนี้แล้ว กรุณาปิดแล้วเปิดใหม่ก่อนบันทึก',
      p_inf_th: 'ทารกไทย', p_ad: 'ผู้ใหญ่', p_chd: 'เด็ก', p_inf: 'ทารก',
      cot_on: 'ลูกค้าจ่ายเงินสดที่ท่าเรือ (Cash on tour)', cot_amt: 'ยอดที่ลูกค้าจ่ายที่ท่าเรือ (บาท) *', cot_note: 'เก็บค่าอะไร (ไม่บังคับ)', ph_cot_note: 'เช่น ค่าทัวร์ทั้งหมด / ค่าเด็ก 1 คน',
      cot_help: 'เจ้าหน้าที่ท่าเรือจะเก็บเงินสดจำนวนนี้จากลูกค้าในวันเดินทาง ยอดนี้ไม่จำเป็นต้องเท่าราคาเน็ตและสามารถสูงกว่าได้ เจ้าหน้าที่จะยืนยันยอดหักใบแจ้งหนี้หรือโอนคืนตามขั้นตอน Cash on tour ปกติหลังเก็บเงิน',
      cot_pier: 'ลูกค้าจ่ายที่ท่าเรือ', cot_settlement: 'เจ้าหน้าที่จะยืนยันยอดหักใบแจ้งหนี้ / โอนคืนหลังเก็บเงินจริง', m_cot: 'ยอดเงินสดที่ท่าเรือ (จำนวนเต็มบาท มากกว่า 0)', k_cot: 'ลูกค้าจ่ายที่ท่าเรือ',
      l_from: 'วันเดินทางตั้งแต่', l_to: 'ถึง', l_latest: 'ล่าสุด',
      err_session: 'หมดเวลาการใช้งาน กรุณาเข้าสู่ระบบอีกครั้ง', err_login: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
      err_not_agent: 'บัญชีนี้ไม่ใช่บัญชีจองของเอเจนต์ พนักงานให้ใช้ระบบของพนักงาน', err_failed: 'ทำรายการไม่สำเร็จ ({0})',
      no_routes: 'ยังไม่มีทริปที่เปิดให้บัญชีของคุณ กรุณาติดต่อเซลส์ที่ดูแลคุณ',
      pier_panwa: 'พีพี · ออกจากท่าเรือวิชิตพันวา', pier_tublamu: 'สิมิลัน / สุรินทร์ · ออกจากท่าเรือทับละมุ', pier_ranong: 'เมียนมา · ออกจากระนอง',
      loading: 'กำลังโหลด…', dows: 'อา.,จ.,อ.,พ.,พฤ.,ศ.,ส.',
      d_closed: 'ปิด', d_full: 'เต็ม', d_open: 'ว่าง', d_more: '{0}+ ที่', d_left: 'เหลือ {0}',
      cal_note: 'วันนี้และวันที่ผ่านมาแล้วจองออนไลน์ไม่ได้ · จำนวนที่นั่งคือที่จองได้ตอนนี้',
      p_ad_fr: 'ผู้ใหญ่', p_ad_fr_sub: 'ต่างชาติ · 12 ปีขึ้นไป', p_chd_fr: 'เด็ก', p_chd_fr_sub: 'ต่างชาติ · 4–11 ปี',
      p_inf_fr: 'ทารก', p_inf_fr_sub: 'ต่ำกว่า 4 ปี', p_ad_th: 'ผู้ใหญ่ไทย', p_ad_th_sub: 'สัญชาติไทย · 12 ปีขึ้นไป',
      p_chd_th: 'เด็กไทย', p_chd_th_sub: 'สัญชาติไทย · 4–11 ปี',
      no_pickup: 'ทริปนี้ไม่มีรถรับ', sel_area: 'เลือกพื้นที่…', ph_area: 'พิมพ์เพื่อค้นหา เช่น Patong', no_area: 'ไม่พบพื้นที่',
      z_PK: 'ภูเก็ต', z_KL: 'เขาหลัก', z_RN: 'ระนอง',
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
      vc_back: '← รายการจองของฉัน', vc_pill: 'วอเชอร์', vc_use: 'ใช้วอเชอร์นี้', vc_use_sub: 'ส่งให้ลูกค้า หรือเก็บสำเนาไว้',
      vc_agent: 'สำเนาเอเจนต์', vc_agent_sub: 'มียอดเรียกเก็บ', vc_guest: 'สำเนาลูกค้า', vc_guest_sub: 'ไม่มีกล่องราคา',
      vc_copy: 'คัดลอกเป็นรูป', vc_paste: 'แล้ววางใน LINE, WhatsApp หรืออีเมล', vc_png: 'บันทึก PNG', vc_pdf: 'บันทึก PDF', vc_print: 'พิมพ์',
      vc_note: 'สำเนาเอเจนต์แสดงเฉพาะยอดรวมที่เรียกเก็บ สำเนาลูกค้าไม่มีราคา มีแค่เงินสดที่ต้องจ่ายที่ท่าเรือ (ถ้ามี)',
      vc_working: 'กำลังทำ…', vc_copied: 'คัดลอกแล้ว', vc_saved: 'บันทึกแล้ว', vc_failed: 'ไม่สำเร็จ', vc_saved_file: 'บันทึกเป็นไฟล์แล้ว',
      vc_no_clip: 'เบราว์เซอร์นี้ไม่ให้คัดลอกรูป จึงบันทึกวอเชอร์เป็นไฟล์ PNG แทน',
      vc_err: 'สร้างรูปวอเชอร์ไม่ได้: {0}', vc_popup: 'เบราว์เซอร์บล็อกหน้าต่างพิมพ์ กรุณาอนุญาตป๊อปอัปสำหรับเว็บนี้แล้วลองใหม่',
      k_lead: 'ผู้เดินทางหลัก', k_contact: 'ติดต่อ', k_hotel: 'โรงแรม', k_guide: 'ไกด์', k_ref: 'เลขอ้างอิงของคุณ', k_notes: 'หมายเหตุ', k_total: 'ยอดรวม', k_booked: 'จองเมื่อ',
      change_note: 'หากต้องการยกเลิกหรือแก้ไขรายการที่ระบบนี้ไม่รองรับ กรุณาติดต่อฝ่ายจองของ LOVE Andaman',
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

  // §agentUI · inline icons (no icon font)
  var IC = {
    boat: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M4.5 14 6 9h12l1.5 5M12 4v5M9 6.5h3"/></svg>',
    trip: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 17c2 1.5 4 1.5 6 0s4-1.5 6 0 4 1.5 6 0M5 14l1-5h12l1 5"/></svg>',
    date: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    guests: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.8c1.8.7 3 2.5 3.5 5.2"/></svg>',
    pickup: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  };

  // A little sea scene for the trip cards: sun, island, waves (colours come from the card's theme in CSS).
  var ART = '<svg class="r-scene" viewBox="0 0 300 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><circle cx="248" cy="26" r="13" fill="rgba(255,255,255,.55)"/>'
    + '<path d="M150 62c14-22 34-30 58-26 14 3 24 12 32 26z" fill="rgba(255,255,255,.22)"/><path d="M188 44c3-10 2-18-3-24m3 24c-6-7-14-9-22-6m22 6c5-6 13-8 20-5" stroke="rgba(255,255,255,.5)" stroke-width="2.5" fill="none" stroke-linecap="round"/>'
    + '<path d="M0 62c25-8 50-8 75 0s50 8 75 0 50-8 75 0 50 8 75 0v28H0z" fill="rgba(255,255,255,.28)"/><path d="M0 74c25-7 50-7 75 0s50 7 75 0 50-7 75 0 50 7 75 0v16H0z" fill="rgba(255,255,255,.4)"/></svg>';

  // §agentUI · a real photo per destination: Love Andaman's own, from loveandaman.com, kept in agent/img/ (768px). Picked by the
  // route's family, else by its name; a route with neither gets the drawn sea scene above.
  var PHOTO_BASE = 'img/';
  // §agentPhotoPool · several photos per destination; each trip on the page gets one no other trip on the page uses
  // (first free photo of its destination, in the order the trips are listed). None left: the drawn sea scene.
  var PHOTOS = {
    similan: ['similan.jpg', 'similan-2.jpg', 'similan-3.jpg', 'similan-5.jpg', 'similan-6.jpg', 'similan-4.jpg'],
    surin: ['surin.jpg', 'surin-2.jpg', 'surin-3.jpg', 'surin-4.jpg', 'surin-5.jpg'],
    phiphi: ['phiphi.webp', 'phiphi-2.jpg', 'phiphi-3.jpg', 'phiphi-4.jpg', 'phiphi-5.jpg'],
    whaleshark: ['whaleshark-boat.jpg'],
    krabi: ['krabi.jpg', 'krabi-2.jpg', 'krabi-3.jpg', 'krabi-4.jpg'],
    selava: ['selava.jpg', 'selava-2.jpg'],
    nyaung: ['nyaung.jpg', 'nyaung-2.jpg'],
  };
  var PHOTO_WORDS = [[/maiton|whale/i, 'whaleshark'], [/similan/i, 'similan'], [/surin/i, 'surin'], [/se ?la ?va/i, 'selava'], [/nyaung/i, 'nyaung'],
    [/krabi|phang ?nga|james bond/i, 'krabi'], [/phi ?phi|bamboo|maya/i, 'phiphi']];
  function photoFamily(r) {
    if (r.family_id && PHOTOS[r.family_id]) return r.family_id;
    for (var i = 0; i < PHOTO_WORDS.length; i++) if (PHOTO_WORDS[i][0].test(r.name || '')) return PHOTO_WORDS[i][1];
    return '';
  }
  var photoCache = { routes: null, map: {} };
  function photoFor(r) {
    if (!r) return '';
    if (photoCache.routes !== S.routes) {
      var used = {}, map = {};
      (S.routes || []).forEach(function (x) {
        var pool = PHOTOS[photoFamily(x)] || [];
        for (var i = 0; i < pool.length; i++) if (!used[pool[i]]) { used[pool[i]] = 1; map[x.id] = PHOTO_BASE + pool[i]; break; }
      });
      photoCache = { routes: S.routes, map: map };
    }
    return photoCache.map[r.id] || '';
  }


  var S = { unit: {}, unitKey: '', me: null, routes: [], route: null, month: null, view: 'month', anchor: null, rFrom: null, rTo: null, onlyOpen: false, loaded: {}, days: {}, daysLoading: false, date: null, pax: {}, mode: 'hotel', areas: {}, quote: null, quoteErr: null, busy: false, done: null, tab: 'book', loginMsg: '' };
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
  function downloadPassport(bookingId, file) {
    var token = sessionStorage.getItem(TOKEN_KEY);
    return fetch(API + '/v1/portal/bookings/' + encodeURIComponent(bookingId) + '/passports/' + encodeURIComponent(file.id),
      { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' }).then(function (res) {
      if (res.status === 401) logout(true);
      if (!res.ok) throw new Error(t('err_failed', res.status));
      return res.blob();
    }).then(function (blob) {
      var url = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = url; a.download = file.name; a.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
  }
  var bookingTools = window.laAgentBookingTools({ api: api, esc: esc, t: t, baht: baht, unitPrice: unitPrice, routes: function () { return S.routes; }, download: downloadPassport, error: function (message) { toast(message, true); } });
  bookingTools.init($('passport-create'));
  var toastTimer;
  function toast(msg, bad) { var el = $('toast'); el.textContent = msg; el.className = 'toast' + (bad ? ' bad' : ''); el.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.hidden = true; }, 4500); }

  // ── static text + switcher ──
  function applyLang() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-t]').forEach(function (el) { el.textContent = t(el.dataset.t); });
    document.querySelectorAll('[data-tp]').forEach(function (el) { el.placeholder = t(el.dataset.tp); });
    document.querySelectorAll('.lang button').forEach(function (b) { b.classList.toggle('on', b.dataset.lang === lang); });
  }
  function renderHello() { if (S.me) $('hello').textContent = t('hello', String(S.me.user.name || String(S.me.user.username || '').split('@')[0]).split(' ')[0]); }
  function setLang(next) {
    if (next === lang) return;
    lang = next; localStorage.setItem(LANG_KEY, lang);
    applyLang(); renderHello(); bookingTools.refresh();
    if (S.loginMsg) $('login-err').textContent = t(S.loginMsg);
    if (!$('app').hidden) {
      renderRoutes(); renderPax(); renderSummary(); fillAreas();
      if (S.route) renderCal(S.daysLoading);
      if (S.tab === 'list') loadList();
      if (S.tab === 'dash') { dashDraw(); repDraw(); }
      if (!$('modal').hidden && S.openId) openBooking(S.openId);
      if (!$('vc').hidden) vcDraw();
      avDraw();
    }
  }
  document.querySelectorAll('.lang button').forEach(function (b) { b.addEventListener('click', function () { setLang(b.dataset.lang); }); });

  // ── login ──
  /** `key` is a dictionary key (redrawn on a language switch); `raw` a server message as it came. */
  function showLogin(key, raw) { $('av').hidden = true; $('app').hidden = true; $('login').hidden = false; S.loginMsg = key || ''; $('login-err').textContent = key ? t(key) : (raw || ''); }
  function logout(expired) {
    resetReader();
    $('voucher-pilot').hidden = true;
    closeModal();
    $('modal').hidden = true; S.openId = null;
    if (typeof VC !== 'undefined') closeVoucher();
    bookingTools.reset();
    S.done = null;
    ['f-lead', 'f-nat', 'f-phone', 'f-email', 'f-hotel', 'f-room', 'f-voucher', 'f-notes', 'g-other'].forEach(function (id) { $(id).value = ''; });
    cotReset();
    if (sessionStorage.getItem(TOKEN_KEY) && !expired) api('/v1/logout', { method: 'POST' }).catch(function () {});
    sessionStorage.removeItem(TOKEN_KEY); DASH.seq++; DASH.data = null; REP.seq++; REP.data = null;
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
  $('pw-eye').addEventListener('click', function () {
    var on = $('pw').type === 'password'; $('pw').type = on ? 'text' : 'password';
    this.classList.toggle('on', on); this.setAttribute('aria-label', t(on ? 'hide_pw' : 'show_pw'));
  });
  /** Scrolls to a booking step and briefly rings it. */
  function goStep(n) {
    var el = $('step-' + n); if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.classList.add('flash'); setTimeout(function () { el.classList.remove('flash'); }, 1200);
  }
  document.querySelectorAll('#progress li').forEach(function (li) { li.addEventListener('click', function () { goStep(li.dataset.step); }); });

  function start() {
    return api('/v1/portal/me').then(function (me) {
      S.me = me;
      $('agent-name').textContent = me.agent.name + (me.agent.code ? ' · ' + me.agent.code : '');
      $('user-name').textContent = me.user.name || me.user.username;
      renderHello();
      $('avatar').textContent = String(me.user.name || me.user.username || '?').trim().charAt(0).toUpperCase();
      $('login').hidden = true; $('app').hidden = false; S.loginMsg = '';
      showTab('book');
      return api('/v1/portal/routes');
    }).then(function (r) { S.routes = r.routes || []; $('voucher-pilot').hidden = S.me.voucher_autofill !== true; renderRoutes(); renderPax(); renderSummary(); avStart(); })
      .catch(function (err) {
        if (err.status === 403) { sessionStorage.removeItem(TOKEN_KEY); showLogin('err_not_agent'); }
        else if (err.status !== 401) showLogin('', err.message);
      });
  }

  // A review-only suggestion. Reuse the normal form, availability, quote and submit.
  var readSeq = 0, suggestion = null, imported = false;
  var readerDialog = $('read-dialog');
  function closeReader() {
    readSeq++; suggestion = null;
    readerDialog.close();
    $('read-file').value = ''; $('read-ok').checked = false;
    $('read-file').disabled = $('read-ok').disabled = false;
    $('read-go').disabled = true; $('read-go').textContent = t('ai_read');
    $('read-status').textContent = '';
  }
  function resetReader() { closeReader(); imported = false; $('read-hint').textContent = ''; }
  $('read-open').onclick = function () {
    if (!S.busy && !S.done && S.me.voucher_autofill) readerDialog.showModal();
  };
  $('read-cancel').onclick = closeReader;
  readerDialog.oncancel = function (e) { e.preventDefault(); closeReader(); };
  $('read-file').onchange = $('read-ok').onchange = function () {
    $('read-go').disabled = !$('read-file').files.length || !$('read-ok').checked;
  };
  $('read-go').onclick = async function () {
    if (suggestion) { applyVoucher(suggestion); closeReader(); return; }
    var file = $('read-file').files[0], seq = ++readSeq;
    if (!file || !$('read-ok').checked) return;
    if (!file.size || file.size > 5242880 || !['application/pdf','image/jpeg','image/png'].includes(file.type)) {
      $('read-status').textContent = t('ai_help'); return;
    }
    $('read-file').disabled = $('read-ok').disabled = $('read-go').disabled = true;
    $('read-status').textContent = t('ai_wait');
    try {
      var encoded = await new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onerror = reject; reader.onload = function () { resolve(reader.result.split(',')[1]); };
        reader.readAsDataURL(file);
      });
      if (seq !== readSeq) return;
      var d = await api('/v1/portal/booking-import/extract', { method: 'POST', body: {
        consent: true, document: { filename: file.name, mime: file.type, data_b64: encoded }
      } });
      if (seq !== readSeq) return;
      var fields = { 'f-voucher': d.voucher_ref, 'f-lead': d.lead_pax, 'f-nat': d.lead_nationality,
        'f-hotel': d.hotel_name, 'f-room': d.room_number, 'f-phone': d.lead_phone, 'f-email': d.lead_email, 'f-notes': d.notes };
      if (Object.keys(fields).some(function (id) { return (fields[id] || '').length > $(id).maxLength; })) throw new Error();
      var hint = [d.route_text, d.service_date, d.pax && paxText(d.pax), t('ai_review')].filter(Boolean).join('\n');
      suggestion = { data: d, fields: fields, hint: hint };
      $('read-status').textContent = [d.voucher_ref, d.lead_pax, d.hotel_name, d.notes, hint, t('ai_replace')].filter(Boolean).join('\n');
      $('read-go').textContent = t('ai_apply'); $('read-go').disabled = false;
    } catch (err) {
      if (seq !== readSeq) return;
      $('read-status').textContent = t(err.status === 409 ? 'ai_dup' : err.status === 429 ? 'ai_limit' : 'ai_error');
      $('read-file').disabled = $('read-ok').disabled = false;
      $('read-ok').checked = false;
    }
  };
  function applyVoucher(review) {
    var d = review.data;
    imported = true; $('read-hint').textContent = review.hint;
    bookingTools.reset(); cotReset();
    Object.keys(review.fields).forEach(function (id) { $(id).value = review.fields[id] || ''; });
    PAX.forEach(function (p) { S.pax[p.key] = d.pax && d.pax[p.key] || 0; });
    document.querySelectorAll('[name="guide-language"]').forEach(function (el) { el.checked = false; });
    $('g-other').value = ''; $('g-other').disabled = true;
    $('f-area').value = ''; $('f-area-q').value = '';
    S.route = null; S.date = null; S.days = {}; S.loaded = {}; loadSeq++;
    S.view = 'month'; S.anchor = d.service_date || tomorrow(); S.month = parseD(S.anchor.slice(0, 8) + '01');
    $('cal').hidden = true;
    document.querySelector('#pickup-mode [data-mode="hotel"]').click();
    renderPax(); renderRoutes();
    if (d.route_id && S.routes.some(function (r) { return r.id === d.route_id; })) pickRoute(d.route_id, d.service_date);
  }

  // ── tabs ──
  function showTab(name) {
    S.tab = name;
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === name); });
    $('tab-book').hidden = name !== 'book'; $('tab-list').hidden = name !== 'list'; $('tab-dash').hidden = name !== 'dash';
    if (name === 'list') loadList();
    if (name === 'dash') { dashLoad(); repLoad(); }
  }
  document.querySelectorAll('.tab').forEach(function (b) { b.addEventListener('click', function () { showTab(b.dataset.tab); }); });

  // ── 1 · trip ──
  function routeName(id) { var r = S.routes.find(function (x) { return x.id === id; }); return r ? r.name : id; }
  function pierLabel(p) { return p === 'panwa' || p === 'tublamu' || p === 'ranong' ? t('pier_' + p) : ''; }
  function renderRoutes() {
    var box = $('routes');
    if (!S.routes.length) { box.innerHTML = '<p class="empty">' + esc(t('no_routes')) + '</p>'; return; }
    box.innerHTML = S.routes.map(function (r) {
      return '<button type="button" class="route th-' + esc(r.pier || 'x') + (S.route && S.route.id === r.id ? ' on' : '') + '" data-id="' + esc(r.id) + '"><span class="r-art">' + (photoFor(r) ? '<img class="r-photo" loading="lazy" alt="" src="' + esc(photoFor(r)) + '" onerror="this.remove()">' : '') + ART + '<span class="r-ic">' + IC.boat + '</span></span><span class="r-bd"><b>' + esc(r.name) + '</b>'
        + (pierLabel(r.pier) ? '<small>' + esc(pierLabel(r.pier)) + '</small>' : '')
        + (r.times && r.times.length ? '<span class="times">' + r.times.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') + '</span>' : '') + '</span></button>';
    }).join('');
    box.querySelectorAll('.route').forEach(function (b) { b.addEventListener('click', function () { pickRoute(b.dataset.id); }); });
  }
  // ── calendar: day / week / month / date range (§agentUI) ──
  var parseD = function (ds) { return new Date(+ds.slice(0, 4), +ds.slice(5, 7) - 1, +ds.slice(8, 10)); };
  var addDays = function (ds, n) { var d = parseD(ds); d.setDate(d.getDate() + n); return ymd(d); };
  // Weeks run Sunday → Saturday, as in My HR's roster.
  var mondayOf = function (ds) { var d = parseD(ds); d.setDate(d.getDate() - d.getDay()); return ymd(d); };
  var dmy = function (ds) { return ds ? ds.slice(8, 10) + '/' + ds.slice(5, 7) + '/' + ds.slice(0, 4) : 'dd/mm/yyyy'; };
  var RANGE_MAX = 183;
  function tomorrow() { return addDays(bkkToday(), 1); }

  function pickRoute(id, suggestedDate) {
    S.route = S.routes.find(function (r) { return r.id === id; }) || null;
    S.date = null; S.days = {}; S.loaded = {}; S.done = null;
    if (!S.month) { var td = bkkToday().split('-'); S.month = new Date(+td[0], +td[1] - 1, 1); }
    if (!S.anchor) S.anchor = tomorrow();
    if (!S.rFrom) { S.rFrom = tomorrow(); S.rTo = addDays(S.rFrom, 29); }
    renderRoutes(); loadMonth(false, suggestedDate); loadAreas(); renderSummary(); requote();
  }
  /** The dates the current view shows. */
  function viewSpan() {
    if (S.view === 'week') { var w = mondayOf(S.anchor); return [w, addDays(w, 6)]; }
    if (S.view === 'day') { var w2 = mondayOf(S.anchor); return [w2, addDays(w2, 6)]; }
    if (S.view === 'range') return [S.rFrom, S.rTo];
    var m = S.month; return [ymd(m), ymd(new Date(m.getFullYear(), m.getMonth() + 1, 0))];
  }
  /** Loads seats month by month (as the server is asked elsewhere) for every month the span touches; cached per route. */
  function ensure(from, to, force) {
    var rid = S.route.id, jobs = [], d = parseD(from.slice(0, 8) + '01'), end = parseD(to);
    for (; d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) {
      (function (mf) {
        var key = rid + '|' + mf.slice(0, 7);
        if (S.loaded[key] && !force) return;
        var mt = ymd(new Date(+mf.slice(0, 4), +mf.slice(5, 7), 0));
        jobs.push(api('/v1/portal/availability?' + new URLSearchParams({ route_id: rid, from: mf, to: mt })).then(function (r) {
          if (!S.route || S.route.id !== rid) return;
          (r.days || []).forEach(function (x) { S.days[x.service_date] = x; }); S.loaded[key] = true;
        }));
      })(ymd(d));
    }
    return Promise.all(jobs);
  }
  var loadSeq = 0;
  function loadMonth(force, suggestedDate) {
    if (!S.route) return;
    var sp = viewSpan(), seq = ++loadSeq;
    S.daysLoading = true; renderCal(true);
    ensure(sp[0], sp[1], force).then(function () {
      if (seq !== loadSeq) return;
      if (suggestedDate && imported && !S.date) pickDate(suggestedDate);
      if (S.date && lowSeats(S.days[S.date])) { S.date = null; renderSummary(); requote(); }
      S.daysLoading = false; renderCal(false);
    })
      .catch(function (err) { S.daysLoading = false; renderCal(false); toast(err.message, true); });
  }
  var CHEV = function (d) { return '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + (d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7') + '"/></svg>'; };
  function dayState(ds, loading, today) {
    var a = S.days[ds];
    if (ds < today) return { cls: 'past', s: '' };
    if (ds === today) return { cls: 'past today', s: t('d_closed') };
    if (!a) return { cls: loading ? '' : 'closed', s: loading ? '' : t('d_closed') };
    if (!a.bookable) return { cls: a.seats === 0 && a.more === false ? 'full' : 'closed', s: a.seats === 0 ? t('d_full') : t('d_closed') };
    if (a.seats === null || a.more) return { cls: 'open', s: a.seats === null ? t('d_open') : t('d_more', a.seats) };
    return { cls: lowSeats(a) ? 'low' : 'open', s: t('d_left', a.seats) };
  }
  function lowSeatHours(now) {
    var hour = Number((now || new Date()).toLocaleString('en-GB', { timeZone: 'Asia/Bangkok', hour: '2-digit', hourCycle: 'h23' }));
    return hour >= 21 || hour < 8;
  }
  function lowSeats(a) { return lowSeatHours() && !!a && a.seats !== null && !a.more && a.seats <= 5; }
  var isOpen = function (st) { return st.cls === 'open'; };
  /** Short seat label under a day: 20+, 3, Full. */
  function seatTag(ds, st) {
    var a = S.days[ds];
    if (/today/.test(st.cls)) return t('today');
    if (st.cls === 'full') return t('d_full');
    if (!a || !isOpen(st)) return '';
    return a.seats === null ? '✓' : a.more ? a.seats + '+' : String(a.seats);
  }
  function canGoBack() {
    var td = bkkToday();
    if (S.view === 'month') return td.slice(0, 7) !== ymd(S.month).slice(0, 7);
    if (S.view === 'week') return mondayOf(S.anchor) > td;
    if (S.view === 'day') return S.anchor > tomorrow();
    return false;
  }
  function shiftMonth(n) {
    if (S.view === 'range' || (n < 0 && !canGoBack())) return;
    if (S.view === 'month') S.month = new Date(S.month.getFullYear(), S.month.getMonth() + n, 1);
    else S.anchor = addDays(S.anchor, S.view === 'week' ? 7 * n : n);
    if (S.view !== 'month' && S.anchor < tomorrow()) S.anchor = tomorrow();
    S.calDir = n; loadMonth();
  }
  function setView(v) {
    if (v === S.view) return;
    var base = S.date || (S.view === 'month' ? null : S.anchor);
    if (v === 'month' && base) S.month = new Date(+base.slice(0, 4), +base.slice(5, 7) - 1, 1);
    if (v === 'week' || v === 'day') {
      if (S.date) S.anchor = S.date;
      else if (S.view === 'month') { var f = ymd(S.month); S.anchor = f < tomorrow() ? tomorrow() : f; }
    }
    S.view = v; loadMonth();
  }
  function setRange(from, to) {
    var tm = tomorrow();
    if (!from || from < tm) from = tm;
    if (!to || to < from) to = from;
    if (to > addDays(from, RANGE_MAX - 1)) { to = addDays(from, RANGE_MAX - 1); toast(t('r_max')); }
    S.rFrom = from; S.rTo = to; loadMonth();
  }
  function pickDate(ds) {
    if (S.view === 'day' && ds !== S.anchor && ds > bkkToday()) { S.anchor = ds; }
    var a = S.days[ds]; if (!a || !a.bookable || lowSeats(a) || ds <= bkkToday()) { if (S.view === 'day') renderCal(false); return; }
    S.date = ds; S.anchor = ds; S.done = null; renderCal(false); renderSummary(); requote();
  }

  function calTitle() {
    var o = { day: 'numeric', month: 'short', year: 'numeric' };
    if (S.view === 'month') return S.month.toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
    if (S.view === 'day') return parseD(S.anchor).toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    if (S.view === 'week') { var w = mondayOf(S.anchor); return parseD(w).toLocaleDateString(locale(), { day: 'numeric', month: 'short' }) + ' – ' + parseD(addDays(w, 6)).toLocaleDateString(locale(), o); }
    return dmy(S.rFrom) + ' – ' + dmy(S.rTo);
  }
  function timesHtml() { return S.route.times && S.route.times.length ? S.route.times.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') : ''; }
  function pill(st) { return isOpen(st) ? '<span class="pill ' + st.cls + '">' + esc(st.s) + '</span>' : st.s ? '<span class="pill off">' + esc(st.s) + '</span>' : ''; }

  /** §agentUI · My HR roster layout: square day tiles with a chip, and day cards (date block · colour bar · chip · trip · time). */
  function chipOf(ds, st) {
    var a = S.days[ds];
    if (isOpen(st) || st.cls === 'low') return '<i class="chip c-' + st.cls + '">' + esc(a && a.seats !== null ? a.seats + (a.more ? '+' : '') : '✓') + '</i>';
    if (st.cls === 'full') return '<i class="chip c-full">' + esc(t('chip_full')) + '</i>';
    if (st.cls === 'closed') return '<i class="chip c-off">' + esc(t('chip_off')) + '</i>';
    return '<i class="chip c-none">—</i>';
  }
  function tile(ds, loading, today, out) {
    var st = dayState(ds, loading, today), d = parseD(ds);
    return '<button type="button" class="mt pickable ' + st.cls + (out ? ' out' : '') + (S.date === ds ? ' on' : '') + (S.view === 'day' && S.anchor === ds && S.date !== ds ? ' cur' : '') + '" data-d="' + ds + '" aria-label="' + esc(fmtDate(ds) + (st.s ? ' · ' + st.s : '')) + '"'
      + (st.cls === 'low' ? ' disabled aria-disabled="true"' : isOpen(st) || (S.view === 'day' && ds > today) ? '' : ' aria-disabled="true"') + '><b>' + d.getDate() + '</b>' + (loading && !S.days[ds] ? '<i class="chip c-none">·</i>' : chipOf(ds, st)) + '</button>';
  }
  function strip(loading, today) {
    var w = mondayOf(S.anchor), html = '<div class="wstrip">';
    for (var i = 0; i < 7; i++) {
      var ds = addDays(w, i), d = parseD(ds);
      html += '<div class="ws"><small' + (i === 0 || i === 6 ? ' class="we"' : '') + '>' + esc(t('dows').split(',')[d.getDay()]) + '</small>' + tile(ds, loading, today, false) + '</div>';
    }
    return html + '</div>';
  }
  function dayCard(ds, loading, today) {
    var st = dayState(ds, loading, today), d = parseD(ds), a = S.days[ds], open = isOpen(st);
    var chip = open || st.cls === 'low' ? '<i class="chip c-' + st.cls + '">' + esc(a && a.seats !== null ? t('seats_n', a.seats + (a.more ? '+' : '')) : t('d_open')) + '</i>'
      : '<i class="chip ' + (st.cls === 'full' ? 'c-full' : 'c-off') + '">' + esc(st.cls === 'full' ? t('chip_full') : st.cls.indexOf('today') >= 0 ? t('today') : t('chip_off')) + '</i>';
    return '<button type="button" class="dc pickable ' + st.cls + (S.date === ds ? ' on' : '') + '" data-d="' + ds + '"' + (st.cls === 'low' ? ' disabled aria-disabled="true"' : open ? '' : ' aria-disabled="true"') + '>'
      + '<span class="dc-d"><small>' + esc(t('dows').split(',')[d.getDay()]) + '</small><b>' + d.getDate() + '</b><small>' + esc(d.toLocaleDateString(locale(), { month: 'short' })) + '</small></span>'
      + '<span class="dc-bar"></span><span class="dc-b">' + chip
      + '<b>' + esc(open || st.cls === 'low' ? S.route.name : t('day_off')) + '</b>'
      + (open && S.route.times && S.route.times.length ? '<small>' + esc(t('departs_at', S.route.times.join(' · '))) + '</small>' : '') + '</span>'
      + (S.date === ds ? '<span class="dc-ok">' + IC.check + '</span>' : '') + '</button>';
  }
  function viewMonth(loading, today) {
    var m = S.month, first = new Date(m.getFullYear(), m.getMonth(), 1), last = new Date(m.getFullYear(), m.getMonth() + 1, 0);
    var html = '<div class="mgrid' + (S.calDir ? (S.calDir > 0 ? ' in-l' : ' in-r') : '') + '">';
    t('dows').split(',').forEach(function (d, i) { html += '<div class="mdow' + (i === 0 || i === 6 ? ' we' : '') + '">' + esc(d) + '</div>'; });
    var start = addDays(ymd(first), -first.getDay()), cells = Math.ceil((first.getDay() + last.getDate()) / 7) * 7;
    for (var i = 0; i < cells; i++) { var ds = addDays(start, i); html += tile(ds, loading, today, ds.slice(0, 7) !== ymd(m).slice(0, 7)); }
    html += '</div>';
    if (S.date && S.date.slice(0, 7) === ymd(m).slice(0, 7)) html += '<div class="dcs one">' + dayCard(S.date, false, today) + '</div>';
    return html;
  }
  function viewWeek(loading, today) {
    var w = mondayOf(S.anchor), html = strip(loading, today) + '<div class="dcs' + (S.calDir ? (S.calDir > 0 ? ' in-l' : ' in-r') : '') + '">';
    for (var i = 0; i < 7; i++) html += dayCard(addDays(w, i), loading, today);
    return html + '</div>';
  }
  function viewDay(loading, today) {
    return strip(loading, today) + '<div class="dcs one' + (S.calDir ? (S.calDir > 0 ? ' in-l' : ' in-r') : '') + '">' + dayCard(S.anchor, loading, today) + '</div>';
  }
  function viewRange(loading, today) {
    var html = '<div class="rg-bar"><div class="rg-fields">'
      + '<label class="dfield"><span>' + esc(t('r_from')) + '</span><b>' + dmy(S.rFrom) + '</b><input type="date" id="rg-from" value="' + S.rFrom + '" min="' + tomorrow() + '"></label>'
      + '<span class="rg-dash">–</span>'
      + '<label class="dfield"><span>' + esc(t('r_to')) + '</span><b>' + dmy(S.rTo) + '</b><input type="date" id="rg-to" value="' + S.rTo + '" min="' + S.rFrom + '" max="' + addDays(S.rFrom, RANGE_MAX - 1) + '"></label></div>'
      + '<div class="rg-pre"><button type="button" data-n="7">' + esc(t('r_7')) + '</button><button type="button" data-n="30">' + esc(t('r_30')) + '</button><button type="button" data-n="91">' + esc(t('r_90')) + '</button>'
      + '<label class="sw"><input type="checkbox" id="rg-only"' + (S.onlyOpen ? ' checked' : '') + '><span></span>' + esc(t('r_only')) + '</label></div></div>';
    if (loading) return html + '<p class="empty">' + esc(t('loading')) + '</p>';
    // §agentRangeMonths · the range as small month calendars side by side; days outside the range stay blank.
    var total = 0, open = 0;
    for (var ds = S.rFrom; ds <= S.rTo; ds = addDays(ds, 1)) { total++; if (isOpen(dayState(ds, false, today))) open++; }
    var months = '', m = parseD(S.rFrom.slice(0, 8) + '01'), end = parseD(S.rTo);
    for (; m <= end; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      var first = new Date(m.getFullYear(), m.getMonth(), 1), last = new Date(m.getFullYear(), m.getMonth() + 1, 0);
      var g = '<div class="mgrid mini">';
      t('dows').split(',').forEach(function (d, i) { g += '<div class="mdow' + (i === 0 || i === 6 ? ' we' : '') + '">' + esc(d) + '</div>'; });
      for (var i = 0; i < first.getDay(); i++) g += '<span class="mt gap"></span>';
      for (var day = 1; day <= last.getDate(); day++) {
        var d2 = ymd(new Date(m.getFullYear(), m.getMonth(), day));
        if (d2 < S.rFrom || d2 > S.rTo) { g += '<span class="mt gap"><b>' + day + '</b></span>'; continue; }
        var st2 = dayState(d2, false, today);
        g += S.onlyOpen && !isOpen(st2) ? '<span class="mt gap dim"><b>' + day + '</b></span>' : tile(d2, false, today, false);
      }
      months += '<div class="rg-m"><b class="rg-mt">' + esc(m.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })) + '</b>' + g + '</div></div>';
    }
    return html + '<p class="rg-count">' + esc(t('r_count', open, total)) + '</p>'
      + (open || !S.onlyOpen ? '<div class="rg-months">' + months + '</div>' : '<p class="empty">' + esc(t('r_none')) + '</p>')
      + (S.date && S.date >= S.rFrom && S.date <= S.rTo ? '<div class="dcs one">' + dayCard(S.date, false, today) + '</div>' : '');
  }

  function renderCal(loading) {
    var cal = $('cal'); cal.hidden = !S.route; if (!S.route) return;
    var today = bkkToday(), v = S.view;
    var html = '<div class="vseg" role="tablist">' + ['month', 'week', 'day', 'range'].map(function (k) { return '<button type="button" role="tab" data-v="' + k + '" class="' + (v === k ? 'on' : '') + '">' + esc(t('v_' + k)) + '</button>'; }).join('') + '</div>';
    html += v === 'range' ? '<div class="cal-head2 only"><b>' + esc(calTitle()) + '</b></div>'
      : '<div class="cal-head2"><button type="button" id="cal-prev" aria-label="‹"' + (canGoBack() ? '' : ' disabled') + '>' + CHEV(-1) + '</button><b>' + esc(calTitle()) + (loading ? ' <small>' + esc(t('loading')) + '</small>' : '') + '</b><button type="button" id="cal-next" aria-label="›">' + CHEV(1) + '</button></div>';
    html += v === 'week' ? viewWeek(loading, today) : v === 'day' ? viewDay(loading, today) : v === 'range' ? viewRange(loading, today) : viewMonth(loading, today);
    S.calDir = 0;
    html += '<p class="cal-foot">' + esc(t('cal_hint')) + '<br>' + esc(t('cal_note')) + '</p>';
    cal.innerHTML = html;
    cal.querySelectorAll('.vseg button').forEach(function (b) { b.onclick = function () { setView(b.dataset.v); }; });
    if ($('cal-prev')) { $('cal-prev').onclick = function () { shiftMonth(-1); }; $('cal-next').onclick = function () { shiftMonth(1); }; }
    cal.querySelectorAll('.pickable').forEach(function (b) { b.addEventListener('click', function () { pickDate(b.dataset.d); }); });
    if (v === 'range') {
      cal.querySelectorAll('.dfield').forEach(function (f) { f.addEventListener('click', function () { var i = f.querySelector('input'); try { i.showPicker(); } catch (e) { i.focus(); } }); });
      $('rg-from').onchange = function () { var span = (parseD(S.rTo) - parseD(S.rFrom)) / 864e5; setRange(this.value, this.value ? addDays(this.value, Math.round(span)) : null); };
      $('rg-to').onchange = function () { setRange(S.rFrom, this.value); };
      cal.querySelectorAll('.rg-pre button').forEach(function (b) { b.onclick = function () { setRange(tomorrow(), addDays(tomorrow(), +b.dataset.n - 1)); }; });
      $('rg-only').onchange = function () { S.onlyOpen = this.checked; renderCal(false); };
    }
  }
  // Swipe left / right to move by a month, week or day, as on iOS.
  (function () {
    var x0 = null, y0 = null, cal = $('cal');
    cal.addEventListener('touchstart', function (e) { x0 = e.target.closest('.strip,.rg-bar') ? null : e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    cal.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) shiftMonth(dx < 0 ? 1 : -1);
    }, { passive: true });
  })();

  // ── 2 · guests ──
  function paxTotal() { return PAX.reduce(function (n, p) { return n + (S.pax[p.key] || 0); }, 0); }
  function renderPax() {
    $('pax').innerHTML = PAX.map(function (p) {
      var u = S.unit[p.key], price = u === 0 ? t('p_free') : typeof u === 'number' ? t('per_guest', baht(u)) : '';
      return '<div class="pax-row' + (S.pax[p.key] ? ' has' : '') + '"><div><b>' + esc(paxLabel(p.key)) + '</b><small>' + esc(t('p_' + p.key + '_sub')) + '</small>'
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
  // §agentAreaAll · like staff booking: one search box over every pickup area the trip's rate covers (Similan → Phuket
  // and Khao Lak), grouped by zone. The zone sent for price and booking is the chosen area's own zone.
  var AREA_ZONES = ['PK', 'KL', 'RN'];
  function tripZones() {
    var z = S.route && S.route.rate_zones ? S.route.rate_zones.filter(function (x) { return AREA_ZONES.indexOf(x) >= 0; }) : [];
    var home = hotelZone();
    return z.sort(function (a, b) { return (b === home) - (a === home) || AREA_ZONES.indexOf(a) - AREA_ZONES.indexOf(b); });
  }
  function zoneName(z) { var k = 'z_' + z, v = t(k); return v === k ? z : v; }
  function areaOpts() {
    var zs = tripZones();
    return (S.areas.all || []).filter(function (a) { return !a.no_transfer && zs.indexOf(a.zone) >= 0; })
      .sort(function (a, b) { return zs.indexOf(a.zone) - zs.indexOf(b.zone) || String(a.name).localeCompare(String(b.name)); });
  }
  function pickedArea() { var id = $('f-area').value; return id ? areaOpts().filter(function (a) { return a.id === id; })[0] || null : null; }
  function areaLabel(a) { return a ? zoneName(a.zone) + ' · ' + a.name : ''; }
  function zone() { if (S.mode === 'self') return 'NoTransfer'; var a = pickedArea(); return a ? a.zone : hotelZone(); }
  /** Puts the chosen area (or none) in the box; drops a choice the chosen trip does not cover (also on a language switch). */
  function fillAreas() {
    var q = $('f-area-q');
    if (S.areas.all && !pickedArea()) $('f-area').value = '';
    q.disabled = !!S.route && !tripZones().length;
    q.placeholder = !S.route ? t('sel_area') : (q.disabled ? t('no_pickup') : t('ph_area'));
    q.value = areaLabel(pickedArea());
    if (!$('f-area-dd').hidden) drawAreaDD();
  }
  function loadAreas() {
    fillAreas();
    if (S.areas.all || S.areasLoading) return;
    S.areasLoading = true;
    api('/v1/portal/pickup-areas').then(function (r) { S.areas.all = r.areas || []; S.areasLoading = false; fillAreas(); })
      .catch(function (err) { S.areasLoading = false; toast(err.message, true); });
  }
  var areaAct = 0, areaShown = [];
  function drawAreaDD() {
    var dd = $('f-area-dd'), qs = $('f-area-q').value.trim().toLowerCase(), cur = pickedArea();
    if (cur && qs === areaLabel(cur).toLowerCase()) qs = '';
    areaShown = areaOpts().filter(function (a) { return !qs || [a.name, a.region || '', zoneName(a.zone), a.zone].join(' ').toLowerCase().indexOf(qs) >= 0; });
    if (!areaShown.length) { dd.innerHTML = '<div class="dd-empty">' + esc(S.areas.all ? t('no_area') : '…') + '</div>'; return; }
    areaAct = Math.max(0, Math.min(areaAct, areaShown.length - 1));
    var last = '';
    dd.innerHTML = areaShown.map(function (a, i) {
      var head = a.zone !== last ? '<div class="dd-zone">' + esc(zoneName(a.zone)) + '</div>' : ''; last = a.zone;
      return head + '<div class="dd-item' + (i === areaAct ? ' on' : '') + (cur && cur.id === a.id ? ' sel' : '') + '" data-i="' + i + '"><span class="dd-z">' + esc(a.zone) + '</span><span>' + esc(a.name) + (a.region ? ' <small>' + esc(a.region) + '</small>' : '') + '</span></div>';
    }).join('');
    var on = dd.querySelector('.dd-item.on'); if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' });
  }
  function showAreaDD() { if ($('f-area-q').disabled || !S.route) return; $('f-area-dd').hidden = false; drawAreaDD(); }
  function hideAreaDD() { $('f-area-dd').hidden = true; $('f-area-q').value = areaLabel(pickedArea()); }
  function pickArea(a) {
    var before = zone();
    $('f-area').value = a ? a.id : ''; S.done = null;
    hideAreaDD(); renderSummary();
    if (zone() !== before) requote();
  }
  $('f-area-q').addEventListener('focus', function () { areaAct = 0; showAreaDD(); this.select(); });
  $('f-area-q').addEventListener('input', function () { areaAct = 0; $('f-area-dd').hidden = false; drawAreaDD(); });
  $('f-area-q').addEventListener('blur', function () { setTimeout(hideAreaDD, 120); });
  $('f-area-q').addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if ($('f-area-dd').hidden) showAreaDD(); areaAct += e.key === 'ArrowDown' ? 1 : -1; drawAreaDD(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (areaShown[areaAct] && !$('f-area-dd').hidden) pickArea(areaShown[areaAct]); }
    else if (e.key === 'Escape') { hideAreaDD(); }
  });
  $('f-area-dd').addEventListener('mousedown', function (e) {
    e.preventDefault();
    var it = e.target.closest('.dd-item'); if (it) pickArea(areaShown[+it.dataset.i]);
  });
  document.querySelectorAll('#pickup-mode button').forEach(function (b) {
    b.addEventListener('click', function () {
      S.mode = b.dataset.mode; S.done = null;
      document.querySelectorAll('#pickup-mode button').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('pickup-hotel').hidden = S.mode === 'self'; renderSummary(); requote();
    });
  });

  // ── 4 · lead guest ──
  $('nat-list').innerHTML = NATIONS.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('');
  ['f-hotel', 'f-room', 'f-lead', 'f-nat', 'f-phone', 'f-email', 'g-en', 'g-ru', 'g-zh', 'g-other-on', 'g-other', 'f-voucher', 'f-notes'].forEach(function (id) {
    $(id).addEventListener('input', function () { if (S.done) { S.done = null; } renderSummary(); });
  });
  ['g-en', 'g-ru', 'g-zh', 'g-other-on'].forEach(function (id) {
    $(id).addEventListener('change', function () { $('g-other').disabled = !$('g-other-on').checked; });
  });
  // §agentCot · cash on tour: the guest pays this at the pier; the server fixes THB and "deduct from the agent's invoice".
  $('cot-on').addEventListener('change', function () { $('cot-box').hidden = !this.checked; if (S.done) S.done = null; renderSummary(); });
  ['cot-amt', 'cot-note'].forEach(function (id) { $(id).addEventListener('input', function () { if (S.done) S.done = null; renderSummary(); }); });
  /** The cash on tour asked for: null when off, NaN when on but not a whole baht amount above 0. */
  function cotAmount() {
    if (!$('cot-on').checked) return null;
    var v = $('cot-amt').value.trim(), n = Number(v);
    return v && Number.isInteger(n) && n > 0 ? n : NaN;
  }
  function cotReset() { $('cot-on').checked = false; $('cot-amt').value = ''; $('cot-note').value = ''; $('cot-box').hidden = true; }

  function draft() {
    var pax = {}; PAX.forEach(function (p) { if (S.pax[p.key]) pax[p.key] = S.pax[p.key]; });
    var trip = { route_id: S.route.id, service_date: S.date, pax: pax }; var z = zone(); if (z) trip.zone = z;
    var body = { trips: [trip] };
    var put = function (k, v) { v = (v || '').trim(); if (v) body[k] = v; };
    put('lead_pax', $('f-lead').value); put('lead_nationality', $('f-nat').value); put('lead_phone', $('f-phone').value); put('lead_email', $('f-email').value);
    put('voucher_ref', $('f-voucher').value); put('notes', $('f-notes').value);
    if ($('g-other-on').checked) put('guide_other_lang', $('g-other').value);
    body.guide_english = $('g-en').checked; body.guide_russian = $('g-ru').checked; body.guide_chinese = $('g-zh').checked;
    if (S.mode === 'hotel') { put('pickup_area_id', $('f-area').value); put('hotel_name', $('f-hotel').value); put('room_number', $('f-room').value); }
    var cot = cotAmount();
    if (cot > 0) { body.cash_on_tour = { amount: cot }; var cn = $('cot-note').value.trim(); if (cn) body.cash_on_tour.note = cn; }
    return body;
  }
  /** What is still missing, in the agent's words, each with its step (1–4). The server checks again on save. */
  function missing() {
    var out = [], add = function (key, step) { out.push({ text: t(key), step: step }); };
    if (!S.route) add('m_trip', 1); else if (!S.date) add('m_date', 1);
    if (!paxTotal()) add('m_guest', 2);
    if (S.mode === 'hotel' && (!$('f-area').value || !$('f-hotel').value.trim())) add('m_hotel', 3);
    if (!$('f-lead').value.trim()) add('m_lead', 4);
    if (!$('f-nat').value.trim()) add('m_nat', 4);
    if (!($('g-en').checked || $('g-ru').checked || $('g-zh').checked || ($('g-other-on').checked && $('g-other').value.trim()))) add('m_guide', 4);
    var cot = cotAmount();
    if (cot !== null && !(cot > 0)) add('m_cot', 4);
    // §agentCotIndependent · collection instructions are independent of the server's net price.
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

  /** §agentUI · ticks steps 1–4 (cards and progress bar) and marks the first open one. */
  function renderSteps(todo) {
    var open = {}; todo.forEach(function (x) { open[x.step] = true; });
    var next = [1, 2, 3, 4].filter(function (n) { return open[n]; })[0];
    [1, 2, 3, 4].forEach(function (n) {
      $('step-' + n).classList.toggle('done', !open[n]);
      var li = document.querySelector('#progress li[data-step="' + n + '"]');
      li.classList.toggle('done', !open[n]); li.classList.toggle('next', n === next);
    });
  }
  function sumRow(icon, key, val) {
    return '<div class="sum-row"><span>' + (icon ? IC[icon] : '') + esc(t(key)) + '</span>' + (val ? '<b>' + val + '</b>' : '<b class="muted">–</b>') + '</div>';
  }
  /** Phone only: total + one button pinned to the bottom of the screen. */
  function renderBar(total, label, disabled, action) {
    var bar = $('mbar');
    bar.innerHTML = '<div class="mb-t"><small>' + esc(S.route ? S.route.name + (S.date ? ' · ' + fmtDate(S.date) : '') : t('no_total')) + '</small><b>' + total + '</b></div>'
      + '<button class="btn primary" id="mb-go"' + (disabled ? ' disabled' : '') + '>' + esc(label) + '</button>';
    $('mb-go').onclick = action;
  }

  function renderSummary() {
    var box = $('summary');
    if (S.done) {
      var b = S.done;
      box.innerHTML = '<div class="sum-done"><div class="tick">✓</div><b>' + esc(t('sent')) + '</b><br><div class="code">' + esc(b.code) + '</div>'
        + '<p class="sum-note">' + t('sent_note') + '</p>'
        + '<div class="sum-total"><span>' + esc(t('total')) + '</span><b>' + baht(b.total) + '</b></div>'
        + (b.cash_on_tour ? sumRow('', 'cot_pier', '<span class="num">' + baht(b.cash_on_tour.amount) + '</span>') : '')
        + '<button class="btn primary lg" id="again">' + esc(t('again')) + '</button></div>';
      var again = function () { S.done = null; S.date = null; ['f-lead', 'f-phone', 'f-email', 'f-voucher', 'f-notes', 'f-room'].forEach(function (id) { $(id).value = ''; }); cotReset(); if (S.route) renderCal(false); renderSummary(); goStep(1); };
      $('again').onclick = again;
      renderSteps([]); renderBar(baht(b.total), t('again'), false, again);
      return;
    }
    var q = S.quote, todo = missing(), guests = paxText(S.pax);
    var noPrice = q && q.warnings && q.warnings.some(function (w) { return w.code === 'no_rate' || w.code === 'not_offered'; });
    var totalTxt = q ? baht(q.total) : (S.route && S.date && paxTotal() && !S.quoteErr ? '…' : '–');
    var canSend = !todo.length && q && !noPrice && !S.busy;
    var ph = photoFor(S.route);
    var html = '<div class="sum"><div class="sum-hd' + (ph ? ' has-photo' : '') + '"' + (ph ? ' style="--photo:url(\'' + esc(ph) + '\')"' : '') + '><small>' + esc(t('ticket')) + ' · ' + esc(S.me ? S.me.agent.name : '') + '</small><h3>' + esc(S.route ? S.route.name : t('your_booking')) + '</h3>'
      + (S.date ? '<span class="sum-date">' + IC.date + esc(fmtDate(S.date)) + '</span>' : '') + '</div><div class="perf"></div><div class="sum-bd">'
      + (S.route ? '' : sumRow('trip', 'trip', '')) + (S.date ? '' : sumRow('date', 'date', ''))
      + sumRow('guests', 'guests', guests ? esc(guests) : '')
      + sumRow('pickup', 'pickup', esc(S.mode === 'self' ? t('no_transfer') : (pickedArea() ? areaLabel(pickedArea()) : t('hotel_pickup'))));
    if (q && q.add_on) html += sumRow('', 'add_ons', '<span class="num">' + baht(q.add_on) + '</span>');
    if (q && q.discount) html += sumRow('', 'discount', '<span class="num">' + baht(q.discount) + '</span>');
    html += '<div class="sum-total"><span>' + esc(t('total_rate')) + '</span><b>' + totalTxt + '</b></div>';
    var cotN = cotAmount();
    if (cotN > 0) {
      html += sumRow('', 'cot_pier', '<span class="num">' + baht(cotN) + '</span>');
      html += '<p class="sum-note">' + esc(t('cot_settlement')) + '</p>';
    }
    if (q && q.warnings) q.warnings.forEach(function (w) { html += '<div class="warn">' + esc(w.code === 'no_rate' || w.code === 'not_offered' ? t('no_price') : (lang === 'th' ? w.message || w.message_en : w.message_en || w.message)) + '</div>'; });
    if (S.quoteErr) html += '<div class="bad">' + esc(S.quoteErr) + '</div>';
    html += '<p class="sum-note">' + esc(t('sum_note')) + '</p>';
    if (todo.length) html += '<p class="todo-hd">' + esc(todo.length <= 2 ? t('almost') : t('todo_hd')) + '</p><ul class="todo">' + todo.map(function (x) { return '<li><button type="button" data-step="' + x.step + '">' + esc(x.text) + '</button></li>'; }).join('') + '</ul>';
    else html += '<p class="ready">' + IC.check + esc(t('ready')) + '</p>';
    html += '<button class="btn primary lg" id="submit"' + (canSend ? '' : ' disabled') + '>' + esc(S.busy ? t('sending') : t('send')) + '</button></div></div>';
    box.innerHTML = html;
    $('submit').onclick = submit;
    box.querySelectorAll('.todo button').forEach(function (b) { b.addEventListener('click', function () { goStep(b.dataset.step); }); });
    renderSteps(todo);
    // Phone: the button sends when all is ready, otherwise it takes the agent to the next thing to fill in.
    renderBar(totalTxt, S.busy ? t('sending') : (canSend ? t('send') : t('review')), S.busy,
      canSend ? submit : function () { if (todo.length) goStep(todo[0].step); else box.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }

  function submit() {
    if (S.busy || missing().length) return;
    if (imported && !window.confirm(t('ai_check'))) return;
    S.busy = true; renderSummary();
    var body = draft();
    bookingTools.upload().then(function (ids) { body.passport_documents = ids; return api('/v1/portal/bookings', { method: 'POST', body: body }); })
      .then(function (b) { resetReader(); bookingTools.committed(); bookingTools.reset(); S.done = b; toast(t('toast_sent', b.code)); loadMonth(true); })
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
          return '<tr data-i="' + i + '"><td class="code-c">' + esc(b.code) + (b.voucher_ref ? '<br><small>' + esc(b.voucher_ref) + '</small>' : '') + '</td><td class="dt">' + esc(fmtDate(tr.service_date)) + '</td><td class="tr">'
            + esc(routeName(tr.route_id)) + '</td><td class="ld">' + esc(b.lead_pax || '') + '</td><td class="r num px">' + paxOf(b) + '</td><td class="r num tt">' + baht(b.total) + '</td><td class="st">' + chip(b.status) + (b.status === 'confirmed' ? ' <span class="vc-pill">' + esc(t('vc_pill')) + '</span>' : '') + '<br><button type="button" class="btn ghost sm" data-details="' + i + '">' + esc(t('details')) + '</button></td></tr>';
        }).join('') + '</tbody></table>';
      $('list').querySelectorAll('tbody tr').forEach(function (row) { row.addEventListener('click', function () { var b = rows[+row.dataset.i]; if (b.status === 'confirmed') openVoucher(b.id); else openBooking(b.id); }); });
      $('list').querySelectorAll('[data-details]').forEach(function (button) { button.onclick = function (event) { event.stopPropagation(); openBooking(rows[+button.dataset.details].id); }; });
    }).catch(function (err) { if (seq === listSeq) $('list').innerHTML = '<p class="bad">' + esc(err.message) + '</p>'; });
  }
  // §agentUI · the travel-date filter shows dd/mm/yyyy whatever the browser's own date format; the native picker sits underneath.
  function listDates() { ['l-from', 'l-to'].forEach(function (id) { var v = $(id).value; $(id + '-t').textContent = v ? v.slice(8, 10) + '/' + v.slice(5, 7) + '/' + v.slice(0, 4) : 'dd/mm/yyyy'; }); }
  ['l-from', 'l-to'].forEach(function (id) {
    $(id).addEventListener('change', function () { listDates(); if ($('l-from').value && $('l-to').value) loadList(); });
    $(id).parentNode.addEventListener('click', function () { try { $(id).showPicker(); } catch (e) { $(id).focus(); } });
  });
  $('l-clear').addEventListener('click', function () { $('l-from').value = ''; $('l-to').value = ''; listDates(); loadList(); });

  function openBooking(id) {
    S.openId = id;
    api('/v1/portal/bookings/' + encodeURIComponent(id)).then(function (b) {
      if (S.openId !== id) return;
      var guides = [b.guide_english && t('g_en'), b.guide_russian && t('g_ru'), b.guide_chinese && t('g_zh'), b.guide_other_lang].filter(Boolean).join(', ');
      var trips = (b.trips || []).map(function (tr) {
        var pick = tr.pickup_time ? tr.pickup_time + (tr.pickup_time_end ? '–' + tr.pickup_time_end : '') : (tr.zone === 'NoTransfer' ? t('no_transfer') : t('pick_tbc'));
        return '<dt>' + esc(fmtDate(tr.service_date)) + '</dt><dd><b>' + esc(routeName(tr.route_id)) + '</b><br>' + esc(paxText(tr.pax || {})) + '<br><small>' + esc(t('pickup_at', pick)) + '</small></dd>';
      }).join('');
      $('modal-body').innerHTML = '<div class="m-hd"><small>' + esc(t('th_booking')) + '</small><h2 class="mono">' + esc(b.code) + '</h2>' + chip(b.status) + '</div><div class="m-bd"><dl class="kv">' + trips
        + '<dt>' + esc(t('k_lead')) + '</dt><dd>' + esc(b.lead_pax || '–') + (b.lead_nationality ? ' · ' + esc(b.lead_nationality) : '') + '</dd>'
        + '<dt>' + esc(t('k_contact')) + '</dt><dd>' + esc([b.lead_phone, b.lead_email].filter(Boolean).join(' · ') || '–') + '</dd>'
        + '<dt>' + esc(t('k_hotel')) + '</dt><dd>' + esc([b.hotel_name, b.room_number && t('room', b.room_number), b.pickup_area].filter(Boolean).join(' · ') || '–') + '</dd>'
        + '<dt>' + esc(t('k_guide')) + '</dt><dd>' + esc(guides || '–') + '</dd>'
        + '<dt>' + esc(t('k_ref')) + '</dt><dd>' + esc(b.voucher_ref || '–') + '</dd>'
        + '<dt>' + esc(t('k_notes')) + '</dt><dd>' + esc(b.notes || '–') + '</dd>'
        + '<dt>' + esc(t('k_total')) + '</dt><dd class="num"><b>' + baht(b.total) + '</b></dd>'
        + (b.cash_on_tour ? '<dt>' + esc(t('k_cot')) + '</dt><dd><span class="num">' + baht(b.cash_on_tour.amount) + '</span>' + (b.cash_on_tour.note ? ' · ' + esc(b.cash_on_tour.note) : '') + '</dd>' : '')
        + '<dt>' + esc(t('k_booked')) + '</dt><dd>' + esc(b.created_at ? new Date(b.created_at).toLocaleString(locale()) : '–') + '</dd></dl>'
        + '<h3>' + esc(t('passports')) + '</h3><ul class="passport-list">' + (b.passport_documents || []).map(function (file, i) {
          return '<li><span>' + esc(file.name) + '</span> <button type="button" class="btn ghost sm" data-passport="' + i + '">' + esc(t('download')) + '</button></li>';
        }).join('') + '</ul>'
        + (['pending_approval', 'confirmed'].indexOf(b.status) >= 0 ? '<button type="button" class="btn primary" id="edit-booking">' + esc(t('edit_booking')) + '</button>' : '')
        + '<p class="sum-note">' + esc(t('change_note')) + '</p></div>';
      $('modal-body').querySelectorAll('[data-passport]').forEach(function (button) { button.onclick = function () { downloadPassport(b.id, b.passport_documents[+button.dataset.passport]).catch(function (e) { toast(e.message, true); }); }; });
      if ($('edit-booking')) $('edit-booking').onclick = function () {
        bookingTools.edit(b, $('modal-body'), function (updated) {
          toast(t('edit_saved'));
          if (VC.v && VC.v.id === updated.id) { if (updated.status === 'confirmed') openVoucher(updated.id); else closeVoucher(); }
          openBooking(updated.id); loadList();
        },
          function () { openBooking(b.id); });
      };
      $('modal').hidden = false;
    }).catch(function (err) { toast(err.message, true); });
  }
  // ── §agentVoucher · a confirmed booking's voucher (the staff page's voucher, minus the staff box and activity) ──
  var VC = { v: null, mode: 'agent', seq: 0 };
  function openVoucher(id) {
    var seq = ++VC.seq;
    api('/v1/portal/bookings/' + encodeURIComponent(id) + '/voucher').then(function (v) {
      if (seq !== VC.seq) return;
      VC.v = v; $('vc').hidden = false; $('av').hidden = true; document.body.classList.add('vc-open'); window.scrollTo(0, 0); vcDraw();
    }).catch(function (err) { if (err.code === 'not_confirmed' || err.status === 404) openBooking(id); else toast(err.message, true); /* 404: a backend without the voucher yet */ });
  }
  function closeVoucher() { VC.seq++; VC.v = null; $('vc').hidden = true; document.body.classList.remove('vc-open'); if (S.me) $('av').hidden = false; }
  function vcDoc() { return window.laAgentVoucher.doc(VC.v, VC.mode); }
  function vcDraw() {
    if (!VC.v) return;
    $('vc-title').textContent = VC.v.voucher_ref || VC.v.code;
    $('vc-hold').innerHTML = vcDoc();
    var seg = function (m, a, b) { return '<button type="button" class="' + (VC.mode === m ? 'on' : '') + '" data-m="' + m + '"><b>' + esc(t(a)) + '</b><small>' + esc(t(b)) + '</small></button>'; };
    $('vc-side').innerHTML = '<div class="card vc-use"><h3>' + esc(t('vc_use')) + '</h3><p class="muted">' + esc(t('vc_use_sub')) + '</p>'
      + '<div class="vc-seg">' + seg('agent', 'vc_agent', 'vc_agent_sub') + seg('guest', 'vc_guest', 'vc_guest_sub') + '</div>'
      + '<button type="button" class="btn navy vc-big" data-a="copy">' + esc(t('vc_copy')) + '</button><p class="muted c">' + esc(t('vc_paste')) + '</p>'
      + '<div class="vc-3"><button type="button" class="btn ghost sm" data-a="png">' + esc(t('vc_png')) + '</button><button type="button" class="btn ghost sm" data-a="pdf">' + esc(t('vc_pdf')) + '</button>'
      + '<button type="button" class="btn ghost sm" data-a="print">' + esc(t('vc_print')) + '</button></div><p class="muted sm">' + esc(t('vc_note')) + '</p>'
      + '<button type="button" class="btn ghost" data-a="details">' + esc(t('details')) + '</button>'
      + '<p class="muted sm">' + esc(t('change_note')) + '</p></div>';
    $('vc-side').querySelectorAll('.vc-seg button').forEach(function (b) { b.onclick = function () { VC.mode = b.dataset.m; vcDraw(); }; });
    $('vc-side').querySelectorAll('[data-a]').forEach(function (b) { b.onclick = function () { ({ copy: vcCopy, png: vcPng, pdf: vcPdf, print: vcPrint, details: function () { openBooking(VC.v.id); } })[b.dataset.a](b); }; });
    vcFit();
  }
  /** The voucher is drawn 900px wide (as staff's): scaled down to fit a narrow screen, never up. */
  function vcFit() {
    var hold = $('vc-hold'), d = hold && hold.querySelector('.vc-doc'); if (!d) return;
    var s = Math.min(1, hold.clientWidth / 900);
    d.style.transform = s < 1 ? 'scale(' + s + ')' : ''; d.style.transformOrigin = 'top left';
    hold.style.height = s < 1 ? Math.ceil(d.offsetHeight * s) + 'px' : '';
  }
  window.addEventListener('resize', function () { if (!$('vc').hidden) vcFit(); });
  $('vc-back').addEventListener('click', closeVoucher);
  function vcLoad(id, src, ready) {
    return new Promise(function (res, rej) {
      if (ready()) { res(); return; }
      var s = document.getElementById(id);
      if (!s) { s = document.createElement('script'); s.id = id; s.src = src; document.body.appendChild(s); }
      s.addEventListener('load', function () { ready() ? res() : rej(new Error('library did not start')); });
      s.addEventListener('error', function () { try { s.remove(); } catch (e) {} rej(new Error('could not load the image library (internet needed)')); });
    });
  }
  function vcFileName(ext) { return String(VC.v.voucher_ref || VC.v.code || 'booking').replace(/[^A-Za-z0-9._-]+/g, '-') + '-' + VC.mode + '-copy.' + ext; }
  /** Off-screen at a fixed width: the same picture on every screen (staff page's bkVcCanvas). */
  function vcCanvas() {
    return vcLoad('vc-h2c', 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', function () { return !!window.html2canvas; }).then(function () {
      var host = document.createElement('div');
      host.style.cssText = 'position:fixed;left:-99999px;top:0;width:948px;background:#fff;padding:24px;box-sizing:border-box;z-index:-1';
      host.innerHTML = vcDoc(); document.body.appendChild(host);
      var wait = document.fonts && document.fonts.ready ? document.fonts.ready.catch(function () {}) : Promise.resolve();
      return wait.then(function () { return window.html2canvas(host, { scale: 2, backgroundColor: '#ffffff', useCORS: true, logging: false, windowWidth: 1000 }); })
        .then(function (c) { host.remove(); return c; }, function (e) { host.remove(); throw e; });
    });
  }
  function vcBlob() { return vcCanvas().then(function (c) { return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res(b) : rej(new Error('empty image')); }, 'image/png'); }); }); }
  function vcDownload(blob, name) { var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000); }
  function vcFlash(btn, key) {
    if (!btn) return; var old = btn.getAttribute('data-lbl') || btn.textContent; btn.setAttribute('data-lbl', old); btn.textContent = t(key); btn.disabled = key === 'vc_working';
    if (key !== 'vc_working') setTimeout(function () { btn.textContent = old; btn.disabled = false; }, 1600);
  }
  function vcFail(btn, e) { vcFlash(btn, 'vc_failed'); toast(t('vc_err', (e && e.message) || e), true); }
  function vcCopy(btn) {
    vcFlash(btn, 'vc_working');
    var p = vcBlob();
    var toFile = function () { p.then(function (b) { vcDownload(b, vcFileName('png')); vcFlash(btn, 'vc_saved_file'); toast(t('vc_no_clip')); }, function (e) { vcFail(btn, e); }); };
    try {
      if (navigator.clipboard && window.ClipboardItem) navigator.clipboard.write([new ClipboardItem({ 'image/png': p })]).then(function () { vcFlash(btn, 'vc_copied'); }, toFile);
      else toFile();
    } catch (e) { toFile(); }
  }
  function vcPng(btn) { vcFlash(btn, 'vc_working'); vcBlob().then(function (b) { vcDownload(b, vcFileName('png')); vcFlash(btn, 'vc_saved'); }, function (e) { vcFail(btn, e); }); }
  function vcPdf(btn) {
    vcFlash(btn, 'vc_working');
    Promise.all([vcCanvas(), vcLoad('vc-jspdf', 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', function () { return !!(window.jspdf && window.jspdf.jsPDF); })]).then(function (r) {
      var c = r[0], pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      var W = 190, H = W * c.height / c.width; if (H > 277) { W = W * 277 / H; H = 277; }   // one A4 page: a long voucher shrinks to fit
      pdf.addImage(c.toDataURL('image/jpeg', 0.92), 'JPEG', (210 - W) / 2, 10, W, H);
      pdf.save(vcFileName('pdf')); vcFlash(btn, 'vc_saved');
    }, function (e) { vcFail(btn, e); });
  }
  function vcPrint() {
    var w = window.open('', '_blank'); if (!w) { toast(t('vc_popup'), true); return; }
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + esc(vcFileName('').replace(/\.$/, '')) + '</title>'
      + '<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=DM+Sans:ital,wght@0,400;0,500;0,600;0,700;0,800;1,400&family=Noto+Sans+Thai:wght@400;500;600;700&display=swap" rel="stylesheet">'
      + '<style>@page{size:A4;margin:10mm}body{margin:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}.vc-doc{margin:0 auto;zoom:.8}</style></head><body>'
      + vcDoc() + '<scr' + 'ipt>window.onload=function(){ setTimeout(function(){ window.print(); },400); };</scr' + 'ipt></body></html>');
    w.document.close(); w.focus();
  }

  function closeModal() { if (!bookingTools.closeEdit()) return; $('modal').hidden = true; S.openId = null; }
  $('modal-x').addEventListener('click', closeModal);
  $('modal').addEventListener('click', function (e) { if (e.target === $('modal')) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if (!$('modal').hidden) closeModal(); else if (!$('vc').hidden) closeVoucher(); });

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
          return '<button type="button" class="av-row" data-id="' + esc(r.id) + '"' + (lowSeats(r) ? ' disabled aria-disabled="true"' : '') + '><span class="av-name"><b>' + esc(r.name) + '</b>' + (price ? '<small class="num">' + esc(price) + '</small>' : '') + '</span>'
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
    if (AV.data && AV.data.rows.some(function (x) { return x.id === id && lowSeats(x); })) return;
    var r = S.routes.find(function (x) { return x.id === id; }); if (!r) return;
    var date = bkkTomorrow(), p = date.split('-');
    showTab('book');
    S.route = r; S.date = date; S.anchor = date; S.days = {}; S.loaded = {}; S.done = null; S.month = new Date(+p[0], +p[1] - 1, 1);
    if (!S.rFrom) { S.rFrom = tomorrow(); S.rTo = addDays(S.rFrom, 29); }
    renderRoutes(); loadMonth(); loadAreas(); renderSummary(); requote();
    AV.open = false; avDraw();
    var cal = $('cal'); if (cal && cal.scrollIntoView) cal.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  function avStart() {
    AV.seq++; AV.data = null; AV.failed = false; AV.prices = {}; // §agentAvail · on a phone the card would cover the page: start with the bubble only (tap it to open).
    AV.open = false; // §agentAiry · starts as the bubble on every screen, so the card does not cover the trip ticket (tap it to open)
    $('av').hidden = false; avLoad();
  }
  $('av-btn').addEventListener('click', function () { AV.open = !AV.open; avLoad(); });

  // Refresh open pickers at the Bangkok 08:00 / 21:00 boundary, including after a sleeping tab wakes.
  var lowSeatWindow = lowSeatHours(), lowSeatTimer;
  function refreshLowSeatWindow() {
    clearTimeout(lowSeatTimer);
    var active = lowSeatHours();
    if (active !== lowSeatWindow && S.me) {
      if (S.date && lowSeats(S.days[S.date])) { S.date = null; renderSummary(); requote(); }
      if (S.route) renderCal(S.daysLoading);
      avDraw();
    }
    lowSeatWindow = active;
    var hourMs = 3600000, dayMs = 24 * hourMs, localMs = (Date.now() + 7 * hourMs) % dayMs;
    var next = localMs < 8 * hourMs ? 8 * hourMs : localMs < 21 * hourMs ? 21 * hourMs : dayMs + 8 * hourMs;
    lowSeatTimer = setTimeout(refreshLowSeatWindow, next - localMs);
  }
  window.addEventListener('focus', refreshLowSeatWindow);
  refreshLowSeatWindow();

  // ── §agentCharts · small SVG charts for the Dashboard: one series per chart (one hue, the current period in navy),
  //    hairline grid, ≤24px columns with a 4px rounded top, a tooltip on hover/focus, values also in the tables below. ──
  Object.assign(L.en, {
    m_guests: 'Guests', m_bookings: 'Bookings', m_value: 'Value', st_title: 'This month by status', st_none: 'No bookings this month yet.',
    ch_by: 'Show', tr_sub2: 'By travel month · confirmed and waiting', st_tot: '{0} bookings', top_sub: 'By guests, travel this month', rep_chart: '{0} per {1}', per_day: 'day', per_month: 'month', ch_tap: 'Tap a column to open it',
  });
  Object.assign(L.th, {
    m_guests: 'ผู้เดินทาง', m_bookings: 'การจอง', m_value: 'ยอดเงิน', st_title: 'สถานะการจองเดือนนี้', st_none: 'เดือนนี้ยังไม่มีการจอง',
    ch_by: 'แสดง', tr_sub2: 'ตามเดือนเดินทาง · ยืนยันแล้วและรอยืนยัน', st_tot: '{0} การจอง', top_sub: 'เรียงตามจำนวนผู้เดินทาง เดินทางเดือนนี้', rep_chart: '{0} ราย{1}', per_day: 'วัน', per_month: 'เดือน', ch_tap: 'แตะแท่งกราฟเพื่อดูรายละเอียด',
  });
  var SVGNS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, a) { var e = document.createElementNS(SVGNS, tag); for (var k in a) e.setAttribute(k, a[k]); return e; }
  /** Round axis: 4 or 5 steps of 1, 2, 2.5 or 5 ×10ⁿ, whichever reaches the top value with the least headroom. */
  function niceScale(v) {
    if (v <= 0) return { max: 4, n: 4 };
    var best = null;
    [4, 5].forEach(function (n) {
      var raw = v / n, p = Math.pow(10, Math.floor(Math.log10(raw))), f = raw / p;
      var step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p;
      if (step < 1) step = 1;
      if (!best || step * n < best.max) best = { max: step * n, n: n };
    });
    return best;
  }
  function compact(n) { return n >= 1e6 ? (n / 1e6).toFixed(n % 1e6 ? 1 : 0) + 'M' : n >= 1e4 ? Math.round(n / 1e3) + 'K' : n >= 1e3 ? (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K' : String(Math.round(n)); }
  /**
   * Column chart drawn at the host's real width (redrawn on resize).
   * pts: [{ key, x (axis label or ''), v, tip: [main, sub], now }], o: { fmt(v) for the cap label, money (axis ticks in ฿), onPick(key) }
   */
  function colChart(host, pts, o) {
    if (host._ro) host._ro.disconnect();
    var tipBox = document.createElement('div'); tipBox.className = 'ch-tip'; tipBox.hidden = true;
    function draw() {
      var W = host.clientWidth, H = host.clientHeight || 220; if (!W) return;
      host.textContent = ''; host.appendChild(tipBox);
      var padL = 44, padR = 8, padT = 22, padB = 26, iw = W - padL - padR, ih = H - padT - padB;
      var sc = niceScale(Math.max.apply(null, pts.map(function (p) { return p.v; }).concat([0]))), max = sc.max;
      var svg = svgEl('svg', { width: W, height: H, viewBox: '0 0 ' + W + ' ' + H, role: 'img' });
      for (var g = 0; g <= sc.n; g++) {
        var y = padT + ih - ih * g / sc.n;
        svg.appendChild(svgEl('line', { x1: padL, x2: W - padR, y1: y, y2: y, 'class': g ? 'ch-grid' : 'ch-base' }));
        var tl = svgEl('text', { x: padL - 8, y: y + 4, 'class': 'ch-tick', 'text-anchor': 'end' }); tl.textContent = (o.money ? '฿' : '') + compact(max * g / sc.n); svg.appendChild(tl);
      }
      var slot = iw / pts.length, bw = Math.max(3, Math.min(24, slot * 0.62)), every = pts.length > 16 ? (W < 520 ? 7 : 5) : 1;
      var best = pts.reduce(function (m, p, i) { return p.v > pts[m].v ? i : m; }, 0);
      pts.forEach(function (p, i) {
        var cx = padL + slot * i + slot / 2, h = p.v ? Math.max(2, ih * p.v / max) : 0, x = cx - bw / 2, y = padT + ih - h, r = Math.min(4, bw / 2, h);
        var g2 = svgEl('g', { 'class': 'ch-col' + (p.now ? ' now' : '') + (o.onPick && p.v ? ' pick' : ''), tabindex: p.v ? 0 : -1, 'aria-label': p.tip.join(' · ') });
        g2.appendChild(svgEl('rect', { x: padL + slot * i, y: padT, width: slot, height: ih + padB, 'class': 'ch-hit' }));
        if (h) g2.appendChild(svgEl('path', { d: 'M' + x + ',' + (padT + ih) + 'V' + (y + r) + 'Q' + x + ',' + y + ' ' + (x + r) + ',' + y + 'H' + (x + bw - r) + 'Q' + (x + bw) + ',' + y + ' ' + (x + bw) + ',' + (y + r) + 'V' + (padT + ih) + 'Z', 'class': 'ch-bar' }));
        if (p.x && (i % every === 0 || p.now || i === pts.length - 1 && every === 1)) { var xl = svgEl('text', { x: cx, y: H - 8, 'class': 'ch-x' + (p.now ? ' now' : ''), 'text-anchor': 'middle' }); xl.textContent = p.x; g2.appendChild(xl); }
        // one number per column, and only where it matters: the busiest period and the current one
        if (p.v && (i === best || p.now) && slot >= 26) { var vl = svgEl('text', { x: cx, y: y - 6, 'class': 'ch-cap', 'text-anchor': 'middle' }); vl.textContent = o.fmt(p.v); g2.appendChild(vl); }
        var show = function () {
          tipBox.textContent = ''; var b = document.createElement('b'); b.textContent = p.tip[0]; tipBox.appendChild(b);
          p.tip.slice(1).forEach(function (line) { var sm = document.createElement('small'); sm.textContent = line; tipBox.appendChild(sm); });
          tipBox.hidden = false; var tw = tipBox.offsetWidth; tipBox.style.left = Math.max(0, Math.min(W - tw, cx - tw / 2)) + 'px'; tipBox.style.top = Math.max(0, y - tipBox.offsetHeight - 10) + 'px';
        };
        g2.addEventListener('pointerenter', show); g2.addEventListener('focus', show);
        g2.addEventListener('pointerleave', function () { tipBox.hidden = true; }); g2.addEventListener('blur', function () { tipBox.hidden = true; });
        if (o.onPick && p.v) { g2.addEventListener('click', function () { o.onPick(p.key); }); g2.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); o.onPick(p.key); } }); }
        svg.appendChild(g2);
      });
      host.insertBefore(svg, tipBox);
    }
    host._ro = new ResizeObserver(draw); host._ro.observe(host); draw();
  }
  /** Sparkline for a KPI tile: the months in a quiet blue, the current month as a navy dot. */
  function spark(vals) {
    if (!vals.length || Math.max.apply(null, vals) <= 0) return '';
    var W = 120, H = 34, max = Math.max.apply(null, vals), step = W / Math.max(1, vals.length - 1);
    var pts = vals.map(function (v, i) { return [Math.round(i * step * 10) / 10, Math.round((H - 4 - (H - 8) * v / max) * 10) / 10]; });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0] + ',' + p[1]; }).join(''), last = pts[pts.length - 1];
    return '<svg class="spark" viewBox="-4 0 ' + (W + 8) + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + line + 'L' + last[0] + ',' + H + 'L0,' + H + 'Z" class="sp-a"/><path d="' + line + '" class="sp-l"/><circle cx="' + last[0] + '" cy="' + last[1] + '" r="4" class="sp-d"/></svg>';
  }
  function metricSeg(id, cur) {
    return '<div class="mseg" role="tablist" aria-label="' + esc(t('ch_by')) + '" id="' + id + '">' + ['guests', 'bookings', 'value'].map(function (k) { return '<button type="button" role="tab" data-m="' + k + '" class="' + (cur === k ? 'on' : '') + '">' + esc(t('m_' + k)) + '</button>'; }).join('') + '</div>';
  }
  function routeByName(name) { return (S.routes || []).find(function (r) { return r.name === name; }); }
  function tripThumb(name, id) {
    var r = id ? (S.routes || []).find(function (x) { return x.id === id; }) : routeByName(name), ph = r ? photoFor(r) : '';
    return ph ? '<span class="thumb"><img src="' + esc(ph) + '" alt="" loading="lazy" onerror="this.remove()"></span>' : '<span class="thumb ic">' + IC.boat + '</span>';
  }
  var KIC = {
    bk: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    gs: IC.guests.replace('width="15" height="15"', 'width="20" height="20"'),
    val: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><rect x="2.5" y="6" width="19" height="13" rx="3"/><circle cx="12" cy="12.5" r="2.6"/><path d="M6 9.5h.01M18 15.5h.01"/></svg>',
    wt: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  };

  // ── §agentDash · Dashboard: the agent's own figures, counted by GET /v1/portal/dashboard (this page only draws them) ──
  Object.assign(L.en, {
    tab_dash: 'Dashboard', dash_refresh: 'Refresh', dash_sub: 'Your bookings at a glance · travel in {0}',
    k_bookings: 'Bookings this month', k_guests: 'Guests this month', k_value: 'Value at your rate', k_waiting: 'Waiting for confirmation',
    k_split: '{0} confirmed · {1} waiting', k_cxl: '{0} cancelled', k_waiting_sub: 'All upcoming travel dates', k_see: 'See in My bookings →',
    vs: 'vs {0}', same: 'same as {0}',
    up_title: 'Next {0} days', up_sub: 'Your guests travelling soon', up_none: 'No trips in the next {0} days.', up_more: '+{0} more in My bookings',
    tr_title: 'Last 6 months', tr_sub: 'Guests by travel month (confirmed and waiting)', tr_tip: '{0} bookings · {1} guests · {2}',
    top_title: 'Top trips this month', top_none: 'No bookings this month yet.', top_row: '{0} bookings · {1} guests',
    g_n: '{0} guests', g_1: '1 guest', dash_book: 'Make a booking',
  });
  Object.assign(L.th, {
    tab_dash: 'แดชบอร์ด', dash_refresh: 'รีเฟรช', dash_sub: 'ภาพรวมการจองของคุณ · เดินทางเดือน {0}',
    k_bookings: 'การจองเดือนนี้', k_guests: 'ผู้เดินทางเดือนนี้', k_value: 'ยอดรวมตามราคาสัญญา', k_waiting: 'รอยืนยัน',
    k_split: 'ยืนยันแล้ว {0} · รอยืนยัน {1}', k_cxl: 'ยกเลิก {0}', k_waiting_sub: 'ทุกวันเดินทางที่จะถึง', k_see: 'ดูในรายการจองของฉัน →',
    vs: 'เทียบกับ {0}', same: 'เท่ากับ {0}',
    up_title: '{0} วันข้างหน้า', up_sub: 'ลูกค้าของคุณที่จะเดินทางเร็วๆ นี้', up_none: 'ไม่มีทริปใน {0} วันข้างหน้า', up_more: 'อีก {0} รายการ ในรายการจองของฉัน',
    tr_title: '6 เดือนล่าสุด', tr_sub: 'จำนวนผู้เดินทางตามเดือนเดินทาง (ยืนยันแล้วและรอยืนยัน)', tr_tip: '{0} การจอง · {1} คน · {2}',
    top_title: 'ทริปยอดนิยมเดือนนี้', top_none: 'เดือนนี้ยังไม่มีการจอง', top_row: '{0} การจอง · {1} คน',
    g_n: '{0} คน', g_1: '1 คน', dash_book: 'จองทริป',
  });
  var DASH = { data: null, seq: 0, err: '', metric: 'guests' };
  function dashLoad() {
    var seq = ++DASH.seq;
    if (!DASH.data) { DASH.err = ''; dashDraw(); }
    api('/v1/portal/dashboard').then(function (d) { if (seq !== DASH.seq) return; DASH.data = d; DASH.err = ''; dashDraw(); })
      .catch(function (err) { if (seq !== DASH.seq) return; DASH.err = err.message; dashDraw(); });
  }
  $('dash-refresh').addEventListener('click', dashLoad);
  function monthName(ym, long) { return new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1).toLocaleDateString(locale(), long ? { month: 'long', year: 'numeric' } : { month: 'short' }); }
  function guestsTxt(n) { return n === 1 ? t('g_1') : t('g_n', n); }
  function dashDraw() {
    var box = $('dash'), d = DASH.data;
    if (!d) { $('dash-sub').textContent = ''; box.innerHTML = DASH.err ? '<div class="card"><p class="bad">' + esc(DASH.err) + '</p></div>' : '<div class="card"><p class="empty">' + esc(t('loading_list')) + '</p></div>'; return; }
    var cur = d.this_month, last = d.last_month, lastName = monthName(d.months[d.months.length - 2].month, false);
    $('dash-sub').textContent = t('dash_sub', monthName(d.month, true));
    var delta = function (now, before, fmt) {
      var diff = now - before;
      if (!now && !before) return '';
      if (!diff) return '<span class="dl">' + esc(t('same', lastName)) + '</span>';
      return '<span class="dl ' + (diff > 0 ? 'up' : 'down') + '">' + (diff > 0 ? '▲ ' : '▼ ') + esc(fmt(Math.abs(diff))) + ' ' + esc(t('vs', lastName)) + '</span>';
    };
    var plain = function (n) { return String(n); };
    var series = function (k) { return d.months.map(function (m) { return m[k] || 0; }); };
    var kpi = function (ic, label, value, foot, sp, extra) {
      return '<div class="kpi' + (extra ? ' ' + extra : '') + '"><span class="kpi-top"><span class="kpi-ic">' + ic + '</span><span class="kpi-l">' + esc(label) + '</span></span>'
        + '<span class="kpi-mid"><b class="kpi-v">' + value + '</b>' + (sp || '') + '</span><span class="kpi-f">' + foot + '</span></div>';
    };
    var html = '<div class="kpis">'
      + kpi(KIC.bk, t('k_bookings'), esc(cur.bookings), delta(cur.bookings, last.bookings, plain) + '<small>' + esc(t('k_split', cur.confirmed, cur.pending)) + (cur.cancelled ? ' · ' + esc(t('k_cxl', cur.cancelled)) : '') + '</small>', spark(series('bookings')))
      + kpi(KIC.gs, t('k_guests'), esc(cur.guests), delta(cur.guests, last.guests, plain), spark(series('guests')))
      + kpi(KIC.val, t('k_value'), esc(baht(cur.value)), delta(cur.value, last.value, baht), spark(series('value')), 'hero')
      + '<button type="button" class="kpi kpi-btn' + (d.pending_total ? ' wait' : '') + '" id="dash-wait"><span class="kpi-top"><span class="kpi-ic">' + KIC.wt + '</span><span class="kpi-l">' + esc(t('k_waiting')) + '</span></span><span class="kpi-mid"><b class="kpi-v">' + esc(d.pending_total) + '</b></span><span class="kpi-f"><small>' + esc(t('k_waiting_sub')) + '</small><small class="lnk">' + esc(t('k_see')) + '</small></span></button>'
      + '</div>';
    // This month by status: one whole split into parts (thin segmented bar), named in the legend with counts
    var stParts = [['confirmed', cur.confirmed, 'ok'], ['pending', cur.pending, 'wait'], ['cancelled', cur.cancelled || 0, 'off']], stTot = cur.confirmed + cur.pending + (cur.cancelled || 0);
    var status = '<div class="card dash-st"><div class="dash-hd"><div><h2>' + esc(t('st_title')) + '</h2></div><b class="st-tot">' + esc(t('st_tot', stTot)) + '</b></div>'
      + (stTot ? '<div class="segbar" role="img" aria-label="' + esc(stParts.map(function (p) { return t('st_' + p[0]) + ' ' + p[1]; }).join(', ')) + '">' + stParts.filter(function (p) { return p[1]; }).map(function (p) { return '<span class="sg ' + p[2] + '" style="flex-grow:' + p[1] + '"></span>'; }).join('') + '</div>'
        + '<ul class="st-lg">' + stParts.map(function (p) { return '<li class="' + p[2] + '"><i></i><span>' + esc(t('st_' + p[0])) + '</span><b class="num">' + p[1] + '</b><small>' + (stTot ? Math.round(p[1] / stTot * 100) : 0) + '%</small></li>'; }).join('') + '</ul>'
        : '<p class="empty">' + esc(t('st_none')) + '</p>') + '</div>';
    // Upcoming trips
    var up = '<div class="card dash-up"><div class="dash-hd"><div><h2>' + esc(t('up_title', d.upcoming_days)) + '</h2><p class="muted">' + esc(t('up_sub')) + '</p></div></div>';
    if (!d.upcoming.length) up += '<p class="empty">' + esc(t('up_none', d.upcoming_days)) + '</p><div class="c"><button type="button" class="btn primary" id="dash-book">' + esc(t('dash_book')) + '</button></div>';
    else {
      up += '<ul class="up-list">' + d.upcoming.map(function (u, i) {
        var p = u.service_date.split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
        var pick = u.pickup_time || (u.zone === 'NoTransfer' ? t('no_transfer') : t('pick_tbc'));
        return '<li><button type="button" data-i="' + i + '"><span class="up-d"><small>' + esc(dt.toLocaleDateString(locale(), { weekday: 'short' })) + '</small><b>' + dt.getDate() + '</b><small>' + esc(dt.toLocaleDateString(locale(), { month: 'short' })) + '</small></span>'
          + '<span class="up-m"><b>' + esc(u.route_name) + '</b><small>' + esc([u.lead_pax, guestsTxt(u.guests)].filter(Boolean).join(' · ')) + '</small><small>' + IC.pickup + ' ' + esc(pick) + '</small></span>'
          + '<span class="up-r">' + chip(u.status) + '<small class="mono">' + esc(u.code) + '</small></span></button></li>';
      }).join('') + '</ul>';
      if (d.upcoming_total > d.upcoming.length) up += '<p class="muted c"><button type="button" class="lnk-btn" id="dash-more">' + esc(t('up_more', d.upcoming_total - d.upcoming.length)) + '</button></p>';
    }
    up += '</div>';
    // Last 6 months: one series at a time (guests, bookings or value), one hue, the current month in navy; tooltip has all three.
    var trend = '<div class="card dash-tr"><div class="dash-hd"><div><h2>' + esc(t('tr_title')) + '</h2><p class="muted">' + esc(t('m_' + DASH.metric)) + ' · ' + esc(t('tr_sub2')) + '</p></div>' + metricSeg('dash-m', DASH.metric) + '</div><div class="chart" id="dash-chart"></div></div>';
    var topMax = Math.max.apply(null, d.top_routes.map(function (r) { return r.guests; }).concat([1]));
    var top = '<div class="card dash-top"><div class="dash-hd"><div><h2>' + esc(t('top_title')) + '</h2><p class="muted">' + esc(t('top_sub')) + '</p></div></div>'
      + (d.top_routes.length ? '<ol class="top-list rich">' + d.top_routes.map(function (r, i) {
        return '<li>' + tripThumb(r.name, r.route_id) + '<span class="top-body"><span class="top-n">' + esc(r.name) + '</span><span class="top-b"><span style="width:' + Math.max(2, Math.round(r.guests / topMax * 100)) + '%"></span></span></span><span class="top-c"><b class="num">' + esc(guestsTxt(r.guests)) + '</b><small>' + esc(t('top_row', r.bookings, r.guests).split(' · ')[0]) + '</small></span></li>';
      }).join('') + '</ol>' : '<p class="empty">' + esc(t('top_none')) + '</p>') + '</div>';
    box.innerHTML = html + '<div class="dash-grid"><div>' + trend + up + '</div><div>' + status + top + '</div></div>';
    var mFmt = { guests: String, bookings: String, value: function (v) { return '฿' + compact(v); } };
    colChart($('dash-chart'), d.months.map(function (m) {
      return { key: m.month, x: monthName(m.month, false), v: m[DASH.metric] || 0, now: m.month === d.month, tip: [monthName(m.month, true), t('tr_tip', m.bookings, m.guests, baht(m.value))] };
    }), { fmt: mFmt[DASH.metric], money: DASH.metric === 'value' });
    $('dash-m').querySelectorAll('button').forEach(function (b) { b.onclick = function () { DASH.metric = b.dataset.m; dashDraw(); }; });
    $('dash-wait').onclick = function () { $('l-from').value = ''; $('l-to').value = ''; listDates(); showTab('list'); };
    if ($('dash-book')) $('dash-book').onclick = function () { showTab('book'); };
    if ($('dash-more')) $('dash-more').onclick = function () { showTab('list'); };
    box.querySelectorAll('.up-list button').forEach(function (b) { b.addEventListener('click', function () { var u = d.upcoming[+b.dataset.i]; if (u.status === 'confirmed') openVoucher(u.id); else openBooking(u.id); }); });
  }

  // ── §agentReport · the agent's own bookings, trips and totals per day or per month (GET /v1/portal/dashboard/report) ──
  Object.assign(L.en, {
    rep_title: 'Bookings report', rep_sub: 'Your bookings, trips and totals by travel date (confirmed and waiting)',
    rep_day: 'Daily', rep_month: 'Monthly', rep_all: 'All trips', rep_csv: 'Download CSV', rep_hide: 'Hide days with no bookings',
    rep_bookings: 'Bookings', rep_guests: 'Guests', rep_total: 'Total', rep_trips: 'Trips', rep_date: 'Date', rep_mon: 'Month',
    rep_split: '{0} confirmed · {1} waiting', rep_none: 'No bookings in this period.', rep_by_trip: 'By trip', rep_share: 'Share',
    rep_prev: 'Previous', rep_next: 'Next', rep_day_tip: 'Tap a day to see its bookings', rep_mon_tip: 'Tap a month to see it day by day',
    rep_range: 'Date range', rr_this: 'This month', rr_last30: 'Last 30 days', rr_next30: 'Next 30 days', rr_3m: 'Last 3 months', rr_year: 'This year', rr_max: 'Up to 12 months at a time',
  });
  Object.assign(L.th, {
    rep_title: 'รายงานการจอง', rep_sub: 'จำนวนการจอง ทริป และยอดเงินรวมของคุณ ตามวันเดินทาง (ยืนยันแล้วและรอยืนยัน)',
    rep_day: 'รายวัน', rep_month: 'รายเดือน', rep_all: 'ทุกทริป', rep_csv: 'ดาวน์โหลด CSV', rep_hide: 'ซ่อนวันที่ไม่มีการจอง',
    rep_bookings: 'การจอง', rep_guests: 'ผู้เดินทาง', rep_total: 'ยอดรวม', rep_trips: 'ทริป', rep_date: 'วันที่', rep_mon: 'เดือน',
    rep_split: 'ยืนยันแล้ว {0} · รอยืนยัน {1}', rep_none: 'ไม่มีการจองในช่วงนี้', rep_by_trip: 'แยกตามทริป', rep_share: 'สัดส่วน',
    rep_prev: 'ก่อนหน้า', rep_next: 'ถัดไป', rep_day_tip: 'แตะวันที่เพื่อดูรายการจอง', rep_mon_tip: 'แตะเดือนเพื่อดูแบบรายวัน',
    rep_range: 'ช่วงวันที่', rr_this: 'เดือนนี้', rr_last30: '30 วันที่ผ่านมา', rr_next30: '30 วันข้างหน้า', rr_3m: '3 เดือนล่าสุด', rr_year: 'ปีนี้', rr_max: 'เลือกได้ครั้งละไม่เกิน 12 เดือน',
  });
  var REP = { by: 'day', month: null, year: null, route: '', hideEmpty: true, data: null, err: '', seq: 0, metric: 'value' };
  // §agentRepRange · a from–to range: the server reports one month (by day) per call, so the page asks for each month
  // the range touches and keeps only the days inside it. Up to 62 days it shows days; longer, it adds the days up per month.
  function repRangeLoad(seq) {
    var months = [], d = parseD(REP.from.slice(0, 8) + '01'), end = parseD(REP.to);
    for (; d <= end; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) months.push(ymd(d).slice(0, 7));
    REP.loading = true; repDraw();
    Promise.all(months.map(function (m) {
      var qs = new URLSearchParams({ by: 'day', month: m }); if (REP.route) qs.set('route_id', REP.route);
      return api('/v1/portal/dashboard/report?' + qs);
    })).then(function (list) {
      if (seq !== REP.seq) return;
      var days = [], routes = {}, tot = { bookings: 0, confirmed: 0, pending: 0, guests: 0, value: 0 };
      list.forEach(function (r) { (r.rows || []).forEach(function (x) { if (x.period >= REP.from && x.period <= REP.to) days.push(x); }); });
      days.forEach(function (x) {
        ['bookings', 'confirmed', 'pending', 'guests', 'value'].forEach(function (k) { tot[k] += x[k] || 0; });
        (x.routes || []).forEach(function (s) {
          var key = s.route_id || s.name, o = routes[key] = routes[key] || { route_id: s.route_id, name: s.name, bookings: 0, guests: 0, value: 0 };
          o.bookings += s.bookings || 0;
          // a day's guests and value split over its trips by bookings, unless the row gives them per trip
          o.guests += s.guests != null ? s.guests : x.bookings ? Math.round(x.guests * (s.bookings || 0) / x.bookings) : 0;
          o.value += s.value != null ? s.value : x.bookings ? x.value * (s.bookings || 0) / x.bookings : 0;
        });
      });
      var rows = days;
      var spanDays = Math.round((parseD(REP.to) - parseD(REP.from)) / 864e5) + 1;
      if (spanDays > 62) {
        var per = {};
        days.forEach(function (x) {
          var m = x.period.slice(0, 7), o = per[m] = per[m] || { period: m, bookings: 0, confirmed: 0, pending: 0, guests: 0, value: 0, routes: [], _r: {} };
          ['bookings', 'confirmed', 'pending', 'guests', 'value'].forEach(function (k) { o[k] += x[k] || 0; });
          (x.routes || []).forEach(function (s) { var k = s.route_id || s.name; o._r[k] = o._r[k] || { route_id: s.route_id, name: s.name, bookings: 0 }; o._r[k].bookings += s.bookings || 0; });
        });
        rows = months.map(function (m) { var o = per[m] || { period: m, bookings: 0, confirmed: 0, pending: 0, guests: 0, value: 0, _r: {} }; o.routes = Object.keys(o._r).map(function (k) { return o._r[k]; }); delete o._r; return o; });
      }
      var rl = Object.keys(routes).map(function (k) { routes[k].value = Math.round(routes[k].value); return routes[k]; }).sort(function (a, b) { return b.value - a.value || b.bookings - a.bookings; });
      REP.data = { by: spanDays > 62 ? 'month' : 'day', range: true, rows: rows, totals: tot, routes: rl }; REP.err = ''; REP.loading = false; repDraw();
    }).catch(function (err) { if (seq !== REP.seq) return; REP.err = err.message; REP.loading = false; repDraw(); });
  }
  function repSetRange(from, to) {
    if (!from) return;
    if (!to || to < from) to = from;
    var cap = ymd(new Date(+from.slice(0, 4) + 1, +from.slice(5, 7) - 1, +from.slice(8, 10) - 1));
    if (to > cap) { to = cap; toast(t('rr_max')); }
    REP.from = from; REP.to = to; repLoad();
  }
  function repPreset(k) {
    var td = bkkToday(), y = td.slice(0, 4), m = td.slice(0, 7);
    if (k === 'this') return repSetRange(m + '-01', ymd(new Date(+y, +m.slice(5, 7), 0)));
    if (k === 'last30') return repSetRange(addDays(td, -29), td);
    if (k === 'next30') return repSetRange(td, addDays(td, 29));
    if (k === '3m') return repSetRange(ymd(new Date(+y, +m.slice(5, 7) - 3, 1)), ymd(new Date(+y, +m.slice(5, 7), 0)));
    if (k === 'year') return repSetRange(y + '-01-01', y + '-12-31');
  }
  function repLoad() {
    var today = bkkToday();
    if (!REP.month) REP.month = today.slice(0, 7);
    if (!REP.year) REP.year = today.slice(0, 4);
    if (!REP.from) { REP.from = today.slice(0, 7) + '-01'; REP.to = ymd(new Date(+today.slice(0, 4), +today.slice(5, 7), 0)); }
    if (REP.by === 'range') return repRangeLoad(++REP.seq);
    var qs = new URLSearchParams({ by: REP.by }), seq = ++REP.seq;
    if (REP.by === 'day') qs.set('month', REP.month); else qs.set('year', REP.year);
    if (REP.route) qs.set('route_id', REP.route);
    REP.loading = true; repDraw();
    api('/v1/portal/dashboard/report?' + qs).then(function (r) { if (seq !== REP.seq) return; REP.data = r; REP.err = ''; REP.loading = false; repDraw(); })
      .catch(function (err) { if (seq !== REP.seq) return; REP.err = err.message; REP.loading = false; repDraw(); });
  }
  $('dash-refresh').addEventListener('click', repLoad);
  function repShift(n) {
    if (REP.by === 'day') { var p = REP.month.split('-'), d = new Date(+p[0], +p[1] - 1 + n, 1); REP.month = d.getFullYear() + '-' + pad(d.getMonth() + 1); }
    else REP.year = String(+REP.year + n);
    repLoad();
  }
  function repPeriodLabel(period, long) {
    if (period.length === 7) return monthName(period, long);
    var p = period.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' });
  }
  function repTitle() { if (REP.by === 'range') return dmy(REP.from) + ' – ' + dmy(REP.to); return REP.by === 'day' ? monthName(REP.month, true) : new Date(+REP.year, 0, 1).toLocaleDateString(locale(), { year: 'numeric' }); }
  function repRouteOpts() {
    var seen = {}, out = [];
    (S.routes || []).forEach(function (r) { seen[r.id] = 1; out.push({ id: r.id, name: r.name }); });
    ((REP.data && REP.data.routes) || []).forEach(function (r) { if (!seen[r.route_id]) { seen[r.route_id] = 1; out.push({ id: r.route_id, name: r.name }); } });
    return out;
  }
  function repDraw() {
    var box = $('rep'); if (!box) return;
    var r = REP.data, today = bkkToday();
    var html = '<div class="dash-hd"><div><h2>' + esc(t('rep_title')) + '</h2><p class="muted">' + esc(t('rep_sub')) + '</p></div>'
      + '<button type="button" class="btn ghost sm" id="rep-csv"' + (r && r.totals.bookings ? '' : ' disabled') + '>' + esc(t('rep_csv')) + '</button></div>'
      + '<div class="rep-ctl"><div class="vseg" role="tablist">' + ['day', 'month', 'range'].map(function (k) { return '<button type="button" role="tab" data-by="' + k + '" class="' + (REP.by === k ? 'on' : '') + '">' + esc(t('rep_' + k)) + '</button>'; }).join('') + '</div>'
      + (REP.by === 'range'
        ? '<div class="rep-range"><label class="dfield sm"><span>' + esc(t('r_from')) + '</span><b>' + dmy(REP.from) + '</b><input type="date" id="rep-from" value="' + REP.from + '"></label><span class="rg-dash">–</span>'
          + '<label class="dfield sm"><span>' + esc(t('r_to')) + '</span><b>' + dmy(REP.to) + '</b><input type="date" id="rep-to" value="' + REP.to + '" min="' + REP.from + '"></label></div>'
        : '<div class="rep-nav"><button type="button" class="btn ghost sm" data-n="-1" aria-label="' + esc(t('rep_prev')) + '">‹</button><b>' + esc(repTitle()) + '</b><button type="button" class="btn ghost sm" data-n="1" aria-label="' + esc(t('rep_next')) + '">›</button></div>')
      + '<select id="rep-route" aria-label="' + esc(t('rep_trips')) + '"><option value="">' + esc(t('rep_all')) + '</option>' + repRouteOpts().map(function (o) { return '<option value="' + esc(o.id) + '"' + (o.id === REP.route ? ' selected' : '') + '>' + esc(o.name) + '</option>'; }).join('') + '</select></div>'
      + (REP.by === 'range' ? '<div class="rg-pre rep-pre">' + ['this', 'last30', 'next30', '3m', 'year'].map(function (k) { return '<button type="button" data-k="' + k + '">' + esc(t('rr_' + k)) + '</button>'; }).join('') + '</div>' : '');
    if (REP.err) html += '<p class="bad">' + esc(REP.err) + '</p>';
    else if (!r || (REP.loading && !r)) html += '<p class="empty">' + esc(t('loading_list')) + '</p>';
    else {
      var tot = r.totals;
      html += '<div class="rep-sum' + (REP.loading ? ' dim' : '') + '"><div><span>' + esc(t('rep_bookings')) + '</span><b class="num">' + tot.bookings + '</b><small>' + esc(t('rep_split', tot.confirmed, tot.pending)) + '</small></div>'
        + '<div><span>' + esc(t('rep_guests')) + '</span><b class="num">' + tot.guests + '</b></div><div><span>' + esc(t('rep_total')) + '</span><b class="num">' + esc(baht(tot.value)) + '</b></div></div>';
      if (!tot.bookings) html += '<p class="empty">' + esc(t('rep_none')) + '</p>';
      else {
        html += '<div class="rep-chart' + (REP.loading ? ' dim' : '') + '"><div class="dash-hd"><div><h3>' + esc(t('rep_chart', t('m_' + REP.metric), t(r.by === 'day' ? 'per_day' : 'per_month'))) + '</h3><p class="muted">' + esc(t('ch_tap')) + '</p></div>' + metricSeg('rep-m', REP.metric) + '</div><div class="chart" id="rep-chart"></div></div>';
        var rows = r.rows.filter(function (x) { return !(r.by === 'day' && REP.hideEmpty && !x.bookings); });
        html += '<div class="rep-grid' + (REP.loading ? ' dim' : '') + '"><div class="rep-main">'
          + (r.by === 'day' ? '<label class="chk rep-hide"><input type="checkbox" id="rep-hide"' + (REP.hideEmpty ? ' checked' : '') + '><span>' + esc(t('rep_hide')) + '</span></label>' : '')
          + '<div class="rep-tbl" role="table"><div class="rep-tr rep-th" role="row"><span role="columnheader">' + esc(t(r.by === 'day' ? 'rep_date' : 'rep_mon')) + '</span><span role="columnheader" class="r">' + esc(t('rep_bookings')) + '</span><span role="columnheader" class="r">' + esc(t('rep_guests'))
          + '</span><span role="columnheader">' + esc(t('rep_trips')) + '</span><span role="columnheader" class="r">' + esc(t('rep_total')) + '</span></div>'
          + rows.map(function (x) {
            var now = r.by === 'day' ? x.period === today : x.period === today.slice(0, 7);
            return '<button type="button" class="rep-tr' + (x.bookings ? '' : ' zero') + (now ? ' now' : '') + '" role="row" data-p="' + esc(x.period) + '"' + (x.bookings ? '' : ' disabled') + '>'
              + '<span class="rep-p" role="cell">' + esc(repPeriodLabel(x.period, r.by === 'month')) + '</span><span class="r num rep-b" role="cell" data-l="' + esc(t('rep_bookings')) + '">' + x.bookings + '</span><span class="r num rep-g" role="cell">' + x.guests + '</span>'
              + '<span class="rep-rt" role="cell">' + x.routes.map(function (s) { return '<em>' + esc(s.name) + (s.bookings > 1 ? ' ×' + s.bookings : '') + '</em>'; }).join('') + '</span>'
              + '<span class="r num rep-v" role="cell">' + (x.bookings ? esc(baht(x.value)) : '–') + '</span></button>';
          }).join('')
          + '<div class="rep-tr rep-tf" role="row"><span role="cell">' + esc(t('rep_total')) + '</span><span class="r num" role="cell">' + tot.bookings + '</span><span class="r num" role="cell">' + tot.guests + '</span><span role="cell"></span><span class="r num" role="cell">' + esc(baht(tot.value)) + '</span></div></div>'
          + '<p class="muted rep-tip">' + esc(t(r.by === 'day' ? 'rep_day_tip' : 'rep_mon_tip')) + '</p></div>';
        html += '<div class="rep-side"><h3>' + esc(t('rep_by_trip')) + '</h3><ol class="top-list rich">' + r.routes.map(function (s) {
          var share = tot.value ? Math.round(s.value / tot.value * 100) : 0;
          return '<li>' + tripThumb(s.name, s.route_id) + '<span class="top-body"><span class="top-n">' + esc(s.name) + '</span><span class="rep-rc">' + esc(t('top_row', s.bookings, s.guests)) + '</span><span class="top-b"><span style="width:' + Math.max(2, share) + '%"></span></span></span><span class="top-c"><b class="num">' + esc(baht(s.value)) + '</b><small>' + share + '%</small></span></li>';
        }).join('') + '</ol></div></div>';
      }
    }
    box.innerHTML = html;
    if ($('rep-chart') && r) {
      var todayR = bkkToday(), rFmt = { guests: String, bookings: String, value: function (v) { return '฿' + compact(v); } };
      colChart($('rep-chart'), r.rows.map(function (x) {
        var lab = r.by === 'day' ? String(+x.period.slice(8, 10)) : monthName(x.period, false);
        return { key: x.period, x: lab, v: x[REP.metric] || 0, now: r.by === 'day' ? x.period === todayR : x.period === todayR.slice(0, 7),
          tip: [repPeriodLabel(x.period, r.by === 'month'), t('tr_tip', x.bookings, x.guests, baht(x.value))] };
      }), { fmt: rFmt[REP.metric], money: REP.metric === 'value', onPick: function (p) {
        if (p.length === 7) { REP.by = 'day'; REP.month = p; REP.data = null; repLoad(); return; }
        $('l-from').value = p; $('l-to').value = p; listDates(); showTab('list');
      } });
      $('rep-m').querySelectorAll('button').forEach(function (b) { b.onclick = function () { REP.metric = b.dataset.m; repDraw(); }; });
    }
    box.querySelectorAll('.vseg button').forEach(function (b) { b.onclick = function () { if (REP.by !== b.dataset.by) { REP.by = b.dataset.by; REP.data = null; repLoad(); } }; });
    if (REP.by === 'range') {
      box.querySelectorAll('.rep-range .dfield').forEach(function (f) { f.addEventListener('click', function () { var i = f.querySelector('input'); try { i.showPicker(); } catch (e) { i.focus(); } }); });
      $('rep-from').onchange = function () { if (this.value) repSetRange(this.value, REP.to < this.value ? this.value : REP.to); };
      $('rep-to').onchange = function () { if (this.value) repSetRange(REP.from, this.value); };
      box.querySelectorAll('.rep-pre button').forEach(function (b) { b.onclick = function () { repPreset(b.dataset.k); }; });
    }
    box.querySelectorAll('.rep-nav button').forEach(function (b) { b.onclick = function () { repShift(+b.dataset.n); }; });
    $('rep-route').onchange = function () { REP.route = this.value; repLoad(); };
    if ($('rep-hide')) $('rep-hide').onchange = function () { REP.hideEmpty = this.checked; repDraw(); };
    if ($('rep-csv')) $('rep-csv').onclick = repCsv;
    box.querySelectorAll('.rep-tbl button.rep-tr').forEach(function (b) {
      b.onclick = function () {
        var p = b.dataset.p;
        if (p.length === 7) { REP.by = 'day'; REP.month = p; REP.data = null; repLoad(); $('rep').scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        $('l-from').value = p; $('l-to').value = p; listDates(); showTab('list');
      };
    });
  }
  /** The report as the agent sees it, one row per day or month, as a CSV file (UTF-8 with BOM so Excel reads Thai). */
  function repCsv() {
    var r = REP.data; if (!r) return;
    var cell = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var lines = [[t(r.by === 'day' ? 'rep_date' : 'rep_mon'), t('rep_bookings'), t('st_confirmed'), t('st_pending'), t('rep_guests'), t('rep_trips'), t('rep_total') + ' (THB)'].map(cell).join(',')];
    r.rows.forEach(function (x) {
      if (!x.bookings && REP.hideEmpty && r.by === 'day') return;
      lines.push([x.period, x.bookings, x.confirmed, x.pending, x.guests, x.routes.map(function (s) { return s.name + ' x' + s.bookings; }).join('; '), Math.round(x.value)].map(cell).join(','));
    });
    lines.push([t('rep_total'), r.totals.bookings, r.totals.confirmed, r.totals.pending, r.totals.guests, '', Math.round(r.totals.value)].map(cell).join(','));
    var blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'love-andaman-bookings-' + (r.range ? REP.from + '_' + REP.to : r.by === 'day' ? REP.month : REP.year) + (REP.route ? '-' + REP.route : '') + '.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  applyLang();
  if (sessionStorage.getItem(TOKEN_KEY)) start(); else showLogin('');
})();
