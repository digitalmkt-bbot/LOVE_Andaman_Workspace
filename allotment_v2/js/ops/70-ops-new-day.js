/* ═════════════════════════════════════════════════════════════════════════
   §newDay (2026-11-30) · a window left open past midnight kept yesterday as "today".
   TODAY_STR (04-data-core.js) and each screen's own day (_pckDate, _vanCkDate, _tsDate, _drDate … in 08-app.js)
   are set once, when the page loads; nothing moved them at midnight. A PC left on overnight therefore opened the
   morning check-in on yesterday's list until someone pressed "Today" or reloaded, and every "today" mark on the
   page stayed a day behind.
   Now the page notices that the calendar day (the device's own clock, as bookingV2LocalYMD) is no longer the day
   it loaded on and shows a bar with a "โหลดเลย" button. It does NOT reload by itself (owner, 2026-11-30: no
   automatic reload, the person finishes their work first, §codeVerCalm). The reload keeps the open screen
   (_laReload saves the view) and waits for saves still on their way.
   ═════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(typeof window === 'undefined' || typeof document === 'undefined' || window.__laEmbed) return;
  function ymd(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  var loadedDay = ymd(new Date());
  var TH_MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  function pending(){ try{ return (window.laOps && typeof window.laOps.pending === 'function') ? window.laOps.pending() : 0; }catch(_){ return 0; } }
  function reload(btn){
    if(pending() > 0){ if(btn) btn.textContent = 'รอบันทึกให้เสร็จ…'; setTimeout(function(){ reload(btn); }, 800); return; }
    if(typeof window._laReload === 'function') window._laReload(); else location.reload();
  }
  function bar(now){
    if(document.getElementById('la-newday') || !document.body) return;
    var d = document.createElement('div'); d.id = 'la-newday';
    d.style.cssText = 'position:fixed;left:50%;bottom:64px;transform:translateX(-50%);z-index:99990;background:#B45309;color:#fff;border-radius:12px;padding:9px 12px 9px 16px;font-weight:600;font-size:13px;line-height:1.35;box-shadow:0 6px 24px rgba(0,0,0,.28);display:flex;gap:12px;align-items:center;max-width:92vw';
    var s = document.createElement('span');
    s.textContent = 'ขึ้นวันใหม่แล้ว (' + now.getDate() + ' ' + TH_MON[now.getMonth()] + ') · หน้านี้ยังใช้วันที่ของเมื่อวาน · กดโหลดเพื่อใช้วันที่วันนี้';
    var b = document.createElement('button'); b.type = 'button'; b.textContent = 'โหลดเลย';
    b.style.cssText = 'background:#fff;color:#B45309;border:0;border-radius:8px;padding:6px 12px;font-family:inherit;font-weight:700;font-size:13px;cursor:pointer;white-space:nowrap';
    b.onclick = function(){ reload(b); };
    d.appendChild(s); d.appendChild(b); document.body.appendChild(d);
  }
  function check(){
    var now = new Date();
    if(ymd(now) !== loadedDay) bar(now);
  }
  window.laNewDayCheck = check;   // for tests
  setInterval(check, 60000);
  try{ document.addEventListener('visibilitychange', function(){ if(!document.hidden) check(); }); }catch(_){}
  try{ window.addEventListener('focus', check); }catch(_){}
})();
