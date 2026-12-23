
/* ════ LOGIN + CLOUD SYNC (Railway Postgres) ════
   - login gate (/api/me) · data blob in DB with version (optimistic concurrency)
   - auto-load on open · auto-save on change · 409 = blocked + reload (no silent overwrite)
   - degrades to plain localStorage when /api isn't there (e.g. localhost old server). */
(function(){
  var LS='loveandaman_v2', VER=0, _t=null, _conflict=false, ME=null, LASTBY='';
  // §domReady · onReady() must know whether DOMContentLoaded has fired, not whether <body> exists (see onReady below).
  //   Registered here, before any early return, so a later onReady (bootFail, showRefresh) still sees it.
  var _laDomReady=false; document.addEventListener('DOMContentLoaded',function(){ _laDomReady=true; });
  // Globally-unique id (multi-user safe): millisecond + 5 random base36 chars.
  // Use for EVERY new record's id so concurrent users/tabs never collide (the cloud diff-merge keys by id).
  // Defined BEFORE any early return below — a failed/401 boot used to leave LA_UID undefined and
  // every fleet view crashed with "Can't find variable: LA_UID" (seen on Safari).
  window.LA_UID=function(p){ return (p||'')+Date.now().toString(36)+Math.random().toString(36).slice(2,7); };
  // cache-buster on every GET — iPadOS Safari serves stale cached /api GETs (empty/old data, survives reload)
  function bust(url){ return url+(url.indexOf('?')<0?'?_=':'&_=')+Date.now(); }
  function sx(method,url,body,ct){ if(window.laOpsUsersSx && url.indexOf('/api/users')===0){ var _ou=window.laOpsUsersSx(method,url,body); if(_ou) return _ou; }   /* §opsUsers · ops/14-ops-users.js */
    var x=new XMLHttpRequest(); try{ x.open(method,method==='GET'?bust(url):url,false); if(ct) x.setRequestHeader('Content-Type',ct); x.send(body!=null?body:null);}catch(e){return{status:0};} var j=null; try{j=JSON.parse(x.responseText);}catch(e){} return {status:x.status,json:j,text:x.responseText}; }
  function fmt(s){ try{ return new Date(s).toLocaleString('th-TH',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'}); }catch(e){ return s||''; } }
  /* §laStamp · เวลาที่ข้อมูลอัพเดตล่าสุดเคยอยู่แต่ใน LASTBY ซึ่งเป็นตัวแปรใน IIFE นี้
     หน้าอื่นเลยเอาไปโชว์ไม่ได้ · ปล่อยค่าดิบขึ้น window ไว้ให้หน้าที่อยากบอกความสดของข้อมูล */
  function _laStamp(o){ try{ if(o && o.updated_at){
    window.LA_UPDATED_AT = o.updated_at; window.LA_UPDATED_BY = o.updated_by || ''; } }catch(e){} }

  // sync GET with quick retry — WebKit (Safari iPad/macOS) fails sync XHR where Chrome doesn't;
  // a transient 0/5xx must NOT silently disable cloud sync (that rendered an empty app with no hint)
  // §bootRetry · หน่วงแบบบล็อก · ตรงนี้เป็นด่านบูตที่ยังไงก็ซิงโครนัสอยู่แล้ว
  function _laHold(ms){ var t=Date.now()+ms; while(Date.now()<t){} }
  //   404 = ช่วง deploy ที่ตัวเก่าถูกถอดแล้วตัวใหม่ยังไม่ขึ้น · ต้องลองใหม่ ไม่ใช่ยอมแพ้
  function _laBootRetryable(st){ return st===0 || st===404 || st>=500; }
  function sxr(url){
    var r=sx('GET',url);
    for(var i=0;i<3 && _laBootRetryable(r.status); i++){
      _laHold(i===0?600:1400);   // ตัวใหม่ตั้งตัวเป็นวินาที · ยิงรัวติดกันไม่ช่วยอะไร
      r=sx('GET',url);
    }
    return r;
  }
  function _laLocalHost(){ return /^(localhost|127\.|192\.168\.|10\.|\[::1\])/.test(location.hostname); }
  // full-screen blocking error — replaces the old silent bail so a Safari boot failure is visible + reportable
  function bootFail(stage, status){ onReady(function(){
    if(document.getElementById('la-bootfail')) return;
    var d=document.createElement('div'); d.id='la-bootfail';
    d.style.cssText='position:fixed;inset:0;z-index:100050;background:rgba(14,34,53,.96);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font:15px/1.5 "DM Sans",sans-serif;text-align:center;padding:20px';
    d.innerHTML='<div style="font-size:34px">📡</div><div><b>เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ</b><br><span style="opacity:.75;font-size:13px">'+stage+' · status '+status+'</span></div><button onclick="location.reload()" style="background:#fff;color:#15396B;border:0;border-radius:10px;padding:10px 22px;font-weight:700;font-size:14px;cursor:pointer;font-family:inherit">ลองใหม่</button>';
    document.body.appendChild(d); }); }

  // §opsAuth (2026-09-15): auth moved off server.js's sess cookie onto operation-backend's
  // Bearer tokens — this branch is deprecating server.js, and operation-backend has no cookie
  // session to check. /api/me is no longer called at all: who is logged in, and their rights, come
  // from operation-backend's GET /v1/me (§opsMe below · the token itself is never decoded). A 401
  // from any operation-backend call clears it and reloads to the login screen (see laOpsFetch below).
  // §laConfig (2026-10-06) · server.js injects window.LA_CONFIG per deployment (env LA_LEGACY_SYNC,
  //   OPS_BACKEND_URL). Absent = a plain static server → the built-in defaults below.
  var LA_CFG = (window.LA_CONFIG && typeof window.LA_CONFIG === 'object') ? window.LA_CONFIG : {};
  var OPS_BACKEND = LA_CFG.opsBackend || 'https://operationbackend-production.up.railway.app';
  // §legacyOff (2026-09-18) · does THIS deployment have a server.js blob backend behind /api?
  //   Until now the answer was inferred from /api/load returning exactly 401, which quietly made
  //   server.js load-bearing on a branch that calls it deprecated: delete it, or serve this app
  //   from any plain static server, and /api/load answers 404 (or 0) instead — not 401 — so the
  //   escape hatch below never fires and _laAsyncLoad hangs the app forever on the boot overlay,
  //   retrying every 4s. State it outright instead of guessing from a status code.
  //   false → server.js is never called: no boot blob, no version poll, no SSE, no save push.
  //   Set back to true for a deployment that really does run server.js (lk-inbox), and the whole
  //   legacy sync path behaves exactly as before.
  var LA_LEGACY_SYNC = (typeof LA_CFG.legacySync === 'boolean') ? LA_CFG.legacySync : false;
  window.LA_LEGACY_SYNC = LA_LEGACY_SYNC;
  var OPS_TOKEN_KEY = 'la_ops_token';
  function opsToken(){ try{ return sessionStorage.getItem(OPS_TOKEN_KEY)||''; }catch(e){ return ''; } }
  function opsSetToken(tok){ try{ sessionStorage.setItem(OPS_TOKEN_KEY, tok); }catch(e){} }
  function opsClearToken(){ try{ sessionStorage.removeItem(OPS_TOKEN_KEY); }catch(e){} }
  // §opsMe · the login answer's `user` is kept for this tab, so a boot whose GET /v1/me fails on the
  //   network still knows who is in · /v1/me replaces it on every boot that reaches the server
  var OPS_USER_KEY = 'la_ops_user';
  function opsRememberUser(u){ try{ sessionStorage.setItem(OPS_USER_KEY, JSON.stringify(u)); }catch(e){} }
  function opsCachedUser(){ try{ var s=sessionStorage.getItem(OPS_USER_KEY); return s ? JSON.parse(s) : null; }catch(e){ return null; } }
  function opsForgetUser(){ try{ sessionStorage.removeItem(OPS_USER_KEY); }catch(e){} }
  function opsMeSync(tok){
    function once(){ var x=new XMLHttpRequest();
      try{ x.open('GET', bust(OPS_BACKEND+'/v1/me'), false); x.setRequestHeader('Authorization','Bearer '+tok); x.send(); }catch(e){ return {status:0}; }
      var j=null; try{ j=JSON.parse(x.responseText); }catch(e){} return {status:x.status, json:j}; }
    var r=once();
    for(var i=0;i<2 && _laBootRetryable(r.status); i++){ _laHold(i===0?600:1400); r=once(); }
    return r;
  }
  // /v1/me → legacy's ME keys, as /api/me gave them, so every guard reads what it always read
  //   edit_areas null = no list: can_edit decides (can_edit_any is then the same) · view_perms null = every page
  function opsMeFrom(u){
    u=u||{};
    return { id: u.id||'', username: u.username||'', name: u.name||u.username||'', role: u.role||'',
      canEdit: (u.can_edit_any!==undefined) ? u.can_edit_any===true : u.can_edit!==false,
      editAreas: Array.isArray(u.edit_areas) ? u.edit_areas.slice() : null,
      perms: Array.isArray(u.view_perms) ? u.view_perms.slice() : null,
      actions: Array.isArray(u.actions) ? u.actions.slice() : [],
      salesId: u.sales_id||'', agentId: u.agent_id||'', dept: u.dept||null };
  }
  window.LA_OPS_BACKEND = OPS_BACKEND;
  // Shared fetch wrapper for every operation-backend call (routes/boats/bookings/deployments/locks) —
  // adds the Bearer header and bounces to login on a 401 so a dead/expired token never sits silently.
  window.laOpsFetch = function(path, opts){
    opts = opts || {}; opts.headers = opts.headers || {};
    var tok = opsToken(); if(tok) opts.headers['Authorization'] = 'Bearer '+tok;
    return fetch(OPS_BACKEND+path, opts).then(function(r){
      if(r.status===401){ opsClearToken(); opsForgetUser(); location.reload(); }
      return r;
    });
  };

  // Full-screen post-login progress. It is intentionally separate from the
  // legacy /api/load overlay: this deployment boots from operation-backend.
  // §bootSkel (2026-10-15) · drawn as the app's own shell (floating sidebar card, header, stat
  //   cards, a table) in grey shimmer, with the step name in a pill at the bottom. It still covers
  //   the whole screen: the real app underneath holds seed data until the boot redraw. Styles live
  //   here, not in 01-base.css · this file loads before the stylesheet.
  window.laOpsBootScreen=(function(){
    var ID='la-ops-boot-screen';
    var CSS='#la-ops-boot-screen{position:fixed;inset:0;z-index:100060;background:#F6F7F9;font-family:"DM Sans",sans-serif;overflow:hidden}'
      +'#la-ops-boot-screen .lb-sk{background:#E4E8EE;border-radius:8px;position:relative;overflow:hidden;flex:none}'
      +'#la-ops-boot-screen .lb-sk::after{content:"";position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,rgba(255,255,255,.7),transparent);animation:laBootShine 1.4s ease-in-out infinite}'
      +'#la-ops-boot-screen .lb-side{position:absolute;top:6px;left:14px;bottom:10px;width:250px;border-radius:24px;background:rgba(255,255,255,.62);border:1px solid #E9ECF1;padding:20px 18px;display:flex;flex-direction:column;gap:11px}'
      +'#la-ops-boot-screen .lb-main{position:absolute;top:0;right:0;bottom:0;left:278px;padding:22px 24px;display:flex;flex-direction:column;gap:16px}'
      +'#la-ops-boot-screen .lb-row{display:flex;align-items:center;gap:10px}'
      +'#la-ops-boot-screen .lb-stats{display:grid;grid-template-columns:1.4fr 1fr 1fr .9fr;gap:10px}'
      +'#la-ops-boot-screen .lb-card{background:#fff;border:1px solid #E9ECF1;border-radius:14px;padding:16px 18px;display:flex;flex-direction:column;gap:10px}'
      +'#la-ops-boot-screen .lb-pill{position:absolute;left:50%;bottom:28px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #E1E6ED;border-radius:99px;padding:9px 16px;box-shadow:0 10px 28px rgba(20,40,80,.12);color:#3B4250;font-size:13px;font-weight:600;white-space:nowrap;max-width:calc(100vw - 32px)}'
      +'#la-ops-boot-screen .lb-ring{width:15px;height:15px;border-radius:50%;border:2px solid rgba(22,131,199,.18);border-top-color:#1683C7;animation:laBootSpin .8s linear infinite;flex:none}'
      +'#la-ops-boot-reload{display:none;border:1px solid #CBD3DE;border-radius:99px;background:#fff;color:#1683C7;padding:3px 11px;font:600 12px "DM Sans",sans-serif;cursor:pointer}'
      +'@keyframes laBootShine{to{transform:translateX(100%)}}@keyframes laBootSpin{to{transform:rotate(360deg)}}'
      +'@media (max-width:820px){#la-ops-boot-screen .lb-side{display:none}#la-ops-boot-screen .lb-main{left:0;padding:16px}#la-ops-boot-screen .lb-stats{grid-template-columns:1fr 1fr}}'
      +'@media (prefers-reduced-motion:reduce){#la-ops-boot-screen .lb-sk::after{animation:none}#la-ops-boot-screen .lb-ring{animation-duration:2.4s}}';
    function sk(w,h,more){ return '<div class="lb-sk" style="width:'+w+';height:'+h+'px'+(more?';'+more:'')+'"></div>'; }
    function shell(){
      var side='<div class="lb-row" style="margin-bottom:10px">'+sk('36px',36,'border-radius:12px')+'<div style="flex:1;display:flex;flex-direction:column;gap:7px">'+sk('70%',12)+sk('45%',9)+'</div></div>';
      [[4,'52%'],[5,'60%'],[3,'48%']].forEach(function(g){
        side+=sk('34%',8,'margin-top:12px;opacity:.7');
        for(var i=0;i<g[0];i++) side+='<div class="lb-row">'+sk('18px',18,'border-radius:6px')+sk((i%2?'64%':g[1]),12)+'</div>';
      });
      var stats='';
      for(var s=0;s<4;s++) stats+='<div class="lb-card" style="min-height:84px">'+sk('42%',9)+sk('58%',24)+sk('72%',9,'margin-top:auto')+'</div>';
      var rows='', W=['14%','22%','12%','16%','10%'];
      for(var r=0;r<7;r++){ rows+='<div class="lb-row" style="gap:18px;padding:9px 0;border-top:1px solid #F0F2F5">'; W.forEach(function(w,i){ rows+=sk(w,11,i===W.length-1?'margin-left:auto':''); }); rows+='</div>'; }
      return '<div class="lb-side">'+side+'</div>'
        +'<div class="lb-main"><div class="lb-row" style="justify-content:space-between">'+sk('min(240px,45%)',22)+'<div class="lb-row">'+sk('88px',30,'border-radius:11px')+sk('30px',30,'border-radius:11px')+'</div></div>'
        +'<div class="lb-stats">'+stats+'</div>'
        +'<div class="lb-card" style="flex:1;min-height:0;overflow:hidden">'+sk('28%',14)+'<div>'+rows+'</div></div></div>'
        +'<div class="lb-pill"><span class="lb-ring"></span><span id="la-ops-boot-message" style="overflow:hidden;text-overflow:ellipsis">Loading…</span><button id="la-ops-boot-reload" onclick="location.reload()">Reload</button></div>';
    }
    function ready(fn){ if(document.body) fn(); else document.addEventListener('DOMContentLoaded',fn,{once:true}); }
    function show(message){ ready(function(){
      var el=document.getElementById(ID);
      if(!el){
        if(!document.getElementById(ID+'-style')){ var st=document.createElement('style'); st.id=ID+'-style'; st.textContent=CSS; document.head.appendChild(st); }
        el=document.createElement('div'); el.id=ID;
        el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); el.setAttribute('aria-label','Loading LOVE Andaman');
        el.innerHTML=shell();
        document.body.appendChild(el);
        setTimeout(function(){ var b=document.getElementById('la-ops-boot-reload'); if(b) b.style.display='inline-block'; },15000);
      }
      var msg=document.getElementById('la-ops-boot-message'); if(msg) msg.textContent=message||'Loading…';
    }); }
    function hide(){ ready(function(){ var el=document.getElementById(ID); if(el) el.remove(); }); }
    return {show:show,hide:hide};
  })();

  // 1) AUTH (before app init) — presence of an operation-backend token, nothing server.js-side.
  var _opsTok = opsToken();
  if(!_opsTok){ onReady(showLogin); return; }                    // not logged in → login screen, do not load/sync
  // §opsMe (2026-10-09) · who this is and what they may do comes from GET /v1/me, read on every boot.
  //   The token's payload (sub/groups) has no areas, actions or pages, so laCanEditArea answered "yes"
  //   to every non-admin. The server checks rights on every request anyway: these are the screen's
  //   hints (hide what would be refused), the 403 is the answer. Asked synchronously, as /api/me was,
  //   so the sidebar and edit guards are right before anything draws.
  var _meR = opsMeSync(_opsTok);
  if(_meR.status===401){ opsClearToken(); opsForgetUser(); onReady(showLogin); return; }   // expired, disabled, or logged out elsewhere
  var _meU = (_meR.status===200 && _meR.json) ? _meR.json : opsCachedUser();
  if(!_meU){ bootFail('GET /v1/me', _meR.status); return; }
  if(_meR.status!==200){ try{ console.warn('[boot] GET /v1/me failed (status '+_meR.status+') · using the user from this tab\'s login'); }catch(e){} }
  else opsRememberUser(_meU);
  ME = opsMeFrom(_meU);
  window.LA_ME=ME;
  /* §permLeak (2026-11-28) · สิทธิ์ถูกอ่านตอนเปิดหน้าครั้งเดียว · admin แก้สิทธิ์แล้วแท็บที่เปิดค้างยังเห็นเมนูเดิมจนรีเฟรช
     ถาม /v1/me ซ้ำทุก 5 นาที และทุกครั้งที่กลับมาที่แท็บ · ถ้าสิทธิ์เปลี่ยน (หรือ boot ใช้สิทธิ์ที่จำไว้) โหลดหน้าใหม่ */
  (function(){
    function sig(u){ u=u||{}; return JSON.stringify([u.role||'', u.can_edit, u.can_edit_any, u.edit_areas||null, u.view_perms||null, u.actions||[], u.sales_id||'', u.agent_id||'']); }
    var mine=sig(_meU), busy=false, last=0;
    function check(){
      if(busy || Date.now()-last<60000 || typeof window.laOpsFetch!=='function') return;
      busy=true; last=Date.now();
      window.laOpsFetch('/v1/me',{cache:'no-store'}).then(function(r){ return r.status===200 ? r.json() : null; }).then(function(u){
        if(u && sig(u)!==mine){ try{ console.warn('[perms] rights changed on the server · reloading'); }catch(_){}
          try{ opsRememberUser(u); }catch(_){} location.reload(); }
      }).catch(function(){}).then(function(){ busy=false; });
    }
    window.laPermRecheck=function(){ last=0; check(); };
    try{ setInterval(check, 5*60*1000); }catch(_){}
    try{ document.addEventListener('visibilitychange', function(){ if(document.visibilityState==='visible') check(); }); }catch(_){}
    if(_meR.status!==200){ try{ setTimeout(window.laPermRecheck, 3000); }catch(_){} }
  })();
  /* §tokenRenew (2026-11-29) · ล็อกอินมีอายุตายตัว 12 ชม. นับจากตอนกดเข้าสู่ระบบ · กำลังใช้งานอยู่ก็โดนเด้งออกกลางงาน
     (owner ล็อกอิน 00:08 → เด้งออก 12:08 พอดี) · ตอนนี้ ถ้ามีการใช้งานในแท็บนี้ภายใน 30 นาทีล่าสุด และ token อายุเกิน 30 นาทีแล้ว
     ขอ token ใหม่ 12 ชม. จาก POST /v1/token/renew · จะหลุดก็ต่อเมื่อไม่ได้แตะแท็บนี้ติดกัน 12 ชม. หรือมีคนกดออกจากระบบ/เปลี่ยนรหัส
     backend ยังไม่มี endpoint (404) หรือเป็น token ฝัง (403) = เลิกถามในแท็บนี้ ไม่กระทบอย่างอื่น */
  (function(){
    if(window.__laEmbed) return;
    var IDLE=30*60*1000, MIN_AGE=30*60*1000, lastAct=Date.now(), busy=false, off=false;
    var actAt=0;
    function act(){ lastAct=Date.now(); if(busy || off || lastAct-actAt<15000) return; actAt=lastAct; setTimeout(check, 0); }
    function expAt(tok){ try{ var b=String(tok).split('.')[1].replace(/-/g,'+').replace(/_/g,'/'); while(b.length%4) b+='=';
      var p=JSON.parse(atob(b)); return (p && p.exp) ? p.exp*1000 : 0; }catch(e){ return 0; } }
    var lastTry=0;
    function check(){
      if(busy || off || typeof window.laOpsFetch!=='function') return;
      if(Date.now()-lastAct > IDLE) return;                       /* ไม่ได้ใช้งาน = ไม่ต่อ ปล่อยให้หมดอายุเอง */
      var tok=opsToken(); if(!tok) return;
      var exp=expAt(tok); if(!exp) return;
      if(exp-Date.now() > 12*60*60*1000-MIN_AGE) return;         /* เพิ่งได้ token ใหม่ ยังไม่ต้องต่อ */
      if(Date.now()-lastTry < 60000) return;                     /* ล้มแล้วรอสักนาทีค่อยลองใหม่ */
      busy=true; lastTry=Date.now();
      window.laOpsFetch('/v1/token/renew',{method:'POST',cache:'no-store'}).then(function(r){
        if(r.status===404 || r.status===403){ off=true; return null; }
        return r.status===200 ? r.json() : null;
      }).then(function(j){
        if(j && j.access_token && opsToken()===tok) opsSetToken(j.access_token);   /* ระหว่างรอมีการล็อกอินใหม่ = ใช้ของใหม่นั้น */
      }).catch(function(){}).then(function(){ busy=false; });
    }
    try{ ['pointerdown','keydown','wheel','touchstart'].forEach(function(ev){ document.addEventListener(ev, act, {capture:true, passive:true}); }); }catch(_){}
    try{ setInterval(check, 5*60*1000); }catch(_){}
    window.laTokenRenewCheck=function(){ lastTry=0; check(); };
  })();
  if(!LA_LEGACY_SYNC) window.laOpsBootScreen.show('Preparing your workspace…');                                                // expose current user (edit-lock / audit)
  /* §per-user sidebar (พับ/กางกลุ่มเมนู) · ลองซ้ำจนกว่าเมนูซ้ายจะวาดเสร็จจริง
     (laSbInit ทำงานรอบแรกได้ แต่ตอนนั้นเมนูยังไม่นิ่ง ตัวพับกลุ่มเลยไม่ติด)
     §sbColorGone · เดิมเช็คว่าแถบเลือกสี (#la-sbcolor-sw) โผล่หรือยัง · แถบนั้นถูกตัดออกแล้ว
     เปลี่ยนมาเช็คเครื่องหมาย data-acc ที่ laSbInit ติดไว้บนหัวกลุ่มแทน
     ไม่งั้นลูปนี้จะวนครบ 25 รอบทุกครั้งที่เปิดหน้า เพราะรอของที่ไม่มีวันมา */
  onReady(function(){ var _t=0; (function _go(){ try{ if(typeof laSbInit==='function') laSbInit(); }catch(e){}
    if(!(document.querySelector&&document.querySelector('.sidebar .nav-section[data-acc]')) && _t++<25) setTimeout(_go,180); })(); });

  // ── STATE STORE: in-memory, persisted to SQL (no localStorage blob mirror) ──
  //    The full app state (~6 MB) exceeds the browser localStorage quota (~5 MB); SQL (operation_schemas)
  //    is the store. localStorage now holds only tiny keys (version marker, per-view prefs). The state blob
  //    lives in RAM (_mem) and syncs to SQL via /api/save. A page reload always re-loads from SQL.
  var _mem=null, _syncReady=false;
  // §Safari root cause (2026-07-20): assigning localStorage.setItem=fn does NOT override the method
  // in WebKit — the Storage named-property setter stores the function as a DATA ITEM instead — so this
  // shim was a silent no-op on Safari: every "memory" write of the ~7MB state blob hit real
  // localStorage, threw QuotaExceededError (~5MB quota), and killed this whole boot script
  // (no sync, no saves, stale/empty app). Override on Storage.prototype instead — a plain object,
  // overridable in every engine. Route by `this` so sessionStorage passes through untouched.
  var _SP=Storage.prototype, _oSet=_SP.setItem, _oGet=_SP.getItem, _oDel=_SP.removeItem;
  function _isLS(s){ try{ return s===window.localStorage; }catch(e){ return false; } }
  var _rawSet=function(k,v){ _oSet.call(localStorage,k,v); }, _rawGet=function(k){ return _oGet.call(localStorage,k); }, _rawDel=function(k){ _oDel.call(localStorage,k); };
  function _orig(k,v){ if(k===LS){ _mem=v; } else { _rawSet(k,v); } }   // raw write, NO save trigger (cloud-refresh apply)
  _SP.getItem=function(k){ return (_isLS(this)&&k===LS) ? _mem : _oGet.call(this,k); };
  // §emptyBlobGuard (2026-07-30) · ล้าง blob (เช่นปุ่ม Reset) ต้องยกเลิกการเซฟที่ค้างอยู่ด้วย
  //   เดิม removeItem ตั้ง _mem=null เฉยๆ แล้ว location.reload() → ตอนหน้าปิด _laFlush เห็น _dirty ยังจริง
  //   อ่าน blob ได้ null → cur={} → computeDiff ตีความว่า "ลบข้อมูลทั้งหมด" แล้วยิงขึ้นเซิร์ฟเวอร์แบบ sync
  //   (เจอจริง 30 ก.ค. 2026 · เซิร์ฟเวอร์ตีกลับ trips 94→0 — ถ้าไม่มีตัวกันฝั่งนั้น ข้อมูลหายเกลี้ยง)
  _SP.removeItem=function(k){ if(_isLS(this)&&k===LS){ _mem=null; _dirty=false; try{ clearTimeout(_t); }catch(e){} return; } _oDel.call(this,k); };
  _SP.setItem=function(k,v){ if(!_isLS(this)||k!==LS){ return _oSet.call(this,k,v); } _mem=v;   // state blob → memory only (no quota)
    /* §ckSaveSeq (2026-10-15) · หน้าเช็คอิน (ท่า/รถ) รอ 250ms พอ · ของเดิม 1 วิ คือเวลาที่อีกเครื่องต้องรอเปล่า ๆ ก่อนจะได้เห็น
       หน้าอื่นคง 1 วิ (พิมพ์ฟอร์มยาว ๆ ต้องรวมการแก้) */
    if(_syncReady && typeof laCanEdit==='function' && laCanEdit()){ _dirty=true; _laEditSeq++; clearTimeout(_t); _t=setTimeout(function(){ save(v); }, (typeof _laLiveView==='function' && _laLiveView())?250:1000); } };   // view-only users never sync
  // Reclaim quota on devices poisoned by the broken shim: the pre-mem-store ~6MB blob still sitting
  // in real localStorage, the junk 'setItem'/'getItem'/'removeItem' items WebKit created from the old
  // instance assignments, and any oversized _snap_ full copies. All dead weight — SQL is the store.
  try{ _rawDel(LS); _rawDel('setItem'); _rawDel('getItem'); _rawDel('removeItem');
       Object.keys(localStorage).forEach(function(k){ if(k.indexOf(LS+'_snap_')===0) _rawDel(k); }); }catch(e){}

  // 2) LOAD from cloud (sync gate) · BASE = snapshot we loaded (used to diff our changes)
  var BASE={}, _refreshShown=false, _dirty=false, _recoverPush=false;
  /* §lazyBase (2026-10-15) · BASE ใช้แค่ตอนคิด diff ก่อนเซฟ · ไม่ต้อง parse ทุกครั้งที่ดึงก้อนใหม่
     วัดบน prod วันนี้ ก้อน 34.6 MB · parse หนึ่งรอบ ~150ms บนเครื่องแรง ๆ · ของเดิมดึงหนึ่งครั้ง parse สามรอบ
     และดึงทุกครั้งที่ใครก็ตามเซฟ (วัดได้ 2 รอบใน 30 วิ) → จอค้างครั้งละ 1.5 วิขึ้นไป
     ตอนนี้เก็บสตริงไว้ก่อน (_baseStr) แล้ว parse ตอนมีคนต้องใช้จริง · ส่วนใหญ่ก้อนใหม่มาทับก่อนจะมีใครเซฟ
     ⚠ อ่าน BASE ผ่าน _base() เสมอ · เขียน BASE ตรง ๆ ต้องล้าง _baseStr ด้วย ไม่งั้นสตริงเก่ามาทับทีหลัง */
  var _baseStr=null;
  function _base(){ if(_baseStr!==null){ var s=_baseStr; _baseStr=null; try{ BASE=JSON.parse(s); }catch(e){ BASE={}; } } return BASE; }
  function _laMark(v){ try{ localStorage.setItem(LS+'__v', String(v)); }catch(e){} }   // remember which server version the local data is synced to (survives reload)
  // Graft LOCAL-ONLY records (ids the server doesn't have) into the server blob · additive only, never overwrites a server record → no revert
  function _laGraftLocalOnly(srv, loc){ var g=0; Object.keys(loc||{}).forEach(function(k){ var lv=loc[k], sv=srv[k];
    if(Array.isArray(lv) && lv.length && lv.every(function(x){return x&&typeof x==='object'&&x.id!=null;})){
      if(!Array.isArray(sv)){ srv[k]=lv.slice(); g+=lv.length; return; }
      var ids={}; sv.forEach(function(x){ if(x&&x.id!=null) ids[String(x.id)]=1; });
      lv.forEach(function(x){ if(x&&x.id!=null && !ids[String(x.id)]){ sv.push(x); g++; } }); } });
    return g; }
  var _ldT0=Date.now();
  //   The call below is a SYNCHRONOUS XHR for a ~16 MB blob — it blocks boot before anything
  //   renders, so skipping it outright is also the single biggest win on a legacy-less deploy.
  var ld;
  if(LA_LEGACY_SYNC){ ld=sx('GET','/api/load'); }
  else { ld={status:0,json:null,text:''}; window.LA_LEGACY_UNAVAILABLE=true;
    try{ console.warn('[boot] LA_LEGACY_SYNC=false — skipping /api/load entirely; server.js is not used by this deployment. Only operation-backend features carry data.'); }catch(e){} }
  /* §bootDiag · จดเวลาและขนาดไว้เสมอ · ปัญหา "ช้าเฉพาะบางช่วงเวลา" ต้องมีตัวเลขถึงจะตามได้
     ข้อมูลทั้งก้อนตอนนี้ ~16 MB (sb_bookings อย่างเดียว ~11 MB) โหลดใหม่ทุกครั้งที่เปิดหน้า */
  try{
    var _ldMs=Date.now()-_ldT0, _ldB=(ld.text?ld.text.length:0);
    console.log('[boot] '+new Date().toISOString()+' load='+ld.status
      +' bytes='+_ldB+' ('+(_ldB/1048576).toFixed(1)+' MB) in '+_ldMs+'ms'
      +(_ldMs>0?(' = '+(_ldB/1048576/(_ldMs/1000)).toFixed(1)+' MB/s'):''));
    window.__laBoot={at:new Date().toISOString(), status:ld.status, bytes:_ldB, ms:_ldMs};
  }catch(e){}
  // Sync load failed (WebKit aborts long-blocking sync XHR on slow links — Chrome doesn't) →
  // switch to ASYNC retry behind a blocking overlay. Overlay stays up until data lands so nobody
  // edits an empty state; on arrival the data is applied in place via the soft-refresh path.
  /* §bootDiag · จอโหลดต้องบอกได้ว่า "ช้า" หรือ "ค้าง"
     ของเดิมขึ้นข้อความเดียวค้างไว้ · คนใช้เห็นแค่นาฬิกาทราย ไม่รู้ว่าเน็ตกำลังไหลอยู่ไหม
     และเราก็ตามไม่ได้ว่าเซิร์ฟเวอร์ตอบอะไร ตอนไหน โหลดไปได้เท่าไร
     ตอนนี้: โชว์ไบต์ที่ได้ · เวลาที่ใช้ · ความเร็ว · รหัสสถานะ พร้อมปุ่มคัดลอกให้ส่งต่อได้
     และใส่ timeout 90 วิ — ของเดิมถ้าคำขอค้างไม่ตอบเลย จะไม่มีอะไรมาปลุกให้ลองใหม่ */
  function _laAsyncLoad(st){
    try{ console.warn('[boot] sync /api/load failed (status '+st+') → async retry @'+new Date().toISOString()); }catch(e){}
    var T0=Date.now(), tries=0, log=['sync /api/load = '+st+' @'+new Date().toISOString()];
    var MB=function(b){ return (b/1048576).toFixed(1); };
    var el=function(id){ return document.getElementById(id); };
    var say=function(html){ var d=el('la-bootload-st'); if(d) d.innerHTML=html; };
    window._laBootCopy=function(){
      var t=log.join('\n')+'\nUA: '+navigator.userAgent;
      try{ if(navigator.clipboard) navigator.clipboard.writeText(t); else { var a=document.createElement('textarea');
        a.value=t; document.body.appendChild(a); a.select(); document.execCommand('copy'); document.body.removeChild(a); } }catch(e){}
      var b=el('la-bootcopy'); if(b){ b.textContent='คัดลอกแล้ว'; setTimeout(function(){ b.textContent='คัดลอกรายละเอียด'; },1500); }
    };
    onReady(function(){ if(el('la-bootload')) return;
      var ov=document.createElement('div'); ov.id='la-bootload';
      ov.style.cssText='position:fixed;inset:0;z-index:100050;background:rgba(14,34,53,.93);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font:15px/1.5 "DM Sans",sans-serif;text-align:center;padding:20px';
      ov.innerHTML='<div style="font-size:34px">&#8987;</div>'
        +'<div><b>กำลังโหลดข้อมูลจากเซิร์ฟเวอร์…</b><br>'
        +'<span id="la-bootload-st" style="opacity:.8;font-size:13px">กำลังเริ่ม…</span></div>'
        +'<button id="la-bootcopy" onclick="_laBootCopy()" style="margin-top:6px;background:rgba(255,255,255,.14);'
        +'color:#fff;border:1px solid rgba(255,255,255,.3);border-radius:9px;padding:5px 13px;font:600 12px inherit;cursor:pointer">'
        +'คัดลอกรายละเอียด</button>';
      document.body.appendChild(ov); });
    (function go(){ tries++;
      var t1=Date.now(), got=0, total=0, tick=null;
      function stop(){ try{ clearInterval(tick); }catch(e){} }
      function fail(why){
        stop();
        var secs=((Date.now()-t1)/1000).toFixed(0);
        log.push('ครั้งที่ '+tries+' ล้ม: '+why+' · ได้ '+MB(got)+' MB ใน '+secs+' วิ');
        try{ console.warn('[boot] load try '+tries+' failed: '+why+' after '+secs+'s, got '+got+' bytes'); }catch(e){}
        say('<b>ครั้งที่ '+tries+' ไม่สำเร็จ</b> · '+why
          +'<br>ได้ข้อมูลมา '+MB(got)+' MB ใน '+secs+' วินาที · รวมแล้ว '+((Date.now()-T0)/1000).toFixed(0)+' วิ'
          +'<br>ลองใหม่ใน 4 วิ…');
        setTimeout(go,4000);
      }
      var x=new XMLHttpRequest(); x.open('GET',bust('/api/load'),true);
      x.timeout=90000;                                    /* ค้างเกินนาทีครึ่ง = ตัดแล้วลองใหม่ ดีกว่าค้างตลอดกาล */
      x.ontimeout=function(){ fail('หมดเวลา 90 วินาที'); };
      if(x.onprogress!==undefined){
        x.onprogress=function(e){ got=e.loaded||0; total=e.total||0; };
      }
      /* เดินนาฬิกาเองทุกครึ่งวิ · จะได้เห็นว่ากำลังไหลอยู่จริงหรือหยุดนิ่ง */
      tick=setInterval(function(){
        var secs=(Date.now()-t1)/1000;
        var sp=secs>0?(got/1048576/secs):0;
        say('ครั้งที่ '+tries+' · ได้ '+MB(got)+(total?(' / '+MB(total)):'')+' MB'
          +' · '+secs.toFixed(0)+' วินาที'+(sp>0.01?(' · '+sp.toFixed(1)+' MB/วิ'):'')
          +(got===0&&secs>8?'<br><span style="color:#FFC9C3">ยังไม่มีข้อมูลเข้ามาเลย — เซิร์ฟเวอร์ยังไม่ตอบ</span>':''));
      },500);
      x.onload=function(){ try{
        stop();
        var secs=((Date.now()-t1)/1000).toFixed(1);
        if(x.status!==200){ fail('เซิร์ฟเวอร์ตอบ '+x.status); return; }
        var j=JSON.parse(x.responseText);
        if(typeof j.data!=='string' || j.data.length<2){ fail('ข้อมูลว่าง'); return; }
        VER=j.version||0; LASTBY=j.updated_by?(j.updated_by+' · '+fmt(j.updated_at)):''; _laStamp(j);
        _baseStr=j.data;                                   /* §lazyBase */
        _orig(LS, j.data); _laMark(VER);
        _syncReady=true; _dirty=false; try{ clearTimeout(_t); }catch(e){}   // §syncGate · ข้อมูลจริงถึงแล้วค่อยเปิดเซฟ · ทิ้งงานค้างที่เกิดตอน state ยังว่าง
        var ov=el('la-bootload'); if(ov) ov.remove();
        // app already initialized (rendered empty) → re-apply in place; not yet → it reads the fresh blob itself
        if(window._laReloadData){ if(window._laReloadData()){ if(window._laRerender) window._laRerender(); } else { _laReload(); return; } }
        try{ console.log('[boot] async /api/load ok on try '+tries+' ('+j.data.length+' bytes in '+secs+'s)'); }catch(e){}
      }catch(e){ fail(String(e&&e.message||e)); } };
      x.onerror=function(){ fail('เชื่อมต่อไม่ได้'); };
      try{ x.send(); }catch(e){ fail('ส่งคำขอไม่ได้'); }
    })();
  }
  // §opsAuth: a 401 here is expected now — we no longer log into server.js, so its sess-cookie-gated
  // /api/load has nothing to authenticate. That's not a transient failure to retry forever behind a
  // blocking overlay; it means "server.js's legacy data (agents/rate types/accounting/fleet/vans/
  // pickup/...) is unavailable in this session, only operation-backend-covered features work." Log
  // it once and continue booting with an empty legacy state instead of hanging on the load screen.
  if(window.LA_LEGACY_UNAVAILABLE){ /* §legacyOff · already decided above — do NOT arm _laAsyncLoad */ }
  else if(ld.status===401){ window.LA_LEGACY_UNAVAILABLE=true;
    try{ console.warn('[boot] /api/load 401 — server.js legacy data unavailable (expected: this branch no longer authenticates to server.js). Only operation-backend features will work.'); }catch(e){} }
  else if(ld.status!==200 || !ld.json){ _laAsyncLoad(ld.status); }
  if(ld.status===200 && ld.json){
    VER=ld.json.version||0; LASTBY = ld.json.updated_by? (ld.json.updated_by+' · '+fmt(ld.json.updated_at)) : ''; _laStamp(ld.json);
    var _srvStr=(typeof ld.json.data==='string' && ld.json.data.length>2)?ld.json.data:'';
    var _loc=localStorage.getItem(LS), _locObj=null, _srvObj=null;
    try{ if(_loc && _loc.length>2) _locObj=JSON.parse(_loc); }catch(e){}
    try{ if(_srvStr) _srvObj=JSON.parse(_srvStr); }catch(e){}
    if(_srvObj){
      _baseStr=_srvStr;                                   // BASE = pure server snapshot → a recover-push diffs against this · §lazyBase · _srvObj gets grafted below, so BASE must be its own parse
      if(_locObj){
        var _lv=parseInt(localStorage.getItem(LS+'__v')||'-1',10);
        var _keepLocal=false;
        if(_lv===VER){ var _d0=computeDiff(_srvObj,_locObj); if(_d0._changed) _keepLocal=true; }   // local was synced to THIS server version → any diff = this user's UNSAVED work → keep it all + push
        if(_keepLocal){ localStorage.setItem(LS, _loc); _recoverPush=true; }
        else { var _g=_laGraftLocalOnly(_srvObj, _locObj);                                          // server moved ahead → adopt server, but RESCUE local-only new records (e.g. just-created bookings not yet saved)
               if(_g>0){ localStorage.setItem(LS, JSON.stringify(_srvObj)); _recoverPush=true; }
               else { localStorage.setItem(LS, _srvStr); } }
      } else { localStorage.setItem(LS, _srvStr); }
      _laMark(VER);
    } else { if(_loc && _loc.length>2) seedFull(_loc); }
  }

  // 3) AUTO-SAVE on change (debounced) · per-entity REST writes (setItem shimmed to memory+save above).
  //    The record-level diff is translated into /api/v1 ops (put / per-field patch / del per record) and
  //    sent as ONE transactional batch — the server writes only those records' rows, not the whole dataset.
  //    A key the REST index doesn't know (mapping drift) falls back to the legacy whole-diff /api/save.
  // §syncGate (2026-07-30) · เปิด auto-save ได้ก็ต่อเมื่อ "ได้ข้อมูลจริงจากเซิร์ฟเวอร์แล้ว" เท่านั้น
  //   เดิมบรรทัดนี้เป็น _syncReady=true เสมอ แม้ /api/load จะล้มเหลว (502) และกำลัง retry แบบ async อยู่
  //   ช่วงนั้น _mem ยังว่าง แต่ flLoad() เห็น state ว่างแล้วเข้าโหมด "First-time" → seed อาร์เรย์เปล่า
  //   แล้วเขียน blob → setItem → debounce 1 วิ → save() ยิงขึ้นเซิร์ฟเวอร์ = ลบข้อมูลจริงทั้งหมด
  //   (เจอจริง 30 ก.ค. 2026 14:14 · /api/load 502 · เซิร์ฟเวอร์ตีกลับ trips 94→0 · ข้อมูลจริงมาถึงตอน 14:14:16
  //    หน้าต่างอันตราย 4 วินาที แล้วหายเอง — เลยดูเหมือน "แปปเดียว")
  //   ไม่ได้ข้อมูล = ไม่มีสิทธิ์เขียนทับของบนเซิร์ฟเวอร์ · overlay บังจออยู่แล้ว ผู้ใช้แก้อะไรไม่ได้ระหว่างนี้
  _syncReady = (ld.status===200 && !!ld.json);
  // The legacy REST resource index is relevant only when legacy cloud sync is enabled.
  // Do not request frontend-origin /api/v1 in operation-backend-only sessions.
  var REST_RESOURCES=null;
  if(LA_LEGACY_SYNC){ (function(){ var ri=sx('GET','/api/v1'); if(ri.status===200&&ri.json&&ri.json.resources) REST_RESOURCES=ri.json.resources; })(); }
  function laDiffToOps(d, cur){
    if(!REST_RESOURCES) return null;
    var ops=[], ok=true;
    Object.keys(d.cols||{}).forEach(function(k){ if(!ok) return; var c=d.cols[k];
      if(!REST_RESOURCES[k]){ ok=false; return; }
      var curMap={}; (Array.isArray(cur[k])?cur[k]:[]).forEach(function(x){ if(x&&x.id!=null) curMap[String(x.id)]=x; });
      (c.up||[]).forEach(function(rec){ ops.push({op:'put', r:k, id:String(rec.id), body:rec}); });
      (c.patch||[]).forEach(function(pr){ var full=curMap[String(pr.id)]||null;   // per-FIELD patch: server merges onto its CURRENT record → concurrent edits to different fields both survive (full = fallback if the record vanished server-side)
        ops.push({op:'patch', r:k, id:String(pr.id), body:{m:pr.m, full:full}}); });
      (c.del||[]).forEach(function(id){ ops.push({op:'del', r:k, id:String(id)}); }); });
    Object.keys(d.objs||{}).forEach(function(k){ if(!ok) return; var o=d.objs[k];
      if(!REST_RESOURCES[k]){ ok=false; return; }
      Object.keys(o.p||{}).forEach(function(sub){ var v=(cur[k]||{})[sub]; if(v===undefined){ ok=false; return; } ops.push({op:'put', r:k, id:sub, body:v}); });
      (o.d||[]).forEach(function(sub){ ops.push({op:'del', r:k, id:sub}); }); });
    Object.keys(d.sets||{}).forEach(function(k){ if(!ok) return; var v=d.sets[k];
      if(REST_RESOURCES[k]) ops.push({op:'putall', r:k, body:v});
      else ops.push({op:'meta', id:k, body:v}); });
    /* §smerge · คีย์ย่อยที่เปลี่ยนของ JSON-string map → เซิร์ฟเวอร์ merge ลง app_meta ทีละคีย์ */
    Object.keys(d.smaps||{}).forEach(function(k){ if(!ok) return; if(REST_RESOURCES[k]){ ok=false; return; } ops.push({op:'smerge', id:k, body:d.smaps[k]}); });
    if(!ok){ try{ console.warn('[sync] diff has a key the REST index does not know -> legacy /api/save (run the mapping drift check)'); }catch(e){} }
    return ok?ops:null;
  }
  function seedFull(loc){ var cur; try{cur=JSON.parse(loc);}catch(e){return;} var x=new XMLHttpRequest(); x.open('POST','/api/save',true); x.setRequestHeader('Content-Type','application/json'); x.onload=function(){ if(x.status===200){ try{VER=JSON.parse(x.responseText).version;}catch(e){} BASE=cur; _baseStr=null; _laMark(VER); } }; try{ x.send(JSON.stringify({baseVersion:0,full:loc})); }catch(e){} }
  var _laSaveErrShown=false;
  function _laSaveErr(msg,color){ _laSaveErrShown=true; onReady(function(){ var d=document.getElementById('la-saveerr'); if(!d){ d=document.createElement('div'); d.id='la-saveerr'; d.style.cssText='position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:100001;color:#fff;border-radius:22px;padding:9px 18px;font:13px/1.35 "DM Sans",sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.3);max-width:82vw;text-align:center'; document.body.appendChild(d);} d.style.background=color||'#A32D2D'; d.innerHTML='⚠ '+msg; }); }
  function _laSaveErrClear(){ if(!_laSaveErrShown) return; _laSaveErrShown=false; var d=document.getElementById('la-saveerr'); if(d) d.remove(); _laRetryN=0; }
  /* §pkTk7 · ลองเซฟใหม่แบบถอยเวลา แล้วหยุดเมื่อถึงเวลา
     ของเดิมลองทุก 5 วินาทีไม่มีที่สิ้นสุด · เซิร์ฟเวอร์ที่ล่มจริงจะโดนยิงทั้งวัน
     และข้อความไม่บอกรหัสสถานะ คนใช้เห็นแถบค้างโดยไม่รู้สาเหตุ ตามต่อไม่ได้
     ตอนนี้: 5 · 10 · 20 · 40 · 60 · 60 วินาที แล้วหยุด พร้อมปุ่มลองเองและบอกรหัส */
  var _laRetryN=0, _laRetryT=null;
  function _laRetryNow(){ try{ clearTimeout(_laRetryT); }catch(e){}
    var nv=localStorage.getItem(LS); if(nv) save(nv); }
  window.laRetrySaveNow=function(){ _laRetryN=0; _laRetryNow(); };
  function _laRetry(why){
    _laRetryN++;
    if(_laRetryN>6){
      _laSaveErr('บันทึกขึ้นระบบไม่สำเร็จ · '+why+' — ลองแล้ว '+(_laRetryN-1)+' ครั้ง '
        +'<b>ข้อมูลยังอยู่ในเครื่องครบ</b> อย่าเพิ่งปิดหน้า'
        +'<br><button onclick="laRetrySaveNow()" style="margin-top:7px;background:#fff;color:#7A4A00;'
        +'border:0;border-radius:9px;padding:5px 13px;font-weight:700;cursor:pointer;font-family:inherit">'
        +'ลองบันทึกอีกครั้ง</button>','#7A4A00');
      return;
    }
    var wait=[5000,10000,20000,40000,60000,60000][_laRetryN-1]||60000;
    _laSaveErr('กำลังลองบันทึกขึ้นระบบใหม่ ('+_laRetryN+'/6) · '+why
      +' — ข้อมูลยังอยู่ในเครื่อง อย่าเพิ่งปิดหน้า','#7A4A00');
    try{ clearTimeout(_laRetryT); }catch(e){}
    _laRetryT=setTimeout(_laRetryNow, wait);
  }
  // save-safety guard (feat/validation-deprecate-blob): the server refused a save that would delete/shrink
  // existing data (stale whole-blob overwrite). Show a persistent blocking banner + Reload; do NOT retry,
  // do NOT advance BASE — the correct data is on the server, reloading discards the bad local overwrite.
  function _laShrinkBlocked(detail){
    try{
      var rows=(Array.isArray(detail)?detail:[]).slice(0,6).map(function(d){ return d.table+' '+d.from+'→'+d.to; }).join(' · ');
      onReady(function(){
        var d=document.getElementById('la-shrinkblock');
        if(!d){ d=document.createElement('div'); d.id='la-shrinkblock';
          d.style.cssText='position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:100002;background:#A32D2D;color:#fff;border-radius:14px;padding:12px 16px;font:13px/1.45 "DM Sans",sans-serif;box-shadow:0 8px 26px rgba(0,0,0,.35);max-width:88vw;text-align:center';
          document.body.appendChild(d); }
        d.innerHTML='⚠ <b>ยับยั้งการบันทึก</b> — การบันทึกนี้จะทำให้ข้อมูลหายผิดปกติ'+(rows?(' ('+rows+')'):'')
          +'<br>ข้อมูลในเครื่องไม่ตรงกับระบบ · ข้อมูลที่ถูกต้องอยู่บนเซิร์ฟเวอร์ '
          +'<button onclick="location.reload()" style="margin-top:8px;background:#fff;color:#A32D2D;border:0;border-radius:9px;padding:6px 14px;font-weight:700;cursor:pointer;font-family:inherit">โหลดข้อมูลใหม่จากระบบ</button>';
      });
    }catch(e){}
  }
  // blob ว่าง/พังไม่เคยแปลว่า "ผู้ใช้ลบข้อมูลทั้งหมด" — มันแปลว่า state ยังไม่พร้อมหรือเพิ่งถูกล้าง
  // ปล่อยให้ diff เดินต่อคือเปิดทางลบข้อมูลทั้งระบบด้วยการเซฟครั้งเดียว
  function _laBlobUsable(cur){ return !!(cur && typeof cur==='object' && Object.keys(cur).length>0); }
  function save(v, forceLegacy){ var cur; try{cur=JSON.parse(v);}catch(e){return;}
    // §opsAuth (2026-09-18) · no legacy session = this POST is a guaranteed 401, and the 401 branch
    //   below raises "เซสชันหมดอายุ · กรุณาเข้าสู่ระบบใหม่" on EVERY edit — a false alarm, because the user IS
    //   logged in, just to operation-backend. Bookings reach the server via bookingV2SyncToOpsBackend;
    //   every other domain is local-only on this branch by design, not because a session expired.
    if(window.LA_LEGACY_UNAVAILABLE){ _dirty=false; return; }
    if(!_laBlobUsable(cur)){ try{ console.warn('[sync] blob ว่าง — ไม่ส่งขึ้นเซิร์ฟเวอร์ (กันลบข้อมูลทั้งระบบ)'); }catch(e){} _dirty=false; return; }
    var d=computeDiff(_base(),cur); if(!d._changed){ _dirty=false; return; }
    var ops = forceLegacy ? null : laDiffToOps(d, cur);
    /* ══ §ckSaveSeq (2026-10-15) · owner "เช็คอิน กดแล้วเด้ง ต้องกดใหม่" (สองเครื่องกดสลับกัน) ═════
       จำลองได้ใน t_cklive2.mjs (NET=400): ติ๊กที่กด "ระหว่างที่การเซฟก่อนหน้ายังไม่ได้คำตอบ" หายถาวร
         t0    กดใบ 1 → เซฟออกไป (ก้อนมีใบ 1)
         t0+.4 กดใบ 2 → เขียนลงเครื่อง · ตั้งคิวเซฟรอบหน้า
         t0+.5 คำตอบเซฟใบ 1 มาถึง → ของเดิมตั้ง _dirty=false ทั้งที่ใบ 2 ยังไม่ได้ออกจากเครื่อง
               behind (อีกเครื่องเซฟคั่น) → ดึง /api/ck ทันที · คำขอนี้ออกเดินทาง "หลัง" กดใบ 2
               ด่าน _laEditSeq จึงปล่อยผ่าน · คำตอบไม่มีใบ 2 → ทับใบ 2 ทั้งในเครื่องและใน BASE
         t0+1.4 คิวเซฟใบ 2 มาถึง · diff เป็นศูนย์ (ถูกทับไปแล้ว) → ไม่เซฟอะไร · ติ๊กหายเงียบ
       แก้: คำตอบเซฟล้าง _dirty ได้เฉพาะเมื่อไม่มีการแก้เกิดขึ้นระหว่างที่เซฟเดินทาง (เทียบ _laEditSeq)
            มีการแก้คั่น = ยัง dirty อยู่ · คิวเซฟรอบหน้าจะพาไปเอง · ตัวดึงข้อมูลรอจนกว่าจะเซฟครบ
       และ "ตามหลังอยู่" (behind) ต้องจำไว้จนกว่าจะได้ดึงจริง (_laCatchup) · ไม่งั้นเซฟรอบถัดไปที่ behind=false
            จะเห็นของที่รอว่าเป็นเสียงสะท้อนของตัวเอง (§selfEcho) แล้วทิ้ง ทั้งที่ยังไม่เคยดึงของอีกเครื่องมาเลย */
    var seqS=_laEditSeq;
    var x=new XMLHttpRequest(); x.open('POST', ops?'/api/v1/_batch':'/api/save', true); x.setRequestHeader('Content-Type','application/json');
    x.onload=function(){ if(x.status===200){ var r={}; try{r=JSON.parse(x.responseText);}catch(e){} VER=r.version||VER; BASE=cur; _baseStr=null; _laMark(VER); _dirty=(_laEditSeq!==seqS); _laSaveErrClear(); window.__savedAt=Date.now(); badgeTick(); if(r.behind) _laCatchup=true; if(_laCatchup){ _laSetPending(r); _laTryRefresh(); } else _laDropEcho(); }
      else if(ops && (x.status===404||x.status===400)){ save(v, true); }   // old server / op the batch can't express → legacy whole-diff save
      else if(x.status===403){ _laSaveErr('บันทึกขึ้นระบบไม่ได้ · บัญชีนี้ไม่มีสิทธิ์แก้ไข (การเปลี่ยนแปลงยังไม่ถูกบันทึก) — กรุณา login ใหม่ หรือติดต่อ admin'); }   // will never succeed → stop retrying, tell the user
      else if(x.status===401){ _laSaveErr('เซสชันหมดอายุ · ข้อมูลยังอยู่ในเครื่อง — กรุณาเข้าสู่ระบบใหม่ แล้วระบบจะเซฟให้อัตโนมัติ','#7A4A00'); }
      else if(x.status===409){ var _r9={}; try{_r9=JSON.parse(x.responseText);}catch(e){} _laShrinkBlocked(_r9&&_r9.detail); }   // save-safety: server refused a wipe/shrink of existing data — do NOT retry, keep local, tell user to reload
      else { _laRetry('เซิร์ฟเวอร์ตอบ '+x.status+(x.status===0?' (เชื่อมต่อไม่ได้)':'')); } };   // transient (5xx/0) → retry + warn
    x.onerror=function(){ _laRetry('เชื่อมต่อระบบไม่ได้'); };
    try{ x.send(JSON.stringify(ops ? {baseVersion:VER, ops:ops} : {baseVersion:VER, diff:_legacyDiff(d,cur)})); }catch(e){} }   /* §smerge */
  // FLUSH pending change before the page unloads (refresh/close) so a fast refresh never loses the last edit
  // §opsAuth (2026-09-18) · the flush below is a SYNCHRONOUS XHR, so pointing it at a dead endpoint
  //   stalls every page unload. No legacy session = nothing to flush there.
  function _laFlush(){ if(!_dirty) return; if(window.LA_LEGACY_UNAVAILABLE){ _dirty=false; return; }
  try{ var cur=JSON.parse(localStorage.getItem(LS)||'{}');
    if(!_laBlobUsable(cur)){ _dirty=false; return; }   // §emptyBlobGuard · ปิดหน้าตอน blob ว่าง = ไม่มีอะไรให้เซฟ ไม่ใช่คำสั่งลบ
    var d=computeDiff(_base(),cur); if(!d._changed){ _dirty=false; return; }
    var ops=laDiffToOps(d,cur);
    var url = ops ? '/api/v1/_batch' : '/api/save';
    var payload = JSON.stringify(ops ? {baseVersion:VER, ops:ops} : {baseVersion:VER, diff:_legacyDiff(d,cur)});   /* §smerge */
    // SYNCHRONOUS save so it commits to cloud BEFORE the page reloads (otherwise the reload reloads stale data → reverts the edit)
    try{ var x=new XMLHttpRequest(); x.open('POST',url,false); x.setRequestHeader('Content-Type','application/json'); x.send(payload); if(x.status===200){ _dirty=false; try{VER=JSON.parse(x.responseText).version||VER;}catch(_){} BASE=cur; _baseStr=null; _laMark(VER); } else if(navigator.sendBeacon){ navigator.sendBeacon(url, new Blob([payload],{type:'application/json'})); } }
    catch(e){ if(navigator.sendBeacon) navigator.sendBeacon(url, new Blob([payload],{type:'application/json'})); }
  }catch(e){} }
  window.addEventListener('beforeunload', _laFlush);
  window.addEventListener('pagehide', _laFlush);
  // recover unsaved local work detected at load (new bookings / edits that never reached the cloud) → push it now
  if(_recoverPush){ _dirty=true; clearTimeout(_t); _t=setTimeout(function(){ try{ var nv=localStorage.getItem(LS); if(nv) save(nv); }catch(e){} }, 1500); }
  function _isPlainObj(x){ return x && typeof x==='object' && !Array.isArray(x); }
  // Deep diff of two plain objects → {p:{key:{v:val}|{m:subdiff}}, d:[deletedKeys]} or null if identical.
  function _deepDiff(b,c){ var p={}, d=[], ch=false;
    Object.keys(c).forEach(function(k){ if(!(k in b)){ p[k]={v:c[k]}; ch=true; }
      else if(_isPlainObj(b[k])&&_isPlainObj(c[k])){ var s=_deepDiff(b[k],c[k]); if(s){ p[k]={m:s}; ch=true; } }
      else if(JSON.stringify(b[k])!==JSON.stringify(c[k])){ p[k]={v:c[k]}; ch=true; } });
    Object.keys(b).forEach(function(k){ if(!(k in c)){ d.push(k); ch=true; } });
    return ch ? {p:p,d:d} : null; }
  function computeDiff(base,cur){ var sets={},cols={},objs={},smaps={},ch=false,keys={};
    Object.keys(base||{}).forEach(function(k){keys[k]=1;}); Object.keys(cur||{}).forEach(function(k){keys[k]=1;});
    Object.keys(keys).forEach(function(k){ var b=base?base[k]:undefined, c=cur?cur[k]:undefined;
      var isCol = Array.isArray(c) && c.length>0 && c.every(function(x){return x&&typeof x==='object'&&x.id!=null;});
      if(isCol){ var bmap={}; if(Array.isArray(b)) b.forEach(function(x){ if(x&&x.id!=null) bmap[String(x.id)]=x; });
        var up=[],patch=[],seen={}; c.forEach(function(x){ var id=String(x.id); seen[id]=1; var bx=bmap[id];
          if(bx===undefined){ up.push(x); }                                                       // new record → full insert
          else if(JSON.stringify(bx)!==JSON.stringify(x)){                                         // changed record → per-FIELD patch (2 users can edit different fields of the same record)
            var fd=(_isPlainObj(bx)&&_isPlainObj(x))?_deepDiff(bx,x):null;
            if(fd) patch.push({id:x.id,m:fd}); else up.push(x); } });
        var del=[]; Object.keys(bmap).forEach(function(id){ if(!seen[id]) del.push(id); });
        if(up.length||patch.length||del.length){ cols[k]={idf:'id',up:up,patch:patch,del:del}; ch=true; } }
      else if(_isPlainObj(b)&&_isPlainObj(c)){ var od=_deepDiff(b,c); if(od){ objs[k]=od; ch=true; } }   // object map → per-sub-key merge (no clobber)
      /* §smerge (2026-10-14) · ค่าที่เป็น JSON string ของ object (ctWrite: go_asn · go_no · สีต่าง ๆ) เคยไปทาง sets =
         ทับทั้งก้อน · สองเครื่องจ่ายไกด์วันเดียวกัน เครื่องที่เซฟทีหลังลบของอีกเครื่อง (ใบสั่งงาน LKC66 15 ต.ค. หาย)
         ถ้าทั้ง base และ cur แปลงเป็น object ได้ → ส่งเฉพาะคีย์ย่อยที่เปลี่ยน ให้เซิร์ฟเวอร์ merge เหมือน objs */
      else if(typeof b==='string' && typeof c==='string' && b!==c && _jsonObj(b) && _jsonObj(c)){
        var sd=_deepDiff(_jsonObj(b),_jsonObj(c)); if(sd){ smaps[k]=sd; ch=true; } }
      else { if(JSON.stringify(b)!==JSON.stringify(c)){ sets[k]=(c===undefined?null:c); ch=true; } } });
    return {sets:sets,cols:cols,objs:objs,smaps:smaps,_changed:ch}; }
  /* §smerge · สตริงที่เป็น JSON object · คืน object หรือ null · ตัดสินจากตัวอักษรแรกก่อน ไม่ parse ทุกสตริง */
  function _jsonObj(s){ if(typeof s!=='string' || s.charAt(0)!=='{') return null; try{ var o=JSON.parse(s); return _isPlainObj(o)?o:null; }catch(e){ return null; } }
  /* §smerge · ตอนถอยไปทาง /api/save เดิม ให้ส่งค่าเต็มของคีย์พวกนี้ไปใน sets ด้วย เซิร์ฟเวอร์เก่าที่ไม่รู้จัก smaps
     จะได้ยังเซฟ (แบบทับเหมือนเดิม) · เซิร์ฟเวอร์ใหม่ข้าม sets ของคีย์ที่มีใน smaps */
  function _legacyDiff(d, cur){ var sets={}; Object.keys(d.sets||{}).forEach(function(k){ sets[k]=d.sets[k]; });
    Object.keys(d.smaps||{}).forEach(function(k){ sets[k]=cur[k]; });
    return {sets:sets,cols:d.cols,objs:d.objs,smaps:d.smaps}; }
  // poll for others' changes → offer refresh (no silent stale, no forced reload mid-edit)
  // ── AUTO-REFRESH when others save · seamless when idle · never interrupts typing/editing ──
  /* ══ §ckStale (2026-09-22) · "กดขึ้นเช็คอิน แล้วก็หาย แล้วก็กลับมา" ═══════
     ไม่ใช่เรื่องจังหวะรีเฟรช แต่เป็นคำตอบที่ "ออกเดินทางก่อนการกดของเรา"
     ลำดับที่เกิดจริงบนเน็ตหน้าท่าซึ่งช้าเป็นวินาที
       t0    เริ่มดึงข้อมูล (ตอนนั้นยังไม่มีใครกดอะไร ด่านจึงปล่อยผ่าน)
       t0+.1 คนหน้าท่ากดเช็คอิน · เขียนลงเครื่อง · ตั้งคิวเซฟอีก 1 วิ
       t0+1.3 เซฟขึ้นเซิร์ฟเวอร์เสร็จ · _dirty กลับเป็น false
       t0+1.4 คำตอบจาก t0 เพิ่งมาถึง · ด่านเช็ค _dirty ตอนนี้ได้ false → เอามาทับ
              ข้อมูลชุดนั้นถ่ายไว้ตั้งแต่ก่อนกด · ติ๊กเลยหาย
       แล้วพอมีเวอร์ชันใหม่เข้ามาอีกรอบ จึงค่อยดึงของที่มีติ๊กมา · ติ๊กกลับมาเอง
     ด่าน _dirty ถามว่า "ตอนนี้มีอะไรค้างไหม" ซึ่งตอบไม่ได้ว่า "ระหว่างที่รออยู่มีใครแก้หรือเปล่า"
     ตัวนับนี้ตอบข้อนั้น · ถ่ายเลขไว้ก่อนยิง เทียบตอนคำตอบมาถึง ต่างเมื่อไหร่ = ทิ้งคำตอบนั้น
     ⚠ ทิ้งแล้วไม่ต้องไปดึงก้อนเต็มแทน · ของก้อนนั้นเก่าพอกัน · ปล่อยให้รอบถัดไปดึงใหม่ */
  var _laEditSeq=0;
  var _laCatchup=false;   /* §ckSaveSeq · เซิร์ฟเวอร์บอกว่าเราตามหลังอยู่ และยังไม่ได้ดึงของนั้นมา */
  var _laPending=null, _laLastInput=Date.now();
  /* §ckLive2 · จำว่าของใหม่มารอตั้งแต่เมื่อไหร่ · หน้าเช็คอินใช้ตั้งเพดานเวลารอ
     ตัวกัน "เพิ่งแตะจอ" เป็นความสุภาพ ไม่ใช่กุญแจล็อก · ถ้าไม่มีเพดาน
     คนที่ขยับเมาส์/แตะจอถี่กว่าคาบกัน จะกดให้มันเลื่อนออกไปได้ไม่มีที่สิ้นสุด
     ซึ่งคืออาการ "จับเม้าอยู่ยิ่งไม่อัพเดท" ที่หน้าท่าเจอ */
  var _laPendAt=0;
  function _laSetPending(j){ if(!_laPending) _laPendAt=Date.now(); _laPending=j; }
  function _laClearPending(){ _laPending=null; _laPendAt=0; }
  /* §ckLive · 'wheel' = เลื่อนจออ่าน ไม่ใช่การแก้ข้อมูล · ในหน้าเช็คอินที่รายการยาว
     มันรีเซ็ตนาฬิกา "ยุ่งอยู่" ต่อเนื่องจนไม่เคยว่างพอจะ refresh
     หน้าอื่นยังนับเหมือนเดิม (เลื่อนอ่านรายงานยาว ๆ แล้วโดนวาดใหม่กลางคันก็กวนเหมือนกัน) */
  /* §btStay · 'scroll' กับ 'touchmove' ก็คือ "กำลังเลื่อนอ่านอยู่" · ของเดิมนับแค่ล้อเมาส์
     คนที่ลากแถบเลื่อน หรือปัดจอค้างนานกว่า 300ms (mousedown/touchstart มีครั้งเดียวตอนเริ่ม)
     โดนวาดหน้าใหม่กลางคัน · 'scroll' ไม่ bubble จึงต้องฟังแบบ capture ซึ่งที่นี่เป็นอยู่แล้ว */
  ['mousedown','keydown','input','touchstart','wheel','scroll','touchmove'].forEach(function(ev){
    try{ document.addEventListener(ev, function(){
      if((ev==='wheel'||ev==='scroll'||ev==='touchmove') && _laLiveView()) return;
      _laLastInput=Date.now();
    }, true); }catch(e){} });
  /* §ckLive (2026-09-12) · "Pier Check-in สองคนใช้พร้อมกัน · คนนึงเช็คอิน
     แต่หน้าจออีกคนยังไม่อัพเดท ต้อง Refresh ถึงจะเห็น"

     กลไก push มีอยู่แล้วและทำงานถูก (SSE /api/events + poll /api/version ทุก 10 วิ)
     ตัวที่บล็อกคือ _laBusy() ซึ่งมีสองเงื่อนไขที่หน้าเช็คอินติดค้างแทบตลอดเวลา:

     1. โฟกัสค้างในช่องค้นหา · คนหน้าท่าคลิกช่อง "ค้นหา voucher/ชื่อ/เบอร์" ครั้งเดียว
        แล้วไปกดปุ่มเช็คอินต่อ · ปุ่มเป็น <button> โฟกัสไม่ย้าย document.activeElement
        จึงค้างเป็น <input> ทั้งกะ → _laBusy() คืน true ตลอด ไม่เคย refresh เลยสักครั้ง
     2. หน้าต่าง "แตะจอภายใน 2 วิ" · รายการหน้าท่ายาว คนเลื่อนจอตลอด
        และ 'wheel' ถูกนับเป็นการแตะด้วย → นาฬิกาถูกรีเซ็ตต่อเนื่อง

     สองหน้านี้ไม่มีฟอร์มที่กรอกค้างไว้ (มีแค่ช่องค้นหากับตำแหน่ง scroll ซึ่ง
     _laRerender คืนให้อยู่แล้ว) จึงผ่อนสองข้อนี้เฉพาะสองหน้านี้
     เงื่อนไขที่กันของจริง (_dirty · ฟอร์มจอง · modal เปิดอยู่) ยังกันเหมือนเดิมทุกหน้า */
  function _laLiveView(){
    try{
      var act=document.querySelector('.nav-item.active');
      var v=(act&&act.dataset)?act.dataset.view:'';
      return v==='piercheckin' || v==='vancheckin';
    }catch(e){ return false; }
  }
  function _laBusy(skipIdle){
    if(_dirty) return true;                                                             // local changes not yet synced → never overwrite
    if(window._flpUploading) return true;                                               // §flpMulti · photos uploading to a fleet job · a reload mid-way drops them
    if(window._bkV2 && (_bkV2.newBooking || _bkV2.editingId)) return true;              // a booking form is open
    /* §vbFocus · โหมดแก้ไขของใบวางบิลรถร่วม · ที่แก้ไว้อยู่ในหน่วยความจำอย่างเดียวจนกว่าจะกดบันทึก
       (vbPersist ตั้งใจไม่เขียนระหว่างแก้ ปุ่มยกเลิกจะได้มีความหมาย) _dirty จึงเป็น false ตลอด
       พอโฟกัสไม่ได้อยู่ในช่องพิมพ์ ตัวดึงข้อมูลใหม่จะเอาของเซิร์ฟเวอร์มาทับ ที่แก้ไว้หายทั้งชุด */
    try{ if(window._vb && window._vb.edit) return true; }catch(e){}
    var _live=_laLiveView();
    var ae=document.activeElement;
    if(ae && (ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'||ae.tagName==='SELECT'||ae.isContentEditable)){
      /* ช่องค้นหาของหน้าเช็คอินไม่ใช่ "งานที่ทำค้างไว้" · ข้อความอยู่ในตัวแปร (_pckQ/_vckQ)
         และ _laRerender คืนโฟกัส+ตำแหน่ง cursor ให้หลังวาดใหม่ */
      if(!(_live && (ae.id==='pck-q' || ae.id==='vck-q'))) return true;
    }
    /* §permWin (2026-09-22) · ชื่อ id ที่ด่านนี้เฝ้าอยู่ ไม่มีอยู่จริงในโค้ดแล้ว
       หน้าต่างจัดการผู้ใช้ถูกออกแบบใหม่เป็น la-uwin / la-pmask นานแล้ว แต่ด่านยังเฝ้า
       la-umodal / la-pmodal ซึ่งไม่มีที่ไหนสร้างเลยสักที่ · แปลว่าทั้งกล่องไม่เคยถูกกันเลย
       ผลคือ admin เปิดกล่องสิทธิ์ค้างไว้ แล้วมีคนอื่นเซฟอะไรเข้ามา
       ถ้ารอบนั้น _laReloadData คืน false ระบบจะ location.reload() ทับทันที
       สิทธิ์ที่ติ๊กค้างไว้หายทั้งชุดโดยไม่มีอะไรเตือน
       เก็บชื่อเก่าไว้ด้วยเผื่อมีของเก่าหลงเหลือ · ไม่มีต้นทุนอะไร */
    if(document.querySelector('.la-modal')
       || document.getElementById('la-uwin') || document.getElementById('la-pmask')
       || document.getElementById('la-umodal') || document.getElementById('la-pmodal')) return true;  // a dialog is open
    /* §ckLive2 · ลิ้นชัก/กล่องของหน้าเช็คอินก็คือ "กำลังทำอะไรค้างอยู่" เหมือนกัน
       ของเดิมไม่ได้นับ · คนอื่นเช็คอินเข้ามาตอนกำลังพิมพ์โน้ตหรือรายการอาหาร
       หน้าถูกวาดใหม่ทั้งหน้า ลิ้นชักหายพร้อมข้อความที่พิมพ์ค้าง */
    /* §ckVan · ck-reason-ov คือกล่องเหตุผลที่ใช้ร่วมกันทั้งสองหน้า
       ตัววาดทุก 60 วิ กันกล่องนี้มาตั้งนานแล้ว แต่ด่านนี้ไม่เคยกัน
       คนกำลังเลือกเหตุผล No-show แล้วมีคนเช็คอินเข้ามา กล่องหายทั้งที่ยังไม่ได้เลือก */
    if(_live && (document.getElementById('pck-drawer')||document.getElementById('pck-meal-ov')
                 ||document.getElementById('ck-reason-ov'))) return true;
    if(document.getElementById('dc-panel-docs')) return true;                           // Document-Check drawer open (reading details) → don't interrupt
    try{ if(typeof _agSelected!=='undefined' && _agSelected) return true; }catch(e){}   // Agent detail open (reading/editing) → don't yank back to the list
    if(skipIdle) return false;                                                          // §btLoadNowFix · คลิกเองสั่ง skip: mousedown ของคลิกนี้เองเพิ่ง stamp _laLastInput ไปหมาดๆ
    /* หน้าเช็คอิน · 300ms พอให้ไม่วาดทับจังหวะที่นิ้วยังอยู่บนปุ่ม
       §ckLive2 · ลดจาก 700ms · สองเครื่องกดสลับกันตลอดเวลา หน้าต่างยิ่งกว้าง
       ยิ่งมีโอกาสที่ของใหม่มาถึงตอนไม่ว่างแล้วต้องรอรอบถัดไป
       ลิ้นชัก/กล่อง/ช่องพิมพ์ยังกันเต็มเหมือนเดิมข้างบน หน้าอื่นคงไว้ 2 วิ

       และมีเพดาน · ของใหม่รอเกิน 800ms เมื่อไหร่ ไม่ต้องรอจังหวะว่างอีกแล้ว
       (2 วิเคยลองแล้วรวมกับคาบถาม 2 วิ กลายเป็นเกือบ 4 วิ ซึ่งยังช้าไปสำหรับหน้าท่า)
       ตัวกันนี้คือความสุภาพ ไม่ใช่กุญแจ · คนหน้าท่าขยับมือถี่กว่า 300ms ได้ทั้งกะ
       ถ้าไม่มีเพดาน หน้าจอนั้นจะไม่อัพเดทเลยตราบใดที่มือยังอยู่บนจอ
       (ตัวกันของจริง — แก้ค้าง ฟอร์ม ลิ้นชัก ช่องพิมพ์ — อยู่ข้างบนและไม่มีเพดาน) */
    if(_live && _laPendAt && (Date.now()-_laPendAt) > 800) return false;
    /* §sseCatchup · หน้าอื่นลดจาก 2 วิ เหลือ 300ms เท่าหน้าเช็คอิน · ตัวกันของจริง
       (แก้ค้าง ฟอร์ม modal ช่องพิมพ์) อยู่ข้างบนครบ · อันนี้แค่ไม่วาดทับตอนนิ้วยังอยู่บนปุ่ม
       เพดาน 800ms ข้างบนยังเป็นของหน้าเช็คอินอย่างเดียว · หน้าอื่นคนขยับมืออยู่ = รอ */
    if(Date.now()-_laLastInput < 300) return true;
    return false;
  }
  // remember the current screen (per-tab · NOT synced) so an auto-refresh returns here instead of Dashboard
  /* §embed · โหมดฝัง iframe หน้าถูกกำหนดมาจาก URL ไม่ใช่จากที่ผู้ใช้เคยเปิดค้างไว้
     sessionStorage ยังผูกกับแท็บ ไม่ใช่กับกรอบ · ฝังสองกรอบในหน้าเดียว (ปฏิทิน+
     By-trip) จะเขียนทับกันเองแล้วสลับหน้ากันมั่ว · โหมดฝังจึงไม่จำและไม่คืนหน้า */
  function _laSaveView(){ if(window.__laEmbed) return; try{
    var act=document.querySelector('.nav-item.active'); var view=act&&act.dataset?act.dataset.view:''; if(!view) return;
    var st={view:view};
    if(window._bkV2){ st.bk={tab:_bkV2.tab||'', filterDate:_bkV2.filterDate||'', filterRoute:_bkV2.filterRoute||'', detailId:_bkV2.detailId||'', boat:!!_bkV2.boatAssignMode, van:!!_bkV2.vanAssignMode}; if(window._bkV2T2Cursor) st.t2c=_bkV2T2Cursor;
      var t2w=document.querySelector('#bkv2-host .t2-wrap'); if(t2w){ st.bk.t2sc=t2w.scrollTop; st.bk.t2sl=t2w.scrollLeft; } }
    try{ if(typeof _agSelected!=='undefined' && _agSelected) st.ag=_agSelected; }catch(e){}   // keep the open Agent detail across a full reload
    var mn=document.querySelector('main'); st.sc=mn?mn.scrollTop:0; st.scw=window.scrollY||0;
    sessionStorage.setItem('la_view', JSON.stringify(st));
  }catch(e){} }
  window._laReload=function(){ try{_laSaveView();}catch(e){} location.reload(); };
  function _laRestoreView(){ if(window.__laEmbed) return;   /* §embed · ดูเหตุผลที่ _laSaveView */
   var R=window.laRouter, rt=null; try{ rt=R?R.takeInitial():null; }catch(e){}
   try{
    var raw=sessionStorage.getItem('la_view'); var st=raw?JSON.parse(raw):null;
    if(st && st.view==='dashboard-vue') st.view='dashboard';   // retired preview route; same existing Dashboard permission
    /* §router · the URL the page was opened with wins · the session snapshot only
       fills in (scroll, open booking, assign modes) when it is for the same page */
    if(rt && (!st || st.view!==rt.view || rt.params.citytour==='1')){ if(R.go(rt)) return; }
    if(!st||!st.view) return;
    if(typeof laAllowed==='function' && !laAllowed(st.view)) return;          // respect role permissions
    var el=document.querySelector('.nav-item[data-view="'+st.view+'"]'); if(!el || el.style.display==='none') return;
    if(st.bk && window._bkV2){ if(st.bk.tab)_bkV2.tab=st.bk.tab; if(st.bk.filterDate)_bkV2.filterDate=st.bk.filterDate; if(st.bk.filterRoute)_bkV2.filterRoute=st.bk.filterRoute; if(st.bk.detailId)_bkV2.detailId=st.bk.detailId; _bkV2.boatAssignMode=st.bk.boat; _bkV2.vanAssignMode=st.bk.van; if(st.t2c) window._bkV2T2Cursor=st.t2c; }
    if(rt && rt.view==='booking' && window._bkV2){ var _d=_bkV2.detailId; R.applyBookingParams(rt.params); _bkV2.detailId=_d; }   // §router · URL's tab/date over the snapshot's
    try{ if(st.view==='agents' && st.ag && typeof _agSelected!=='undefined') _agSelected=st.ag; }catch(e){}   // reopen the Agent detail after a full reload
    el.click();
    setTimeout(function(){ try{
      var mn=document.querySelector('main'); if(mn&&st.sc) mn.scrollTop=st.sc; if(st.scw) window.scrollTo(0,st.scw);
      /* §btReloadScroll · ตาราง By-trip ตั้งความสูงกล่อง (--bt-wraph) ใน rAF ของ bookingV2Render เอง
         ถ้าคืนตำแหน่งเลื่อนก่อนหน้านั้น กล่องยังเตี้ยอยู่ เบราว์เซอร์จะตัดค่าทิ้ง · คืนซ้ำอีก 2 ชั้น rAF กันพลาด */
      if(st.bk && (st.bk.t2sc||st.bk.t2sl)){
        var put=function(){ try{ var w=document.querySelector('#bkv2-host .t2-wrap'); if(w){ if(st.bk.t2sc) w.scrollTop=st.bk.t2sc; if(st.bk.t2sl) w.scrollLeft=st.bk.t2sl; } }catch(e){} };
        put(); requestAnimationFrame(function(){ put(); requestAnimationFrame(put); });
      }
    }catch(e){} }, 220);
  }catch(e){} finally{ try{ if(R) R.boot(); }catch(e){} } }   /* §router · URL goes live after the first restore, whichever way it went */
  // SEAMLESS in-place refresh · pulls latest cloud data + re-renders current view · NO page reload (no Dashboard flash)
  var _laLoadBusy=false;                       /* §sseCatchup · /api/load ลูกเดียวพอ · ดูตัวเดิน 400ms */
  function _laSoftRefresh(force){
    if(_laBusy(force)){ if(_laPending) showRefresh(_laPending); return; }
    if(_laLoadBusy) return;                    /* กำลังโหลดอยู่ · ของใหม่ที่มาระหว่างนี้ยังค้างใน _laPending รอบหน้าดึงต่อ */
    var seq0=_laEditSeq;                       /* §ckStale · ดูคอมเมนต์ที่ _laEditSeq */
    var x=new XMLHttpRequest(); x.open('GET',bust('/api/load'),true);
    _laLoadBusy=true;
    x.timeout=60000;
    x.onerror=x.ontimeout=x.onabort=function(){ _laLoadBusy=false; };
    x.onload=function(){ _laLoadBusy=false; try{
      if(x.status!==200) return;                                   // keep pending · retry next idle tick
      var j=JSON.parse(x.responseText);
      if(typeof j.data!=='string' || j.data.length<2){ _laClearPending(); return; }
      /* §ckStale · ก้อนนี้ถ่ายไว้ก่อนที่จะมีคนแก้อะไรในเครื่อง · เอามาทับแล้วงานที่เพิ่งทำหาย
         ไม่ล้าง _laPending · รอบถัดไปจะดึงใหม่ด้วยข้อมูลสด */
      if(_laEditSeq!==seq0) return;
      if((j.version||0) < VER) return;                             /* เวอร์ชันถอยหลัง · ไม่เอา */
      if(_laBusy()) return;                                        // user resumed during fetch → defer
      /* §lazyBase · parse ก้อนนี้ครั้งเดียว ส่งต่อให้ _laReloadData ใช้ตัวเดียวกัน · BASE parse เองทีหลังตอนจะเซฟ
         ห้ามใช้ live เป็น BASE · ตัวแปรในแอปชี้เข้า live แล้วแก้ในที่ → BASE ขยับตาม → diff เป็นศูนย์ → ไม่เซฟ (ดู §ckOwn) */
      var live; try{ live=JSON.parse(j.data); }catch(e){ _laReload(); return; }
      _orig(LS, j.data);                                           // write WITHOUT triggering a save
      VER=j.version||VER; _baseStr=j.data; _laMark(VER);
      /* §b2cPop · เทียบจากก้อนที่เพิ่ง parse ไปแล้ว · ไม่ parse เพิ่มสักรอบ · สแกนก่อน _laReloadData (ตัวนั้นแก้บางอาร์เรย์ในที่)
         และไม่เช็ค updated_by อีกแล้ว · ของเดิมเช็คแล้วใบจองหลุดเงียบ
         เวลามีคนอื่นกดบันทึกคั่นระหว่างที่ผู้ใช้ยุ่งอยู่ */
      var _b2cNew=[]; try{ _b2cNew=_laB2CScan(live); }catch(e){}
      /* §sseCatchup · มีคนเซฟเพิ่มระหว่างที่ก้อนนี้โหลดอยู่ = ของที่รอใหม่กว่าที่ได้มา · อย่าล้าง
         ไม่งั้นเวอร์ชันนั้นหายเงียบจนกว่า poll 10 วิจะเจอ */
      if(!_laPending || (_laPending.version||0) <= VER) _laClearPending();
      _laCkFullAt=Date.now();                         /* §ckDay · นับคิวก้อนเต็มรอบใหม่ */
      _laCatchup=false;                                            /* §ckSaveSeq */
      var ok = window._laReloadData ? window._laReloadData(live) : false;
      if(!ok){ _laReload(); return; }                             // in-place failed → fall back to full reload
      if(window._laRerender) window._laRerender();
      LASTBY = j.updated_by ? (j.updated_by+' · '+fmt(j.updated_at)) : LASTBY; _laStamp(j);
      var bn=document.getElementById('la-refresh'); if(bn){ bn.remove(); _refreshShown=false; }
      try{ badgeTick(); }catch(e){}
      if(_b2cNew.length>0){ try{ _laB2CAlert(_b2cNew); }catch(e){} }
    }catch(e){ _laReload(); } };
    try{ x.send(); }catch(e){ _laLoadBusy=false; }
  }
  window._laSoftRefresh=_laSoftRefresh;   // expose for the banner button's inline onclick
  /* ══ §ckDay (2026-09-22) · หน้าเช็คอินดึงเฉพาะของวันที่เปิดอยู่ ════════════
     เขียนขึ้นเซิร์ฟเวอร์ส่งเฉพาะส่วนที่เปลี่ยนมานานแล้ว (/api/v1/_batch)
     แต่ขาอ่านยังดึง /api/load ซึ่งเป็นก้อนทั้งระบบ ~20MB ทุกครั้งที่ใครก็ตามเซฟอะไร
     หน้าท่าสองเครื่องเช็คอินสลับกันทั้งเช้า = เครื่องละหลายสิบรอบ บนเน็ตที่ช้าที่สุดในบริษัท
     /api/ck คืนเฉพาะใบของวันนั้น (หลักแสนไบต์) พอสำหรับสิ่งที่คนหน้าท่าต้องเห็น

     ⚠ ทางนี้ทำให้หน้าจอตรง เฉพาะ "ของวันนั้น" เท่านั้น · ส่วนอื่นของก้อนยังเก่าอยู่
       จึงไม่ขยับ VER (ไม่โกหกว่าตามครบแล้ว) แต่จำไว้ที่ _laCkSeen ว่าเวอร์ชันนี้
       หน้าเช็คอินตามทันแล้ว จะได้ไม่วนดึงซ้ำทุกรอบ
       แล้วบังคับดึงก้อนเต็มเมื่อออกจากหน้า ซ่อนแท็บ หรือครบ 5 นาที
     ⚠ ชุด id ของวันนั้นต้องตรงกันสองฝั่ง · ไม่ตรง (ใบเกิด ย้ายวัน ยกเลิก) = ถอยไปดึงเต็ม
       ไม่เดาเอาเองว่าใบไหนหายไปไหน
     ⚠ อัปเดต BASE ด้วยเสมอ · BASE คือภาพของเซิร์ฟเวอร์ที่ใช้คิด diff ตอนเซฟ
       ถ้าแก้แต่ข้อมูลในเครื่องโดยไม่แตะ BASE การเซฟครั้งถัดไปจะเห็นของคนอื่น
       เป็น "การแก้ของเรา" แล้วดันค่าเก่ากลับขึ้นไปทับ */
  var _laCkSeen=0, _laCkFullAt=Date.now(), _laCkBusy=false;
  var LA_CK_FULL_MS=300000;               /* ก้อนเต็มอย่างช้าทุก 5 นาที ระหว่างอยู่หน้านี้ */
  /* ══ §ckVan (2026-09-22) · "ทดสอบเช็คอิน แต่ของเรามาขึ้นช้ามาก" ═════
     หน้าเช็คอินมีสองหน้า · เช็คอินหน้าท่า กับ เช็คอินรถ
     ทางแคบถูกเปิดให้ทั้งสองหน้า (_laLiveView คืน true ทั้งคู่)
     แต่ตัวอ่านวันอ่านของหน้าท่าอย่างเดียว สองหน้านี้ถือวันคนละตัวแปร
       หน้าท่า _pckDate · หน้ารถ _vanCkDate
     อยู่หน้ารถแล้วเปิดวันอื่น = ไปดึงวันของหน้าท่ามาแทน
     แล้วปักธงว่า "ตามทันแล้ว" ทั้งที่วันบนจอไม่ได้ถูกดึงเลย */
  function _laCkView(){
    try{
      var act=document.querySelector('.nav-item.active');
      var v=(act&&act.dataset)?act.dataset.view:'';
      return (v==='piercheckin'||v==='vancheckin')?v:'';
    }catch(e){ return ''; }
  }
  function _laCkDate(){
    try{
      var v=_laCkView(); if(!v) return '';
      var d=(v==='vancheckin')?window._vanCkDate:window._pckDate;
      return (typeof d==='string' && /^\d{4}-\d{2}-\d{2}$/.test(d))?d:'';
    }catch(e){ return ''; }
  }
  function _laCkCanNarrow(){
    if(!_laLiveView() || typeof window._laCkApply!=='function') return false;
    if(Date.now()-_laCkFullAt > LA_CK_FULL_MS) return false;    /* ถึงคิวก้อนเต็มแล้ว */
    return !!_laCkDate();
  }
  /* ดึงแบบแคบ · สำเร็จคืน true ผ่าน cb · ล้มเหลวคืน false แล้วให้ผู้เรียกไปทางเดิม */
  function _laCkNarrow(cb){
    var date=_laCkDate();
    if(!date) return cb(false);
    if(_laCkBusy) return cb(true);   /* มีคำขอแคบค้างอยู่ · ข้ามรอบนี้ ไม่ใช่ยกระดับไปดึงก้อนเต็ม */
    _laCkBusy=true;
    var fin=function(v){ _laCkBusy=false; cb(v); };
    var seq0=_laEditSeq;                       /* §ckStale · เลขการแก้ ณ ตอนออกเดินทาง */
    var x=new XMLHttpRequest(); x.open('GET', bust('/api/ck?date='+encodeURIComponent(date)), true);
    x.timeout=9000;
    x.ontimeout=function(){ fin(false); };
    x.onerror=function(){ fin(false); };
    x.onload=function(){
      if(x.status!==200) return fin(false);          /* 501 โหมด blob · 404 เซิร์ฟเวอร์เก่า → ทางเดิม */
      var j=null; try{ j=JSON.parse(x.responseText); }catch(e){}
      if(!j || !Array.isArray(j.bookings) || j.date!==date) return fin(false);
      /* §ckStale · มีคนแก้อะไรในเครื่องระหว่างที่คำตอบนี้เดินทางอยู่ = คำตอบนี้เก่ากว่าของในเครื่อง
         คืน true แปลว่า "จัดการแล้ว ข้ามรอบนี้" · ไม่ยกระดับไปดึงก้อนเต็มซึ่งเก่าพอกัน
         _laPending ยังอยู่ · ตัวลองใหม่ 400ms จะยิงใหม่ด้วยข้อมูลสด */
      if(_laEditSeq!==seq0) return fin(true);
      if((j.version||0) < VER) return fin(true);     /* เวอร์ชันเก่ากว่าที่เรามีแล้ว · ไม่ถอยหลัง */
      if(_laBusy()) return fin(false);               /* คนกลับมาทำงานระหว่างรอ · ไว้รอบหน้า */
      /* BASE ก่อนเสมอ · ถ้าขั้นนี้ไม่ผ่าน ห้ามแตะข้อมูลในเครื่องเลย */
      /* ══ §ckOwn (2026-09-22) · BASE ต้องเป็น "สำเนา" ไม่ใช่ของชิ้นเดียวกัน ═════
         ของเดิมยัดตัว b ตัวเดียวกันนี้ลง BASE แล้วส่งต่อให้ _laCkApply
         ไปลง SB_BOOKINGS อีกที่ · สองที่จึงชี้ไปที่ก้อนเดียวกัน
         พอคนหน้าท่ากดเช็คอินหลังจากนั้น การแก้ลงทั้ง SB_BOOKINGS และ BASE พร้อมกัน
         computeDiff(BASE, cur) จึงได้ "ไม่มีอะไรเปลี่ยน" → _dirty=false โดยไม่เซฟอะไรเลย
         ติ๊กขึ้นบนจอ แต่ไม่เคยออกจากเครื่อง · รอบดึงถัดไปจึงลบทิ้ง = "กดแล้วหาย"
         สำเนาลึกแก้ไขเรื่องนี้จบ · ที่ตั้งใจคือ BASE ต้องไม่ขยับเมื่อมีคนแก้ของในเครื่อง
         ซึ่งยังคงเดิมทุกอย่าง (เทสข้อ 10 ยังกันข้อนั้นอยู่) */
      try{
        var _B=_base();                              /* §lazyBase */
        if(_B && Array.isArray(_B.sb_bookings)){
          var at={}; _B.sb_bookings.forEach(function(b,i){ if(b&&b.id) at[b.id]=i; });
          j.bookings.forEach(function(b){ if(b&&b.id&&at[b.id]!=null)
            _B.sb_bookings[at[b.id]]=JSON.parse(JSON.stringify(b)); });
        }
      }catch(e){ return fin(false); }
      var okApplied=false;
      try{ okApplied=!!window._laCkApply(date, j.bookings); }catch(e){ okApplied=false; }
      if(!okApplied) return fin(false);              /* ชุด id ไม่ตรง หรือวาดไม่ได้ → ดึงเต็ม */
      _laCatchup=false;                              /* §ckSaveSeq · ดึงของอีกเครื่องมาแล้ว */
      _laCkSeen=Math.max(_laCkSeen, j.version||0);
      if(_laPending && (_laPending.version||0)<=_laCkSeen){
        _laPending=null; _laPendAt=0;                /* หน้านี้ตามทันแล้ว · ไม่ต้องขึ้นแถบเตือน */
        var bn=document.getElementById('la-refresh'); if(bn){ bn.remove(); _refreshShown=false; }
      }
      fin(true);
    };
    try{ x.send(); }catch(e){ fin(false); }
  }
  /* §selfEcho (2026-10-11) · owner: "วันนี้เป็นอะไรไม่รู้ เด้งขึ้นรัวๆ" (กล่อง "มีข้อมูลใหม่จากคนอื่น · โดย admin" ทั้งที่เป็นตัวเอง)
     เซิร์ฟเวอร์ตอบการเซฟแล้วค่อยกระจายเวอร์ชันใหม่ทาง SSE · แต่สาย SSE มาถึงก่อนคำตอบ HTTP ได้
     ตอนนั้น VER ยังเป็นเลขเก่า การเซฟของเราเองจึงถูกนับเป็น "ของคนอื่น" → ขึ้นกล่อง แล้วอีกไม่กี่วิ
     ดึงก้อนเต็มมาวาดหน้าใหม่ทั้งหน้า · แก้อะไรหนึ่งครั้ง = เด้งหนึ่งครั้ง
     กันสองชั้น: ระหว่างที่การเซฟของเรายังไม่ได้คำตอบ ไม่ขึ้นกล่อง (_dirty) ·
     ได้คำตอบแล้วถ้าเซิร์ฟเวอร์ไม่ได้บอกว่าเราตามหลังใคร (behind) และของที่รอมีเลขไม่เกินที่เราได้ = เสียงสะท้อนของเราเอง ทิ้ง
     มีคนอื่นเซฟคั่น = behind > 0 → ยังดึงเหมือนเดิม ไม่มีอะไรหาย */
  function _laDropEcho(){
    if(!_laPending || (_laPending.version||0) > VER) return;
    _laClearPending();
    var bn=document.getElementById('la-refresh'); if(bn){ bn.remove(); _refreshShown=false; }
  }
  function _laTryRefresh(){
    if(!_laPending) return;
    /* §hiddenDefer (2026-10-15) · แท็บที่ซ่อนอยู่ไม่ต้องดึงก้อนเต็ม 35 MB ทุกครั้งที่มีคนเซฟ · ไม่มีใครดูอยู่
       ของเดิมรอบ 10 วิ/SSE เรียกตรงนี้โดยไม่ดู hidden → แท็บพื้นหลังโหลด+parse+วาดใหม่ทั้งวัน
       _laPending ค้างไว้ · กลับมาดูจอ visibilitychange เรียก _laCheckVersion(0) → ดึงทันที */
    if(document.hidden) return;
    if(_dirty) return;                       /* §selfEcho · การเซฟของเรายังไม่ได้คำตอบ · รอคำตอบก่อน (ตัวจับเวลา 3 วิ/คำตอบจะมาเรียกต่อ) */
    if((_laPending.version||0)<=_laCkSeen) return;   /* หน้าเช็คอินตามทันเวอร์ชันนี้แล้ว */
    if(_laBusy()){ showRefresh(_laPending); return; }
    if(_laCkCanNarrow()){ _laCkNarrow(function(okn){ if(!okn) _laSoftRefresh(); }); return; }
    _laSoftRefresh();
  }
  // poll cloud version
  /* §ckLive2 · ถามเวอร์ชันหนึ่งครั้ง · health=1 คือรอบที่รับผิดชอบรายงานสุขภาพ B2C ด้วย
     ตัวเร็วของหน้าเช็คอินไม่ต้องรายงาน จะได้ไม่เด้งซ้ำกับรอบ 10 วิ */
  // §opsAuth (2026-09-18) · the freshness layer (this poll + the SSE feed below) asks server.js
  //   "has the shared blob's version counter gone up", then answers by re-downloading the whole blob.
  //   With no legacy session it only ever 401s, so it is pure noise — and the SSE one is worse than
  //   noise, because EventSource auto-reconnects on every failure. operation-backend has no blob and
  //   no global version counter, so there is nothing to repoint these at; cross-tab freshness against
  //   it needs its own design. Until that exists, stay off.
  var _laVerBusy=false;
  function _laCheckVersion(health){
    if(window.LA_LEGACY_UNAVAILABLE) return;   // §opsAuth · no server.js session
    if(_laVerBusy) return;                     /* เน็ตหน้าท่าช้า · อย่าให้คำขอซ้อนกันเป็นพรวน */
    _laVerBusy=true;
    var x=new XMLHttpRequest(); x.open('GET',bust('/api/version'),true);
    x.timeout=8000;
    var done=function(){ _laVerBusy=false; };
    x.ontimeout=done; x.onerror=done;
    x.onload=function(){ done();
      if(x.status!==200) return;
      var j={}; try{ j=JSON.parse(x.responseText); }catch(e){}
      if((j.version||0)>VER){ _laSetPending(j); _laTryRefresh(); }
      if(health){ try{ _laB2CHealth(j.b2c); }catch(e){} }
      if(health){ try{ _laB2CIssues(j.b2c); }catch(e){} }
    };
    try{ x.send(); }catch(e){ done(); }
  }
  setInterval(function(){ _laCheckVersion(1); }, 10000);
  /* ══ §codeVer (2026-11-12) · "แบ่งรถแล้ว Refresh กลับมาเป็นก้อนเดิม" ══
     เคส BK-26100528-EP54 · ตัวแก้ §altMan ขึ้นระบบ 15:53 แต่เครื่องที่เปิดหน้าค้างไว้ก่อนนั้น (RSVN06, RSVN01)
     ยังรันโค้ดเก่า · ตัวซิงก์จุดรับเพิ่มของโค้ดเก่ายุบ split กลับเป็น [30,1] แล้วเซฟทับของคนอื่นทุกครั้งที่วาดหน้า
     ระบบไม่เคยรู้เลยว่าตัวเองเป็นโค้ดเก่า · ตรงนี้ให้หน้าเว็บถามเอง
     วิธี: ดึง allotment_v2.html ใหม่ (5 นาทีครั้ง · เฉพาะแท็บที่เปิดดูอยู่) แล้วเทียบ ?v= ของไฟล์ js กับที่ตัวเองโหลดมา
     เทียบเฉพาะ ?v= ที่เป็น hash (8/32 ตัว) · ตัวที่เซิร์ฟเวอร์เติมให้เป็นเลขเวลา deploy ไม่นับ (เปลี่ยนทุก deploy แม้โค้ดเดิม)
     ต่างกัน → window._laStale=true · ขึ้นแถบบอก · โหลดหน้าใหม่เองเมื่อว่างและไม่มีงานค้างเซฟ
     ตัวซ่อมอัตโนมัติ (bookingV2HealAltSplits) ดู _laStale แล้วไม่เขียนทับใคร · ไม่ต้องแก้เซิร์ฟเวอร์ */
  (function(){
    if(window.__laEmbed) return;
    var RX=/js\/([\w.-]+\.js)\?v=([0-9a-f]{32}|[0-9a-f]{8})(?=["'&])/g;
    function sig(txt){ var m, o=[]; RX.lastIndex=0; while((m=RX.exec(txt))) o.push(m[1]+'='+m[2]); o.sort(); return o.join('|'); }
    var mine=''; try{ mine=sig([].map.call(document.querySelectorAll('script[src]'),function(x){ return '"'+x.getAttribute('src')+'"'; }).join(' ')); }catch(e){}
    if(!mine || mine.indexOf('08-app.js=')<0) return;      /* อ่านของตัวเองไม่ได้ = ไม่เดา */
    var lastAt=0, busy=false;
    /* Move the shared lane, not just the notice: booking cards stay in flow and cannot cover it. */
    function dockNotice(d, stack){
      var dock={side:'right', y:1}, drag=null, gap=14;
      try{
        var saved=JSON.parse(localStorage.getItem('la_codever_dock'));
        if(saved && (saved.side==='left' || saved.side==='right') && typeof saved.y==='number' && isFinite(saved.y)){
          dock={side:saved.side, y:Math.max(0, Math.min(1, saved.y))};
        }
      }catch(e){}
      function bounds(){
        var v=window.visualViewport, r=stack.getBoundingClientRect();
        var css=window.getComputedStyle ? window.getComputedStyle(stack) : null;
        function safe(edge){ return css ? parseFloat(css.getPropertyValue('--la-notice-safe-'+edge)) || 0 : 0; }
        var x=(v ? v.offsetLeft : 0)+gap+safe('left'), y=(v ? v.offsetTop : 0)+gap+safe('top');
        var w=v ? v.width : window.innerWidth, h=v ? v.height : window.innerHeight;
        var usableW=w-gap*2-safe('left')-safe('right'), usableH=h-gap*2-safe('top')-safe('bottom');
        return {x:x, y:y, right:Math.max(x, x+usableW-r.width),
          bottom:Math.max(y, y+usableH-r.height), width:r.width, height:r.height, usableHeight:usableH};
      }
      function place(x,y,b){
        stack.style.setProperty('--la-notice-right', (window.innerWidth-x-b.width)+'px');
        stack.style.setProperty('--la-notice-bottom', (window.innerHeight-y-b.height)+'px');
      }
      function layout(){
        if(drag) return;
        var b=bounds();
        stack.style.setProperty('--la-notice-max-height', Math.max(0,b.usableHeight)+'px');
        stack.style.alignItems=dock.side==='left' ? 'flex-start' : 'flex-end';
        place(dock.side==='left' ? b.x : b.right, b.y+(b.bottom-b.y)*dock.y, b);
      }
      function save(){
        try{ localStorage.setItem('la_codever_dock', JSON.stringify(dock)); }catch(e){}
      }
      d.style.touchAction='none'; d.style.userSelect='none'; d.style.cursor='grab';
      d.setAttribute('tabindex','0');
      d.setAttribute('title','Drag to move; snaps to the nearest screen edge. Arrow keys move; Home/End move to top/bottom.');
      d.addEventListener('pointerdown',function(e){
        if(e.isPrimary===false || e.button!==0 || (e.target.closest && e.target.closest('button'))) return;
        var r=stack.getBoundingClientRect();
        drag={id:e.pointerId, x:e.clientX, y:e.clientY, left:r.left, top:r.top, moved:false};
        d.setPointerCapture(e.pointerId);
      });
      d.addEventListener('pointermove',function(e){
        if(!drag || e.pointerId!==drag.id) return;
        var dx=e.clientX-drag.x, dy=e.clientY-drag.y;
        if(!drag.moved && Math.abs(dx)+Math.abs(dy)<5) return;
        drag.moved=true;
        var b=bounds();
        place(Math.max(b.x,Math.min(b.right,drag.left+dx)), Math.max(b.y,Math.min(b.bottom,drag.top+dy)), b);
        d.style.cursor='grabbing';
      });
      function end(e){
        if(!drag || e.pointerId!==drag.id) return;
        if(drag.moved){
          var b=bounds(), r=stack.getBoundingClientRect();
          dock.side=r.left<(b.x+b.right)/2 ? 'left' : 'right';
          dock.y=b.bottom===b.y ? 0 : Math.max(0,Math.min(1,(r.top-b.y)/(b.bottom-b.y)));
          save();
        }
        drag=null; d.style.cursor='grab'; layout();
      }
      d.addEventListener('pointerup',end);
      d.addEventListener('pointercancel',end);
      d.addEventListener('lostpointercapture',end);
      d.addEventListener('keydown',function(e){
        if(e.target!==d) return;
        var b=bounds(), step=40/Math.max(1,b.bottom-b.y);
        if(e.key==='ArrowLeft') dock.side='left';
        else if(e.key==='ArrowRight') dock.side='right';
        else if(e.key==='ArrowUp') dock.y=Math.max(0,dock.y-step);
        else if(e.key==='ArrowDown') dock.y=Math.min(1,dock.y+step);
        else if(e.key==='Home') dock.y=0;
        else if(e.key==='End') dock.y=1;
        else return;
        e.preventDefault(); save(); layout();
      });
      window.addEventListener('resize',layout);
      if(window.visualViewport){
        window.visualViewport.addEventListener('resize',layout);
        window.visualViewport.addEventListener('scroll',layout);
      }
      if(window.ResizeObserver) new ResizeObserver(layout).observe(stack);
      layout();
    }
    function bar(){
      if(document.getElementById('la-codever')) return;
      var d=document.createElement('div'); d.id='la-codever';
      d.setAttribute('role','status');
      d.setAttribute('aria-atomic','true');
      /* §codeVerDot (2026-12-11) · users: the notice card "รก และบังสายตา" · owner picked a small round reload button
         with a red dot and a pulsing ring so it still catches the eye; the sentence slides out on hover/focus.
         The look lives in 02-skins.css (#la-codever, .la-cv-*). The rim around the button stays the drag handle. */
      d.style.cssText='position:relative;order:1;flex-shrink:0;pointer-events:auto;display:flex;align-items:center;padding:6px;border-radius:999px;max-width:100%;box-sizing:border-box';
      var msg='ระบบมีเวอร์ชันใหม่ · ทำงานที่ค้างให้เสร็จก่อน แล้วกดโหลด';
      var tx=document.createElement('span'); tx.className='la-cv-txt'; tx.textContent=msg;
      var bt=document.createElement('button'); bt.type='button'; bt.className='la-cv-btn'; bt.title=msg;
      bt.setAttribute('aria-label','โหลดเวอร์ชันใหม่');
      var ic=document.createElement('span'); ic.className='la-cv-ic'; ic.setAttribute('aria-hidden','true'); ic.textContent='\u21BB';
      var dt=document.createElement('i'); dt.className='la-cv-dot';
      bt.appendChild(ic); bt.appendChild(dt); d.appendChild(tx); d.appendChild(bt);
      d.querySelector('button').onclick=function(){ go(); };
      var stack=document.getElementById('la-savetoast-wrap');
      if(!stack){
        stack=document.createElement('div'); stack.id='la-savetoast-wrap';
        (document.body||document.documentElement).appendChild(stack);
      }
      stack.appendChild(d);
      dockNotice(d,stack);
    }
    /* §codeVerCalm (2026-11-30) · RSVN.Asst (PLA): "while typing the page keeps refreshing and pops me back to the booking page".
       Her API log: about 20 reloads in a day, each a few minutes after a frontend deploy (13 that day). The automatic reload
       retried every 5 s; it skipped the busy check in a hidden tab (switch to the voucher e-mail to copy a name → the tab
       reloads with the booking form open → back on it, the form is gone), and "free" was 300 ms after the last key.
       Owner (2026-11-30): "make auto reload non-mandate, so the user can finish their job". So there is no automatic reload
       any more: the banner stays until the person clicks "โหลดเลย". A stale page is still safe: _laStale stays true, and the
       auto-repair (bookingV2HealAltSplits) writes nothing while it is set. */
    function go(){
      if(_dirty){ try{ _laFlush(); }catch(e){} if(_dirty) return; }   /* งานค้างเซฟต้องขึ้นก่อน */
      try{ _laSaveView(); }catch(e){}
      try{ if(!location.search){ location.replace(location.pathname+'?t='+Date.now()); return; } }catch(e){}
      location.reload();
    }
    function check(){
      if(busy || window._laStale || document.hidden) return;
      if(Date.now()-lastAt < 290000) return;
      lastAt=Date.now(); busy=true;
      var x=new XMLHttpRequest(); x.open('GET', bust(location.pathname), true); x.timeout=20000;
      var done=function(){ busy=false; }; x.ontimeout=done; x.onerror=done;
      x.onload=function(){ done();
        if(x.status!==200) return;
        var s=sig(x.responseText||'');
        if(!s || s.indexOf('08-app.js=')<0) return;        /* ได้หน้า login/หน้าอื่นมา = ไม่ใช่คำตอบ */
        if(s===mine) return;
        window._laStale=true; bar();   /* §codeVerCalm · the banner only: the person reloads when their work is done */
      };
      try{ x.send(); }catch(e){ done(); }
    }
    setTimeout(check, 60000);
    setInterval(check, 60000);
    try{ document.addEventListener('visibilitychange', function(){ if(!document.hidden) check(); }); }catch(e){}
  })();
  /* ══ §ckLive2 (2026-09-22) · "สองเครื่องทำพร้อมกัน · A กดเช็คอิน จอ B อัพเดทอีก 10 วิ" ══
     10 วิ คือคาบของ poll ข้างบน ซึ่งเป็น "ตัวสำรอง" ไม่ใช่ทางหลัก
     ทางหลักคือ SSE ที่ควรถึงใน ~1 วิ · ได้ 10 วิพอดีแปลว่า SSE ของเครื่องนั้นตายไปแล้ว
     EventSource ต่อเองได้เฉพาะตอนสายหลุดกลางคัน · ถ้าเซิร์ฟเวอร์ตอบไม่ใช่ 200
     (เช่น 401 ตอน session สะดุดชั่วครู่) สเปกบอกให้เลิกต่อถาวร แล้วไม่มีใครปลุกอีกเลย
     เน็ตหน้าท่าสะดุดครั้งเดียว = ช้า 10 วิไปทั้งกะ
     ตรงนี้จึงทำสองชั้น · ปลุก SSE เมื่อมันตาย · และถามเวอร์ชันทุก 2 วิตอนเปิดหน้าเช็คอิน
     ไม่เช็คก่อนว่า SSE ตายไหมแล้วค่อยถาม · "ตาย" ที่อ่านได้คือสายขาดเท่านั้น
     สายที่ค้างเปิดแต่ไม่ส่งอะไรเลย (พร็อกซีกลางทางกลืน event) อ่านได้เป็น OPEN ทุกประการ
     ซึ่งเป็นอาการที่เงียบที่สุด · ถามไปเลยจะได้ไม่ต้องเดา
     ⚠ ถามถี่ได้เพราะ /api/version เป็นคิวรีแถวเดียว ไม่ใช่ /api/load ซึ่งเป็นก้อนทั้งระบบ ~20MB
       หยุดเองเมื่อออกจากหน้า หรือแท็บถูกซ่อน · นอกหน้านี้ยังเป็น 10 วิเหมือนเดิม */
  /* ══ §sseCatchup (2026-09-23) · "user 1 แก้ · user 2 เห็นอีก ~10 วิ" ═══════
     วัดจริงบน prod 47 นาที (เครื่องที่ล็อกอินค้างไว้) · SSE หลุดเอง 4 ครั้ง ต่อใหม่ใน 5-11 วิ
     และมีช่วง ~8 นาทีที่สาย "เปิดอยู่" แต่ไม่ส่งอะไรเลย (v64952-64960 ไม่มาทาง SSE สักตัว)
     ของที่เกิดระหว่างสายหลุดไม่ถูกส่งซ้ำ · ต่อใหม่แล้วก็ไม่มีใครถาม → รอ poll 10 วิ
     1) ต่อสำเร็จทุกครั้ง (รวมที่ EventSource ต่อเอง) ถามเวอร์ชันทันที
     2) เซิร์ฟเวอร์ส่ง event 'hb' ทุก 25 วิ · เงียบเกิน 70 วิ = สายตายแบบเงียบ → ต่อใหม่
        เปิดใช้เมื่อเคยได้ hb อย่างน้อยครั้งเดียว · เซิร์ฟเวอร์รุ่นเก่าที่ไม่ส่ง hb จะไม่โดนตัดทุก 70 วิ */
  var _laSSEAt=0, _laSSEHb=false;
  function _laSSEDead(){
    try{
      var es=window.__laSSE; if(!es || es.readyState===2) return true;   /* 2 = CLOSED */
      return _laSSEHb && es.readyState===1 && (Date.now()-_laSSEAt) > 70000;
    }catch(e){ return true; }
  }
  function _laSSEKick(){ if(_laSSEDead()) _laStartSSE(); }
  setInterval(_laSSEKick, 15000);
  try{
    document.addEventListener('visibilitychange', function(){
      if(document.hidden) return;
      _laSSEKick(); _laCheckVersion(0);        /* กลับมาดูจอ · ต้องเห็นของล่าสุดทันที ไม่ใช่รออีกคาบ */
    });
    window.addEventListener('online', function(){ _laSSEKick(); _laCheckVersion(0); });
  }catch(e){}
  setInterval(function(){
    if(!_laLiveView() || document.hidden) return;
    _laCheckVersion(0);
  }, 2000);
  /* ของที่รออยู่ต้องได้ไปทันทีที่ผ่านด่าน · ตัวกลางเดินรอบละ 3 วิ
     ซึ่งบวกเวลารอฟรี ๆ อีกถึง 3 วิให้หน้าที่ต้องการความสด · ไม่มีคำขอเน็ตถ้าไม่มีอะไรรอ */
  /* §sseCatchup · เปิดให้ทุกหน้า ไม่ใช่แค่หน้าเช็คอิน · หน้าอื่นเคยรอตัว 3 วิ + ด่านว่าง 2 วิ
     ⚠ ถี่ได้เพราะ _laSoftRefresh มีตัวกันยิงซ้อน (_laLoadBusy) · ไม่งั้นรอบละ 400ms
       จะยิง /api/load ก้อน 24MB ซ้อนกันหลายลูกระหว่างที่ลูกแรกยังโหลดไม่เสร็จ */
  setInterval(function(){
    if(document.hidden || !_laPending) return;
    if(!_laBusy()) _laTryRefresh();
  }, 400);
  // §B2C sync-down alert (2026-07-31): a failed B2C sync is non-fatal on the server — it logs and moves
  // on — so without this the app looks perfectly healthy while orders silently stop arriving. Server
  // side only reports a fault after 3 consecutive failed runs (~2 min) or 10 min with no successful
  // run at all, so a restart or one dropped connection never puts this on screen.
  // NOT dismissible on purpose: bookings are still being taken on the website while this is up.
  function _laB2CHealth(h){
    var el=document.getElementById('la-b2c-down');
    if(!h || !h.configured || h.ok){ if(el) el.remove(); return; }
    var why = h.neverOk ? 'ยังไม่เคยดึงสำเร็จตั้งแต่เซิร์ฟเวอร์เริ่มทำงาน'
            : (h.staleMin!=null && h.staleMin>=10 ? ('ดึงสำเร็จครั้งล่าสุดเมื่อ '+h.staleMin+' นาทีที่แล้ว')
            : ('ล้มเหลวติดกัน '+(h.consecutive||0)+' ครั้ง'));
    var det = h.phase ? (' · ขั้นตอน '+h.phase) : '';
    var msg = h.message ? ('\n'+h.message) : '';
    if(!el){
      el=document.createElement('div'); el.id='la-b2c-down';
      // Anchored to the BOTTOM, not the top: sticky headers all over the app compute their offset from
      // the --topbar CSS var, so a fixed bar at the top would sit on top of every one of them.
      el.style.cssText='position:fixed;bottom:0;left:0;right:0;z-index:100000;background:#A32D2D;color:#fff;'
        +'font:13px/1.4 "DM Sans",sans-serif;padding:9px 16px;text-align:center;box-shadow:0 -2px 10px rgba(0,0,0,.25)';
      document.body.appendChild(el);
    }
    // Booking ids are not shown because we do not know them — that is the whole problem. Point staff at
    // the B2C admin, which is the only place the missing orders can be read while the sync is down.
    el.innerHTML='&#9888; <b>ดึงข้อมูล B2C ไม่ได้</b> — '+esc(why)+esc(det)
      +' · booking ที่ลูกค้าจองเข้ามาช่วงนี้จะยังไม่ขึ้นในระบบ ให้เช็คที่หน้า B2C admin โดยตรง'
      +(msg?('<span title="'+esc(msg)+'" style="opacity:.75;cursor:help"> &#9432;</span>'):'');
  }
  window._laB2CHealth=_laB2CHealth;
  /* §b2cCheck (2026-10-03) · ใบ B2C ที่นำเข้ามาแล้วแต่ข้อมูลไม่ครบ/ไม่ถูก
     ทุกบั๊กนำเข้าที่ผ่านมาเงียบหมด · ระบบเดาค่าแทนแล้วไปต่อ จนคนหน้าท่าเจอเลขผิด
     ตอนนี้เซิร์ฟเวอร์ตรวจทุกรอบ sync (b2c-map.js b2cCheckOrders) · ที่นี่แค่แสดง
     คนละเรื่องกับแถบแดง "ดึง B2C ไม่ได้" ข้างบน · อันนั้น sync ล่ม อันนี้ sync ปกติแต่ใบมีปัญหา
     สีส้ม มุมซ้ายล่าง ปิดได้ · ปิดแล้วจะขึ้นใหม่เฉพาะเมื่อชุดใบที่มีปัญหาเปลี่ยน (issueSig)
     /api/version ส่งมาแค่จำนวน · รายการดึงจาก /api/b2c/health ตอนกดเปิดเท่านั้น */
  var _LA_B2CI_KEY='la_b2c_issue_hide2';   /* §b2cXFold · new key: a bar hidden by the old X (which looked like 'close') comes back once */
  function _laB2CIssues(h){
    var el=document.getElementById('la-b2c-issues');
    var n=(h&&h.issueCount)||0, sig=(h&&h.issueSig)||'';
    var hidden=''; try{ hidden=localStorage.getItem(_LA_B2CI_KEY)||''; }catch(e){}
    /* §b2cRO (2026-10-15) · owner "ตัว B2C เช็ค ไม่ต้องขึ้นของที่เป็นดูอย่างเดียว"
       คนที่แก้งาน operations ไม่ได้ ก็แก้ใบที่มีปัญหาไม่ได้ · กล่องนี้มีแต่บังจอ (มือถือบังการ์ด booking)
       เช็คทุกรอบที่ /api/version ส่งมา (ราว 10 วิ) · ME โหลดเสร็จทีหลังก็ซ่อนเองในรอบถัดไป */
    var ro=false; try{ ro=(typeof window.laCanEditArea==='function') && !window.laCanEditArea('operations'); }catch(e){}
    if(!n || hidden===sig || ro){ if(el) el.remove(); return; }
    if(!el){
      el=document.createElement('div'); el.id='la-b2c-issues';   /* หน้าตา/ตำแหน่งอยู่ css/01-base.css §b2cCheck */
      document.body.appendChild(el);
    }
    if(el.getAttribute('data-sig')===sig && el.getAttribute('data-n')===String(n)) return;   /* ไม่ต้องวาดใหม่ทุก 10 วิ */
    el.setAttribute('data-sig',sig); el.setAttribute('data-n',String(n));
    /* §noticeMini · sidebar ยุบ (body.sb-collapsed) เลนซ้ายแคบเหลือ 84px · ใช้แถว .la-b2ci-sh สั้น ๆ แทน (CSS สลับให้) */
    el.innerHTML='<div class="la-b2ci-sh" onclick="_laB2CIssuesOpen()" title="ใบ B2C ที่ต้องเช็ค '+n+' รายการ"><b>&#9888; '+n+'</b><i>B2C เช็ค</i></div>'
      +'<div class="la-b2ci-full" style="display:flex;align-items:center;gap:8px;padding:8px 10px 8px 12px">'
      +'<span>&#9888;</span><b style="cursor:pointer;flex:1" onclick="_laB2CIssuesOpen()">ใบ B2C ที่ต้องเช็ค '+n+' รายการ</b>'
      +'<span title="ปิดรายการ · กดอีกครั้งตอนปิดอยู่ = ซ่อนจนกว่าจะมีใบใหม่ที่มีปัญหา" style="cursor:pointer;opacity:.6;padding:0 4px" '
      +'onclick="_laB2CIssuesHide(\''+esc(sig)+'\')">&times;</span></div>'
      +'<div id="la-b2c-issues-list" style="display:none;max-height:46vh;overflow:auto;border-top:1px solid #EAD9B0"></div>';
  }
  window._laB2CIssues=_laB2CIssues;
  window._laB2CIssuesHide=function(sig){
    /* §b2cXFold (2026-11-30) · owner: "พอกด X มันก็หายไปเลย" · with the list open, X only closes the list (the bar stays);
       X on the closed bar hides it until the set of problem orders changes, as before */
    var bx=document.getElementById('la-b2c-issues-list'), wr=document.getElementById('la-b2c-issues');
    if(bx && wr && bx.style.display!=='none'){ bx.style.display='none'; wr.classList.remove('open'); return; }
    try{ localStorage.setItem(_LA_B2CI_KEY, sig); }catch(e){}
    var el=document.getElementById('la-b2c-issues'); if(el) el.remove();
  };
  window._laB2CIssuesOpen=function(){
    var box=document.getElementById('la-b2c-issues-list'), wrap=document.getElementById('la-b2c-issues'); if(!box) return;
    if(box.style.display!=='none'){ box.style.display='none'; wrap.classList.remove('open'); return; }
    box.style.display='block'; wrap.classList.add('open'); box.innerHTML='<div style="padding:10px 12px;opacity:.7">กำลังโหลด…</div>';
    /* §opsB2CHealth · the list comes from operation-backend /v1/b2c/issues (ops/44-ops-b2c-health.js) */
    var fail=function(){ box.innerHTML='<div style="padding:10px 12px">โหลดไม่สำเร็จ ลองใหม่อีกครั้ง</div>'; };
    if(!window.laOpsB2CIssues){ fail(); return; }
    window.laOpsB2CIssues(function(j){
      var L=(j&&j.issues)||[];
      /* §b2cAddon · ใบที่มีแต่บริการเสริมและผูกกับใบเอเจนต์ได้แล้ว ไม่ใช่ปัญหา · แยกไว้ส่วนสีเขียวข้างล่าง */
      var W=L.filter(function(i){ return i.code!=='addon_linked'; }), G=L.filter(function(i){ return i.code==='addon_linked'; });
      if(!L.length){ box.innerHTML='<div style="padding:10px 12px">ไม่มีรายการแล้ว</div>'; return; }
      var row=function(i,ok){
        return '<div class="'+(ok?'la-b2ci-ok':'la-b2ci-warn')+'" style="display:flex;gap:10px;padding:7px 12px;border-bottom:1px solid '+(ok?'#DCEDE2;background:#F1F8F3;color:#1F4D37':'#F3E7CC')+';align-items:baseline">'
          +'<a href="javascript:void 0" onclick="window.dashOpenBooking&&dashOpenBooking(\''+esc(i.id)+'\')" '
          +'style="font-family:\'DM Mono\',monospace;font-weight:700;color:#185FA5;white-space:nowrap;text-decoration:none">'+esc(i.ref)+'</a>'
          +'<span>'+esc(i.msg)+'</span></div>';
      };
      box.innerHTML=W.map(function(i){ return row(i,false); }).join('')
        +(G.length?('<div style="padding:7px 12px 5px;font-size:11px;font-weight:800;letter-spacing:.06em;color:#2F6B4F;background:#F1F8F3">บริการเสริมของใบเอเจนต์ · ไม่กินที่นั่ง · '+G.length+'</div>'
          +G.map(function(i){ return row(i,true); }).join('')):'');
    }, fail);
  };
  // Real-time push via SSE · server notifies instantly on any save (poll above is just a fallback)
  // §opsAuth (2026-09-18) · a 401 on /api/events turns into an endless EventSource reconnect loop.
  function _laStartSSE(){ if(typeof EventSource==='undefined') return; if(window.LA_LEGACY_UNAVAILABLE) return; try{ if(window.__laSSE) window.__laSSE.close(); var es=new EventSource('/api/events');
    _laSSEAt=Date.now();
    es.onopen=function(){ _laSSEAt=Date.now(); _laCheckVersion(0); };           /* §sseCatchup · เก็บของที่หลุดไประหว่างสายขาด */
    es.addEventListener('hb', function(){ _laSSEAt=Date.now(); _laSSEHb=true; });
    es.onmessage=function(e){ _laSSEAt=Date.now(); try{ var j=JSON.parse(e.data); if((j.version||0)>VER){ _laSetPending(j); _laTryRefresh(); } }catch(_){} }; window.__laSSE=es; }catch(e){} }
  _laStartSSE();
  // keep the saved screen fresh · once new data is pending, seamlessly refresh the moment the user goes idle
  setInterval(function(){ _laSaveView(); if(_laPending && !_laBusy()) _laTryRefresh(); }, 3000);
  /* §ckDay · ออกจากหน้าเช็คอินเมื่อไหร่ ต้องตามก้อนเต็มให้ครบ
     ระหว่างอยู่หน้านั้นเราจงใจตามแค่ของวันนั้น · ส่วนอื่นของก้อนค้างไว้ */
  (function(){
    var was=false;
    setInterval(function(){
      var now=_laLiveView();
      if(was && !now && _laCkSeen){ _laCkSeen=0; if(!_laBusy()) _laSoftRefresh(); }
      was=now;
    }, 1000);
    try{ document.addEventListener('visibilitychange', function(){
      if(document.hidden && _laCkSeen){ _laCkSeen=0; }   /* ซ่อนแท็บ · รอบหน้าที่กลับมาให้ดึงเต็ม */
    }); }catch(e){}
  })();
  /* §liveNoticeOne (2026-11-28) · a background sync account (lk_service, …_service, …sync) is not "someone else":
     its change still loads by itself when idle (_laPending), it just raises no card. owner: "เหมือนมันจะรกเกิน" */
  function _laSysActor(by){ return /(^|[._\s-])(service|sync|system|bot)$/i.test(String(by||'')) || /^system$/i.test(String(by||'')); }
  function showRefresh(info){ if(_refreshShown) return; if(info && _laSysActor(info.updated_by)) return; _refreshShown=true; onReady(function(){ var d=document.createElement('div'); d.id='la-refresh'; /* §laRefresh (2026-09-11) · หน้าตา/ตำแหน่งย้ายไปอยู่ css/01-base.css แล้ว
       ของเดิมเป็น inline style ลอยกลางก้นจอ · ที่นี่เหลือแค่เนื้อความ
       บรรทัดบน = เกิดอะไรขึ้น · บรรทัดล่าง = ใครทำ + ระบบจะทำอะไรต่อ */
    var _by=(info&&info.updated_by)?('โดย '+esc(info.updated_by)+' · '):'';
    d.innerHTML='<span class="la-rf-dot"></span>'
      +'<span class="la-rf-tx"><b>มีข้อมูลใหม่จากคนอื่น</b>'
      +'<i>'+_by+'จะรีเฟรชอัตโนมัติเมื่อว่าง</i></span>'
      +'<button onclick="_laSoftRefresh(true)">โหลดเลย</button>'; document.body.appendChild(d); }); }
  // §B2C new-booking alert helpers (2026-07-24)
  var _B2C_CXL=['cancelled','rejected','cancelled_weather'];
  /* §b2cPop · จำ id ของใบ b2c ที่รู้จักแล้วไว้ในหน่วยความจำ
     ของเดิมเทียบด้วยการ JSON.parse สตริงบล็อบทั้งเก่าและใหม่
     วัดของจริงบล็อบ 15.2 MB · เท่ากับ parse 15 MB สองรอบทุกครั้งที่มีของเข้า
     ตอนนี้รับ object ที่ _laSoftRefresh parse ไว้แล้ว (live · §lazyBase) · parse เพิ่ม 0 รอบ
     จึงเทียบได้ทุกรอบโดยไม่ต้องเดาจาก updated_by

     รอบแรกที่เห็นข้อมูล จำเฉย ๆ ไม่เด้ง
     ไม่งั้นเปิดแอปครั้งแรกจะเด้งว่ามีของใหม่เท่าจำนวนใบ b2c ทั้งกอง */
  var _laB2CSeen=null;
  var _B2C_PIER={tublamu:'Tub Lamu', panwa:'Visit Panwa', ranong:'Ranong',rawai:'Rawai'};
  function _laB2CScan(obj){
    var out=[], arr=obj&&obj.sb_bookings;
    if(!Array.isArray(arr)) return out;
    var first=(_laB2CSeen===null), seen={}, rm={};
    if(!first && Array.isArray(obj.routes)) obj.routes.forEach(function(r){
      if(r&&r.id) rm[r.id]={n:(r.name||r.id), p:(_B2C_PIER[r.pier]||r.pier||'')}; });
    for(var i=0;i<arr.length;i++){
      var b=arr[i]; if(!b||!b.id) continue;
      if(String(b.id).indexOf('b2c_')!==0) continue;
      if(b.status&&_B2C_CXL.indexOf(b.status)>=0) continue;   /* ยกเลิกแล้วไม่นับ */
      seen[b.id]=1;
      if(first || _laB2CSeen[b.id]) continue;
      out.push(_laB2CItem(b, rm));
    }
    _laB2CSeen=seen;
    return first?[]:out;
  }
  /* หนึ่งใบ → หนึ่งแถวของการ์ด · rm = routeId → {n: ชื่อเส้นทาง, p: ท่า} */
  function _laB2CItem(b, rm){
    var t=(b.trips&&b.trips[0])||{}, pax=0;
    (b.trips||[]).forEach(function(tp){ var p=tp.pax||{};
      for(var k in p){ if(/^(ad|chd|inf|foc)(_fr|_th)?$/.test(k)) pax+=(+p[k]||0); } });
    var r=(rm&&rm[t.routeId])||{}, ps=b.paymentSnapshot||{};
    return { id:b.id, ref:_laB2CRef(b), route:(r.n||t.routeId||'-'), port:(r.p||''),
             date:(t.date||''), pax:pax,
             total:(b.priceBreakdown&&b.priceBreakdown.total)||b.total||0,
             lead:(b.leadPax||''), paid:(ps.paidStatus||''),
             trips:(b.trips||[]).length };
  }
  /* เลขที่ที่ลูกค้าถือมาคือ voucherRef · id จริงเป็น b2c_BK-001_1
     ตัดทั้งหัว b2c_ และหาง _1 ที่เป็นลำดับทริป ไม่ใช่ส่วนหนึ่งของเลขที่ */
  function _laB2CRef(b){
    if(b&&b.voucherRef) return String(b.voucherRef);
    return String((b&&b.id)||'').replace(/^b2c_/,'').replace(/_\d+$/,'');
  }
  /* ชื่อย่อ · "NALINRAT KUNPHIPHIT" → "Nalinrat K." · แถบท้ายมีที่จำกัด */
  function _laB2CWho(nm){
    var p=String(nm||'').trim().split(/\s+/).filter(Boolean);
    if(!p.length) return '';
    var f=p[0].charAt(0).toUpperCase()+p[0].slice(1).toLowerCase();
    return p.length>1 ? (f+' '+p[1].charAt(0).toUpperCase()+'.') : f;
  }
  /* สถานะชำระเงิน · ค่าจริงในข้อมูล paid 86 / deposit 16 / unpaid 4 จาก 107 ใบ */
  function _laB2CPaid(v){
    if(v==='paid')    return {t:'\u2713 PAID', c:'#409060'};
    if(v==='deposit') return {t:'DEPOSIT',     c:'#B07500'};
    if(v==='unpaid')  return {t:'UNPAID',      c:'#BA1824'};
    return null;
  }
  /* §b2cEn · การ์ดนี้เป็นภาษาอังกฤษทั้งใบ · วันที่จึงใช้เดือนอังกฤษด้วย
     ใช้ที่การ์ด B2C ที่เดียว ไม่กระทบวันที่ในหน้าอื่น */
  function _laFmtDate(s){ if(!s) return '-'; var p=String(s).split('-'); if(p.length<3) return s; var M=['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']; return (+p[2])+' '+(M[+p[1]]||p[1])+' '+p[0]; }
  // Jump to Booking → By-Trip tab for the alerted booking's date
  function _laB2CGoTo(date){ try{ laOpenBooking({ tab:'bytrip', date:date||undefined, route:date?null:undefined }); }catch(e){} }   /* §vue1open · also moves the By Trip month (window._bkV2T2Cursor did nothing: it is a let) */
  function _laBeep(){ try{ var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; var ctx=window.__laAC||(window.__laAC=new AC()); function tone(freq,at,dur){ var o=ctx.createOscillator(),g=ctx.createGain(); o.type='sine'; o.frequency.value=freq; o.connect(g); g.connect(ctx.destination); var t=ctx.currentTime+at; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.35,t+0.02); g.gain.exponentialRampToValueAtTime(0.0001,t+dur); o.start(t); o.stop(t+dur+0.02); } function play(){ try{ tone(880,0,0.16); tone(1174,0.16,0.22); }catch(e){} } if(ctx.state==='suspended'){ try{ var p=ctx.resume(); if(p&&p.then) p.then(play).catch(play); else play(); }catch(e){ play(); } } else { play(); } }catch(e){} }
  /* §b2cPop · คิวเดียวกับ save toast · มุมขวาบนมีเจ้าของคนเดียว
     ของเดิมสองเจ้าลงพิกัดเดียวกัน (top:16 right:16) แล้ว save toast z-index สูงกว่า
     กดบันทึกอยู่แล้วมี booking เข้า = การ์ดโดนทับสนิท 4 วินาที
     และ .la-b2c-alert เองก็ไม่มีกล่องเรียง append กี่ใบก็ทับกันเอง
     กล่องนี้เป็น flex column อยู่แล้ว เรียงลงมาทั้งสองเจ้า ไม่มีทางทับอีก
     สไตล์ต้องตรงกับที่ 08-app.js สร้าง เพราะใครถึงก่อนก็เป็นคนสร้าง */
  function _laB2CStack(){
    var w=document.getElementById('la-savetoast-wrap');
    if(!w){ w=document.createElement('div'); w.id='la-savetoast-wrap';
      w.style.cssText='position:fixed;z-index:100001;display:flex;flex-direction:column;gap:10px;pointer-events:none';
      document.body.appendChild(w); }
    /* §b2cCard · ตำแหน่ง 5 · ขวาบนสุด · ตั้งทุกครั้ง ไม่ใช่แค่ตอนสร้าง
       เพราะกล่องนี้ใช้ร่วมกับ save toast ใครถึงก่อนก็เป็นคนสร้าง
       วัดจากหน้าจริง · การ์ดสูง 156px กินช่วง 8-164px
       แถบหัว Re-confirm อยู่ 22-155px · ทับแค่แถบหัว เลยเข้าการ์ดใบแรก 9px
       ซึ่งเป็นมุมโค้ง ไม่มีตัวอักษร */
    w.style.top='8px'; w.style.right='12px'; w.style.left='auto'; w.style.bottom='auto';
    return w;
  }
  /* สไตล์ของการ์ด · ใส่ครั้งเดียว */
  function _laB2CCSS(){
    if(document.getElementById('la-b2c-css')) return;
    var st=document.createElement('style'); st.id='la-b2c-css';
    st.textContent=
     '.la-b2c-alert{pointer-events:auto;width:384px;max-width:calc(100vw - 24px);background:#fff;'
      +'border-radius:12px;overflow:hidden;box-shadow:0 18px 42px rgba(10,20,40,.32);'
      +'font-family:"DM Sans",-apple-system,sans-serif}'
     /* หัวจดหมาย · ค่าทุกตัวถอดจากใบ Booking Confirmation จริง */
     +'.la-b2c-alert .lh{position:relative;display:flex;align-items:stretch;gap:11px;'
      +'padding:0 24px 0 0;border-bottom:1.5px solid #EFEBE2}'
     +'.la-b2c-alert .lh img{height:54px;width:auto;display:block;flex:none}'
     +'.la-b2c-alert .bn{align-self:center;min-width:0;flex:1}'
     +'.la-b2c-alert .bn b{display:block;font-size:13px;font-weight:800;color:#020E48;line-height:1.15}'
     +'.la-b2c-alert .bn i{display:block;font-size:9px;color:#797979;font-style:italic;margin-top:1px}'
     +'.la-b2c-alert .rt{align-self:center;text-align:right;flex:none}'
     +'.la-b2c-alert .rt i{display:block;font-style:normal;font-size:8px;font-weight:800;'
      +'letter-spacing:.11em;color:#111;text-transform:uppercase}'
     +'.la-b2c-alert .rt b{display:block;font-size:15px;font-weight:800;font-style:italic;'
      +'color:#BA1824;margin-top:1px;white-space:nowrap}'
     +'.la-b2c-alert .rt em{display:block;font-size:8.5px;font-style:italic;color:#9A958B;margin-top:1px}'
     +'.la-b2c-alert .xx{position:absolute;top:6px;right:5px;width:17px;height:17px;display:flex;'
      +'align-items:center;justify-content:center;color:#C6C0B4;font-size:14px;line-height:1;cursor:pointer}'
     +'.la-b2c-alert .xx:hover{color:#8A8378}'
     /* ทริปใบเดียว */
     +'.la-b2c-alert .tp{padding:10px 14px 0;cursor:pointer}'
     +'.la-b2c-alert .t1{display:flex;align-items:baseline;gap:9px}'
     +'.la-b2c-alert .t1 s{text-decoration:none;flex:1;min-width:0;font-size:13px;font-weight:800;'
      +'color:#111;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
     +'.la-b2c-alert .t1 u{text-decoration:none;font-size:12.5px;font-weight:800;color:#2D4479;'
      +'font-family:"DM Mono",ui-monospace,monospace;white-space:nowrap}'
     +'.la-b2c-alert .t2{font-size:11px;color:#797979;margin-top:2px;'
      +'font-family:"DM Mono",ui-monospace,monospace}'
     +'.la-b2c-alert .t2 b{color:#111;font-weight:500}'
     /* หลายใบ */
     +'.la-b2c-alert .rows{padding:2px 14px 0}'
     +'.la-b2c-alert .rw{display:flex;align-items:baseline;gap:9px;padding:7px 6px;margin:0 -6px;'
      +'border-top:1px solid #F3EFE6;border-radius:7px;cursor:pointer}'
     +'.la-b2c-alert .rw:first-child{border-top:0}'
     +'.la-b2c-alert .rw:hover{background:#F5F8FC}'
     +'.la-b2c-alert .rw s{text-decoration:none;flex:1;min-width:0;font-size:12.5px;font-weight:700;'
      +'color:#111;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
     +'.la-b2c-alert .rw em{font-style:normal;font-size:10.5px;color:#8A8378;'
      +'font-family:"DM Mono",ui-monospace,monospace;white-space:nowrap}'
     +'.la-b2c-alert .rw u{text-decoration:none;font-size:11.5px;font-weight:500;color:#2D4479;'
      +'font-family:"DM Mono",ui-monospace,monospace;white-space:nowrap;min-width:56px;text-align:right}'
     +'.la-b2c-alert .rw n{font-size:8.5px;font-style:italic;font-weight:800;color:#BA1824;'
      +'white-space:nowrap;min-width:60px;text-align:right;overflow:hidden;text-overflow:ellipsis}'
     +'.la-b2c-alert .more{padding:7px 0 8px;border-top:1px solid #F3EFE6;font-size:10.5px;'
      +'color:#A09A8E;font-weight:600}'
     /* แถบท้าย */
     +'.la-b2c-alert .ft{display:flex;align-items:center;gap:9px;margin-top:10px;'
      +'padding:9px 14px 11px;border-top:1px solid #EFEBE2;background:#F1F4F9}'
     +'.la-b2c-alert .ft i{font-style:normal;font-size:8px;font-weight:800;letter-spacing:.14em;'
      +'color:#8E9CBB;text-transform:uppercase;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
     +'.la-b2c-alert .ft b{font-size:14px;font-weight:800;color:#2D4479;'
      +'font-family:"DM Mono",ui-monospace,monospace;white-space:nowrap}'
     +'.la-b2c-alert .ft .pd{font-size:10.5px;font-weight:800;white-space:nowrap}'
     +'.la-b2c-alert .ft a{margin-left:auto;font-size:11.5px;font-weight:700;color:#fff;'
      +'text-decoration:none;background:#02104D;border-radius:7px;padding:6px 12px;'
      +'white-space:nowrap;cursor:pointer}'
     +'.la-b2c-alert .ft a:hover{background:#04197A}';
    document.head.appendChild(st);
  }
  function _laB2CAlert(list){ if(!list||!list.length) return;
    /* §bkMroQuiet (2026-10-15) · owner "หน้าของ Version ดูอย่างเดียว ตัวที่มี Notice เด้งเตือนไม่ต้องขึ้นให้เห็น"
       body.bk-mro = มือถือ + บัญชีแก้ operations ไม่ได้ + อยู่หน้า Booking (08-app.js §bkMro ตั้งให้)
       การ์ด B2C ใบใหม่มีแต่ปุ่มพาไปจัดงาน · ไม่วาดการ์ด ไม่ส่งเสียง · ใบจะขึ้นในรายการเองหลังดึงข้อมูลรอบนั้น */
    try{ if(document.body && document.body.classList.contains('bk-mro')) return; }catch(e){}
    var n=list.length, show=list.slice(0,3), rest=n-show.length, one=list[0];
    var tPax=0, tAmt=0, dates=[];
    list.forEach(function(x){ tPax+=(+x.pax||0); tAmt+=(+x.total||0); if(x.date) dates.push(x.date); });
    dates.sort();
    var goDate=dates[0]||'';
    var _2=function(v){ return (v<10?'0':'')+v; };
    var nw=new Date(), hhmm=_2(nw.getHours())+':'+_2(nw.getMinutes());
    var B=function(v){ return Number(v||0).toLocaleString(); };
    onReady(function(){
      _laB2CCSS();
      var wrap=_laB2CStack();
      var d=document.createElement('div'); d.className='la-b2c-alert';

      /* หัวจดหมาย · ช่องแดงเป็นเลขที่ใบจองถ้ามาใบเดียว ถ้าหลายใบเป็นจำนวนใบ */
      var head='<div class="lh">'
        +'<img src="assets/la-tab.png" alt="" onerror="this.style.display=\'none\'">'
        +'<span class="bn"><b>LOVE ANDAMAN</b><i>Your experience, Our Passion</i></span>'
        +'<span class="rt"><i>'+(n>1?'New bookings':'New booking')+'</i>'
          +'<b>'+esc(n>1?(n+' bookings'):(one.ref||'-'))+'</b>'
          +'<em>'+hhmm+' &middot; B2C</em></span>'
        +'<span class="xx" title="Close">&times;</span>'
      +'</div>';

      var body, foot;
      if(n===1){
        /* ใบเดียว · เจอบ่อยที่สุด · ข้อมูลจริง 107 ใบไม่มีใบไหนเกิน 1 ทริป */
        var sub=[_laFmtDate(one.date)];
        if(one.port) sub.push(one.port);
        sub.push((one.pax||0)+' pax');
        body='<div class="tp" data-d="'+esc(one.date)+'">'
            +'<div class="t1"><s>'+esc(one.route)+'</s><u>THB '+B(one.total)+'</u></div>'
            +'<div class="t2"><b>'+esc(sub[0])+'</b> &middot; '+esc(sub.slice(1).join(' \u00b7 '))+'</div>'
          +'</div>';
        var pd=_laB2CPaid(one.paid), who=_laB2CWho(one.lead);
        foot='<div class="ft"><i>'+esc(who||'\u2014')+'</i>'
            +(pd?('<span class="pd" style="color:'+pd.c+'">'+pd.t+'</span>'):'')
            +'<a data-d="'+esc(one.date)+'">Open booking &rsaquo;</a></div>';
      } else {
        /* หลายใบ · กดบรรทัดไหนไปวันของใบนั้น ไม่ใช่วันของใบแรก */
        body='<div class="rows">'
          + show.map(function(x){
              return '<div class="rw" data-d="'+esc(x.date)+'" title="Go to '+esc(_laFmtDate(x.date))+'">'
                +'<s>'+esc(x.route)+'</s>'
                +'<em>'+esc(_laFmtDate(x.date))+' &middot; '+(x.pax||0)+' pax</em>'
                +'<u>'+B(x.total)+'</u><n>'+esc(x.ref||'')+'</n></div>'; }).join('')
          + (rest>0?('<div class="more">+'+rest+' more</div>'):'')
        +'</div>';
        foot='<div class="ft"><i>'+n+' bookings &middot; '+tPax+' pax</i>'
            +'<b>THB '+B(tAmt)+'</b>'
            +'<a data-d="'+esc(goDate)+'">View all &rsaquo;</a></div>';
      }
      d.innerHTML=head+body+foot;

      var go=function(dt){ try{ _laB2CGoTo(dt||goDate); }catch(e){} try{ d.remove(); }catch(e){} };
      Array.prototype.forEach.call(d.querySelectorAll('[data-d]'), function(r){
        r.onclick=function(e){ if(e&&e.stopPropagation)e.stopPropagation(); go(r.getAttribute('data-d')); };
      });
      var xb=d.querySelector('.xx');
      if(xb) xb.onclick=function(e){ if(e&&e.stopPropagation)e.stopPropagation(); try{d.remove();}catch(_){} };
      wrap.appendChild(d);
      /* หลายใบให้เวลานานขึ้นตามจำนวน · และชี้ค้างไว้แล้วรอ
         ของเดิม 8 วินาทีตายตัว อ่านไม่ทันก็คือไม่ทัน */
      var dur=Math.min(20000, 8000+2500*(n-1)), tm=null;
      var close=function(){ try{ d.style.transition='opacity .4s'; d.style.opacity='0';
        setTimeout(function(){ try{d.remove();}catch(e){} },400); }catch(e){} };
      var arm=function(){ tm=setTimeout(close, dur); };
      d.onmouseenter=function(){ if(tm){ clearTimeout(tm); tm=null; } };
      d.onmouseleave=function(){ if(!tm) arm(); };
      arm();
    }); _laBeep(); }
  /* §b2cPopOps (2026-11-28) · owner picked "Bring back legacy top-right card" for a new B2C booking.
     With operation-backend there is no legacy blob to scan, so 70-ops-changes.js hands over the bookings the change
     feed announced as created (already in the local shape, 40-ops-bookings.js fromServer) and this draws the same card. */
  window._laB2CAlertBookings=function(bks){
    var rm={};
    try{ if(typeof ROUTES!=='undefined' && Array.isArray(ROUTES)) ROUTES.forEach(function(r){
      if(r&&r.id) rm[r.id]={n:(r.name||r.id), p:(_B2C_PIER[r.pier]||r.pier||'')}; }); }catch(e){}
    var list=(bks||[]).filter(function(b){ return b && !(b.status && _B2C_CXL.indexOf(b.status)>=0); })
      .map(function(b){ return _laB2CItem(b, rm); });
    _laB2CAlert(list);
    return list.length;
  };
  // Prime/resume the AudioContext on the first user gesture so the alert beep can actually play
  // (browsers keep a freshly-created AudioContext 'suspended' until a gesture unlocks audio).
  (function(){ function _laPrimeAudio(){ try{ var AC=window.AudioContext||window.webkitAudioContext; if(!AC) return; if(!window.__laAC) window.__laAC=new AC(); if(window.__laAC.state==='suspended') window.__laAC.resume(); }catch(e){} } ['pointerdown','keydown','touchstart'].forEach(function(ev){ try{ document.addEventListener(ev,_laPrimeAudio,{passive:true,capture:true}); }catch(e){} }); })();

  // 4) UI · user badge + logout + (admin) user mgmt
  /* §domReady (2026-10-24) · was "if(document.body) fn()". The deploy build defers every script (tools/build-assets.mjs),
     so <body> already exists while this file runs, and the block below ran at once: laApplyPerms() reached LA_AREAS
     (var, assigned further down) while it was still undefined and threw for every non-admin. The rest of this file then
     never ran: no laAllowed/laCanEditArea/laCanAct/laLimited, every menu open (parity/tasks/roles.mjs). Undeferred, as in
     lk-inbox, these callbacks always waited for DOMContentLoaded, after every script had run; now they do here too. */
  function onReady(fn){ if(_laDomReady || document.readyState==='complete') fn(); else document.addEventListener('DOMContentLoaded',fn); }
  onReady(function(){
    var st=document.createElement('style'); st.textContent='#la-userbadge{position:fixed;bottom:12px;left:12px;z-index:99998;display:flex;align-items:center;gap:8px;max-width:230px;flex-wrap:wrap;background:rgba(20,40,30,.92);color:#eafff2;border:1px solid rgba(255,255,255,.15);border-radius:20px;padding:5px 6px 5px 12px;font:12px/1.2 "DM Sans",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.18)}#la-userbadge b{font-weight:700}.la-ub-btn{background:rgba(255,255,255,.14);border:none;color:#eafff2;border-radius:13px;padding:4px 10px;font-size:11px;cursor:pointer;font-family:inherit}.la-ub-btn:hover{background:rgba(255,255,255,.26)}.la-modal{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;font-family:"DM Sans",sans-serif}.la-card{background:#fff;border-radius:14px;width:560px;max-width:94vw;max-height:86vh;overflow:auto;box-shadow:0 24px 70px rgba(0,0,0,.3)}';
    document.head.appendChild(st);
    var b=document.createElement('div'); b.id='la-userbadge';
    b.innerHTML='<span>👤 <b>'+esc(ME.name||ME.username)+'</b>'+(ME.role==='admin'?' · admin':(laCanEdit()?'':' · <span style="color:#FFD08A">👁 ดูอย่างเดียว</span>'))+(LASTBY?(' <span style="opacity:.7">· แก้ล่าสุด '+esc(LASTBY)+'</span>'):'')+'</span>'+(ME.role==='admin'?'<button class="la-ub-btn" onclick="__laUsers()">ผู้ใช้</button>':'')+'<button class="la-ub-btn" onclick="__laLogout()">ออก</button>';
    document.body.appendChild(b);
    if(!laCanEdit()){ var vb=document.createElement('div'); vb.id='la-viewonly'; vb.style.cssText='position:fixed;bottom:12px;right:12px;z-index:99998;background:#7A4A00;color:#fff;border-radius:20px;padding:6px 14px;font:12px/1.25 "DM Sans",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.22)'; vb.innerHTML='👁 โหมดดูอย่างเดียว · การแก้ไขจะไม่ถูกบันทึก'; document.body.appendChild(vb); }
    laWrapNav(); laApplyPerms(); laApplyAdminOnly(); setTimeout(laApplyPerms,600); setTimeout(laApplyAdminOnly,600); setTimeout(_laRestoreView,850);
  });
  // ── Per-user area access (role-based nav gating) ──
  var LA_AREAS=[{k:'overview',t:'ภาพรวม · Dashboard/Calendar'},{k:'operations',t:'ปฏิบัติการ · Booking/Boat Op/รถ'},{k:'sales',t:'ขาย · Agents/Rate/Demand'},{k:'accounting',t:'บัญชี · Accounting/PFM'},{k:'fleet',t:'เรือ/ช่าง · Fleet/Maintenance'},{k:'pier',t:'ท่าเรือ · Office ท่าเรือ'},{k:'config',t:'ตั้งค่า · Programs/Team'}];
  var LA_PRESETS={Sales:['overview','sales'],Operations:['overview','operations'],Fleet:['fleet'],Accounting:['overview','accounting'],Pier:['pier']};
  /* §salesBkView (2026-11-28) · owner approved: ชุดลัด Sales ให้เห็นหน้า Booking แบบดูอย่างเดียวด้วย
     (หน้ามือถือ By trip ของเซลล์ §bkMroSales ต้องมีสิทธิ์ดูหน้า Booking) · เพิ่มแค่ "เมนูที่ดูได้"
     ไม่เพิ่มพื้นที่ operations เข้า edit · ชุดลัดเป็นปุ่มช่วยติ๊กตอนแก้ผู้ใช้เท่านั้น ผู้ใช้ที่บันทึกไว้แล้วไม่เปลี่ยนเอง */
  var LA_PRESET_VIEW={Sales:['booking']};
  /* §permLeak (2026-11-28) · owner เลือก "แก้หน้าจอ": ชุดลัด Sales/Operations/Accounting มีกลุ่ม overview
     ซึ่งรวม Executive Board (รายได้ กำไรขั้นต้น ต้นทุน) ไปด้วย · ชุดลัดไม่ให้หน้านี้แล้ว ต้องติ๊กเอง
     "ทุกพื้นที่" ยังได้ครบเหมือนเดิม · ผู้ใช้ที่บันทึกไว้แล้วไม่เปลี่ยนเอง */
  var LA_PRESET_HIDE=['execboard'];
  var LA_VIEW_AREA={'sales-board':'sales','b2b-dash':'sales','contract-tmpl':'sales',dashboard:'overview',execboard:'overview',actionboard:'overview',calendar:'overview',daily:'overview',booking:'operations',operation:'operations',vehicles:'operations',vanjobs:'operations',vancheckin:'operations',piercheckin:'operations',landcheckin:'operations',travelsum:'operations',dailyreport:'operations','pickup-setup':'operations',boatassign:'operations',agents:'sales','agent-logins':'sales','pos-keys':'sales','rate-types':'sales','rate-admin':'sales',b2c:'sales',staff:'sales',marketdata:'sales',lycompare:'sales',pickupmap:'sales',charterprice:'sales',accounting:'accounting',costing:'accounting',trippl:'accounting',dailypfm:'accounting',prpo:'accounting','fl-work':'fleet','fl-dashboard':'fleet','fl-boatstatus':'fleet','fl-dailyreport':'fleet','fl-incident':'fleet','fl-projects':'fleet','fl-maintenance':'fleet','fl-inventory':'fleet','fl-consumables':'fleet','fl-cost':'fleet','fl-insights':'fleet','fl-fuel':'fleet','fl-asset':'fleet','po-panwa':'pier','po-tublamu':'pier','po-ranong':'pier','poj-panwa':'pier','poj-tublamu':'pier','poj-ranong':'pier','pol-panwa':'pier','pol-tublamu':'pier','pol-ranong':'pier','poa-panwa':'pier','poa-tublamu':'pier','poa-ranong':'pier','pop-panwa':'pier','pop-tublamu':'pier','pop-ranong':'pier','pok-panwa':'pier','pok-tublamu':'pier','pok-ranong':'pier','pos-panwa':'pier','pos-tublamu':'pier',
    'fl-deployment':'fleet','rep-ops':'operations','rep-fleet':'fleet',
    settings:'config',teammkt:'config',addonsvc:'config'};
  // Per-MENU registry (finer than the 6 groups) · {v:view, t:label, a:area}
  var LA_NAV=[
    {v:'dashboard',t:'Dashboard',a:'overview'},{v:'execboard',t:'Executive Board',a:'overview'},{v:'actionboard',t:'Action Board',a:'overview'},{v:'guestins',t:'Guest Insights',a:'overview'},{v:'calendar',t:'Calendar',a:'overview'},{v:'daily',t:'Daily Availability',a:'overview'},
    /* §สิทธิ์ · reconfirm กับ bookingflow ไม่เคยอยู่ใน LA_NAV เลย และ laAllowed() ปล่อยผ่านเมนูที่ไม่รู้จัก
       (return managed?false:true) → 2 หน้านี้เปิดให้ "ทุกคน" มาตลอด แม้ผู้ใช้จะไม่ได้ติ๊กพื้นที่ปฏิบัติการไว้
       ใส่เข้ากลุ่ม operations · เรียงตามลำดับในเมนูจริง (Booking → Re-confirm → Booking Flow → ตรวจเอกสาร) */
    {v:'booking',t:'Booking',a:'operations'},{v:'reconfirm',t:'Re-confirm',a:'operations'},{v:'bookingflow',t:'Booking Flow',a:'operations'},{v:'doccheck',t:'ตรวจเอกสาร',a:'operations'},{v:'operation',t:'Boat Operation',a:'operations'},{v:'fleetcal',t:'Fleet Calendar',a:'operations'},{v:'insurance',t:'Insurance',a:'operations'},{v:'vehicles',t:'Transfer Fleet',a:'operations'},{v:'vanjobs',t:'ใบงานรถ',a:'operations'},{v:'vancheckin',t:'เช็คอินรถ',a:'operations'},{v:'piercheckin',t:'เช็คอินหน้าท่า',a:'operations'},{v:'landcheckin',t:'เช็คอิน City tour',a:'operations'},{v:'travelsum',t:'Travel Summary',a:'operations'},{v:'dailyreport',t:'Daily Report',a:'operations'},{v:'pickup-setup',t:'Pickup time setup',a:'operations'},
    {v:'sales-board',t:'Sales Board',a:'sales'},{v:'charterprice',t:'Charter Price',a:'sales'},{v:'b2b-dash',t:'B2B Dashboard',a:'sales'},{v:'agents',t:'Agent List',a:'sales'},{v:'agent-logins',t:'Agent Logins',a:'sales'},{v:'pos-keys',t:'POS Keys',a:'sales'},{v:'rate-types',t:'Rate Types',a:'sales'},{v:'rate-admin',t:'Rate Expiry',a:'sales'},{v:'contract-tmpl',t:'Contract Templates',a:'sales'},{v:'staff',t:'Staff & Welfare',a:'sales'},{v:'marketdata',t:'Demand',a:'sales'},{v:'lycompare',t:'Year vs Last Year',a:'sales'},{v:'focdetail',t:'FOC Detail',a:'sales'},{v:'pickupmap',t:'แผนที่จุดรับ',a:'sales'},
    {v:'accounting',t:'Accounting',a:'accounting'},{v:'costing',t:'ต้นทุน & จุดคุ้มทุน',a:'accounting'},{v:'trippl',t:'P&L รายทริป',a:'accounting'},{v:'dailypfm',t:'Daily PFM',a:'accounting'},{v:'vanbill',t:'วางบิลรถร่วม',a:'accounting'},{v:'commissions',t:'Commission payouts',a:'accounting'},{v:'prpo',t:'PR/PO Dashboard',a:'accounting'},
    {v:'fl-work',t:'Fleet Work',a:'fleet'},{v:'fl-deployment',t:'Fleet Deployment',a:'fleet'},{v:'fl-dashboard',t:'Fleet Dashboard',a:'fleet'},{v:'fl-boatstatus',t:'Boat Status',a:'fleet'},{v:'fl-dailyreport',t:'Daily Fleet Log',a:'fleet'},{v:'fl-incident',t:'Incident / Job',a:'fleet'},{v:'fl-projects',t:'Projects',a:'fleet'},{v:'fl-maintenance',t:'Maintenance',a:'fleet'},{v:'fl-inventory',t:'Inventory / Memo',a:'fleet'},{v:'fl-consumables',t:'เบิกของใช้/น้ำมัน',a:'fleet'},{v:'fl-cost',t:'Cost Analytics',a:'fleet'},{v:'fl-insights',t:'Fleet Insights',a:'fleet'},{v:'fl-fuel',t:'Fuel',a:'fleet'},{v:'fl-asset',t:'Company Asset',a:'fleet'},
    {v:'poj-panwa',t:'Phuket · ใบงานเรือ',a:'pier'},{v:'po-panwa',t:'Phuket · เบิก-คืนอุปกรณ์',a:'pier'},{v:'poa-panwa',t:'Phuket · ตารางการทำงาน',a:'pier'},{v:'pol-panwa',t:'Phuket · ใบอนุญาต',a:'pier'},{v:'pop-panwa',t:'Phuket · เงินสดย่อย',a:'pier'},{v:'pok-panwa',t:'Phuket · ตั๋วอุทยาน',a:'pier'},{v:'pos-panwa',t:'Phuket · ยอดขายร้านค้า',a:'pier'},
    {v:'poj-tublamu',t:'Tub Lamu · ใบงานเรือ',a:'pier'},{v:'po-tublamu',t:'Tub Lamu · เบิก-คืนอุปกรณ์',a:'pier'},{v:'poa-tublamu',t:'Tub Lamu · ตารางการทำงาน',a:'pier'},{v:'pol-tublamu',t:'Tub Lamu · ใบอนุญาต',a:'pier'},{v:'pop-tublamu',t:'Tub Lamu · เงินสดย่อย',a:'pier'},{v:'pok-tublamu',t:'Tub Lamu · ตั๋วอุทยาน',a:'pier'},{v:'pos-tublamu',t:'Tub Lamu · ยอดขายร้านค้า',a:'pier'},
    {v:'poj-ranong',t:'Ranong · ใบงานเรือ',a:'pier'},{v:'po-ranong',t:'Ranong · เบิก-คืนอุปกรณ์',a:'pier'},{v:'poa-ranong',t:'Ranong · ตารางการทำงาน',a:'pier'},{v:'pol-ranong',t:'Ranong · ใบอนุญาต',a:'pier'},{v:'pop-ranong',t:'Ranong · เงินสดย่อย',a:'pier'},{v:'pok-ranong',t:'Ranong · ตั๋วอุทยาน',a:'pier'},{v:'pot-ranong',t:'Ranong · เอกสาร ตม.',a:'pier'},
    {v:'rep-ops',t:'Operations Report',a:'operations'},{v:'rep-fleet',t:'Fleet Report',a:'fleet'},
    {v:'settings',t:'Programs',a:'config'},{v:'teammkt',t:'Team & Markets',a:'config'},{v:'addonsvc',t:'Add-on Services',a:'config'}
  ];
  window.laNavPages=function(){ return LA_NAV.map(function(n){ return {v:n.v,a:n.a}; }); };   /* §opsUsers · the page list the server counts menus against (ops/14-ops-users.js -> PUT /v1/config/nav_pages) */
  /* §permExplicit · หมุดบอกว่า "รายการนี้ admin ระบุมาครบแล้ว"
     ตัวยกสิทธิ์ทั้งหมดข้างล่างมีไว้กู้ข้อมูลเก่าที่เก็บเป็นชื่อกลุ่ม
     ถ้ายังวิ่งกับรายการที่ admin เพิ่งติ๊กมาเอง จะกลายเป็นเติมสิทธิ์ที่เขาตั้งใจตัดออก
     หมุดนี้ถูกเติมตอนบันทึกจากหน้าจัดการผู้ใช้เท่านั้น · ข้อมูลเก่าไม่มีหมุด = เหมือนเดิม */
  /* §actPerm (2026-10-03) · สิทธิ์พิเศษรายการกระทำ · ไม่ใช่หน้าเมนู จึงไม่อยู่ใน LA_NAV
     ที่มา · ผู้ใช้ขอ "ปลด cap เรือได้เฉพาะคนที่เรา Assign" (ด่านฉุกเฉินของ §baCapGate)
     เก็บรวมในช่อง perms เดิมของผู้ใช้ (ไม่มีคอลัมน์ใหม่ ไม่มี migration) · คีย์ขึ้นต้น act- เสมอ
     กติกาเข้มกว่าสิทธิ์เมนู: ต้องมีคีย์ตรงตัวในรายการของคนนั้น · ไม่มีการยกให้จากกลุ่ม ไม่มีค่าเริ่มต้นเป็น "ได้"
     admin ได้เสมอ · เปิดไฟล์ตรง ๆ ไม่มีระบบ login (ME ว่าง) ได้เหมือนพฤติกรรมเดิมของสิทธิ์อื่น
     ⚠ เพิ่มคีย์ใหม่ต้องเพิ่ม PERM_KEYS.add('<key>') ใน server.js ด้วย ไม่งั้น cleanPerms ตัดทิ้งตอนบันทึก */
  var LA_ACTS=[
    {v:'act-capunlock', t:'ปลด cap เรือเฉพาะวัน (ฉุกเฉิน)', d:'เพิ่มที่นั่งของเรือลำหนึ่งเฉพาะวันนั้น เมื่อเรือเต็มแล้วยังมีคนที่รับจองไปแล้วค้างอยู่ · ไม่เกินที่นั่งจดทะเบียน'},
    /* §apprSplit (2026-12-12) · owner chose "แยก 4 สิทธิ์": the single act-approve is four rights, one per thing a booking waits for.
       The server checks each (users.ts assertMayDecide); migration 765 gave every act-approve holder all four. An old act-approve still held by a login means all four and is kept on save (laActKeys). */
    {v:'act-approve-portal', t:'อนุมัติ · Agent จองเอง (Online)', d:'อนุมัติหรือไม่อนุมัติบุคกิ้งที่ Agent กดจองเข้ามาเองจากหน้าจองออนไลน์ · ตรวจรายละเอียดแล้วยืนยันรับจอง'},
    {v:'act-approve-cap', t:'อนุมัติ · เกิน Capacity', d:'อนุมัติหรือไม่อนุมัติบุคกิ้งที่เกินโควต้าบริษัท (ไม่เกินที่นั่งจดทะเบียนของเรือ)'},
    {v:'act-approve-disc', t:'อนุมัติ · ส่วนลด', d:'อนุมัติหรือไม่อนุมัติส่วนลดของบุคกิ้งทุก Agent · เซลล์ที่ดูแล Agent นั้นอนุมัติส่วนลดของ Agent ตัวเองได้อยู่แล้วโดยไม่ต้องติ๊ก'},
    {v:'act-approve-foc', t:'อนุมัติ · FOC', d:'อนุมัติหรือไม่อนุมัติผู้โดยสารฟรี (FOC)'},
    /* §pckMove (2026-10-10) · ย้ายลำฉุกเฉินจากหน้า Pier Check-in · admin เลือกคนที่ทำได้ */
    {v:'act-pckmove', t:'ย้ายลำหน้าท่า (Pier Check-in)', d:'ย้ายบุคกิ้งไปอีกลำที่วิ่งโปรแกรมเดียวกันวันนั้น จากหน้าเช็คอินหน้าท่า · ต้องเลือกเหตุผล · ลงประวัติใบจอง · ไม่เกินที่นั่งของลำปลายทาง'},
    /* §tripCxl (2026-10-19) · ยกเลิกรอบ (อากาศ / ไม่ถึงคุ้มทุน / เรือ) จาก Boat Operation · ถอนการยกเลิกได้ด้วย */
    {v:'act-tripcxl', t:'ยกเลิกรอบ (Cancel trip)', d:'ยกเลิกทั้งรอบของโปรแกรมในวันนั้น พร้อมเหตุผล (อากาศ · ไม่ถึงคุ้มทุน · เรือเสีย · อื่นๆ) และถอนการยกเลิก · การตัดสินใบจองใน By trip ใช้สิทธิ์ Operations เดิม'},
    /* §agView (2026-11-30) · owner: "เพิ่มให้ทุกคนเห็นของคนอื่นด้วยได้ไหม แต่ทำเป็นแบบสิทธิ์" · เซลล์ที่ติ๊กนี้เห็นชื่อ Agent จริงของเซลล์ท่านอื่น
       (By trip ตาราง + มือถือ) แทน "Agent อื่น" · แถวของคนอื่นยังซีดเหมือนเดิม · ไม่ติ๊ก = เหมือนเดิม · server เก็บใน actions (migration 749) */
    {v:'act-agview', t:'เห็นชื่อ Agent ของเซลล์ท่านอื่น', d:'หน้า Booking · By trip (จอคอมและมือถือ) แสดงชื่อ Agent จริงของบุคกิ้งที่เป็นของเซลล์ท่านอื่น แทนคำว่า "Agent อื่น" · แถวของคนอื่นยังซีดไว้ให้โฟกัสของตัวเองเหมือนเดิม · ไม่ติ๊ก = เห็นเป็น "Agent อื่น" เหมือนเดิม'}
  ];
  LA_ACTS.push(
    /* §bkLim (2026-10-19) · ข้อจำกัดการมองเห็น (กลับด้านกับสิทธิ์พิเศษ: ติ๊ก = เห็นน้อยลง) · เจ้าของ: K.Tua
       "ปรับสิทธิ์หน้า Booking คงเหลือแต่ Calendar กับ By trip date · By trip date ให้เหลือแค่ตารางโปรแกรม"
       อยู่ในช่อง perms เดิม (ไม่มีคอลัมน์ใหม่) · ใช้ทางบันทึกเดียวกับ act-* ทุกจุด · lim:true = แสดงในกล่องแยก */
    /* §pjLim (2026-10-19) · เจ้าของ: "ไปดูสิทธิ์หน้าใบงานเรือ ตัด Captain & Crew · Guides & Trainee ออก และไม่ต้องมีปุ่มปริ้น" */
    {v:'lim-pjlite', lim:true, t:'ใบงานเรือ · ไม่เห็นทีมเรือ/ไกด์ · ไม่มีปุ่มพิมพ์', d:'หน้าใบงานเรือของทุกท่า · ซ่อนหัวข้อ Captain & Crew และ Guides & Trainee (รวมใบอนุญาต ปุ่มดึงทีม/จัดไกด์ ใบงานไกด์) · ไม่มีปุ่มพิมพ์ · ยังเห็นเรือ เส้นทาง ภาษา ครัว ลูกค้า โน้ต'},
    /* §bkPayLim (2026-11-28) · owner: บางคนที่เห็นหน้า Booking ไม่ควรเห็นรายละเอียดการจ่ายเงิน แต่หลายคนต้องเห็น
       เป็นข้อจำกัด (ติ๊ก = เห็นน้อยลง) เหมือน lim-* อื่น · ไม่ติ๊ก = เห็นเหมือนเดิมทุกคน ไม่มีใครสะดุด · ไม่ผูกกับสิทธิ์ Accounting */
    {v:'lim-bkpay', lim:true, t:'Booking · ไม่เห็นรายละเอียดการจ่ายเงิน', d:'ป้ายสถานะจ่ายในตาราง By trip ยังเห็นได้ แต่กดเปิดไม่ได้ · ไม่เห็นใบแจ้งหนี้ ยอดรวม ยอดจ่าย ยอดค้าง ปุ่มบันทึกรับเงิน และเอกสารใบแจ้งหนี้'},
    {v:'lim-bkct', lim:true, t:'ไม่เห็น Transfer & City Tour', d:'ซ่อนเมนู Transfer & City Tour (หน้าจองฝั่งรถ/ทัวร์บก) · เมนู Booking ฝั่งเรือยังเห็นตามสิทธิ์'},
    {v:'lim-bkprog', lim:true, t:'Booking · เห็นแค่ Calendar + ตารางโปรแกรม + Boat Running', d:'หน้า Booking เหลือแท็บ Calendar กับ By trip · date · ใน By trip เห็นแค่การ์ดตารางโปรแกรมกับ Boats running (ไม่เห็นรายชื่อลูกค้า เรือ รถ ล็อก) · ไม่มีปุ่ม New booking · เปิดใบจองไม่ได้'});
  /* §pierScope (2026-10-26) · ผูกกับท่า · owner "ขอให้เฉพาะของระนองได้ไหม" · เลือกได้ท่าเดียว (__laTogAct ถอดอีกสองท่าให้)
     ทุกหน้าที่คนนี้เปิดได้ จะเห็นเฉพาะเส้นทาง/เรือ/ใบจองของท่านั้น · admin ไม่ถูกกรอง · กรองตอนแสดงผลเท่านั้น */
  var LA_PIERS=[['tublamu','ทับละมุ','Tub Lamu'],['panwa','ภูเก็ต (วิสิษฐ์พันวา)','Visit Panwa'],['ranong','ระนอง','Ranong']];
  LA_PIERS.forEach(function(p){
    LA_ACTS.push({v:'lim-pier-'+p[0], lim:true, pier:p[0], t:'เห็นเฉพาะท่า'+p[1], d:'ผูกผู้ใช้กับท่า'+p[1]+' · ทุกหน้าที่เปิดได้ (Booking · Boat Operation · เช็คอิน · Travel Summary · Daily Availability · Fleet Calendar) จะเห็นเฉพาะเส้นทาง เรือ และใบจองของท่านี้ · เมนูท่าอื่นถูกซ่อน · เลือกได้ท่าเดียว'});
  });
  window.LA_PIERS=LA_PIERS;
  window.laMyPier=function(){ if(!ME || ME.role==='admin' || !Array.isArray(ME.perms)) return ''; for(var i=0;i<LA_PIERS.length;i++){ if(ME.perms.indexOf('lim-pier-'+LA_PIERS[i][0])>=0) return LA_PIERS[i][0]; } return ''; };
  window.laPierScoped=function(){ return !!window.laMyPier(); };
  window.laPierName=function(k){ for(var i=0;i<LA_PIERS.length;i++){ if(LA_PIERS[i][0]===k) return LA_PIERS[i][1]; } return k||''; };
  /* pier ว่าง/other = โปรแกรมบก (รถ/ทัวร์เมือง) · คนท่าไม่เห็น */
  window.laPierOk=function(pier){ var my=window.laMyPier(); if(!my) return true; return (pier||'')===my; };
  window.laRouteOk=function(r){ return window.laPierOk(r&&r.pier); };
  window.laRouteIdOk=function(rid){ if(!window.laMyPier()) return true; var r=(typeof getRoute==='function')?getRoute(rid):null; return !!r && window.laRouteOk(r); };
  /* §pierLandRn (2026-12-19) · owner: "RNG01 ยังไม่เห็นแถบนี้" · a pier login saw no land programme at all, so Ranong staff never saw
     the web transfer band (Other transfer has no pier). A land booking (land programme, no pier of its own) is that pier's when its pickup zone is
     the pier's zone (ranong = RN), or, with no zone yet, when the same order (voucher) has a trip on that pier. Other zones stay hidden. */
  window.LA_PIER_ZONES={ranong:['RN']};
  window.laLandBkOk=function(bk, pier){ pier=pier||window.laMyPier(); if(!pier || !bk || !Array.isArray(bk.trips)) return false;
    var land=bk.trips.filter(function(t){ var r=t&&(typeof getRoute==='function')?getRoute(t.routeId):null; return r && typeof laIsLandRoute==='function' && laIsLandRoute(r); });
    if(!land.length) return false;
    var z=bk.pickupZone||''; land.forEach(function(t){ if(!z && t.zone) z=t.zone; });
    if(z==='NT') z='NoTransfer';
    if(z && z!=='NoTransfer') return (window.LA_PIER_ZONES[pier]||[]).indexOf(z)>=0;
    var v=String(bk.voucherRef||'').trim(); if(!v || typeof SB_BOOKINGS==='undefined' || !Array.isArray(SB_BOOKINGS)) return false;
    return SB_BOOKINGS.some(function(o){ return o && o!==bk && String(o.voucherRef||'').trim()===v && (o.trips||[]).some(function(t){ var r=t&&(typeof getRoute==='function')?getRoute(t.routeId):null; return r && r.pier===pier; }); });
  };
  window.laBkOk=function(bk){ if(!window.laMyPier()) return true; if(!bk) return false;
    if(window.laLandBkOk(bk)) return true;
    if(Array.isArray(bk.trips) && bk.trips.length) return bk.trips.some(function(t){ return t && window.laRouteIdOk(t.routeId); });
    return window.laRouteIdOk(bk.programId); };
  window.laPermPierOf=function(perms){ if(!Array.isArray(perms)) return ''; for(var i=0;i<LA_PIERS.length;i++){ if(perms.indexOf('lim-pier-'+LA_PIERS[i][0])>=0) return LA_PIERS[i][0]; } return ''; };
  window.LA_ACTS=LA_ACTS;
  window.laLimited=function(key){ if(!ME || ME.role==='admin') return false; return Array.isArray(ME.perms) && ME.perms.indexOf(key)>=0; };   /* §bkLim */
  /* §permSaveErr · act-* ที่เซิร์ฟเวอร์มีแต่หน้านี้ไม่รู้จัก (เช่น act-tmpl) ต้องติดกลับไปด้วย ไม่งั้นบันทึกครั้งไหนก็หายเงียบ */
  function laActKeys(perms){ if(!Array.isArray(perms)) return []; var K=LA_ACTS.map(function(a){return a.v;});
    return K.filter(function(k){ return perms.indexOf(k)>=0; }).concat(perms.filter(function(k){ return typeof k==='string' && k.indexOf('act-')===0 && K.indexOf(k)<0; })); }
  // §opsMe · operation-backend keeps act- keys in their own list (/v1/me `actions`), not inside perms
  window.laCanAct=function(key){ if(!ME || ME.role==='admin') return true; return Array.isArray(ME.actions) && ME.actions.indexOf(key)>=0; };
  var LA_PERM_EXPLICIT='*explicit';
  function laPermIsExplicit(perms){ return Array.isArray(perms) && perms.indexOf(LA_PERM_EXPLICIT)>=0; }
  /* ปิดหมุดเข้ารายการที่จะบันทึก · ตัดของเดิมออกก่อนกันซ้ำ */
  function laPermSeal(list){
    var out=(list||[]).filter(function(v){ return v!==LA_PERM_EXPLICIT; });
    out.push(LA_PERM_EXPLICIT); return out;
  }
  window.laPermSeal=laPermSeal;
  // Expand a stored perms array → Set of allowed view keys. Group keys (the 6 areas) expand to every menu in that group (back-compat with old data). View keys pass through.
  function laExpandPerms(perms){ if(!Array.isArray(perms)) return null; var set={}, areaKeys=LA_AREAS.map(function(a){return a.k;});
    /* §permAcctKey (2026-11-28) · 'accounting' เป็นทั้งชื่อพื้นที่และชื่อหน้า Accounting · รายการที่ปิดหมุด *explicit มาจากการติ๊กทีละหน้า
       จึงอ่านตรงตัว (= หน้า Accounting หน้าเดียว) · เดิมคลี่เป็นทั้ง 7 หน้า เอาหน้าอื่นในบัญชีออกเท่าไรก็กลับมาครบ (AR.PA / AR.Puy) */
    var exp=laPermIsExplicit(perms);
    perms.forEach(function(p){ if(areaKeys.indexOf(p)>=0 && !(exp && LA_NAV.some(function(n){ return n.v===p; }))){ LA_NAV.forEach(function(n){ if(n.a===p) set[n.v]=1; }); } else set[p]=1; });
    /* §permLeak (2026-11-28) · owner เลือก "เลิกเติมสิทธิ์เอง" · เดิมบัญชีที่ไม่มีหมุด *explicit ถูกยกหน้าให้เอง
       (Travel Summary → Daily Report + PR/PO ของบัญชี · operations/เช็คอินหน้าท่า → Office ท่าเรือทั้ง 3 ท่า รวมเงินสดย่อยและยอดขายร้าน
       · accounting → ต้นทุน · rate-types/agents → Contract Templates · sales-board/marketdata → B2B Dashboard)
       ตอนนี้ได้แค่ที่เก็บไว้จริง · ชื่อกลุ่มเก่า (operations, sales …) ยังคลี่เป็นทุกเมนูในกลุ่มนั้นเหมือนเดิม
       admin ที่ต้องการให้คนเดิมเห็นหน้าไหนต่อ ติ๊กให้ในหน้าผู้ใช้ */
    return set; }
  function laPermViewList(perms){ var set=laExpandPerms(perms); if(!set) return LA_NAV.map(function(n){return n.v;}); return LA_NAV.filter(function(n){return set[n.v];}).map(function(n){return n.v;}); }
  /* §permExplicit · อ่านอย่างเดียว · ไว้ตอบคำถาม "ทำไมคนนี้เห็นหน้านี้"
     laPermViewList(perms) = รายชื่อหน้าที่เปิดได้จริงจากค่าที่เก็บไว้ */
  window.laPermViewList=laPermViewList;
  window.laPermExpand=laExpandPerms;
  // §adminTools · ป้าย data-adminonly = admin เท่านั้น · ไม่เกี่ยวกับสิทธิ์เมนู
  //   laApplyPerms() ซ่อนให้เฉพาะคนที่ถูกจำกัดเมนู · ตัวนี้ยึด role อย่างเดียว
  //   ME ว่าง (เปิดไฟล์ export ตรง ๆ ไม่มีระบบ login) → ไม่ซ่อน เหมือนพฤติกรรมเดิม
  function laApplyAdminOnly(){ try{ if(!ME || ME.role==='admin') return;
    document.querySelectorAll('[data-adminonly]').forEach(function(el){ el.style.display='none'; });
  }catch(_){} }
  window.laApplyAdminOnly=laApplyAdminOnly;
  function laCanEdit(){ return !ME || ME.role==='admin' || ME.canEdit!==false; }   // can edit ANYTHING (global save-gate)
  function laCanEditArea(area){ if(!ME || ME.role==='admin') return true; if(Array.isArray(ME.editAreas)) return ME.editAreas.indexOf(area)>=0; return ME.canEdit!==false; }   // per-section edit
  function _laToast(msg){ try{ var t=document.getElementById('la-toast'); if(!t){ t=document.createElement('div'); t.id='la-toast'; t.style.cssText='position:fixed;bottom:56px;right:12px;z-index:100000;background:#7A4A00;color:#fff;border-radius:10px;padding:9px 14px;font:12px/1.35 "DM Sans",sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25);max-width:290px;opacity:0;transition:opacity .18s'; document.body.appendChild(t); } t.textContent=msg; t.style.opacity='1'; clearTimeout(t._h); t._h=setTimeout(function(){ t.style.opacity='0'; },2600); }catch(e){} }
  window.laCanEdit=laCanEdit; window.laCanEditArea=laCanEditArea;
  // §pierEdit · ต้องรู้ว่า "ตั้งไว้เป็นรายการ" หรือ "ไม่เคยตั้ง" เพื่อรองรับหมวดที่เพิ่งแยกออกมา
  window.laEditAreas=function(){ return (ME && Array.isArray(ME.editAreas)) ? ME.editAreas.slice() : null; };
  window.laIsAdmin=function(){ return !!(ME && ME.role==='admin'); };   // admin-only actions (e.g. delete agent profile)
  window.laGuardEdit=function(area){ if(laCanEditArea(area)) return true; _laToast('👁 ส่วนนี้คุณมีสิทธิ์ดูอย่างเดียว · แก้ไขไม่ได้ (ติดต่อ admin)'); return false; };
  function laFullAccess(){ return !ME || ME.role==='admin' || !Array.isArray(ME.perms); }
  /* §navHole (2026-10-19) · เจ้าของ: "ทำไม Rate Expiry กับ Booking Transfer ขึ้น" (บัญชี K.Tua ติ๊กแค่ Booking + Calendar)
     Rate Expiry (rate-admin) ไม่เคยอยู่ใน LA_NAV · laAllowed ปล่อยเมนูที่ไม่รู้จักผ่านให้ทุกคน (ครั้งที่หกของกับดักเดียวกัน)
     ใส่เข้ากลุ่ม sales · คนที่ถือ Rate Types อยู่แล้วยังเห็นเหมือนเดิม (เป็นหน้าภาพรวมของ Rate Types) ไม่ต้องไล่ติ๊กใหม่
     Booking – Transfer / City Tour ใช้ view เดียวกับ Booking (data-citytour) แยกสิทธิ์ไม่ได้ · ใช้ข้อจำกัด lim-bkct แทน */
  function laAllowed(view){ if(view==='dashboard-vue') view='dashboard'; if(view==='fl-work-vue') view='fl-work'; if(laFullAccess()) return true; var set=laExpandPerms(ME.perms); if(!set) return true; if(set[view]) return true;
    if(view==='rate-admin' && set['rate-types']) return true; var managed=false; for(var i=0;i<LA_NAV.length;i++){ if(LA_NAV[i].v===view){managed=true;break;} } return managed?false:true; }
  /* §plMerge · หน้าที่ยุบเมนูมารวมกันต้องเช็คสิทธิ์ของเมนูที่ถูกยุบเองได้
     ไม่งั้นคนที่มีสิทธิ์หน้าหนึ่งจะเห็นอีกหน้าที่ admin ไม่ได้ให้สิทธิ์ไว้ */
  window.laAllowed=laAllowed;
  function laApplyPerms(){
    try{ var _mp=window.laMyPier(); LA_PIERS.forEach(function(p){ document.body.classList.toggle('la-pier-'+p[0], _mp===p[0]); });
      if(_mp){ document.querySelectorAll('.nav-item[data-pogrp]').forEach(function(it){ if(it.dataset.pogrp!==_mp) it.style.display='none'; }); } }catch(e){}   /* §pierScope */
    try{ document.body.classList.toggle('la-bkprog', !!window.laLimited('lim-bkprog')); }catch(e){}   /* §bkLim */
    try{ document.body.classList.toggle('la-pjlite', !!window.laLimited('lim-pjlite')); }catch(e){}   /* §pjLim */
    if(laFullAccess()) return;
    var items=document.querySelectorAll('.nav-item[data-view]');
    items.forEach(function(it){ it.style.display = laAllowed(it.dataset.view) ? '' : 'none'; });
    try{ if(window.laLimited('lim-bkct')) document.querySelectorAll('.nav-item[data-citytour]').forEach(function(it){ it.style.display='none'; }); }catch(e){}   /* §navHole · หลังรอบบน ไม่งั้นโดนเปิดคืน (view เดียวกับ Booking) */
    try{ if(typeof flNavMergeSync==='function') flNavMergeSync(); }catch(e){}   /* §flNavMerge · pick the group head from the pages this user may see */
    document.querySelectorAll('[data-adminonly]').forEach(function(it){ it.style.display='none'; }); // admin-only nodes hidden for everyone else (laApplyPerms only runs for non-admins)
    /* §pierSub · หัวกลุ่มท่าไม่มี data-view จึงไม่โดนรอบบน · ซ่อนเองถ้าลูกไม่เหลือสักอัน */
    document.querySelectorAll('.nav-item.po-grp[data-pogrp]').forEach(function(g){
      var kids=[].slice.call(document.querySelectorAll('.nav-item.po-sub[data-pogrp="'+g.dataset.pogrp+'"]'));
      g.style.display = kids.some(function(k){ return k.style.display!=='none'; }) ? '' : 'none';
    });
    /* §salesNavGrp · a sub-heading has no data-view · hide it when none of the items under it (up to the next heading) is left */
    document.querySelectorAll('.sidebar .nav-sub-hd').forEach(function(h){
      var vis=false, n=h.nextElementSibling;
      while(n && !n.classList.contains('nav-sub-hd') && !n.classList.contains('nav-section')){ if(n.classList.contains('nav-item') && n.style.display!=='none'){ vis=true; break; } n=n.nextElementSibling; }
      h.style.display = vis ? '' : 'none';
    });
    var nodes=[].slice.call(document.querySelectorAll('.sidebar .nav-section, .sidebar .nav-item[data-view]'));
    if(!nodes.length) nodes=[].slice.call(document.querySelectorAll('.nav-section, .nav-item[data-view]'));
    nodes.forEach(function(node,i){ if(node.classList.contains('nav-section')){ var vis=false; for(var j=i+1;j<nodes.length;j++){ if(nodes[j].classList.contains('nav-section')) break; if(nodes[j].style.display!=='none'){vis=true;break;} } node.style.display=vis?'':'none'; } });
    var active=document.querySelector('.nav-item.active');
    if(!active || active.style.display==='none' || !laAllowed(active.dataset.view)){
      var all=document.querySelectorAll('.nav-item[data-view]');
      for(var k=0;k<all.length;k++){ if(all[k].style.display!=='none' && laAllowed(all[k].dataset.view)){ all[k].click(); break; } }
    }
  }
  function laWrapNav(){ if(window.__laNavWrapped||typeof window.nav!=='function') return; var orig=window.nav; window.nav=function(el){ try{ var v=el&&el.dataset&&el.dataset.view; if(v&&!laAllowed(v)){ alert('คุณไม่มีสิทธิ์เข้าถึงเมนูนี้ · ติดต่อ admin'); return; } }catch(e){} return orig.apply(this,arguments); }; window.__laNavWrapped=true; }
  function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
  function badgeTick(){ var b=document.getElementById('la-userbadge'); if(b){ b.style.borderColor='rgba(120,240,170,.7)'; setTimeout(function(){ b.style.borderColor='rgba(255,255,255,.15)'; },600);} }
  // §mobUser · ของเดิมใช้ XHR แบบ synchronous ซึ่งเบราว์เซอร์รุ่นใหม่เลิกอุ้ม
  //   พังแล้วกลืน error · reload เฉย ๆ · จอกระพริบแล้วยังเป็นคนเดิม ไม่มีอะไรบอกว่าทำไม
  //   ตอนนี้ยิงแล้วตรวจว่าออกจริงไหมก่อน · ออกไม่ได้ต้องบอก
  // §outSheet · confirm() เชื่อไม่ได้บนมือถือ · Safari ปิดกล่องเด้งได้เองหลังเจอซ้ำ ๆ
  //   แล้วคืน false ทันทีโดยไม่ขึ้นกล่อง = โค้ดเข้าใจว่าผู้ใช้กดยกเลิก = กดปุ่มแล้วเงียบสนิท
  //   ใช้แผ่นยืนยันของแอปเอง จะได้ไม่มีทางเงียบอีก ทุกทางต้องเห็นอะไรสักอย่าง
  window.__laLogoutSheet=null;
  window.__laLogout=function(){
    if(document.getElementById('la-out')) return;
    var ov=document.createElement('div'); ov.className='la-modal'; ov.id='la-out';
    ov.innerHTML='<div class="la-card" style="width:340px;max-width:92vw;padding:22px 22px 18px;text-align:center">'
      +'<div style="font-size:15px;font-weight:800;color:#15396B">ออกจากระบบ?</div>'
      +'<div id="la-out-msg" style="font-size:12.5px;color:#7C8091;margin:7px 0 16px;line-height:1.6">'
        +'คุณจะต้องล็อกอินใหม่เพื่อกลับเข้าใช้งาน</div>'
      +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:9px">'
        +'<button id="la-out-no" style="padding:12px 0;border:1px solid #DCDFE5;border-radius:11px;background:#fff;'
          +'color:#3a4453;font:700 13px inherit;cursor:pointer;min-height:46px">ยกเลิก</button>'
        +'<button id="la-out-yes" style="padding:12px 0;border:none;border-radius:11px;background:#A32D2D;'
          +'color:#fff;font:700 13px inherit;cursor:pointer;min-height:46px">ออกจากระบบ</button>'
      +'</div></div>';
    document.body.appendChild(ov);
    var msg=document.getElementById('la-out-msg'), yes=document.getElementById('la-out-yes'), no=document.getElementById('la-out-no');
    var close=function(){ try{ ov.remove(); }catch(_){} };
    no.onclick=close;
    ov.onclick=function(e){ if(e.target===ov) close(); };
    yes.onclick=function(){
      // §opsMe (2026-10-09) · POST /v1/logout ends every session this user has, as legacy's
      //   /api/logout did · then the token is dropped here. A logout the server didn't confirm still
      //   signs this tab out, and says the other devices may still be in.
      yes.disabled=true; no.disabled=true; msg.textContent='กำลังออกจากระบบ…';
      var done=function(){ opsClearToken(); opsForgetUser(); try{ location.replace(location.pathname+'?t='+Date.now()); }catch(_){ location.reload(); } };
      var notConfirmed=function(why){
        try{ console.warn('[auth] POST /v1/logout not confirmed · '+why); }catch(_){}
        msg.innerHTML='ออกจากเครื่องนี้แล้ว · เซิร์ฟเวอร์ไม่ยืนยัน ('+esc(why)+')<br>เครื่องอื่นที่ล็อกอินไว้อาจยังใช้งานได้';
        setTimeout(done, 2500);
      };
      try{
        window.laOpsFetch('/v1/logout', { method:'POST' }).then(function(r){ if(r.status===204 || r.ok) done(); else notConfirmed('HTTP '+r.status); },
          function(e){ notConfirmed((e && e.message) || 'network'); });
      }catch(e){ notConfirmed((e && e.message) || 'error'); }
    };
  };

  // ── Login screen ──
  /* §loginB2 (2026-11-28) · หน้าเข้าสู่ระบบแบบใหม่ · แผ่นกรมท่าซ้ายมีแผนที่เส้นทางอันดามัน ฟอร์มขาวด้านขวา
     บนมือถือแผ่นกรมท่าย่อเป็นแถบด้านบน · เปลี่ยนแค่หน้าตา วิธีล็อกอินเหมือนเดิมทุกอย่าง
     (id la-u / la-p / la-go / la-err เดิม · POST /v1/login ผ่าน sx เหมือนเดิม)
     ช่องกรอกตัวหนังสือ 16px · ต่ำกว่านี้ iPhone จะซูมหน้าจอเองตอนแตะช่อง
     .la-modal / .la-card ข้างล่างใช้ร่วมกับกล่องอื่นทั้งระบบ ห้ามแก้ค่า · ของหน้านี้อยู่ใต้ #la-login เท่านั้น */
  //   ต้องเป็น function declaration · showLogin ถูกเรียกจาก early return บรรทัดบน ๆ ก่อนที่ var ตรงนี้จะได้ค่า
  function laLoginCss(){ return '.la-modal{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;font-family:"DM Sans",sans-serif}.la-card{background:#fff;border-radius:14px;width:560px;max-width:94vw;max-height:86vh;overflow:auto;box-shadow:0 24px 70px rgba(0,0,0,.3)}'
    +'#la-login{display:block;background:#fff;overflow:auto;-webkit-overflow-scrolling:touch;font-family:"DM Sans","IBM Plex Sans Thai",system-ui,sans-serif;color:#0F1B3D}'
    +'#la-login .lgn{display:grid;grid-template-columns:minmax(340px,42%) 1fr;min-height:100%}'
    +'#la-login .lgn-side{position:relative;overflow:hidden;isolation:isolate;background:#000F4C;color:#fff;padding:32px 36px;display:flex;flex-direction:column;justify-content:space-between;gap:24px}'
    +'#la-login .lgn-side>*{position:relative;z-index:1}'
    +'#la-login .lgn-map{position:absolute;inset:0;z-index:0;width:100%;height:100%;object-fit:cover;pointer-events:none;user-select:none;'
      +'-webkit-mask-image:linear-gradient(180deg,transparent 0,transparent 3%,#000 12%,#000 70%,transparent 88%);mask-image:linear-gradient(180deg,transparent 0,transparent 3%,#000 12%,#000 70%,transparent 88%)}'
    +'#la-login .lgn-mark{display:flex;align-items:center;gap:10px;font-weight:700;font-size:15px;letter-spacing:.01em}'
    +'#la-login .lgn-mark i{display:block;width:26px;height:20px;background:#fff;-webkit-mask:url(assets/logo-mark-v1.png) no-repeat center/contain;mask:url(assets/logo-mark-v1.png) no-repeat center/contain}'
    +'#la-login .lgn-side h2{margin:0;font-size:26px;line-height:1.35;font-weight:600;color:#fff}'
    +'#la-login .lgn-side h2 span{color:#00BCDF}'
    +'#la-login .lgn-meta{margin-top:10px;font:500 12px "DM Mono",ui-monospace,monospace;color:#9AA8CF;letter-spacing:.02em}'
    +'#la-login .lgn-main{display:flex;align-items:center;justify-content:center;padding:40px 32px}'
    +'#la-login .lgn-form{display:flex;flex-direction:column;gap:14px;width:360px;max-width:100%}'
    +'#la-login .lgn-form h1{margin:0;font-size:28px;font-weight:700;color:#000F4C;letter-spacing:-.01em}'
    +'#la-login .lgn-sub{margin:-8px 0 8px;font-size:14px;color:#6B7590}'
    +'#la-login .lgn-f{display:flex;flex-direction:column;gap:4px}'
    +'#la-login .lgn-f label{font-size:13px;font-weight:600;color:#3E4658}'
    +'#la-login .lgn-in{position:relative}'
    +'#la-login .lgn-in input{width:100%;box-sizing:border-box;height:48px;border:0;border-bottom:1.5px solid #D5DAE5;border-radius:0;background:transparent;padding:0 44px 0 0;font:500 16px "DM Sans","IBM Plex Sans Thai",sans-serif;color:#0F1B3D;transition:border-color .15s,box-shadow .15s;-webkit-appearance:none;appearance:none}'
    +'#la-login .lgn-in input::placeholder{color:#A2AABD}'
    +'#la-login .lgn-in input:focus{outline:none;border-bottom-color:#000F4C;box-shadow:0 1.5px 0 0 #000F4C}'
    +'#la-login .lgn-eye{position:absolute;right:-6px;top:50%;transform:translateY(-50%);width:40px;height:40px;border:0;background:transparent;border-radius:8px;cursor:pointer;display:grid;place-items:center;color:#6B7590}'
    +'#la-login .lgn-eye svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8}'
    +'#la-login .lgn-eye[aria-pressed="true"]{color:#000F4C;background:#EEF1F6}'
    +'#la-login .lgn-eye:focus-visible{outline:2px solid #00BCDF}'
    +'#la-login #la-err{min-height:18px;font-size:13px;color:#C0392B;margin:-2px 0}'
    +'#la-login #la-go{height:50px;margin-top:4px;border:0;border-radius:10px;background:#000F4C;color:#fff;font:700 15px "DM Sans","IBM Plex Sans Thai",sans-serif;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px;transition:background .15s}'
    +'#la-login #la-go:hover{background:#16265C}'
    +'#la-login #la-go:focus-visible{outline:3px solid #00BCDF;outline-offset:2px}'
    +'#la-login #la-go[disabled]{opacity:.8;cursor:default}'
    +'#la-login .lgn-spin{display:none;width:16px;height:16px;border-radius:50%;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;animation:lgnspin .8s linear infinite}'
    +'#la-login #la-go.busy .lgn-spin{display:block}'
    +'@keyframes lgnspin{to{transform:rotate(360deg)}}'
    +'#la-login .lgn-help{font-size:13px;color:#6B7590}'
    +'#la-login .lgn-help b{color:#000F4C}'
    +'@media (max-width:900px){'
      +'#la-login .lgn{display:flex;flex-direction:column}'
      +'#la-login .lgn-side{flex:none;min-height:220px;padding:calc(22px + env(safe-area-inset-top,0px)) 22px 24px;gap:26px}'
      +'#la-login .lgn-map{left:auto;width:58%;-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 55%);mask-image:linear-gradient(90deg,transparent 0,#000 55%)}'
      +'#la-login .lgn-side h2{font-size:21px;max-width:62%}'
      +'#la-login .lgn-main{align-items:flex-start;padding:30px 22px calc(30px + env(safe-area-inset-bottom,0px))}'
      +'#la-login .lgn-form h1{font-size:26px}'
    +'}'
    +'@media (prefers-reduced-motion:reduce){#la-login .lgn-spin{animation:none}}'; }
  function showLogin(){
    if(!document.getElementById('la-login-css')){ var lc=document.createElement('style'); lc.id='la-login-css'; lc.textContent=laLoginCss(); (document.head||document.documentElement).appendChild(lc); }
    document.documentElement.style.overflow='hidden';
    var ov=document.createElement('div'); ov.className='la-modal'; ov.id='la-login';
    ov.innerHTML='<div class="lgn">'
      +'<div class="lgn-side"><img class="lgn-map" src="assets/login-map-v2.svg" alt="" aria-hidden="true">'
        +'<div class="lgn-mark"><i aria-hidden="true"></i><span>LOVE Andaman</span></div>'
        +'<div><h2>ระบบงานหลังบ้าน<br><span>Operation Workspace</span></h2><div class="lgn-meta" id="la-lg-now"></div></div></div>'
      +'<div class="lgn-main"><form class="lgn-form" id="la-lg-form" novalidate>'
        +'<h1>เข้าสู่ระบบ</h1><p class="lgn-sub">ใช้บัญชีที่ได้รับจาก admin</p>'
        +'<div class="lgn-f"><label for="la-u">ชื่อผู้ใช้</label><div class="lgn-in"><input id="la-u" name="username" placeholder="Username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false"></div></div>'
        +'<div class="lgn-f"><label for="la-p">รหัสผ่าน</label><div class="lgn-in"><input id="la-p" name="password" type="password" placeholder="Password" autocomplete="current-password">'
          +'<button type="button" class="lgn-eye" id="la-eye" aria-label="แสดงรหัสผ่าน" aria-pressed="false"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div></div>'
        +'<div id="la-err" role="alert"></div>'
        +'<button id="la-go" type="submit"><span class="lgn-spin"></span><span id="la-go-t">เข้าสู่ระบบ</span></button>'
        +'<div class="lgn-help">ลืมรหัสผ่าน? <b>ติดต่อ admin</b></div>'
      +'</form></div></div>';
    document.body.appendChild(ov);
    var TH_MON=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
    function tick(){ var n=document.getElementById('la-lg-now'); if(!n) return clearInterval(tmr); var d=new Date();
      n.textContent=d.getDate()+' '+TH_MON[d.getMonth()]+' '+(d.getFullYear()+543)+' · '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0'); }
    var tmr=setInterval(tick,30000); tick();
    var eye=document.getElementById('la-eye'), pIn=document.getElementById('la-p');
    eye.onclick=function(){ var show=pIn.type==='password'; pIn.type=show?'text':'password'; eye.setAttribute('aria-pressed',show?'true':'false'); eye.setAttribute('aria-label',show?'ซ่อนรหัสผ่าน':'แสดงรหัสผ่าน'); pIn.focus(); };
    var btn=document.getElementById('la-go'), btnT=document.getElementById('la-go-t');
    function busy(on){ btn.disabled=on; btn.classList.toggle('busy',on); btnT.textContent=on?'กำลังเข้าสู่ระบบ…':'เข้าสู่ระบบ'; }
    function go(){ var u=document.getElementById('la-u').value.trim(), p=document.getElementById('la-p').value; var e=document.getElementById('la-err'); e.textContent='';
      // §opsAuth: login is against operation-backend now, not server.js's /api/login.
      var r=sx('POST', OPS_BACKEND+'/v1/login', JSON.stringify({username:u,password:p}), 'application/json');
      if(r.status===200 && r.json && r.json.access_token){ opsSetToken(r.json.access_token); if(r.json.user) opsRememberUser(r.json.user); location.reload(); }
      else { busy(false); e.textContent=(r.json&&r.json.message)||'เข้าสู่ระบบไม่สำเร็จ'; } }
    // sx is a synchronous XHR · it freezes the page, so let the spinner paint first, then call it
    document.getElementById('la-lg-form').addEventListener('submit',function(ev){ ev.preventDefault(); if(btn.disabled) return; busy(true); setTimeout(go,30); });
    document.getElementById('la-u').focus();
  }

  // ── Admin: user management + area permissions ──
  /* §laUsers2 · ตั้งแต่หน้าต่างผู้ใช้เปลี่ยนเป็นตัวใหม่ ชุดฟังก์ชันข้างล่างนี้ไม่มีใครเรียกแล้ว
     (laPermBoxesHTML · laEditBoxesHTML · laPresetBtnsHTML · laReadBoxes · laReadEditBoxes ·
      laDeptSelectHTML · laSalesSelectHTML · laAreaBadges · laAvatar · laPermSummary)
     คงไว้ก่อน ยังไม่ลบ · เผื่อต้องถอยกลับไปใช้หน้าต่างเดิม แล้วค่อยเก็บกวาดรอบหน้า */
  function laPermBoxesHTML(prefix, sel){ sel=sel||[]; var on={}; sel.forEach(function(v){on[v]=1;});
    return '<div style="margin-top:8px;max-height:46vh;overflow:auto">'+LA_AREAS.map(function(a){
      var items=LA_NAV.filter(function(n){return n.a===a.k;});
      var allOn=items.length>0 && items.every(function(n){return on[n.v];});
      var rows=items.map(function(n){ return '<label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#444;cursor:pointer;margin:3px 12px 3px 0"><input type="checkbox" id="la-'+prefix+'-'+n.v+'" '+(on[n.v]?'checked':'')+' style="width:14px;height:14px;cursor:pointer">'+esc(n.t)+'</label>'; }).join('');
      return '<div style="border:1px solid #ece9e2;border-radius:9px;padding:8px 10px;margin-bottom:7px"><label style="display:flex;align-items:center;gap:6px;font-size:12px;font-weight:700;color:#15396B;cursor:pointer"><input type="checkbox" '+(allOn?'checked':'')+' onclick="__laToggleGroup(\''+prefix+'\',\''+a.k+'\',this.checked)" style="width:15px;height:15px;cursor:pointer">'+esc(a.t.split(' · ')[0])+' <span style="font-weight:400;color:#aaa">('+items.length+')</span></label><div style="display:flex;flex-wrap:wrap;margin-top:6px;padding-left:6px">'+rows+'</div></div>';
    }).join('')+'</div>'; }
  window.__laToggleGroup=function(prefix,grp,onv){ LA_NAV.forEach(function(n){ if(n.a===grp){ var el=document.getElementById('la-'+prefix+'-'+n.v); if(el) el.checked=onv; } }); };
  function laEditBoxesHTML(prefix, sel){ sel=sel||[]; var on={}; sel.forEach(function(v){on[v]=1;}); return '<div style="display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:6px">'+LA_AREAS.map(function(a){ return '<label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#444;cursor:pointer"><input type="checkbox" id="la-'+prefix+'-'+a.k+'" '+(on[a.k]?'checked':'')+' style="width:14px;height:14px;cursor:pointer">'+esc(a.t.split(' · ')[0])+'</label>'; }).join('')+'</div>'; }
  function laReadEditBoxes(prefix){ var out=[]; LA_AREAS.forEach(function(a){ var el=document.getElementById('la-'+prefix+'-'+a.k); if(el&&el.checked) out.push(a.k); }); return out; }
  function laPresetBtnsHTML(prefix){ return '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px;align-items:center"><span style="font-size:11px;color:#999">ลัด:</span>'+Object.keys(LA_PRESETS).map(function(nm){ return '<button type="button" class="la-ub-btn" style="background:#eef3ff;color:#3358d6" onclick="__laSetPreset(\''+prefix+'\',\''+nm+'\')">'+esc(nm)+'</button>'; }).join('')+'<button type="button" class="la-ub-btn" style="background:#e9f7ef;color:#0F6E56" onclick="__laSetPreset(\''+prefix+'\',\'ALL\')">ทุกพื้นที่</button><button type="button" class="la-ub-btn" style="background:#f3f3f3;color:#777" onclick="__laSetPreset(\''+prefix+'\',\'NONE\')">ล้าง</button></div>'; }
  window.__laSetPreset=function(prefix,name){ var areas = name==='ALL'?LA_AREAS.map(function(a){return a.k;}) : name==='NONE'?[] : (LA_PRESETS[name]||[]); var allow={}; areas.forEach(function(ak){ LA_NAV.forEach(function(n){ if(n.a===ak) allow[n.v]=1; }); }); if(name!=='ALL') LA_PRESET_HIDE.forEach(function(v){ delete allow[v]; }); LA_NAV.forEach(function(n){ var el=document.getElementById('la-'+prefix+'-'+n.v); if(el) el.checked=!!allow[n.v]; var gh=document.querySelector('[onclick="__laToggleGroup(\''+prefix+'\',\''+n.a+'\',this.checked)"]'); }); LA_AREAS.forEach(function(a){ var items=LA_NAV.filter(function(n){return n.a===a.k;}); var allOn=items.every(function(n){var el=document.getElementById('la-'+prefix+'-'+n.v);return el&&el.checked;}); var gh=document.querySelector('input[onclick="__laToggleGroup(\''+prefix+'\',\''+a.k+'\',this.checked)"]'); if(gh) gh.checked=allOn; }); };
  function laReadBoxes(prefix){ var out=[]; LA_NAV.forEach(function(n){ var el=document.getElementById('la-'+prefix+'-'+n.v); if(el&&el.checked) out.push(n.v); }); return out; }
  function laPermSummary(u){ var vo='';
    if(u.role!=='admin'){ if(Array.isArray(u.editAreas)){ if(!u.editAreas.length) vo=' · 👁 ดูอย่างเดียวทั้งหมด'; else if(u.editAreas.length>=LA_AREAS.length) vo=' · ✎ แก้ได้ทุก section'; else vo=' · ✎ แก้: '+u.editAreas.map(function(k){ for(var i=0;i<LA_AREAS.length;i++){ if(LA_AREAS[i].k===k) return LA_AREAS[i].t.split(' · ')[0]; } return k; }).join(','); } else if(u.canEdit===false) vo=' · 👁 ดูอย่างเดียว'; } if(u.role==='admin') return 'ทุกพื้นที่ (admin)'; if(!Array.isArray(u.perms)) return 'ทุกเมนู'+vo; var set=laExpandPerms(u.perms)||{}; var n=0; LA_NAV.forEach(function(x){if(set[x.v])n++;}); if(n===0) return 'ไม่มีสิทธิ์'+vo; if(n>=LA_NAV.length) return 'ทุกเมนู'+vo; var grps=LA_AREAS.filter(function(a){return LA_NAV.filter(function(x){return x.a===a.k;}).every(function(x){return set[x.v];});}).map(function(a){return a.t.split(' · ')[0];}); return n+' เมนู'+(grps.length?(' ('+grps.join(', ')+(grps.length<LA_AREAS.length?' +':'')+')'):'')+vo; }

  // ── Departments (UI grouping only) · u.dept null → guessed from the username prefix ──
  var LA_DEPTS=[{k:'rsvn',t:'สำรองที่นั่ง'},{k:'transfer',t:'รถรับส่ง'},{k:'pier',t:'ท่าเรือ / เรือ'},{k:'sales',t:'ขาย / GSA'},{k:'acct',t:'บัญชี'},{k:'admin',t:'ผู้ดูแลระบบ'},{k:'other',t:'อื่นๆ'}];
  function laDeptName(k){ for(var i=0;i<LA_DEPTS.length;i++){ if(LA_DEPTS[i].k===k) return LA_DEPTS[i].t; } return k||'อื่นๆ'; }
  function laGuessDept(u){ var n=String(u.username||'');
    if(u.role==='admin') return 'admin';
    if(/^RSVN/i.test(n)) return 'rsvn';
    if(/^TRANSFER/i.test(n)) return 'transfer';
    if(/^Pier/i.test(n)) return 'pier';
    if(/^GSA|^DOS/i.test(n)) return 'sales';
    if(/^CRS|^ACC/i.test(n)) return 'acct';
    return 'other'; }
  function laDeptOf(u){ return u.deptEffective || u.dept || laGuessDept(u); }   // w5-a: deptEffective = the server's dept_effective (GET /v1/users); the guess stays for the add-user hint and offline
  // Per-area state: 0 = ไม่มีสิทธิ์ · 1 = ดูอย่างเดียว · 2 = แก้ไขได้
  function laAreaState(u, area){
    if(u.role==='admin') return 2;
    var set = laExpandPerms(u.perms);
    var sees = !set ? true : LA_NAV.some(function(n){ return n.a===area && set[n.v]; });
    if(!sees) return 0;
    var canEd = Array.isArray(u.editAreas) ? (u.editAreas.indexOf(area)>=0) : (u.canEdit!==false);
    return canEd ? 2 : 1; }
  var LA_ST=[{ic:'–',c:'#9aa8a2',bg:'transparent'},{ic:'👁',c:'#185FA5',bg:'#E6F1FB'},{ic:'✎',c:'#0F6E56',bg:'#E1F5EE'}];
  function laAreaBadges(u){ return '<div style="display:flex;gap:3px;flex-wrap:wrap">'+LA_AREAS.map(function(a){
      var s=LA_ST[laAreaState(u,a.k)], t=a.t.split(' · ')[0];
      return '<span title="'+esc(t)+'" style="font-size:9.5px;padding:2px 6px;border-radius:8px;background:'+s.bg+';color:'+s.c+';border:.5px solid '+(s.bg==='transparent'?'#e6e3dc':'transparent')+'">'+s.ic+' '+esc(t)+'</span>';
    }).join('')+'</div>'; }
  function laAvatar(u,sz){ sz=sz||28; var C=['#534AB7','#0F6E56','#993C1D','#185FA5','#993556','#854F0B','#3B6D11'];
    var h=C[(String(u.username).charCodeAt(0)+String(u.username).length)%C.length];
    var ini=String(u.name||u.username).trim().slice(0,2).toUpperCase();
    return '<div style="width:'+sz+'px;height:'+sz+'px;border-radius:50%;background:'+h+'1f;color:'+h+';display:flex;align-items:center;justify-content:center;font-size:'+(sz<26?9:10)+'px;font-weight:700;flex:none">'+esc(ini)+'</div>'; }
  function laDeptSelectHTML(id, cur){ return '<select id="'+id+'" style="border:1px solid #d7d3ca;border-radius:7px;padding:7px;font-size:13px;font-family:inherit">'+
    LA_DEPTS.map(function(d){ return '<option value="'+d.k+'"'+(d.k===cur?' selected':'')+'>'+esc(d.t)+'</option>'; }).join('')+'</select>'; }
  /* §user→sales · dropdown เลือกว่า user คนนี้ "คือ" sales คนไหน · ว่าง = ไม่จำกัด (เห็นทุกเอเยนต์)
     ดึงจาก SB_SALES ที่โหลดแล้ว (global) · admin เปิดโมดัลนี้ตอนแอปโหลดเสร็จแล้ว SB_SALES จึงพร้อมเสมอ */
  function laSalesSelectHTML(id, cur){
    var all = (typeof SB_SALES!=='undefined' && Array.isArray(SB_SALES)) ? SB_SALES : [];
    /* §salesActive · inactive ไม่ขึ้นเป็นตัวเลือก เว้นแต่ user คนนี้ผูกอยู่แล้ว (ติดป้าย inactive) */
    var list = all.filter(function(s){ return s && (s.active!==false || s.id===cur); });
    return '<select id="'+id+'" style="border:1px solid #d7d3ca;border-radius:7px;padding:7px;font-size:13px;font-family:inherit">'+
      '<option value="">— ไม่จำกัด (เห็นทุกเอเยนต์) —</option>'+
      list.map(function(s){ return '<option value="'+esc(s.id)+'"'+(s.id===cur?' selected':'')+'>'+esc(s.name||s.code||s.id)+(s.active===false?' (inactive)':'')+'</option>'; }).join('')+'</select>'; }

  /* ══════════════════════════════════════════════════════════════════════════
     §laUsers2 · หน้าต่างจัดการผู้ใช้ + สิทธิ์เข้าถึง
       ของเดิมเป็นลิสต์เดียวยาว ๆ ในการ์ดกว้าง 760px · ดูออกว่าใครมีสิทธิ์อะไร
       แต่ตอบไม่ได้ว่า "ใครแก้บัญชีได้บ้าง" หรือ "คนไหนถือสิทธิ์เกินงาน"
       ต้องไล่เปิดทีละคน

       สี่หน้าจอ · รายชื่อ (แยกแผนก) · ตารางสิทธิ์ (เทียบทุกคนพร้อมกัน) ·
       ภาพรวม (สรุป + เตือน) · เพิ่มผู้ใช้

       เก็บโครงสิทธิ์เดิมไว้ทั้งหมด ไม่ได้ลดทอน:
         perms     · รายเมนู 59 หน้า ไม่ใช่ราย "พื้นที่" — พื้นที่ที่ถือไม่ครบขึ้นเป็น 4/12
         editAreas · พื้นที่ที่แก้ไขได้ · ไม่อยู่ในนี้ = ดูอย่างเดียว
         role      · admin ข้ามทั้งสองอย่าง
         salesId   · ผูกกับเซลล์ เห็นเฉพาะเอเยนต์ของตัวเอง
         dept      · ไม่ได้ตั้ง = เดาจากคำนำหน้า username

       ตารางสิทธิ์กดแล้วยังไม่ยิงเซิร์ฟเวอร์ทันที · เก็บไว้ก่อนแล้วขึ้นแถบให้กดบันทึก
       เพราะกดพลาดในตารางสิทธิ์คือคนเข้าระบบไม่ได้ทั้งวัน
     ══════════════════════════════════════════════════════════════════════════ */
  window.__laTab='list';
  var LAU={q:'',dept:'',area:'',role:'',hideOff:1,rows:null,err:'',
           draft:null,cur:null,add:null,dirty:{},pwd:null,del:null};

  function lauMenus(k){ return LA_NAV.filter(function(n){ return n.a===k; }); }
  function lauPerms(u){ return laPermViewList(u.perms); }
  function lauEditOf(u){ return Array.isArray(u.editAreas)?u.editAreas.slice():LA_AREAS.map(function(a){return a.k;}); }
  function lauGot(P,k){ var n=0; lauMenus(k).forEach(function(m){ if(P.indexOf(m.v)>=0) n++; }); return n; }
  /* สถานะของพื้นที่หนึ่ง · no = ไม่มีสิทธิ์ · part = ถือบางเมนู · view = ครบแต่ดูอย่างเดียว · edit = ครบและแก้ได้ */
  function lauLvl(role,P,E,k){
    if(role==='admin') return 'edit';
    if(!lauGot(P,k)) return 'no';
    return E.indexOf(k)>=0?'edit':'view';
  }
  /* ถือไม่ครบทุกหน้าในพื้นที่นั้นหรือเปล่า · แยกจากระดับสิทธิ์ ไม่ใช่ระดับที่สี่ */
  function lauPart(role,P,k){
    if(role==='admin') return false;
    var g=lauGot(P,k); return g>0 && g<lauMenus(k).length;
  }
  var LAU_C={overview:'#5B4BC4',operations:'#0F6E56',sales:'#185FA5',accounting:'#7A3FA8',
             fleet:'#8A5A00',pier:'#0E6E7A',config:'#B4436C'};
  function lauAC(k){ return LAU_C[k]||'#5A6270'; }
  function lauArea(k){ return LA_AREAS.filter(function(a){return a.k===k;})[0]||{t:k}; }
  function lauAT(k){ return String(lauArea(k).t).split(' · ')[0]; }
  function lauAS(k){ return String(lauArea(k).t).split(' · ')[1]||''; }
  /* §uaDept (2026-12-13) · owner: "ขอเพิ่มตัวการจัดการแผนก ตอนนี้แผนกเยอะมากขึ้น ... และมีอีเมลล์จากด้านนอกมาอีก".
     The server keeps a department as free text on each login (users.dept; no department table), so the list here is:
     the built-in seven + 'ext' (outside logins: agent portal / e-mail usernames, a display guess like laGuessDept) + every other text
     found on a login (its own name) + names added on this browser that nobody is in yet (localStorage, until the first person moves in). */
  var LAU_DNEW='la_ua_new_depts';
  function lauDeptLocal(){ try{ var a=JSON.parse(localStorage.getItem(LAU_DNEW)||'[]'); return Array.isArray(a)?a.filter(function(x){ return typeof x==='string' && x; }):[]; }catch(_){ return []; } }
  function lauDeptLocalSet(a){ try{ localStorage.setItem(LAU_DNEW,JSON.stringify(a)); }catch(_){} }
  function lauDepts(){
    var base=LA_DEPTS.filter(function(d){ return d.k!=='other'; }).concat([{k:'ext',t:'ภายนอก · Agent Portal'}]), known={other:1};
    base.forEach(function(d){ known[d.k]=1; });
    var extra=[]; (LAU.rows||[]).forEach(function(u){ if(u.dept && !known[u.dept]){ known[u.dept]=1; extra.push({k:u.dept,t:u.dept,custom:1}); } });
    lauDeptLocal().forEach(function(nm){ if(!known[nm]){ known[nm]=1; extra.push({k:nm,t:nm,custom:1,fresh:1}); } });
    extra.sort(function(a,b){ return a.t.localeCompare(b.t,'th'); });
    return base.concat(extra,[{k:'other',t:'อื่นๆ'}]);
  }
  function lauDeptT(k){ var L=lauDepts(); for(var i=0;i<L.length;i++) if(L[i].k===k) return L[i].t; return k; }
  function lauSalesList(){ return (typeof SB_SALES!=='undefined' && Array.isArray(SB_SALES))?SB_SALES:[]; }
  function lauSalesName(id){ var l=lauSalesList(); for(var i=0;i<l.length;i++) if(l[i].id===id) return l[i].name||l[i].code||id; return id; }
  function lauIsMe(u){ return String(u.username)===String(ME.username); }
  function lauAvC(u){ var C=['#534AB7','#0F6E56','#993C1D','#185FA5','#993556','#854F0B','#0E6E7A'];
    var n=String(u.username); return C[(n.charCodeAt(0)+n.length)%C.length]; }

  function lauCSS(){ return ''
   +'#la-uwin{position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.5);backdrop-filter:blur(5px);'
     +'display:flex;align-items:center;justify-content:center;padding:20px;'
     +'font-family:"Sarabun","Noto Sans Thai",sans-serif;color:#0F172A;font-size:14px}'
   +'#la-uwin *{box-sizing:border-box}'
   +'#la-uwin button,#la-uwin input,#la-uwin select{font-family:inherit}'
   +'#la-uwin .shell{width:100%;max-width:1240px;max-height:94vh;background:#F5F7FB;border-radius:26px;'
     +'border:1px solid rgba(15,23,42,.08);box-shadow:0 24px 70px -20px rgba(15,23,42,.34);'
     +'display:flex;flex-direction:column;overflow:hidden}'
   +'#la-uwin .hd{background:rgba(255,255,255,.9);border-bottom:1px solid #E6EAF0;padding:13px 20px;'
     +'display:flex;align-items:center;gap:13px;flex-wrap:wrap;flex:none}'
   +'#la-uwin .hd h1{font-size:16px;font-weight:800;margin:0;letter-spacing:-.01em;line-height:1.25}'
   +'#la-uwin .hd .s{font-size:11.5px;color:#94A3B8;font-weight:500;margin-top:1px}'
   +'#la-uwin .mk{width:38px;height:38px;border-radius:12px;background:#15396B;display:flex;'
     +'align-items:center;justify-content:center;flex:none;color:#9FD3B8;font-size:17px}'
   +'#la-uwin .sp{flex:1}'
   +'#la-uwin .tabs{display:flex;gap:2px;background:#EEF1F6;border:1px solid #E6EAF0;border-radius:99px;padding:4px}'
   +'#la-uwin .tabs button{border:0;background:transparent;border-radius:99px;padding:7px 15px;font-size:12.5px;'
     +'font-weight:600;color:#475569;cursor:pointer;white-space:nowrap}'
   +'#la-uwin .tabs button.on{background:#15396B;color:#fff;font-weight:700}'
   +'#la-uwin .b{border:1px solid #E6EAF0;background:#fff;border-radius:99px;padding:8px 15px;font-size:12.5px;'
     +'font-weight:600;color:#475569;cursor:pointer;white-space:nowrap}'
   +'#la-uwin .b:hover{border-color:#C6CEDA;color:#0F172A}'
   +'#la-uwin .b:disabled{opacity:.42;cursor:not-allowed}'
   +'#la-uwin .b.pri{background:#15396B;border-color:#15396B;color:#fff;font-weight:700}'
   +'#la-uwin .b.dgr{background:#B4392B;border-color:#B4392B;color:#fff;font-weight:700}'
   +'#la-uwin .b.gh{background:#F1F4F8}'
   +'#la-uwin .b.sm{padding:5px 12px;font-size:11.5px}'
   +'#la-uwin .ic{width:34px;height:34px;border-radius:99px;border:1px solid #E6EAF0;background:#fff;'
     +'color:#94A3B8;cursor:pointer;font-size:13px;line-height:1;flex:none}'
   +'#la-uwin .ic:hover{background:#F1F4F8;color:#0F172A}'
   +'#la-uwin .ic:disabled{opacity:.33;cursor:not-allowed}'
   +'#la-uwin .body{flex:1;min-height:0;overflow:auto;padding:17px 20px;display:flex;flex-direction:column;gap:13px}'
   +'#la-uwin .stats{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}'
   +'#la-uwin .stat{background:#fff;border:1px solid #E6EAF0;border-radius:18px;padding:14px 16px;'
     +'display:flex;align-items:center;justify-content:space-between;gap:10px;box-shadow:0 3px 16px -6px rgba(15,23,42,.10)}'
   +'#la-uwin .stat .k{font-size:11.5px;font-weight:600;color:#94A3B8;display:block;margin-bottom:3px}'
   +'#la-uwin .stat .v{font-size:22px;font-weight:800;letter-spacing:-.02em;line-height:1.1}'
   +'#la-uwin .stat .v small{font-size:12px;font-weight:600;color:#94A3B8;margin-left:3px}'
   +'#la-uwin .stat .sic{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;'
     +'justify-content:center;flex:none;font-size:17px}'
   +'#la-uwin .tool{background:#fff;border:1px solid #E6EAF0;border-radius:18px;padding:11px 12px;'
     +'display:flex;gap:9px;align-items:center;flex-wrap:wrap;box-shadow:0 3px 16px -6px rgba(15,23,42,.10)}'
   +'#la-uwin .srch{position:relative;flex:1;min-width:190px;max-width:300px}'
   +'#la-uwin .srch input{width:100%;border:1px solid #E6EAF0;background:#F8FAFC;border-radius:99px;'
     +'padding:9px 14px 9px 34px;font-size:13px;font-weight:500;outline:none}'
   +'#la-uwin .srch input:focus{border-color:#15396B;background:#fff}'
   +'#la-uwin .srch i{position:absolute;left:13px;top:50%;transform:translateY(-50%);color:#94A3B8;font-style:normal}'
   +'#la-uwin select.pill{border:1px solid #E6EAF0;background:#F8FAFC;border-radius:99px;padding:9px 14px;'
     +'font-size:12.5px;font-weight:600;color:#475569;outline:none;cursor:pointer}'
   +'#la-uwin .grp{background:#fff;border:1px solid #E6EAF0;border-radius:18px;padding:15px 16px;margin-bottom:12px;'
     +'box-shadow:0 3px 16px -6px rgba(15,23,42,.10)}'
   +'#la-uwin .grp .gh{display:flex;align-items:center;gap:9px;border-bottom:1px solid #F1F4F8;padding-bottom:10px;margin-bottom:10px}'
   +'#la-uwin .grp .gh h2{font-size:13px;font-weight:800;margin:0}'
   +'#la-uwin .grp .gh .n{background:#EEF1F6;color:#475569;border-radius:99px;padding:1px 9px;font-size:11.5px;font-weight:700}'
   +'#la-uwin .grp .gh .ad{margin-left:auto;border:0;background:none;color:#185FA5;font-size:12px;font-weight:700;cursor:pointer}'
   +'#la-uwin .dot{width:9px;height:9px;border-radius:99px;flex:none}'
   +'#la-uwin .row{display:flex;align-items:center;gap:13px;padding:11px 12px;border:1px solid #F1F4F8;'
     +'border-radius:14px;background:#FBFCFE;margin-bottom:8px;flex-wrap:wrap}'
   +'#la-uwin .row:last-child{margin-bottom:0}'
   +'#la-uwin .row:hover{background:#fff;border-color:#E6EAF0}'
   +'#la-uwin .row.self{background:#F7FBF9;border-color:#D5E9E0}'
   +'#la-uwin .who{display:flex;align-items:center;gap:10px;width:236px;flex:none;min-width:0}'
   +'#la-uwin .av{width:36px;height:36px;border-radius:99px;flex:none;display:flex;align-items:center;'
     +'justify-content:center;font-size:12px;font-weight:800;color:#fff}'
   +'#la-uwin .who .u{font-size:13.5px;font-weight:700;line-height:1.3;display:flex;align-items:center;gap:5px;flex-wrap:wrap}'
   +'#la-uwin .who .u em{font-style:normal;font-weight:600;color:#94A3B8;font-size:12px}'
   +'#la-uwin .who .m{font-size:11.5px;color:#94A3B8;font-weight:500;margin-top:2px}'
   +'#la-uwin .who .m b{color:#475569}'
   +'#la-uwin .bds{flex:1;display:flex;flex-wrap:wrap;gap:5px;min-width:200px}'
   +'#la-uwin .bd{display:inline-flex;align-items:center;gap:5px;border-radius:99px;padding:3px 10px;'
     +'font-size:11.5px;font-weight:700;border:1px solid}'
   +'#la-uwin .bd .fr{font-size:10px;font-weight:800;opacity:.75}'
   +'#la-uwin .bd.off{background:#F5F7FA;border-color:#EDF0F4;color:#CBD5E1;font-weight:500}'
   +'#la-uwin .acts{display:flex;gap:6px;flex:none;margin-left:auto}'
   +'#la-uwin .tg{border-radius:99px;padding:2px 8px;font-size:10px;font-weight:800;letter-spacing:.04em;border:1px solid}'
   +'#la-uwin .tg.adm{background:#FDF1E4;color:#8A5A00;border-color:#F3E0C6}'
   +'#la-uwin .tg.me{background:#E9F3EE;color:#0F6E56;border-color:#C7E3D6}'
   +'#la-uwin .tg.sl{background:#EAF1FA;color:#185FA5;border-color:#CFE0F3}'
   +'#la-uwin .mx{background:#fff;border:1px solid #E6EAF0;border-radius:18px;overflow:auto}'
   +'#la-uwin table{border-collapse:separate;border-spacing:0;width:100%}'
   +'#la-uwin .mx th,#la-uwin .mx td{padding:10px;font-size:12.5px;text-align:center;white-space:nowrap}'
   +'#la-uwin .mx thead th{background:#F7F9FC;border-bottom:1px solid #E6EAF0;font-size:11px;font-weight:800;'
     +'color:#475569;position:sticky;top:0;z-index:3}'
   +'#la-uwin .mx th.nm,#la-uwin .mx td.nm{text-align:left;position:sticky;left:0;background:#fff;z-index:2;'
     +'border-right:1px solid #F1F4F8;min-width:190px}'
   +'#la-uwin .mx thead th.nm{background:#F7F9FC;z-index:4}'
   +'#la-uwin .mx tbody td{border-bottom:1px solid #F1F4F8}'
   +'#la-uwin .mx tr.dt td,#la-uwin .mx tr.dt td.nm{background:#FFFCF3}'
   +'#la-uwin .cl{width:34px;height:30px;border-radius:9px;border:1px solid transparent;cursor:pointer;'
     +'font-size:11px;font-weight:800;line-height:1}'
   +'#la-uwin .cl.no{background:#F1F4F8;color:#D2D9E2;border-color:#EAEEF3}'
   +'#la-uwin .cl.pt{border-style:dashed;border-width:1.5px;font-size:9.5px;letter-spacing:-.02em}'
   +'#la-uwin .cl.view{background:#E7F0FA;color:#185FA5;border-color:#CADCF0}'
   +'#la-uwin .cl.edit{background:#0F6E56;color:#fff;border-color:#0F6E56}'
   +'#la-uwin .lg{display:flex;gap:15px;align-items:center;padding:11px 14px;font-size:11.5px;color:#475569;'
     +'border-top:1px solid #F1F4F8;background:#FBFCFE;flex-wrap:wrap}'
   +'#la-uwin .lg span{display:inline-flex;align-items:center;gap:7px}'
   +'#la-uwin .savebar{position:sticky;bottom:0;background:#FFFBF0;border:1px solid #F0E1C2;border-radius:14px;'
     +'padding:10px 14px;display:flex;align-items:center;gap:12px;font-size:12.5px;font-weight:600;color:#8A5A00;'
     +'box-shadow:0 -6px 18px -10px rgba(15,23,42,.24);margin-top:10px}'
   +'#la-uwin .ov{display:grid;grid-template-columns:2fr 1fr;gap:13px}'
   +'#la-uwin .card{background:#fff;border:1px solid #E6EAF0;border-radius:18px;padding:18px;'
     +'box-shadow:0 3px 16px -6px rgba(15,23,42,.10)}'
   +'#la-uwin .card h3{font-size:14px;font-weight:800;margin:0 0 14px}'
   +'#la-uwin .bars{display:grid;grid-template-columns:1fr 1fr;gap:11px}'
   +'#la-uwin .bar{background:#F8FAFC;border:1px solid #F1F4F8;border-radius:14px;padding:12px 13px}'
   +'#la-uwin .bar .t{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;'
     +'font-size:12.5px;font-weight:700}'
   +'#la-uwin .bar .t .c{background:#15396B;color:#fff;border-radius:99px;padding:1px 9px;font-size:11px;font-weight:700}'
   +'#la-uwin .bar .tr{height:7px;border-radius:99px;background:#E7EBF1;overflow:hidden;display:flex}'
   +'#la-uwin .bar .f1{background:#0F6E56}#la-uwin .bar .f2{background:#9DC4E8}'
   +'#la-uwin .bar .cap{font-size:10.5px;color:#94A3B8;margin-top:6px;font-weight:500}'
   +'#la-uwin .note{background:linear-gradient(150deg,#123A5E,#0E5A6E 60%,#0F6E56);color:#fff;border-radius:18px;'
     +'padding:20px;display:flex;flex-direction:column;justify-content:space-between;min-height:250px;position:relative;overflow:hidden}'
   +'#la-uwin .note .bl{position:absolute;right:-60px;bottom:-70px;width:220px;height:220px;border-radius:99px;background:rgba(255,255,255,.09)}'
   +'#la-uwin .note .kk{display:inline-flex;background:rgba(255,255,255,.16);border-radius:99px;padding:4px 12px;'
     +'font-size:11.5px;font-weight:700;margin-bottom:13px;position:relative}'
   +'#la-uwin .note h3{font-size:16.5px;font-weight:800;line-height:1.5;margin:0 0 9px;position:relative}'
   +'#la-uwin .note p{font-size:12.5px;line-height:1.85;color:rgba(255,255,255,.84);margin:0;position:relative}'
   +'#la-uwin .note .nf{border-top:1px solid rgba(255,255,255,.22);padding-top:13px;margin-top:16px;display:flex;'
     +'justify-content:space-between;align-items:center;font-size:12px;font-weight:700;position:relative}'
   +'#la-uwin .note .nf b{background:#fff;color:#0E4A3C;border-radius:99px;padding:3px 12px}'
   +'#la-uwin .ftr{background:#fff;border-top:1px solid #E6EAF0;padding:10px 20px;display:flex;'
     +'justify-content:space-between;align-items:center;font-size:11.5px;color:#94A3B8;font-weight:500;flex:none}'
   +'#la-uwin .fg{display:grid;grid-template-columns:1fr 1fr;gap:11px}'
   +'#la-uwin .f{margin-bottom:11px}'
   +'#la-uwin .f label{display:block;font-size:11px;font-weight:700;color:#475569;letter-spacing:.03em;margin-bottom:5px}'
   +'#la-uwin .f input,#la-uwin .f select{width:100%;border:1px solid #E6EAF0;background:#F8FAFC;border-radius:10px;'
     +'padding:10px 13px;font-size:13px;font-weight:500;outline:none}'
   +'#la-uwin .f input:focus,#la-uwin .f select:focus{border-color:#15396B;background:#fff}'
   +'#la-uwin .f .hint{font-size:11px;color:#94A3B8;margin-top:5px;line-height:1.6}'
   +'#la-uwin .sect{font-size:11.5px;font-weight:800;color:#475569;letter-spacing:.04em;margin:18px 0 9px;'
     +'padding-top:14px;border-top:1px solid #F1F4F8}'
   +'#la-uwin .pset{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:13px}'
   +'#la-uwin .pset .pl{font-size:11.5px;color:#94A3B8;font-weight:600}'
   +'#la-uwin .pset button{border:1px solid #E6EAF0;background:#F8FAFC;border-radius:99px;padding:5px 12px;'
     +'font-size:11.5px;font-weight:700;color:#475569;cursor:pointer}'
   +'#la-uwin .ar{border:1px solid #E6EAF0;border-radius:14px;margin-bottom:9px;overflow:hidden;background:#fff}'
   +'#la-uwin .ar.has{border-color:#BFD4EE;background:#FBFDFF}'
   +'#la-uwin .ar .top{display:flex;align-items:center;gap:10px;padding:10px 12px}'
   +'#la-uwin .ar .nm{flex:1;min-width:0}'
   +'#la-uwin .ar .nm b{display:block;font-size:13px;font-weight:700}'
   +'#la-uwin .ar .nm span{display:block;font-size:11px;color:#94A3B8;font-weight:500;margin-top:1px}'
   +'#la-uwin .fr2{background:#EEF1F6;color:#475569;border-radius:99px;padding:1px 8px;font-size:10.5px;font-weight:800;flex:none}'
   +'#la-uwin .fr2.part{background:#FDF4E3;color:#8A5A00}'
   +'#la-uwin .fr2.all{background:#E9F3EE;color:#0F6E56}'
   +'#la-uwin .seg{display:flex;border:1px solid #E6EAF0;border-radius:99px;overflow:hidden;background:#fff;flex:none}'
   +'#la-uwin .seg button{border:0;background:#fff;padding:5px 11px;font-size:11px;font-weight:700;color:#94A3B8;cursor:pointer}'
   +'#la-uwin .seg button+button{border-left:1px solid #E6EAF0}'
   +'#la-uwin .seg button.on.v{background:#185FA5;color:#fff}'
   +'#la-uwin .seg button.on.e{background:#0F6E56;color:#fff}'
   +'#la-uwin .seg button.on.n{background:#98A2B0;color:#fff}'
   +'#la-uwin .ar .ex{border:0;background:none;color:#94A3B8;font-size:11.5px;font-weight:700;cursor:pointer;flex:none}'
   +'#la-uwin .mns{display:none;padding:2px 12px 11px;flex-wrap:wrap;gap:5px}'
   +'#la-uwin .ar.open .mns{display:flex}'
   +'#la-uwin .mn{border:1px solid #E6EAF0;background:#fff;border-radius:99px;padding:3px 10px;font-size:11px;'
     +'font-weight:600;color:#94A3B8;cursor:pointer;user-select:none}'
   +'#la-uwin .mn.on{background:#E9F3EE;border-color:#BFE0CD;color:#0F6E56}'
   +'#la-uwin .mask{position:fixed;inset:0;z-index:100001;background:rgba(15,23,42,.46);backdrop-filter:blur(4px);'
     +'display:flex;align-items:center;justify-content:center;padding:20px}'
   +'#la-uwin .dlg{background:#fff;border-radius:22px;box-shadow:0 28px 80px -18px rgba(15,23,42,.5);'
     +'width:100%;max-width:620px;max-height:90vh;display:flex;flex-direction:column;overflow:hidden}'
   +'#la-uwin .dlg.sm{max-width:420px}'
   +'#la-uwin .dlg .dh{background:#F8FAFC;border-bottom:1px solid #E6EAF0;padding:15px 20px;display:flex;'
     +'justify-content:space-between;align-items:center;gap:12px;flex:none}'
   +'#la-uwin .dlg .dh h3{font-size:15px;font-weight:800;margin:0}'
   +'#la-uwin .dlg .dh p{font-size:12px;color:#94A3B8;margin:2px 0 0;font-weight:500}'
   +'#la-uwin .dlg .db{padding:16px 20px;overflow:auto;flex:1;min-height:0}'
   +'#la-uwin .dlg .df{background:#F8FAFC;border-top:1px solid #E6EAF0;padding:13px 20px;display:flex;'
     +'justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;flex:none}'
   +'#la-uwin .tst{position:fixed;right:22px;bottom:22px;z-index:100002;background:#0F172A;color:#fff;'
     +'border-radius:99px;padding:11px 18px;font-size:12.5px;font-weight:600;display:flex;align-items:center;gap:10px;'
     +'box-shadow:0 14px 34px -10px rgba(15,23,42,.6)}'
   +'#la-uwin .tst i{width:8px;height:8px;border-radius:99px;background:#34D399;display:block;flex:none;font-style:normal}'
   +'#la-uwin .tst.err i{background:#F87171}'
   +'@media(max-width:900px){#la-uwin .stats{grid-template-columns:repeat(2,1fr)}'
     +'#la-uwin .ov{grid-template-columns:1fr}#la-uwin .who{width:auto}#la-uwin .acts{margin-left:0}'
     +'#la-uwin .fg{grid-template-columns:1fr}}';
  }

  /* ── หน้าต่างหลัก ── */
  window.__laUsers=function(){
    var old=document.getElementById('la-uwin'); if(old) old.remove();
    if(!document.getElementById('la-uwin-css')){
      var st=document.createElement('style'); st.id='la-uwin-css'; st.textContent=lauCSS();
      document.head.appendChild(st);
    }
    if(!document.getElementById('la-uwin-css3')){ var st3=document.createElement('style'); st3.id='la-uwin-css3'; st3.textContent=lauCSS3(); document.head.appendChild(st3); }   // §laUsers3
    if(!document.getElementById('la-uwin-css3m')){ var st4=document.createElement('style'); st4.id='la-uwin-css3m'; st4.textContent=lauCSS3m(); document.head.appendChild(st4); }
    if(!document.getElementById('la-uwin-cssdk')){ var st5=document.createElement('style'); st5.id='la-uwin-cssdk'; st5.textContent=lauCSSdk(); document.head.appendChild(st5); }   // §uaDeck
    window.__laTab='list';
    LAU={q:'',dept:'',area:'',role:'',hideOff:1,rows:null,err:'',draft:null,cur:null,add:null,dirty:{},pwd:null,del:null};
    var ov=document.createElement('div'); ov.id='la-uwin';
    ov.onclick=function(e){ if(e.target===ov) __laClose(); };
    /* §uaDeck · Daily Report look: header bar, left list (views + departments + area colours) pinned, white number strip */
    ov.innerHTML='<div class="shell dk">'
      +'<div class="hd"><div class="bg3"><b id="la-big">—</b><span>Users<i id="la-bigs">จัดการผู้ใช้ + สิทธิ์เข้าถึง</i></span><div class="vp" id="la-tabs"></div></div>'
        +'<div class="wm"><i>LOVE ANDAMAN</i>USERS &amp; ACCESS</div>'
        +'<div class="rt"><button class="b pri" onclick="__laSetTab(\'add\')">+ เพิ่มผู้ใช้</button><button class="ic" onclick="__laClose()">&#10005;</button></div></div>'
      +'<div class="dkg">'
      +'<div class="body"><div class="stats" id="la-stats"></div>'
        +'<div class="tool" id="la-tool"></div><div id="la-main"></div></div></div>'
      +'<div class="ftr"><span id="la-ftl">—</span><span>ผู้ใช้ต้องออกแล้วเข้าใหม่ สิทธิ์ใหม่จึงจะมีผล</span></div>'
    +'</div>';
    document.body.appendChild(ov);
    __laLoadUsers();
  };
  window.__laClose=function(){ var w=document.getElementById('la-uwin'); if(w) w.remove(); };
  window.__laSetTab=function(t){
    if(Object.keys(LAU.dirty).length && t!=='matrix' && t!=='list'){
      if(!LAU_ASKOK){ lauAsk({t:'ยังไม่ได้บันทึกสิทธิ์ที่แก้ไว้',n:'ถ้าออกจากแท็บนี้ สิ่งที่แก้ไว้แต่ยังไม่ได้บันทึกจะหายไป',ok:'ออกโดยไม่บันทึก',no:'อยู่ต่อ',warn:1},function(){ __laSetTab(t); }); return; }
      LAU.dirty={};
    }
    window.__laTab=t; __laRender();
  };
  window.__laFld=function(k,v){ LAU[k]=v; __laRender(); };
  /* inline onclick/oninput อยู่นอก closure นี้ · มองไม่เห็นตัวแปร LAU ตรง ๆ
     ต้องผ่านตัวช่วยที่แขวนไว้บน window เท่านั้น */
  window.__laAddSet=function(k,v){ if(!LAU.add) return; LAU.add[k]=v;
    if(k==='role') __laRender(); else if(k==='u') __laAddHint(); };
  window.__laAddCancel=function(){ LAU.add=null; __laSetTab('list'); };
  window.__laDirtyDrop=function(){ LAU.dirty={}; __laRender(); };
  window.__laToggleOff=function(){ LAU.hideOff=LAU.hideOff?0:1; __laRender(); };

  window.__laLoadUsers=function(){
    var m=document.getElementById('la-main');
    /* §uaSaveStay (2026-12-23) · owner: "กดบันทึกแล้วเด้ง" · every save reloads this list, and the "loading" card wiped the people list first,
       so __laRender had no scroll position left to keep and the list went back to the top. The card is for the first load only. */
    if(m && !LAU.rows) m.innerHTML='<div class="card" style="text-align:center;padding:40px;color:#94A3B8">กำลังโหลดรายชื่อ…</div>';
    var r=sx('GET','/api/users');
    if(r.status!==200||!r.json){ LAU.rows=null; LAU.err=(r.json&&r.json.error)||('โหลดรายชื่อไม่ได้ (HTTP '+r.status+')'); }
    else { LAU.err=''; LAU.rows=(r.json.users||[]).map(function(u){
      return {id:u.id,username:u.username,name:u.name||'',role:u.role||'staff',
              dept:((!u.dept && u.role!=='admin' && (u.portalOnly || u.agentId || /@/.test(String(u.username||''))))?'ext':laDeptOf(u)),   /* §uaDept · outside login */
              portal:!!(u.portalOnly||u.agentId),deptRaw:(u.dept||''),salesId:u.salesId||'',   /* §permAcctKey · deptRaw = ที่เก็บไว้จริง · dept = ที่เดา ใช้แสดงผลเท่านั้น */
              /* §permExplicit · raw = ค่าที่เก็บไว้จริง ๆ · perms = ที่คลี่เป็นรายเมนูแล้ว
                 หมุด '*explicit' ไม่ใช่ชื่อเมนู จึงหายไปตอนคลี่ ต้องเก็บต้นฉบับไว้ดูเอง */
              raw:(Array.isArray(u.perms)?u.perms.slice():null),
              acts:laActKeys(u.perms),
              perms:lauPerms(u),edit:lauEditOf(u)}; }); }
    __laRender();
  };

  /* §uaAsk · owner (screenshot of the browser's "ops.loveandaman.com says" box): "ดูUI นี้ ปรับ" · in-app confirm popup in the deck look instead of the native confirm() */
  var LAU_ASKOK=0;
  function lauAsk(o,fn){
    var w=document.getElementById('la-uwin'); if(!w){ if(confirm(o.plain||o.t)) fn(); return; }
    var old=document.getElementById('la-askm'); if(old) old.remove();
    var d=document.createElement('div'); d.className='mask ask4'; d.id='la-askm';
    d.innerHTML='<div class="dlg sm" role="alertdialog" aria-modal="true"><div class="aq">'
      +'<i>'+esc(o.k||'USERS & ACCESS')+'</i><h3>'+esc(o.t)+'</h3>'+(o.h||'')+(o.n?('<p>'+esc(o.n)+'</p>'):'')+'</div>'
      +'<div class="df"><button type="button" class="b" data-a="0">'+esc(o.no||'ยกเลิก')+'</button><button type="button" class="b pri'+(o.warn?' wr':'')+'" data-a="1">'+esc(o.ok||'ยืนยัน')+'</button></div></div>';
    var done=function(yes){ d.remove(); document.removeEventListener('keydown',key,true); if(yes){ LAU_ASKOK=1; try{ fn(); } finally{ LAU_ASKOK=0; } } };
    var key=function(e){ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); done(0); } else if(e.key==='Enter'){ e.preventDefault(); e.stopPropagation(); done(1); } };
    d.addEventListener('click',function(e){ if(e.target===d){ done(0); return; } var b=e.target.closest&&e.target.closest('button[data-a]'); if(b) done(b.getAttribute('data-a')==='1'); });
    document.addEventListener('keydown',key,true); w.appendChild(d);
    var ob=d.querySelector('button[data-a="1"]'); if(ob) setTimeout(function(){ try{ ob.focus(); }catch(_){} },0);
  }
  function lauAskMove(a,b,n){ return '<div class="am"><span>'+esc(a)+'</span><u>&#8594;</u><span class="to">'+esc(b)+'</span></div><div class="an"><b>'+n+'</b> คน · มีผลทันที</div>'; }
  function lauToast(msg,err){
    var w=document.getElementById('la-uwin'); if(!w) return;
    var t=w.querySelector('.tst'); if(t) t.remove();
    var d=document.createElement('div'); d.className='tst'+(err?' err':'');
    d.innerHTML='<i></i><span></span>'; d.querySelector('span').textContent=msg;
    if(err){ d.style.cursor='pointer'; d.title='คลิกเพื่อปิด'; d.onclick=function(){ try{ d.remove(); }catch(_){} }; }
    w.appendChild(d); if(!err) setTimeout(function(){ try{ d.remove(); }catch(_){} },2800);
  }

  function lauFiltered(){
    var q=String(LAU.q||'').toLowerCase();
    return (LAU.rows||[]).filter(function(u){
      if(q && (u.username+' '+u.name).toLowerCase().indexOf(q)<0) return false;
      if(LAU.dept && u.dept!==LAU.dept) return false;
      if(LAU.area && lauLvl(u.role,u.perms,u.edit,LAU.area)==='no') return false;
      if(LAU.role==='admin' && u.role!=='admin') return false;
      if(LAU.role==='staff' && u.role==='admin') return false;
      if(LAU.role==='ro' && (u.role==='admin'||u.edit.length)) return false;
      if(LAU.role==='sales' && !u.salesId) return false;
      if(LAU.st && !lauStIs(u,LAU.st)) return false;   // §laUsers3 · แถบ 01–06
      return true;
    });
  }

  /* §laUsers3 · หน้าตาใหม่แบบพื้นเทา (เหมือน Company Asset / Fleet Work) · 2026-10-12
     แผนกซ้าย · ผู้ใช้ตรงกลางพร้อมแถบสิทธิ์ 7 พื้นที่ · รายละเอียด + ตั้งสิทธิ์รายพื้นที่ด้านขวา
     ตั้งสิทธิ์ด้านขวาเขียนลง LAU.dirty แบบเดียวกับตารางสิทธิ์ แล้วบันทึกด้วย __laSaveMatrix (ไม่ได้เพิ่มทางบันทึกใหม่) */
  function lauEditN(u,D){ D=D||{perms:u.perms,edit:u.edit}; if(u.role==='admin') return LA_AREAS.length;
    return LA_AREAS.filter(function(a){ return lauLvl(u.role,D.perms,D.edit,a.k)==='edit'; }).length; }
  function lauWide(u){ return u.role!=='admin' && u.perms.length>=LA_NAV.length*0.6; }
  function lauStIs(u,st){
    if(!st) return true;
    if(st==='admin') return u.role==='admin';
    if(st==='edit') return u.role!=='admin' && lauEditN(u)>0;
    if(st==='ro') return u.role!=='admin' && !lauEditN(u);
    if(st==='sales') return !!u.salesId;
    if(st==='check') return lauWide(u);
    return true;
  }
  var LAU_STG=[['','ผู้ใช้ทั้งหมด'],['admin','ผู้ดูแลระบบ','แก้ได้ทุกอย่าง'],['edit','แก้ไขได้','อย่างน้อย 1 พื้นที่'],
    ['ro','ดูอย่างเดียว','ไม่มีพื้นที่แก้ไข'],['sales','ผูกกับเซลล์','เห็นเฉพาะเอเยนต์ตัวเอง'],['check','ต้องเช็ก','ถือเกิน 60% ของเมนูทั้งหมด']];
  function lauStages(US){
    return LAU_STG.map(function(s,i){
      var n=US.filter(function(u){ return lauStIs(u,s[0]); }).length, on=(LAU.st||'')===s[0];
      var sub=i===0?(lauDepts().filter(function(d){ return US.some(function(u){ return u.dept===d.k; }); }).length+' แผนก'):s[2];
      return '<button type="button" class="stg'+(on?' on':'')+(s[0]==='check'&&n?' red':'')+'" onclick="__laSt(\''+s[0]+'\')">'
        +'<u>0'+(i+1)+'</u><span>'+esc(s[1])+'<i>'+esc(sub)+'</i></span><b>'+n+'</b></button>'; }).join('');
  }
  window.__laExp=function(k){ LAU.exp=LAU.exp||{}; LAU.exp[k]=!LAU.exp[k]; __laRender(); };
  /* §laUsers3 · กดแล้วหน้าไม่เด้ง · เก็บตำแหน่งเลื่อนของทุกกล่องที่เลื่อนได้ก่อนวาดใหม่ แล้วคืนให้หลังวาด */
  function lauScrollKeep(){ var w=document.getElementById('la-uwin'); if(!w) return function(){};
    var sel=['.body','.pl4 .plb','#la-ppm .db','#la-dmm .dmls','#la-dmm .dmb2','.g3 > .c3:nth-child(1)','.g3 > .c3:nth-child(2)','.drw','.gmx .c3 > div[style*="overflow"]'], keep=sel.map(function(q){ var e=w.querySelector(q); return e?[e.scrollTop,e.scrollLeft]:null; });
    return function(){ sel.forEach(function(q,i){ var e=w.querySelector(q); if(e&&keep[i]){ e.scrollTop=keep[i][0]; e.scrollLeft=keep[i][1]; } }); }; }
  window.__laSt=function(k){ LAU.st=(LAU.st===k||!k)?'':k; __laRender(); };
  window.__laPick=function(id){ LAU.sel=id; __laRender(); };
  window.__laQ=function(v){ LAU.q=v; __laRender(); };
  window.__laSetLvl=function(id,k,lvl){
    var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u||lauEff(u).role==='admin') return;   /* §uaFlow · the role being edited, not only the stored one */
    var D=LAU.dirty[id]||{perms:u.perms.slice(),edit:u.edit.slice()};
    var L=lauLvl('staff',D.perms,D.edit,k), M=lauMenus(k).map(function(m){return m.v;});
    if(lvl==='no'){ D.perms=D.perms.filter(function(v){ return M.indexOf(v)<0; }); D.edit=D.edit.filter(function(x){return x!==k;}); }
    else { if(L==='no') D.perms=D.perms.concat(M);
      if(lvl==='edit'){ if(D.edit.indexOf(k)<0) D.edit=D.edit.concat([k]); }
      else D.edit=D.edit.filter(function(x){return x!==k;}); }
    LAU.dirty[id]=D; lauCleanDirty(u); __laRender();
  };
  function lauStrip(u,D){
    return LA_AREAS.map(function(a){
      var C=lauAC(a.k), L=u.role==='admin'?'edit':lauLvl(u.role,D.perms,D.edit,a.k), g=u.role==='admin'?lauMenus(a.k).length:lauGot(D.perms,a.k), n=lauMenus(a.k).length||1;
      if(L==='no') return '<i class="sb" title="'+esc(lauAT(a.k))+' · ไม่มีสิทธิ์"></i>';
      var p=Math.round(g/n*100), f=L==='edit'?C:(C+'55');
      return '<i class="sb" title="'+esc(lauAT(a.k)+' · '+g+'/'+n+' เมนู · '+(L==='edit'?'แก้ไขได้':'ดูอย่างเดียว'))+'" style="background:linear-gradient(90deg,'+f+' '+p+'%,#EEF0F3 '+p+'%);box-shadow:inset 0 0 0 1px '+C+'"></i>'; }).join('');
  }
  function lauAvTxt(u){ return esc(String(u.name||u.username).trim().slice(0,2).toUpperCase()); }
  function lauList2(F){
    var US=LAU.rows||[];
    if(!F.some(function(u){ return u.id===LAU.sel; })) LAU.sel=F.length?F[0].id:null;
    var by={}; F.forEach(function(u){ (by[u.dept]=by[u.dept]||[]).push(u); });
    var ab='<span class="abh">'+LA_AREAS.map(function(a){ return '<i style="color:'+lauAC(a.k)+'">'+esc(lauAT(a.k)).replace('ปฏิบัติการ','ปฏิบัติ').replace('เรือ/ช่าง','เรือ')+'</i>'; }).join('')+'</span>';
    var mid='<div class="c3"><div class="mh"><b>'+esc(LAU.dept?lauDeptT(LAU.dept):'ทุกแผนก')+'</b><span>'+F.length+' คน</span>'
      +'<button class="lnk" onclick="__laSetTab(\'add\')">+ เพิ่มผู้ใช้</button></div>'
      +'<div class="ur hd3"><span>ผู้ใช้</span><span>'+ab+'</span><span style="text-align:right">เมนู</span></div>'
      +(F.length?lauDepts().filter(function(d){ return by[d.k]; }).map(function(d){
          return (LAU.dept?'':('<div class="dg">'+esc(d.t)+'<em>'+by[d.k].length+'</em></div>'))
            +by[d.k].map(function(u){ var D=lauDraftOf(u), en=lauEditN(u,D), me=lauIsMe(u), dirty=!!LAU.dirty[u.id];
              return '<div class="ur'+(u.id===LAU.sel?' on':'')+'" onclick="__laPick('+u.id+')"><div class="who3"><span class="av3" style="background:'+lauAvC(u)+'">'+lauAvTxt(u)+'</span>'
                +'<div style="min-width:0"><div class="u3"><b>'+esc(u.username)+'</b> <span>'+esc(u.name||'')+'</span>'
                  +(u.role==='admin'?'<em class="tg adm">ADMIN</em>':'')+(me?'<em class="tg me">คุณ</em>':'')+(u.salesId?('<em class="tg sl">'+esc(lauSalesName(u.salesId))+'</em>'):'')+(dirty?'<em class="tg dt">ยังไม่บันทึก</em>':'')+'</div>'
                  +'<div class="m3">'+(u.role==='admin'?'admin · แก้ได้ทุกอย่าง':(en?('แก้ได้ '+en+' พื้นที่'):'ดูอย่างเดียว'))+'</div></div></div>'
                +'<div class="strip">'+lauStrip(u,D)+'</div><b class="mn3">'+(u.role==='admin'?LA_NAV.length:D.perms.length)+'</b></div>'; }).join(''); }).join('')
        :'<div style="padding:40px;text-align:center;color:#8A8F9C">ไม่พบผู้ใช้ที่ตรงเงื่อนไข</div>')+'</div>';
    var u=US.filter(function(x){ return x.id===LAU.sel; })[0];
    return '<div class="g3">'+mid+(u?lauDetail(u):'<div class="c3" style="padding:40px;text-align:center;color:#8A8F9C">เลือกผู้ใช้</div>')+'</div>';
  }
  /* §uaFlow (2026-12-13) · owner: "ปรับดีไซน์การใช้งานใหม่" · one person = one page.
     Left = people (search, department), right = everything about the picked person in 3 steps, edited in place:
     1 account (role, department, sales, pier) · 2 pages by area · 3 approvals and special rights. Nothing here saves on click:
     every change goes into LAU.dirty and leaves through the one save bar (__laSaveMatrix), as the matrix always did.
     The old "สิทธิ์พิเศษ" dialog (__laEditPerms) is no longer on a button here; the add-user form still uses its pickers. */
  function lauFind(id){ return (LAU.rows||[]).filter(function(x){ return String(x.id)===String(id); })[0]; }
  function lauEff(u){ var D=LAU.dirty[u.id]||{};
    return {role:D.role||u.role, dept:(D.dept!==undefined?D.dept:u.dept), salesId:(D.salesId!==undefined?D.salesId:(u.salesId||'')),
            acts:D.acts||u.acts||[], perms:D.perms||u.perms, edit:D.edit||u.edit}; }
  /* an old act-approve means all four approval rights (§apprSplit): open it up before one of them is switched */
  function lauActsOpen(A){ A=A.slice(); var i=A.indexOf('act-approve'); if(i<0) return A; A.splice(i,1);
    LA_ACTS.forEach(function(a){ if(a.v.indexOf('act-approve-')===0 && A.indexOf(a.v)<0) A.push(a.v); }); return A; }
  window.__laSetF=function(id,k,v){ var u=lauFind(id); if(!u) return;
    if(k==='role' && lauIsMe(u) && v!=='admin'){ lauToast('ถอดสิทธิ์ admin ของตัวเองไม่ได้',1); return; }
    var D=lauDraftW(u);
    if(k==='pier'){ var A=(D.acts||u.acts||[]).filter(function(x){ return x.indexOf('lim-pier-')!==0; }); if(v) A.push('lim-pier-'+v); D.acts=A; }
    else D[k]=v;
    lauCleanDirty(u); __laRender(); };
  window.__laAct=function(id,v){ var u=lauFind(id); if(!u) return; var D=lauDraftW(u), A=lauActsOpen(D.acts||u.acts||[]), i=A.indexOf(v);
    if(i>=0) A.splice(i,1); else A.push(v); D.acts=A; lauCleanDirty(u); __laRender(); };
  window.__laCopyFrom=function(id,src){ var u=lauFind(id), s=lauFind(src); if(!u||!s) return; var D=lauDraftW(u), E=lauEff(s);
    D.perms=E.perms.slice(); D.edit=E.edit.slice(); D.acts=E.acts.slice(); lauCleanDirty(u); __laRender();
    lauToast('คัดลอกสิทธิ์จาก '+s.username+' แล้ว · ยังไม่ได้บันทึก'); };
  window.__laPre=function(id,name){ var u=lauFind(id); if(!u||!name) return; var D=lauDraftW(u), P=lauPresetPerms(name);
    D.perms=P.perms.slice(); D.edit=P.edit.slice(); if(name==='NONE') D.acts=[]; lauCleanDirty(u); __laRender();
    lauToast('ใช้ชุดลัด '+(name==='ALL'?'ทุกพื้นที่':name==='NONE'?'ล้าง':name)+' · ยังไม่ได้บันทึก'); };
  /* §uaRowC (2026-12-13) · owner picked "C ป้ายชื่อ + อนุมัติ + ท่า" for the person row: the areas the person holds by name
     (solid = can edit, outline = view only) instead of 7 unlabelled bars, then how many approval rights and the pier they are tied to. */
  function lauChips(u,E,D){
    if(E.role==='admin') return '<div class="cp4"><span class="ch all">ทุกพื้นที่ · แก้ไขได้ทั้งหมด</span></div>';
    var A=E.acts||[], old=A.indexOf('act-approve')>=0;
    var nap=old?LA_ACTS.filter(function(a){ return a.v.indexOf('act-approve-')===0; }).length:A.filter(function(k){ return k.indexOf('act-approve-')===0; }).length;
    var pk=window.laPermPierOf(A);
    var h=LA_AREAS.map(function(a){ var L=lauLvl('staff',D.perms,D.edit,a.k); if(L==='no') return ''; var C=lauAC(a.k), g=lauGot(D.perms,a.k), n=lauMenus(a.k).length;
      return '<span class="ch" title="'+esc(lauAT(a.k)+' · '+g+'/'+n+' หน้า · '+(L==='edit'?'แก้ไขได้':'ดูอย่างเดียว'))+'" style="'+(L==='edit'?('background:'+C+';border-color:'+C+';color:#fff'):('border-color:'+C+';color:'+C))+'">'+esc(lauAT(a.k))+(L==='edit'?'':' · ดู')+'</span>'; }).join('');
    if(!h) h='<span class="ch none">ยังไม่มีสิทธิ์</span>';
    return '<div class="cp4">'+h+(nap?('<span class="bd ap">&#10003; อนุมัติ '+nap+'</span>'):'')+(pk?('<span class="bd pr">เฉพาะท่า'+esc(window.laPierName(pk))+'</span>'):'')
      +(E.salesId?('<span class="bd sl">เซลล์ '+esc(lauSalesName(E.salesId))+'</span>'):'')+'</div>';
  }
  /* §uaFold · owner: "เพิ่มปุ่มยุบให้หน่อย" · each department band in the people list folds; kept per browser; a search opens everything */
  var LAU_COL='la_ua_dept_fold';
  function lauCol(){ try{ var a=JSON.parse(localStorage.getItem(LAU_COL)||'[]'); return Array.isArray(a)?a:[]; }catch(_){ return []; } }
  function lauColSet(a){ try{ localStorage.setItem(LAU_COL,JSON.stringify(a)); }catch(_){} }
  window.__laCol=function(k){ var a=lauCol(), i=a.indexOf(k); if(i>=0) a.splice(i,1); else a.push(k); lauColSet(a); __laRender(); };
  window.__laColAll=function(on){ lauColSet(on?lauDepts().map(function(d){ return d.k; }):[]); __laRender(); };
  function lauList4(F){
    var US=LAU.rows||[];
    if(!F.some(function(u){ return u.id===LAU.sel; })) LAU.sel=F.length?F[0].id:null;
    var by={}; F.forEach(function(u){ (by[u.dept]=by[u.dept]||[]).push(u); });
    var dsave=LAU.dept; LAU.dept=''; var F0=lauFiltered(); LAU.dept=dsave;
    var colA=(LAU.q||LAU.dept)?[]:lauCol(), shown=lauDepts().filter(function(d){ return by[d.k]; }), nCol=shown.filter(function(d){ return colA.indexOf(d.k)>=0; }).length;
    var canFold=!(LAU.q||LAU.dept) && shown.length>1;
    var left='<div class="c3 pl4"><div class="plh"><div class="srch3"><i>&#128269;</i><input id="la-q" value="'+esc(LAU.q)+'" placeholder="ค้นหา username / ชื่อ…" oninput="__laQ(this.value)"></div>'
      +'<div class="plr"><select onchange="__laFld(\'dept\',this.value)"><option value="">ทุกแผนก · '+F0.length+'</option>'
        +lauDepts().map(function(d){ var n=F0.filter(function(u){ return u.dept===d.k; }).length; if(!n) return '';
          return '<option value="'+esc(d.k)+'"'+(LAU.dept===d.k?' selected':'')+'>'+esc(d.t)+' · '+n+'</option>'; }).join('')+'</select>'
        +'<button type="button" class="b sm dmb" title="เพิ่ม เปลี่ยนชื่อ รวม หรือลบแผนก" onclick="__laDm(1)">&#9881; จัดการแผนก</button></div></div>'
      +'<div class="plb">'+(F.length?lauDepts().filter(function(d){ return by[d.k]; }).map(function(d){
          var cl=colA.indexOf(d.k)>=0, hasSel=cl && by[d.k].some(function(u){ return u.id===LAU.sel; });
          return '<div class="dg'+(canFold?' fd':'')+(cl?' fo':'')+'"'+(canFold?(' role="button" tabindex="0" title="'+(cl?'ขยาย':'ยุบ')+'แผนกนี้" data-k="'+esc(d.k)+'" onclick="__laCol(this.getAttribute(\'data-k\'))" onkeydown="if(event.key===\'Enter\')__laCol(this.getAttribute(\'data-k\'))"'):'')+'>'
              +(canFold?'<u>'+(cl?'&#9656;':'&#9662;')+'</u>':'')+esc(d.t)+'<em>'+by[d.k].length+'</em>'+(hasSel?'<small>มีคนที่เลือกอยู่</small>':'')+'</div>'
            +(cl?'':by[d.k].map(function(u){ var D=lauDraftOf(u), E=lauEff(u), adm=E.role==='admin', me=lauIsMe(u), dirty=!!LAU.dirty[u.id];
              return '<div class="ur'+(u.id===LAU.sel?' on':'')+'" onclick="__laPick('+u.id+')"><div class="who3"><span class="av3" style="background:'+lauAvC(u)+'">'+lauAvTxt(u)+'</span>'
                +'<div style="min-width:0"><div class="u3"><b>'+esc(u.username)+'</b> <span>'+esc(u.name||'')+'</span>'
                  +(adm?'<em class="tg adm">ADMIN</em>':'')+(me?'<em class="tg me">คุณ</em>':'')+(dirty?'<em class="tg dt">ยังไม่บันทึก</em>':'')+'</div>'
                +lauChips(u,E,D)+'</div></div>'
                +'<b class="mn3">'+(adm?LA_NAV.length:D.perms.length)+'<small>เมนู</small></b></div>'; }).join('')); }).join('')
        :'<div style="padding:40px 16px;text-align:center;color:#8A8F9C">ไม่พบผู้ใช้ที่ตรงเงื่อนไข</div>')+'</div>'
      +'<div class="plf"><span>'+F.length+' คน</span>'+(canFold?('<button class="lnk fa" onclick="__laColAll('+(nCol<shown.length?1:0)+')">'+(nCol<shown.length?'&#9656; ยุบทุกแผนก':'&#9662; ขยายทุกแผนก')+'</button>'):'')
        +'<button class="lnk" onclick="__laSetTab(\'add\')">+ เพิ่มผู้ใช้</button></div></div>';
    var u=US.filter(function(x){ return x.id===LAU.sel; })[0];
    return '<div class="g3 g4">'+left+(u?lauDetail4(u):'<div class="c3" style="padding:40px;text-align:center;color:#8A8F9C">เลือกผู้ใช้ทางซ้าย</div>')+'</div>'+(LAU.dm?lauDeptMgr():'');
  }
  function lauDetail4(u){
    var E=lauEff(u), D={perms:E.perms,edit:E.edit}, adm=E.role==='admin', me=lauIsMe(u), en=adm?LA_AREAS.length:lauEditN({role:E.role},D);
    var mn=adm?LA_NAV.length:D.perms.length, A=E.acts, old=A.indexOf('act-approve')>=0;
    var has=function(k){ return adm || A.indexOf(k)>=0 || (old && k.indexOf('act-approve-')===0); };
    var acts=LA_ACTS.filter(function(a){ return !a.lim; }), lims=LA_ACTS.filter(function(a){ return a.lim && !a.pier; });
    var ap=acts.filter(function(a){ return a.v.indexOf('act-approve-')===0; }), ot=acts.filter(function(a){ return a.v.indexOf('act-approve-')!==0; });
    var nap=ap.filter(function(a){ return has(a.v); }).length, pk=adm?'':window.laPermPierOf(A);
    var opt=function(v,t,cur){ return '<option value="'+esc(v)+'"'+(String(cur)===String(v)?' selected':'')+'>'+esc(t)+'</option>'; };
    var h='<div class="c3 up4"><div class="dh3"><span class="av3 big" style="background:'+lauAvC(u)+'">'+lauAvTxt(u)+'</span>'
      +'<div style="flex:1;min-width:0"><div class="u3" style="font-size:19px"><b>'+esc(u.username)+'</b>'
        +'<em class="tg '+(adm?'adm':'st')+'">'+(adm?'ADMIN':'STAFF')+'</em>'+(me?'<em class="tg me">คุณ</em>':'')+'</div>'
      +'<div class="m3" style="font-size:12.5px">'+esc((u.name?u.name+' · ':'')+'แผนก '+lauDeptT(E.dept))+'</div></div>'
      +'<div class="hs4"><span><b style="color:#00A9CC">'+mn+'</b>เมนู<i>จาก '+LA_NAV.length+'</i></span><span><b style="color:#0C8A5B">'+en+'</b>พื้นที่แก้ไขได้<i>จาก '+LA_AREAS.length+'</i></span>'
        +'<span><b style="color:'+(nap?'#000F4C':'#A0A7B5')+'">'+nap+'</b>สิทธิ์อนุมัติ<i>จาก '+ap.length+'</i></span></div>'
      +'<button class="b sm" title="แก้ username (ชื่อที่ใช้ล็อกอิน) และชื่อที่แสดง" onclick="__laRename('+u.id+')">&#9998; แก้ชื่อ</button>'   /* §userRename */
      +'<button class="b sm" onclick="__laReset('+u.id+')">&#128273; รหัสผ่าน</button>'
      +'<button class="b sm dl"'+(me?' disabled title="ลบบัญชีตัวเองไม่ได้"':'')+' onclick="__laDelUser('+u.id+')">ลบ</button></div>';
    var al=[];
    if(!adm && mn>=LA_NAV.length*0.6) al.push(['red','<b>ถือสิทธิ์กว้าง</b> — เข้าได้ '+mn+' จาก '+LA_NAV.length+' เมนู ('+Math.round(mn/LA_NAV.length*100)+'%)']);
    if(!adm && !mn) al.push(['amb','ยังไม่มีสิทธิ์เข้าหน้าไหนเลย']);
    if(window.laOpsUserAlerts && !LAU.dirty[u.id]){ var _oa=window.laOpsUserAlerts(u.id,al); if(_oa) al=_oa; }   /* §opsUsers · the server's warnings describe what is saved, so only while nothing is being edited */
    h+=al.map(function(x){ return '<div class="al3 '+x[0]+'"><b>!</b><span>'+x[1]+'</span></div>'; }).join('');
    var step=function(n,t,s,x){ return '<div class="st4"><em>'+n+'</em><b>'+t+'</b><span>'+s+'</span>'+(x||'')+'</div>'; };
    /* 1 · account */
    h+=step(1,'บัญชี','บทบาท แผนก และขอบเขตข้อมูลที่เห็น');
    h+='<div class="fm4"><label>บทบาท<span class="seg3">'
        +'<button type="button" class="'+(adm?'':'on')+'" onclick="__laSetF('+u.id+',\'role\',\'staff\')">Staff</button>'
        +'<button type="button" class="'+(adm?'on':'')+'" onclick="__laSetF('+u.id+',\'role\',\'admin\')">Admin</button></span></label>'
      +'<label>แผนก<select onchange="__laSetF('+u.id+',\'dept\',this.value)">'+lauDepts().filter(function(x){ return x.k!=='admin' || E.dept==='admin'; }).map(function(x){ return opt(x.k,x.t,E.dept); }).join('')+'</select></label>'
      +'<label>เห็น Agent ของเซลล์<select'+(adm?' disabled':'')+' onchange="__laSetF('+u.id+',\'salesId\',this.value)">'+opt('','ทุกเอเยนต์',E.salesId)
        +lauSalesList().map(function(x){ return opt(x.id,x.name||x.code||x.id,E.salesId); }).join('')+'</select></label>'
      +'<label>เห็นข้อมูลท่า<select'+(adm?' disabled':'')+' onchange="__laSetF('+u.id+',\'pier\',this.value)">'+opt('','ทุกท่า',pk)
        +LA_PIERS.map(function(p){ return opt(p[0],p[1],pk); }).join('')+'</select></label></div>';
    if(adm){
      h+='<div class="ad4"><b>Admin เข้าได้ทุกหน้า แก้ได้ทุกอย่าง และอนุมัติได้ทุกเรื่อง</b>ไม่ต้องตั้งสิทธิ์รายหน้า · เปลี่ยนเป็น Staff ถ้าต้องการจำกัด</div>';
    } else {
      /* 2 · pages by area */
      var others=(LAU.rows||[]).filter(function(x){ return x.id!==u.id && x.role!=='admin'; });
      h+=step(2,'เข้าหน้าไหนได้','เลือกระดับของแต่ละพื้นที่ · กดจำนวนหน้าเพื่อเลือกทีละหน้า',
        '<span class="sx4"><select onchange="__laPre('+u.id+',this.value);this.value=\'\'"><option value="">ชุดลัด…</option>'
          +Object.keys(LA_PRESETS).map(function(n){ return opt(n,n,''); }).join('')+opt('ALL','ทุกพื้นที่','')+opt('NONE','ล้างทั้งหมด','')+'</select>'
        +'<select onchange="__laCopyFrom('+u.id+',this.value);this.value=\'\'"><option value="">คัดลอกสิทธิ์จาก…</option>'
          +lauDepts().map(function(d){ var g=others.filter(function(x){ return x.dept===d.k; }); if(!g.length) return '';
            return '<optgroup label="'+esc(d.t)+'">'+g.map(function(x){ return opt(x.id,x.username+(x.name?(' · '+x.name):''),''); }).join('')+'</optgroup>'; }).join('')+'</select></span>');
      h+='<div class="ag4">'+LA_AREAS.map(function(a){ var C=lauAC(a.k), M=lauMenus(a.k), n=M.length, L=lauLvl(E.role,D.perms,D.edit,a.k), g=lauGot(D.perms,a.k), p=Math.round(g/(n||1)*100);
        var seg=[['no','ไม่มี'],['view','ดู'],['edit','แก้ไข']].map(function(s){ var on=s[0]===L;
          return '<button type="button" class="'+(on?'on':'')+'" style="'+(on?(s[0]==='no'?'background:#E4E7EC;color:#3E4658':('background:'+C+';color:#fff')):'')+'" onclick="__laSetLvl('+u.id+',\''+a.k+'\',\''+s[0]+'\')">'+s[1]+'</button>'; }).join('');
        return '<div class="ak4'+(L==='no'?' off':'')+'" style="--c:'+C+'" title="'+esc(lauAS(a.k))+'"><b>'+esc(lauAT(a.k))+'</b>'
          +'<button type="button" class="pg4'+(g&&g<n?' pt':'')+'" title="เลือกทีละหน้า" onclick="__laPP(\''+a.k+'\')">'+g+'/'+n+' หน้า &#9656;</button>'
          +'<div class="seg3">'+seg+'</div></div>'; }).join('')+'</div>';
      /* 3 · approvals and special rights */
      var chip=function(a,cls){ var on=A.indexOf(a.v)>=0 || (old && a.v.indexOf('act-approve-')===0);
        return '<button type="button" class="ac'+(on?(' on'+(cls||'')):'')+'" title="'+esc(a.d||'')+'" onclick="__laAct('+u.id+',\''+a.v+'\')">'+(on?'&#10003; ':'')+esc(a.t.replace(/^อนุมัติ · /,'').replace(/ \((ฉุกเฉิน|Pier Check-in|Cancel trip)\)$/,''))+'</button>'; };
      h+=step(3,'อนุมัติและสิทธิ์พิเศษ','กดเพื่อเปิดหรือปิด · ไม่มากับชุดลัด ต้องให้ทีละคน');
      h+='<div class="acx"><div class="acr"><b>อนุมัติได้</b><div>'+ap.map(function(a){ return chip(a); }).join('')+'</div></div>'
        +'<div class="acr"><b>ทำได้เพิ่ม</b><div>'+ot.map(function(a){ return chip(a); }).join('')+'</div></div>'
        +'<div class="acr"><b>จำกัดการเห็น</b><div>'+lims.map(function(a){ return chip(a,' lim'); }).join('')+'</div></div></div>';
    }
    var nd=Object.keys(LAU.dirty).length, mine=!!LAU.dirty[u.id];
    h+='<div class="sv3 sv4'+(nd?' on':'')+'"><span>'+(nd?('&#9888; '+(mine?'แก้ไขคนนี้แล้ว':'มีการแก้ไข')+' · ยังไม่ได้บันทึก '+nd+' คน'):'ยังไม่มีการเปลี่ยนแปลง · แก้แล้วกดบันทึกที่นี่ที่เดียว')+'</span>'
      +'<button class="b sm"'+(nd?'':' disabled')+' onclick="__laDirtyDrop()">ทิ้งการแก้ไข</button>'
      +'<button class="b sm pri"'+(nd?'':' disabled')+' onclick="__laSaveMatrix()">บันทึกสิทธิ์</button></div>';
    return h+'</div>'+((!adm && LAU.pp)?lauPagePop(u,E,D):'');
  }
  function lauDetail(u){
    var D=lauDraftOf(u), adm=u.role==='admin', me=lauIsMe(u), en=lauEditN(u,D);
    var vw=adm?0:LA_AREAS.filter(function(a){ return lauLvl(u.role,D.perms,D.edit,a.k)==='view'; }).length;
    var mn=adm?LA_NAV.length:D.perms.length;
    var h='<div class="c3"><div class="dh3"><span class="av3 big" style="background:'+lauAvC(u)+'">'+lauAvTxt(u)+'</span>'
      +'<div style="flex:1;min-width:0"><div class="u3" style="font-size:19px"><b>'+esc(u.username)+'</b>'
        +'<em class="tg '+(adm?'adm':'st')+'">'+(adm?'ADMIN':'STAFF')+'</em>'+(me?'<em class="tg me">คุณ</em>':'')+'</div>'
      +'<div class="m3" style="font-size:12.5px">'+esc((u.name?u.name+' · ':'')+'แผนก '+lauDeptT(u.dept)+' · '+mn+' เมนู')+(u.salesId?(' · ผูกกับเซลล์ '+esc(lauSalesName(u.salesId))):'')+'</div></div>'
      +'<button class="b sm" title="แก้ username (ชื่อที่ใช้ล็อกอิน) และชื่อที่แสดง" onclick="__laRename('+u.id+')">&#9998; แก้ชื่อ</button>'   /* §userRename */
      +'<button class="b sm" title="หน้าต่างเดิม · สิทธิ์พิเศษ (การกระทำนอกจากการเข้าหน้า)" onclick="__laEditPerms('+u.id+')">สิทธิ์พิเศษ</button>'
      +'<button class="b sm" onclick="__laReset('+u.id+')">&#128273; รหัสผ่าน</button>'
      +'<button class="b sm dl"'+(me?' disabled title="ลบบัญชีตัวเองไม่ได้"':'')+' onclick="__laDelUser('+u.id+')">ลบ</button></div>';
    /* เตือน · ถือกว้าง · หรือถือพื้นที่ที่คนอื่นในแผนกส่วนใหญ่ไม่มี */
    var al=[];
    if(lauWide(u)) al.push(['red','<b>ถือสิทธิ์กว้าง</b> — เข้าได้ '+u.perms.length+' จาก '+LA_NAV.length+' เมนู ('+Math.round(u.perms.length/LA_NAV.length*100)+'%)'+(en?'':' แม้จะเป็นดูอย่างเดียว')]);
    if(!adm){ var peers=(LAU.rows||[]).filter(function(x){ return x.id!==u.id && x.dept===u.dept && x.role!=='admin'; });
      if(peers.length>=2){ var odd=LA_AREAS.filter(function(a){ if(lauLvl(u.role,D.perms,D.edit,a.k)==='no') return false;
          var c=peers.filter(function(p){ return lauLvl(p.role,p.perms,p.edit,a.k)!=='no'; }).length; return c*2<peers.length; });
        if(odd.length) al.push(['amb','<b>ถือสิทธิ์มากกว่าคนอื่นในแผนก</b> — '+odd.map(function(a){ var L=lauLvl(u.role,D.perms,D.edit,a.k);
          return esc(lauAT(a.k))+' ('+(L==='edit'?'แก้ไข':'ดู')+')'; }).join(' · ')+' ที่คนอื่นในแผนก '+esc(lauDeptT(u.dept))+' ส่วนใหญ่ไม่มี']); } }
    if(!adm && !mn) al.push(['amb','ยังไม่มีสิทธิ์เข้าหน้าไหนเลย']);
    if(window.laOpsUserAlerts){ var _oa=window.laOpsUserAlerts(u.id,al); if(_oa) al=_oa; }   /* §opsUsers · the server's warnings (ops/14-ops-users.js) */
    h+=al.map(function(x){ return '<div class="al3 '+x[0]+'"><b>!</b><span>'+x[1]+'</span></div>'; }).join('');
    var T=function(k,v,s,c){ return '<div><div class="kick">'+k+'</div><b style="color:'+(c||'#0F1B3D')+'">'+v+'</b><i>'+s+'</i></div>'; };
    h+='<div class="tl3">'+T('เมนูที่เข้าได้',mn,'จาก '+LA_NAV.length)+T('พื้นที่แก้ไขได้',en,'จาก '+LA_AREAS.length,'#0F6E56')+T('ดูอย่างเดียว',vw,'พื้นที่')
      +T('ผูกกับเซลล์',u.salesId?esc(lauSalesName(u.salesId)):'—',u.salesId?'เห็นเฉพาะเอเยนต์ตัวเอง':'ไม่ผูก',u.salesId?'#0F6E56':'#8A8F9C')
      +(function(){ var pk=(u.role==='admin')?'':window.laPermPierOf(u.acts||[]); return T('ผูกกับท่า',pk?esc(window.laPierName(pk)):'—',pk?'เห็นเฉพาะข้อมูลท่านี้ · ตั้งที่ "สิทธิ์พิเศษ"':'ทุกท่า',pk?'#6B289A':'#8A8F9C'); })()   /* §pierScope */
      +'</div>';
    h+='<div class="sh3"><span class="kick">สิทธิ์ตามพื้นที่</span><span style="margin-left:auto;font-size:11.5px;color:#8A8F9C">'+(adm?'admin ข้ามสิทธิ์รายพื้นที่':'คลิกชื่อพื้นที่เพื่อกางรายเมนู · ติ๊กได้ทีละหน้า')+'</span></div>';
    h+=LA_AREAS.map(function(a){ var C=lauAC(a.k), n=lauMenus(a.k).length, L=adm?'edit':lauLvl(u.role,D.perms,D.edit,a.k), g=adm?n:lauGot(D.perms,a.k), p=Math.round(g/(n||1)*100);
      var seg=[['no','ไม่มี'],['view','ดู'],['edit','แก้ไข']].map(function(s){ var on=s[0]===L;
        return '<button type="button"'+(adm?' disabled':'')+' class="'+(on?'on':'')+'" style="'+(on?(s[0]==='no'?'background:#E4E7EC;color:#3E4658':('background:'+C+';color:#fff')):'')+'" onclick="__laSetLvl('+u.id+',\''+a.k+'\',\''+s[0]+'\')">'+s[1]+'</button>'; }).join('');
      var ex=!adm && LAU.exp && LAU.exp[a.k];
      return '<div class="ar3'+(ex?' ex':'')+'"><div class="an"'+(adm?'':' onclick="__laExp(\''+a.k+'\')" title="กาง / พับรายเมนู" style="cursor:pointer"')+'>'+(adm?'':'<em class="cv">'+(ex?'▾':'▸')+'</em>')+'<i style="background:'+C+'"></i><b>'+esc(lauAT(a.k))+'</b><span>'+esc(lauAS(a.k))+'</span></div>'
        +'<div'+(adm?'':' onclick="__laExp(\''+a.k+'\')" style="cursor:pointer"')+'><div class="bar3"><div style="width:'+p+'%;background:'+(L==='edit'?C:(C+'66'))+'"></div></div><div class="cap3">'+g+'/'+n+' เมนู'+(g===n&&g?' · ครบทุกหน้า':(g?' · บางหน้า':''))+'</div></div>'
        +'<div class="seg3">'+seg+'</div></div>'
        +(ex?('<div class="mg mg3"><div class="mga"><button class="lnk" onclick="__laMenuAll('+u.id+',\''+a.k+'\','+(g===n?0:1)+')">'+(g===n?'เอาออกทั้งหมด':'เลือกทั้งหมด')+'</button></div>'
          +lauMenus(a.k).map(function(m){ var ck=D.perms.indexOf(m.v)>=0;
            return '<label class="mi'+(ck?' ck':'')+'"><input type="checkbox"'+(ck?' checked':'')+' onchange="__laMenu('+u.id+',\''+m.v+'\')" style="accent-color:'+C+'">'+esc(m.t)+'</label>'; }).join('')+'</div>'):''); }).join('');
    var nd=Object.keys(LAU.dirty).length;
    h+='<div class="sv3'+(nd?' on':'')+'"><span>'+(nd?('&#9888; แก้สิทธิ์ไว้ '+nd+' คน ยังไม่ได้บันทึก'):'ยังไม่มีการเปลี่ยนแปลง')+'</span>'
      +'<button class="b sm"'+(nd?'':' disabled')+' onclick="__laDirtyDrop()">ทิ้งการแก้ไข</button>'
      +'<button class="b sm pri"'+(nd?'':' disabled')+' onclick="__laSaveMatrix()">บันทึกสิทธิ์</button></div>';
    return h+'</div>';
  }
  /* §uaFit · the pages of one area in a popup (was an inline panel that pushed the rest of the page down: owner "เลื่อนต่อๆกัน งง").
     It writes the same draft; "เสร็จ" only closes it, saving is still the one save bar. */
  window.__laPP=function(k){ LAU.pp=k||''; __laRender(); };
  /* §uaPageSync (2026-12-18) · owner: "บางแท็บที่มีในระบบ ไม่มีในนี้" · the page popup listed LA_NAV with its own old names and order,
     so Fleet tabs (Job Assignment, Stock, Analytics…) read differently from the menu, Transfer & City Tour was not there at all (it is the
     Booking view, held back by lim-bkct) and the merged ใบอนุญาต pages looked like menus of their own. The list now follows the left menu:
     same order, same names, the menu's own groups as headings (piers, Sales sub-groups, the Fleet tab groups), Transfer & City Tour as a
     tick bound to lim-bkct (ticked = sees it), pages that live inside another page say where. The rights saved are the same keys as before. */
  function lauNavTxt(el){ if(!el) return ''; var c=el.cloneNode(true);
    Array.prototype.forEach.call(c.querySelectorAll('svg,.po-gch,.acc-ch,[class*="badge"],[class*="cnt"],[class*="count"]'),function(x){ x.remove(); });
    return String(c.textContent||'').replace(/[\u2304\u2228\u02C5\u25BE\u25B8\u203A\u276F]/g,'').replace(/\s+/g,' ').trim(); }
  function lauPageRows(k){
    var M=lauMenus(k), inA={}, done={}, out=[], hd=null, lastH=null, sec='';
    M.forEach(function(m){ inA[m.v]=m; });
    var G={}; try{ (typeof FL_NAV_GROUPS!=='undefined'?FL_NAV_GROUPS:[]).forEach(function(g){ g.views.forEach(function(v,i){ G[v]={g:g,t:g.tabs[i]}; }); }); }catch(_){}
    var head=function(t){ if(t && t!==lastH){ out.push({h:t}); lastH=t; } };
    var row=function(v,t,note){ if(done[v]||!inA[v]) return; done[v]=1; out.push({v:v,t:t||inA[v].t,n:note||''}); };
    var sb=document.querySelector('.sidebar')||document;
    Array.prototype.forEach.call(sb.querySelectorAll('.nav-section,.nav-sub-hd,.nav-item'),function(el){
      var cl=el.classList;
      if(cl.contains('nav-section')){ hd=null; lastH=null; sec=lauNavTxt(el); return; }
      if(cl.contains('nav-sub-hd')){ hd=lauNavTxt(el)||null; return; }
      if(cl.contains('po-grp')){ hd=lauNavTxt(el)||null; return; }
      var v=el.dataset&&el.dataset.view; if(!v || el.hasAttribute('data-adminonly')) return;
      if(el.dataset.citytour){ if(k==='operations' && inA.booking && !done.ct){ done.ct=1; out.push({ct:1,t:lauNavTxt(el)||'Transfer & City Tour'}); } return; }
      if(!inA[v] || done[v]) return;
      var g=G[v];
      if(g){ head(g.g.label); g.g.views.forEach(function(x,i){ row(x,g.g.tabs[i]); }); lastH=null; return; }
      /* after a heading, a page with no sub-group of its own takes its menu section's name, so it does not read as part of the group above */
      head(hd || (out.some(function(x){ return x.h; }) ? sec : null)); row(v,lauNavTxt(el));
      /* §plMerge · ใบอนุญาต lives inside ตารางการทำงาน of the same pier */
      var pm=/^poa-(.+)$/.exec(v); if(pm) row('pol-'+pm[1],'ใบอนุญาต','อยู่ในตารางการทำงาน');
    });
    var left=M.filter(function(m){ return !done[m.v]; });
    if(left.length){ out.push({h:'ไม่มีในเมนูซ้าย'}); left.forEach(function(m){ row(m.v,m.t); }); }
    return out; }
  window.__laCtTog=function(id){ var u=lauFind(id); if(!u||lauEff(u).role==='admin') return; var D=lauDraftW(u), A=lauActsOpen(D.acts||u.acts||[]), i=A.indexOf('lim-bkct');
    /* §uaCtFix · the tick reads "has Booking and no lim-bkct"; decide from that, not from lim-bkct alone,
       or a box unticked only because Booking was off would add the restriction and stay unticked */
    var on=D.perms.indexOf('booking')>=0 && i<0;
    if(!on){ if(i>=0) A.splice(i,1); if(D.perms.indexOf('booking')<0) D.perms.push('booking'); } else A.push('lim-bkct');
    D.acts=A; lauCleanDirty(u); __laRender(); };
  function lauPagePop(u,E,D){
    var a=LA_AREAS.filter(function(x){ return x.k===LAU.pp; })[0]; if(!a) return '';
    var C=lauAC(a.k), M=lauMenus(a.k), n=M.length, g=lauGot(D.perms,a.k), L=lauLvl('staff',D.perms,D.edit,a.k);
    var seg=[['no','ไม่มี'],['view','ดูอย่างเดียว'],['edit','แก้ไขได้']].map(function(s){ var on=s[0]===L;
      return '<button type="button" class="'+(on?'on':'')+'" style="'+(on?(s[0]==='no'?'background:#E4E7EC;color:#3E4658':('background:'+C+';color:#fff')):'')+'" onclick="__laSetLvl('+u.id+',\''+a.k+'\',\''+s[0]+'\')">'+s[1]+'</button>'; }).join('');
    return '<div class="mask" id="la-ppm" onclick="if(event.target===this)__laPP(\'\')"><div class="dlg pp4" style="--c:'+C+'"><div class="dh"><div><h3>'+esc(lauAT(a.k))+' <span>'+esc(lauAS(a.k))+'</span></h3>'
        +'<p>'+esc(u.username)+' · เลือกหน้าที่เข้าได้ '+g+' จาก '+n+' หน้า</p></div><button class="ic" onclick="__laPP(\'\')">&#10005;</button></div>'
      +'<div class="ppt"><span class="seg3">'+seg+'</span>'
        +'<button class="lnk" onclick="__laMenuAll('+u.id+',\''+a.k+'\',1)">เลือกทั้งหมด</button><button class="lnk" style="margin-left:12px" onclick="__laMenuAll('+u.id+',\''+a.k+'\',0)">เอาออกทั้งหมด</button></div>'
      +'<div class="db"><div class="mg mg4">'+lauPageRows(a.k).map(function(m){
          if(m.h) return '<div class="mh">'+esc(m.h)+'</div>';
          if(m.ct){ var A=E.acts||[], on=D.perms.indexOf('booking')>=0 && A.indexOf('lim-bkct')<0;
            return '<label class="mi sub'+(on?' ck':'')+'"><input type="checkbox"'+(on?' checked':'')+' onchange="__laCtTog('+u.id+')" style="accent-color:'+C+'">'+esc(m.t)+'<small>อยู่ใต้ Booking</small></label>'; }
          var ck=D.perms.indexOf(m.v)>=0;
          return '<label class="mi'+(ck?' ck':'')+'"><input type="checkbox"'+(ck?' checked':'')+' onchange="__laMenu('+u.id+',\''+m.v+'\')" style="accent-color:'+C+'">'+esc(m.t)+(m.n?'<small>'+esc(m.n)+'</small>':'')+'</label>'; }).join('')+'</div></div>'
      +'<div class="df"><span style="font-size:11.5px;color:#8A91A3">ยังไม่บันทึกจนกว่าจะกด "บันทึกสิทธิ์" ที่แถบล่าง</span><button class="b pri" onclick="__laPP(\'\')">เสร็จ</button></div></div></div>';
  }
  /* §uaDept · department manager. A department is the text on its people, so: rename / merge = write the new text to everyone in it
     (PATCH {dept} each, at once, after a confirm); add = a name kept on this browser until the first person is moved in; remove = only an empty one.
     Rows are addressed by their index in lauDepts() so a name never has to sit inside an onclick string. */
  window.__laDm=function(on){ LAU.dm=on?1:0; LAU.dmE=null; LAU.dmS=null; __laRender(); };
  window.__laDmEdit=function(i){ LAU.dmE=(LAU.dmE===i)?null:i; __laRender(); var e=document.getElementById('la-dmn'); if(e){ e.focus(); try{ e.select(); }catch(_){} } };
  function lauDeptName(v){ v=String(v||'').replace(/\s+/g,' ').trim(); if(!v) return [null,'ต้องมีชื่อแผนก']; if(v.length>40) return [null,'ชื่อยาวเกิน 40 ตัวอักษร'];
    if(/[<>"'`\\]/.test(v)) return [null,'ชื่อแผนกห้ามมีเครื่องหมาย < > " \' ` \\']; return [v,'']; }
  function lauDeptFind(v){ var L=lauDepts(), lc=v.toLowerCase(); for(var i=0;i<L.length;i++) if(L[i].k.toLowerCase()===lc || L[i].t.toLowerCase()===lc) return L[i]; return null; }
  function lauDeptWrite(us,to){
    if(!(window.laOps && window.laOps.enabled && window.laOps.enabled())){ lauToast('ย้ายแผนกทั้งกลุ่มใช้ได้เมื่อเชื่อมกับ operation-backend เท่านั้น',1); return false; }
    var ok=0,bad=[]; us.forEach(function(u){ var r=sx('POST','/api/users/perms',JSON.stringify({id:u.id,dept:to}),'application/json');
      if(r.status===200) ok++; else bad.push(u.username+' ('+((r.json&&r.json.error)||('HTTP '+r.status))+')'); });
    var keep=LAU.dirty, dm=LAU.dm; __laLoadUsers(); LAU.dirty=keep; LAU.dm=dm; __laRender();
    lauToast(bad.length?('ย้ายไม่สำเร็จ '+bad.length+' คน: '+bad.join(' · ')):('ย้ายแล้ว '+ok+' คน'),bad.length); return !bad.length; }
  window.__laDmAdd=function(){ var e=document.getElementById('la-dma'), r=lauDeptName(e&&e.value); if(!r[0]){ lauToast(r[1],1); return; }
    if(lauDeptFind(r[0])){ lauToast('มีแผนกชื่อนี้อยู่แล้ว',1); return; }
    lauDeptLocalSet(lauDeptLocal().concat([r[0]])); LAU.dmS=r[0]; __laRender(); lauToast('เพิ่มแผนก '+r[0]+' แล้ว · ย้ายคนเข้าได้เลย'); };
  window.__laDmRename=function(i){ var d=lauDepts()[i], e=document.getElementById('la-dmn'); if(!d||!e) return; var r=lauDeptName(e.value); if(!r[0]){ lauToast(r[1],1); return; }
    if(r[0]===d.t){ LAU.dmE=null; __laRender(); return; }
    var hit=lauDeptFind(r[0]), us=(LAU.rows||[]).filter(function(u){ return u.dept===d.k; }), to=hit?hit.k:r[0];
    if(hit && hit.k===d.k){ LAU.dmE=null; __laRender(); return; }
    if(!us.length){ lauDeptLocalSet(lauDeptLocal().filter(function(x){ return x!==d.k; }).concat(hit?[]:[r[0]])); LAU.dmE=null; LAU.dmS=to; __laRender(); return; }
    lauAsk({k:'จัดการแผนก',t:hit?'รวมแผนกเข้าด้วยกัน':'เปลี่ยนชื่อแผนก',h:lauAskMove(d.t,hit?hit.t:r[0],us.length),ok:hit?'รวมแผนก':'เปลี่ยนชื่อ'},function(){
      LAU.dmE=null; LAU.dmS=to; if(LAU.dept===d.k) LAU.dept=''; lauDeptWrite(us,to); }); };
  window.__laDmMove=function(i,sel){ var L=lauDepts(), d=L[i], t=L[parseInt(sel.value,10)]; sel.value=''; if(!d||!t||t.k===d.k) return;
    var us=(LAU.rows||[]).filter(function(u){ return u.dept===d.k; }); if(!us.length) return;
    lauAsk({k:'จัดการแผนก',t:'ย้ายทั้งแผนก',h:lauAskMove(d.t,t.t,us.length),ok:'ย้ายทั้งแผนก'},function(){
      if(LAU.dept===d.k) LAU.dept=''; LAU.dmS=t.k; lauDeptWrite(us,t.k); }); };
  window.__laDmDel=function(i){ var d=lauDepts()[i]; if(!d) return; lauDeptLocalSet(lauDeptLocal().filter(function(x){ return x!==d.k; })); __laRender(); };
  /* §uaDeptTabs · owner: "ทำเป็น Tab ซ้าย แล้วรายชื่อคนในแผนกอยู่ขวา" · departments as a left tab list, the picked department's people on the right (move one person or the whole department from there) */
  var LAU_DC=['#00A9CC','#0C8A5B','#5B4BC4','#C2660A','#B4436C','#185FA5','#0E6E7A','#7A3FA8','#8A5A00','#2E9E6B','#A8362B','#3B6D11'];
  function lauDeptC(k){ if(k==='other') return '#A0A7B5'; if(k==='admin') return '#000F4C'; var h=0; for(var i=0;i<k.length;i++) h=(h*31+k.charCodeAt(i))>>>0; return LAU_DC[h%LAU_DC.length]; }
  window.__laDmPick=function(i){ var d=lauDepts()[i]; if(!d) return; LAU.dmS=d.k; LAU.dmE=null; __laRender(); };
  window.__laDmOne=function(id,sel){ var L=lauDepts(), t=L[parseInt(sel.value,10)], u=lauFind(id); sel.value=''; if(!u||!t||t.k===u.dept) return; lauDeptWrite([u],t.k); };
  function lauDeptMgr(){
    var L=lauDepts(), US=LAU.rows||[], mem=function(k){ return US.filter(function(u){ return u.dept===k; }); };
    var vis=[]; L.forEach(function(d,i){ var n=mem(d.k).length; if(n || d.fresh) vis.push({d:d,i:i,n:n}); });
    var cur=null; vis.forEach(function(v){ if(v.d.k===LAU.dmS) cur=v; });
    if(!cur) vis.forEach(function(v){ if(!cur && LAU.dept && v.d.k===LAU.dept) cur=v; });
    if(!cur) cur=vis[0]||null; LAU.dmS=cur?cur.d.k:null;
    var nD=vis.filter(function(v){ return v.n>0; }).length, nExt=mem('ext').length, nOth=mem('other').length;
    var tabs=vis.map(function(v){ var d=v.d; return '<button type="button" class="dmi'+(cur&&cur.i===v.i?' on':'')+'" style="--c:'+lauDeptC(d.k)+'" onclick="__laDmPick('+v.i+')">'
      +'<i></i><b title="'+esc(d.t)+'">'+esc(d.t)+'</b>'+(d.fresh&&!v.n?'<em>ใหม่</em>':'')+'<span>'+v.n+'</span></button>'; }).join('');
    var right='<div class="dme">ยังไม่มีแผนก</div>';
    if(cur){ var d=cur.d, i=cur.i, ms=mem(d.k), n=ms.length, ed=LAU.dmE===i, fix=(d.k==='other'||d.k==='ext'||d.k==='admin');
      var opts=function(skipAdmin){ return L.map(function(x,j){ return (j===i||x.k==='admin')?'':('<option value="'+j+'">'+esc(x.t)+'</option>'); }).join(''); };
      var rows=ms.slice().sort(function(a,b){ return String(a.username).localeCompare(String(b.username)); }).map(function(u){ var adm=u.role==='admin';
        return '<div class="dmp"><span class="av3" style="background:'+lauAvC(u)+'">'+lauAvTxt(u)+'</span>'
          +'<div class="nm"><b>'+esc(u.username)+'</b>'+(u.name&&u.name!==u.username?('<span>'+esc(u.name)+'</span>'):'')+'</div>'
          +'<em class="'+(adm?'ad':'')+'">'+(adm?'Admin':'Staff')+'</em>'
          +(d.k==='admin'?'<span class="fx">ตามบทบาท Admin</span>':('<select title="ย้ายคนนี้ไปแผนกอื่น" onchange="__laDmOne(\''+esc(String(u.id))+'\',this)"><option value="">ย้ายไป…</option>'+opts()+'</select>'))
          +'</div>'; }).join('');
      right='<div class="dmhd" style="--c:'+lauDeptC(d.k)+'">'
          +'<div class="dmt">'+(ed?('<input id="la-dmn" value="'+esc(d.t)+'" maxlength="40" onkeydown="if(event.key===\'Enter\')__laDmRename('+i+');if(event.key===\'Escape\')__laDmEdit('+i+')">'
              +'<button class="b sm" onclick="__laDmEdit('+i+')">ยกเลิก</button><button class="b sm pri" onclick="__laDmRename('+i+')">ตกลง</button>')
            :('<b title="'+esc(d.t)+'">'+esc(d.t)+'</b>'+(fix?'<em>กลุ่มของระบบ</em>':(d.fresh&&!n?'<em class="nw">ใหม่</em>':''))
              +'<span class="dmc"><b>'+n+'</b>คน</span>'))+'</div>'
          +(ed?'<div class="hint">Enter = ตกลง · ถ้าชื่อซ้ำกับแผนกอื่น จะรวมเข้าแผนกนั้น</div>'
            :('<div class="dmx">'+(fix?'':'<button class="b sm" onclick="__laDmEdit('+i+')">&#9998; เปลี่ยนชื่อ</button>')
              +(n?('<select onchange="__laDmMove('+i+',this)"><option value="">ย้ายทั้งแผนกไป…</option>'+opts()+'</select>')
                :'<button class="b sm dl" onclick="__laDmDel('+i+')">ลบแผนก</button>')+'</div>'))
        +'</div>'
        +'<div class="dmb2">'+(n?('<div class="dmth"><span>บัญชีในแผนกนี้</span><span>ย้ายทีละคน</span></div>'+rows)
          :'<div class="dme">ยังไม่มีคนในแผนกนี้<br><span>เปิดแผนกอื่นแล้วเลือก "ย้ายไป…" ที่ชื่อคน หรือ "ย้ายทั้งแผนกไป…" เพื่อย้ายเข้ามา</span></div>')+'</div>'; }
    var N=function(v,t,c){ return '<span><b style="color:'+c+'">'+v+'</b>'+t+'</span>'; };
    return '<div class="mask" id="la-dmm" onclick="if(event.target===this)__laDm(0)"><div class="dlg dm4"><div class="dh"><div class="dmh"><i>USERS &amp; ACCESS</i><h3>จัดการแผนก</h3></div>'
        +'<div class="dms">'+N(nD,'แผนก','#00A9CC')+N(US.length,'บัญชี','#000F4C')+N(nExt,'ภายนอก','#5B4BC4')+N(nOth,'ยังไม่ระบุแผนก',nOth?'#C2660A':'#A0A7B5')+'</div>'
        +'<button class="ic" onclick="__laDm(0)">&#10005;</button></div>'
      +'<div class="db"><div class="dml"><div class="dmlh">แผนก <span>'+vis.length+'</span></div><div class="dmls">'+tabs+'</div>'
          +'<div class="dmadd"><input id="la-dma" maxlength="40" placeholder="+ ชื่อแผนกใหม่" onkeydown="if(event.key===\'Enter\')__laDmAdd()"><button class="b sm pri" onclick="__laDmAdd()">เพิ่ม</button></div></div>'
        +'<div class="dmr">'+right+'</div></div>'
      +'<div class="df"><span style="font-size:11.5px;color:#8A91A3;line-height:1.6">การเปลี่ยนชื่อและการย้ายในหน้านี้มีผลทันที</span><button class="b pri" onclick="__laDm(0)">เสร็จ</button></div></div></div>';
  }
  function lauCSS3(){ var W='#la-uwin'; return ''
   +W+'{font-family:"DM Sans","IBM Plex Sans Thai","Sarabun",sans-serif;color:#0F1B3D}'
   +W+' .shell{max-width:1480px;height:94vh;max-height:94vh;background:#EEF0F3;border-radius:18px}'
   +W+' .hd{background:transparent;border:0;padding:16px 20px 0;display:grid;grid-template-columns:1fr auto 1fr;gap:14px;align-items:center}'
   +W+' .hd .bg3{display:flex;align-items:center;gap:10px}'+W+' .hd .bg3 b{font-size:24px;font-weight:800;line-height:1}'
   +W+' .hd .bg3 span{font-size:13px;font-weight:700;line-height:1.15}'+W+' .hd .bg3 span i{display:block;font-style:normal;font-size:9.5px;font-weight:700;letter-spacing:.16em;color:#8A8F9C}'
   +W+' .hd .wm{text-align:center;line-height:1.25;font-size:16px;font-weight:800;letter-spacing:.3em;color:#16265C;padding-left:.3em;white-space:nowrap}'
   +W+' .hd .wm i{display:block;font-style:normal;font-size:9px;font-weight:700;letter-spacing:.34em;color:#8A8F9C}'
   +W+' .hd .rt{display:flex;justify-content:flex-end;align-items:center;gap:8px}'
   +W+' .tabs3{display:flex;gap:6px;padding:10px 20px 0}'
   +W+' .tabs3 button{height:32px;padding:0 14px;border-radius:16px;border:1px solid #DCDFE6;background:#fff;color:#3E4658;font-size:12.5px;font-weight:600;cursor:pointer}'
   +W+' .tabs3 button.on{background:#16265C;border-color:#16265C;color:#fff;font-weight:700}'
   +W+' .body{padding:10px 20px 14px;gap:10px}'
   +W+' .stats{grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}'
   +W+' .stg{height:54px;padding:0 14px;border-radius:12px;border:1px solid #DCDFE6;background:#fff;color:#0F1B3D;display:flex;align-items:center;gap:10px;text-align:left;cursor:pointer;min-width:0}'
   +W+' .stg.on{background:#16265C;border-color:#16265C;color:#fff}'+W+' .stg.red{border-color:#EFB2AA;color:#A32D2D}'
   +W+' .stg u{text-decoration:none;font-family:"DM Mono",monospace;font-size:11px;opacity:.7}'
   +W+' .stg span{flex:1;min-width:0;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +W+' .stg span i{display:block;font-style:normal;font-size:11px;font-weight:400;opacity:.75;overflow:hidden;text-overflow:ellipsis}'
   +W+' .stg b{font-family:"DM Mono",monospace;font-size:20px;font-weight:500}'
   +W+' .tool{border-radius:12px;box-shadow:none;border-color:#E3E6EC}'
   +W+' .ftr{background:transparent;border-top:1px solid #DCDFE6;color:#5B6170}'
   +W+' .kick{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#3E4658}'
   +W+' .g3{display:grid;grid-template-columns:230px minmax(0,1fr) minmax(0,1.1fr);gap:10px;align-items:start}'
   +W+' .c3{background:#fff;border-radius:12px;border:1px solid #E3E6EC;box-shadow:0 1px 2px rgba(15,23,42,.05),0 8px 24px rgba(15,23,42,.06);overflow:hidden;min-width:0}'
   +W+' .lh{padding:12px 14px 10px}'
   +W+' .srch3{position:relative;margin-top:8px}'+W+' .srch3 input{width:100%;height:32px;border:1px solid #DCDFE6;border-radius:9px;padding:0 10px 0 30px;font-size:12.5px;outline:none}'
   +W+' .srch3 input:focus{border-color:#16265C}'+W+' .srch3 i{position:absolute;left:10px;top:50%;transform:translateY(-50%);font-style:normal;color:#8A8F9C;font-size:12px}'
   +W+' .dp{display:flex;align-items:center;gap:10px;min-height:42px;padding:3px 14px;border-top:1px solid #ECEBE6;cursor:pointer;font-size:13px;font-weight:600}'
   +W+' .dp span{flex:1}'+W+' .dp b{font-family:"DM Mono",monospace;font-weight:500}'+W+' .dp:hover{background:#F7F7F5}'
   +W+' .dp.on{background:#E8F3FB;box-shadow:inset 3px 0 0 #1272B3}'
   +W+' .lg3{padding:12px 14px;border-top:1px solid #ECEBE6;font-size:12px}'+W+' .lg3 div{display:flex;align-items:center;gap:8px;padding:2px 0}'
   +W+' .lg3 div i{width:22px;height:8px;border-radius:3px}'+W+' .lg3 em{margin-left:auto;font-style:normal;color:#8A8F9C;font-family:"DM Mono",monospace}'
   +W+' .lg3 p{font-size:11px;color:#8A8F9C;margin:8px 0 0;line-height:1.5}'
   +W+' .mh{display:flex;align-items:baseline;gap:8px;padding:12px 16px}'+W+' .mh b{font-size:15px;font-weight:800}'+W+' .mh span{font-size:12px;color:#8A8F9C}'
   +W+' .lnk{margin-left:auto;border:0;background:none;color:#0F6CA6;font-size:12px;font-weight:700;cursor:pointer}'
   +W+' .ur{display:grid;grid-template-columns:minmax(0,1fr) 186px 40px;gap:10px;align-items:center;padding:7px 16px;border-bottom:1px solid #F0F0EC;cursor:pointer}'
   +W+' .ur:hover{background:#F7F7F5}'+W+' .ur.on{background:#E8F3FB;box-shadow:inset 3px 0 0 #1272B3}'
   +W+' .ur.hd3{cursor:default;background:#FAFAF8;border-top:1px solid #ECEBE6;font-size:10px;font-weight:700;letter-spacing:.04em;color:#5B6170;padding:6px 16px}'
   +W+' .dg{padding:6px 16px;background:#F4F5F8;border-bottom:1px solid #ECEBE6;font-size:11px;font-weight:700;letter-spacing:.06em;color:#3E4658}'+W+' .dg em{font-style:normal;color:#8A8F9C;margin-left:6px}'
   +W+' .who3{display:flex;align-items:center;gap:10px;min-width:0}'
   +W+' .av3{flex:none;width:32px;height:32px;border-radius:16px;color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center}'
   +W+' .av3.big{width:44px;height:44px;border-radius:22px;font-size:14px}'
   +W+' .u3{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}'+W+' .u3 b{font-family:"DM Mono",monospace;font-weight:600}'+W+' .u3 span{font-size:12px;color:#5B6170}'
   +W+' .u3 .tg{font-style:normal;font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:6px}'
   +W+' .tg.adm{background:#FDF1E4;color:#8A5A00}'+W+' .tg.me{background:#DDF1EA;color:#0B5A43}'+W+' .tg.sl{background:#E3EEF9;color:#185FA5}'+W+' .tg.st{background:#E8EEF8;color:#16265C}'+W+' .tg.dt{background:#FAEEDA;color:#854F0B}'
   +W+' .m3{font-size:10.5px;color:#8A8F9C;margin-top:1px}'
   +W+' .strip{display:flex;gap:3px}'+W+' .sb{flex:1;height:8px;border-radius:3px;background:#EEF0F3}'
   +W+' .mn3{text-align:right;font-family:"DM Mono",monospace;font-weight:500;font-size:13px}'
   +W+' .dh3{display:flex;align-items:center;gap:10px;padding:16px 18px;flex-wrap:wrap}'
   +W+' .b.dl{border-color:#E6C9C3;color:#A32D2D}'
   +W+' .al3{display:flex;align-items:center;gap:10px;padding:9px 18px;font-size:12.5px;border-top:1px solid}'
   +W+' .al3 > b{flex:none;width:20px;height:20px;border-radius:10px;color:#fff;display:flex;align-items:center;justify-content:center;font-size:12px}'
   +W+' .al3.red{background:#FBEDED;border-color:#F2C9C3;color:#8E2A20}'+W+' .al3.red > b{background:#A32D2D}'
   +W+' .al3.amb{background:#FBF3E4;border-color:#EBD3A6;color:#6E4108}'+W+' .al3.amb > b{background:#BA7517}'
   +W+' .tl3{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px solid #ECEBE6;border-bottom:1px solid #ECEBE6}'
   +W+' .tl3 > div{padding:11px 16px;border-right:1px solid #ECEBE6;min-width:0}'+W+' .tl3 > div:last-child{border-right:0}'
   +W+' .tl3 b{display:block;font-family:"DM Mono",monospace;font-size:21px;font-weight:500;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+W+' .tl3 i{font-style:normal;font-size:10.5px;color:#8A8F9C}'
   +W+' .sh3{display:flex;align-items:center;gap:8px;padding:10px 18px 8px;background:#FAFAF8;border-bottom:1px solid #ECEBE6}'
   +W+' .ar3{display:grid;grid-template-columns:150px minmax(0,1fr) 168px;gap:12px;align-items:center;padding:9px 18px;border-bottom:1px solid #F0F0EC}'
   +W+' .ar3 .an{display:flex;align-items:center;gap:8px;min-width:0}'+W+' .ar3 .an i{flex:none;width:10px;height:10px;border-radius:3px}'
   +W+' .ar3 .an b{font-size:13px;white-space:nowrap}'+W+' .ar3 .cv{font-style:normal;color:#8A8F9C;font-size:10px;width:10px}'+W+' .ar3.ex{background:#FAFBFC;border-bottom-color:#ECEBE6}'
   +W+' .mg3{background:#FAFBFC;border-bottom:1px solid #ECEBE6;padding:4px 18px 10px 40px !important}'+W+' .mga{grid-column:1 / -1;text-align:right}'
   +W+' .abh{display:flex;gap:3px}'+W+' .abh i{flex:1;font-style:normal;font-size:9px;text-align:center;white-space:nowrap;overflow:hidden;letter-spacing:0}'+W+' .ar3 .an span{font-size:10.5px;color:#8A8F9C;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +W+' .bar3{height:8px;border-radius:4px;background:#EEF0F3;overflow:hidden}'+W+' .bar3 div{height:100%}'
   +W+' .cap3{font-size:11px;color:#8A8F9C;margin-top:3px}'
   +W+' .seg3{display:inline-flex;border:1px solid #DCDFE6;border-radius:8px;overflow:hidden;justify-self:end}'
   +W+' .seg3 button{border:0;background:#fff;padding:5px 11px;font-size:11.5px;font-weight:700;color:#8A8F9C;cursor:pointer}'
   +W+' .seg3 button:disabled{cursor:default}'
   +W+' .sv3{display:flex;align-items:center;gap:8px;padding:12px 18px;background:#F7F8FA;font-size:12px;color:#5B6170}'+W+' .sv3 span{flex:1}'
   +W+' .sv3.on{background:#FFFBF0;color:#854F0B;font-weight:700}'
   +'@media (max-width:1250px){'+W+' .g3{grid-template-columns:200px minmax(0,1fr)}'+W+' .g3 > .c3:last-child{grid-column:1 / -1}}'
   +'@media (max-width:820px){'+W+' .g3{grid-template-columns:1fr}'+W+' .stats{grid-template-columns:repeat(3,1fr)}'+W+' .hd{grid-template-columns:1fr auto}'+W+' .hd .wm{display:none}}';
  }

  /* §laUsers3 · แบบ C · ตารางสิทธิ์ใหม่ + ลิ้นชักเลือกรายเมนู
     ช่องบอกระดับ + จำนวน (แก้ 10/16 · ดู ครบ) · คลิกช่อง = __laCycle เดิม · คลิกชื่อ = เปิดรายเมนูด้านขวา
     ทุกอย่างเขียนลง LAU.dirty แล้วบันทึกด้วย __laSaveMatrix เหมือนเดิม */
  window.__laMxOpen=function(id){ LAU.mx=(LAU.mx===id)?null:id; __laRender(); };
  function lauDraftW(u){ var D=LAU.dirty[u.id]; if(!D){ D={perms:u.perms.slice(),edit:u.edit.slice()}; LAU.dirty[u.id]=D; } return D; }
  function lauCleanDirty(u){ var D=LAU.dirty[u.id]; if(!D) return;
    var same=function(a,b){ a=a.slice().sort(); b=b.slice().sort(); return a.length===b.length && a.every(function(x,i){ return x===b[i]; }); };
    /* §uaFlow · a draft may also carry role / dept / salesId / acts (set in the user page); it is clean only when those match too */
    var xs=(D.acts===undefined||same(D.acts,u.acts||[])) && (D.role===undefined||D.role===u.role) && (D.dept===undefined||D.dept===u.dept) && (D.salesId===undefined||D.salesId===(u.salesId||''));
    if(xs && same(D.perms,u.perms) && same(D.edit.filter(function(k){ return lauGot(D.perms,k)>0; }),u.edit.filter(function(k){ return lauGot(u.perms,k)>0; }))) delete LAU.dirty[u.id]; }
  window.__laMenu=function(id,v){ var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u||lauEff(u).role==='admin') return;
    var D=lauDraftW(u), i=D.perms.indexOf(v); if(i>=0) D.perms.splice(i,1); else D.perms.push(v); lauCleanDirty(u); __laRender(); };
  window.__laMenuAll=function(id,k,on){ var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u||lauEff(u).role==='admin') return;
    var D=lauDraftW(u), M=lauMenus(k).map(function(m){ return m.v; });
    D.perms=D.perms.filter(function(v){ return M.indexOf(v)<0; }); if(on) D.perms=D.perms.concat(M);
    if(on && k==='operations'){ var A=lauActsOpen(D.acts||u.acts||[]), j=A.indexOf('lim-bkct'); if(j>=0){ A.splice(j,1); D.acts=A; } }   /* §uaPageSync · ทั้งหมด includes Transfer & City Tour */
    lauCleanDirty(u); __laRender(); };
  window.__laAreaEd=function(id,k,ed){ var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u||u.role==='admin') return;
    var D=lauDraftW(u); D.edit=D.edit.filter(function(x){ return x!==k; }); if(ed) D.edit.push(k); lauCleanDirty(u); __laRender(); };
  function lauCell2(u,D,a){
    var C=lauAC(a.k), n=lauMenus(a.k).length, adm=u.role==='admin';
    var L=adm?'edit':lauLvl(u.role,D.perms,D.edit,a.k), g=adm?n:lauGot(D.perms,a.k);
    if(L==='no') return '<button class="mc no"'+(adm?' disabled':' onclick="__laCycle('+u.id+',\''+a.k+'\')"')+' title="ไม่มีสิทธิ์ · คลิกเพื่อให้ดู">·</button>';
    var lab=(L==='edit'?'แก้':'ดู')+' '+(g===n?'ครบ':(g+'/'+n));
    return '<button class="mc" style="'+(L==='edit'?('background:'+C+';border-color:'+C+';color:#fff'):('background:#fff;border-color:'+C+';color:'+C))+'"'
      +(adm?' disabled':' onclick="__laCycle('+u.id+',\''+a.k+'\')"')+' title="'+esc(lauAT(a.k)+' · '+g+'/'+n+' เมนู · '+(L==='edit'?'แก้ไขได้':'ดูอย่างเดียว')+(adm?'':' · คลิกเพื่อวน'))+'">'+lab+'</button>';
  }
  function lauMatrix2(F){
    var nd=Object.keys(LAU.dirty).length;
    if(LAU.mx && !(LAU.rows||[]).some(function(x){ return x.id===LAU.mx; })) LAU.mx=null;
    var by={}; F.forEach(function(u){ (by[u.dept]=by[u.dept]||[]).push(u); });
    var th='<tr><th class="nm">ผู้ใช้</th>'+LA_AREAS.map(function(a){ return '<th style="color:'+lauAC(a.k)+'">'+esc(lauAT(a.k))+'<i>'+lauMenus(a.k).length+'</i></th>'; }).join('')+'<th class="r">เมนู</th></tr>';
    var body=lauDepts().filter(function(d){ return by[d.k]; }).map(function(d){
      return '<tr class="dg2"><td colspan="'+(LA_AREAS.length+2)+'">'+esc(d.t)+' <em>'+by[d.k].length+'</em></td></tr>'
        +by[d.k].map(function(u){ var D=lauDraftOf(u), on=LAU.mx===u.id, dirty=!!LAU.dirty[u.id];
          return '<tr class="'+(on?'on ':'')+(dirty?'dt':'')+'"><td class="nm" onclick="__laMxOpen('+u.id+')" title="คลิกเพื่อเลือกรายเมนู"><div class="who3"><span class="av3" style="width:26px;height:26px;font-size:10px;background:'+lauAvC(u)+'">'+lauAvTxt(u)+'</span>'
            +'<b>'+esc(u.username)+'</b><span class="nmn">'+esc(u.name||'')+'</span>'+(u.role==='admin'?'<em class="tg adm">ADMIN</em>':'')+(dirty?'<em class="tg dt">ยังไม่บันทึก</em>':'')+'</div></td>'
            +LA_AREAS.map(function(a){ return '<td>'+lauCell2(u,D,a)+'</td>'; }).join('')
            +'<td class="r">'+(u.role==='admin'?LA_NAV.length:D.perms.length)+'</td></tr>'; }).join(''); }).join('');
    var mx='<div class="c3"><div class="mh"><b>ตารางสิทธิ์</b><span>คลิกช่องเพื่อวน ไม่มี → ดู → แก้ไข · คลิกชื่อเพื่อเลือกรายเมนู</span></div>'
      +'<div style="overflow:auto"><table class="mx2"><thead>'+th+'</thead><tbody>'+(body||'<tr><td colspan="9" style="padding:30px;text-align:center;color:#8A8F9C">ไม่พบผู้ใช้</td></tr>')+'</tbody></table></div>'
      +(nd?('<div class="sv3 on"><span>&#9888; แก้สิทธิ์ไว้ '+nd+' คน ยังไม่ได้บันทึก</span><button class="b sm" onclick="__laDirtyDrop()">ทิ้งการแก้ไข</button><button class="b sm pri" onclick="__laSaveMatrix()">บันทึกทั้งหมด</button></div>'):'')+'</div>';
    var u=LAU.mx?(LAU.rows||[]).filter(function(x){ return x.id===LAU.mx; })[0]:null;
    return '<div class="gmx'+(u?' open':'')+'">'+mx+(u?lauDrawer(u):'')+'</div>';
  }
  function lauDrawer(u){
    var D=lauDraftOf(u), adm=u.role==='admin', mn=adm?LA_NAV.length:D.perms.length;
    var h='<div class="c3 drw"><div class="dh3"><span class="av3 big" style="width:38px;height:38px;background:'+lauAvC(u)+'">'+lauAvTxt(u)+'</span><div style="flex:1;min-width:0"><div class="u3" style="font-size:16px"><b>'+esc(u.username)+'</b>'+(adm?'<em class="tg adm">ADMIN</em>':'')+'</div>'
      +'<div class="m3" style="font-size:12px">เลือกรายเมนู · '+mn+' จาก '+LA_NAV.length+(u.name?(' · '+esc(u.name)):'')+'</div></div><button class="ic" onclick="__laMxOpen('+u.id+')">&#10005;</button></div>';
    if(adm) return h+'<div style="padding:18px;font-size:12.5px;color:#5B6170">admin เข้าได้ทุกเมนูและแก้ไขได้ทุกพื้นที่ · ไม่ต้องเลือกรายเมนู</div></div>';
    h+=LA_AREAS.map(function(a){ var C=lauAC(a.k), M=lauMenus(a.k), g=lauGot(D.perms,a.k), L=lauLvl(u.role,D.perms,D.edit,a.k), open=g>0;
      var seg='<span class="seg3"><button type="button" class="'+(L==='view'?'on':'')+'" style="'+(L==='view'?('background:'+C+';color:#fff'):'')+'"'+(g?'':' disabled')+' onclick="__laAreaEd('+u.id+',\''+a.k+'\',0)">ดู</button>'
        +'<button type="button" class="'+(L==='edit'?'on':'')+'" style="'+(L==='edit'?('background:'+C+';color:#fff'):'')+'"'+(g?'':' disabled')+' onclick="__laAreaEd('+u.id+',\''+a.k+'\',1)">แก้ไข</button></span>';
      return '<div class="ah"><i style="background:'+C+'"></i><b>'+esc(lauAT(a.k))+'</b><span class="mono3">'+g+'/'+M.length+'</span>'
        +'<button class="lnk" style="margin-left:auto;font-size:11px" onclick="__laMenuAll('+u.id+',\''+a.k+'\','+(g===M.length?0:1)+')">'+(g===M.length?'เอาออกทั้งหมด':'เลือกทั้งหมด')+'</button>'+seg+'</div>'
        +'<div class="mg">'+M.map(function(m){ var ck=D.perms.indexOf(m.v)>=0;
          return '<label class="mi'+(ck?' ck':'')+'"><input type="checkbox"'+(ck?' checked':'')+' onchange="__laMenu('+u.id+',\''+m.v+'\')" style="accent-color:'+C+'">'+esc(m.t)+'</label>'; }).join('')+'</div>'; }).join('');
    var nd=!!LAU.dirty[u.id];
    h+='<div class="sv3'+(nd?' on':'')+'"><span>'+(nd?'คนนี้มีการแก้ที่ยังไม่บันทึก':'ยังไม่มีการเปลี่ยนแปลง')+'</span><button class="b sm pri"'+(Object.keys(LAU.dirty).length?'':' disabled')+' onclick="__laSaveMatrix()">บันทึก</button></div>';
    return h+'</div>';
  }
  function lauCSS3m(){ var W='#la-uwin'; return ''
   +W+' .gmx{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;align-items:start}'+W+' .gmx.open{grid-template-columns:minmax(0,1fr) 420px}'
   +W+' .mx2{width:100%;border-collapse:collapse}'
   +W+' .mx2 th{padding:8px 4px;font-size:10.5px;font-weight:700;background:#FAFAF8;border-top:1px solid #ECEBE6;border-bottom:1px solid #ECEBE6;white-space:nowrap}'
   +W+' .mx2 th i{display:block;font-style:normal;font-weight:500;color:#8A8F9C}'
   +W+' .mx2 th.nm{text-align:left;padding-left:14px;color:#5B6170}'+W+' .mx2 .r{text-align:right;padding-right:14px;font-family:"DM Mono",monospace;font-size:12.5px}'
   +W+' .mx2 td{padding:3px 3px;border-bottom:1px solid #F0F0EC}'
   +W+' .mx2 td.nm{padding:5px 14px;cursor:pointer;min-width:200px}'+W+' .mx2 td.nm:hover{background:#F7F7F5}'
   +W+' .mx2 .nmn{font-size:11px;color:#8A8F9C}'+W+' .mx2 td.nm b{font-family:"DM Mono",monospace;font-size:12.5px}'
   +W+' .mx2 tr.on td{background:#E8F3FB}'+W+' .mx2 tr.on td.nm{box-shadow:inset 3px 0 0 #1272B3}'+W+' .mx2 tr.dt td{background:#FFFBF0}'
   +W+' .mx2 tr.dg2 td{padding:6px 14px;background:#F4F5F8;font-size:11px;font-weight:700;letter-spacing:.06em;color:#3E4658}'+W+' .mx2 tr.dg2 em{font-style:normal;color:#8A8F9C}'
   +W+' .mc{width:100%;min-width:62px;height:28px;border-radius:7px;border:1.5px solid;font-size:11px;font-weight:700;font-family:"DM Mono",monospace;cursor:pointer;white-space:nowrap}'
   +W+' .mc.no{background:#F4F5F8;border-color:#EEF0F3;color:#C5C8CF}'+W+' .mc:disabled{cursor:default}'
   +W+' .drw{position:sticky;top:0;max-height:calc(94vh - 230px);overflow:auto}'
   +W+' .ah{display:flex;align-items:center;gap:8px;padding:8px 16px;background:#FAFAF8;border-top:1px solid #ECEBE6;border-bottom:1px solid #ECEBE6}'
   +W+' .ah i{width:10px;height:10px;border-radius:3px}'+W+' .ah b{font-size:12.5px}'+W+' .mono3{font-family:"DM Mono",monospace;font-size:11.5px;color:#8A8F9C}'
   +W+' .ah .seg3 button{padding:3px 9px;font-size:10.5px}'+W+' .ah .seg3 button:disabled{opacity:.4}'
   +W+' .mg{display:grid;grid-template-columns:1fr 1fr;gap:1px 10px;padding:6px 16px 8px}'
   +W+' .mi{display:flex;align-items:center;gap:6px;font-size:11.5px;padding:3px 0;color:#8A8F9C;cursor:pointer}'+W+' .mi.ck{color:#0F1B3D}'
   +'@media (max-width:1250px){'+W+' .gmx.open{grid-template-columns:1fr}}';
  }

  /* §uaDeck (2026-12-13) · owner: "ปรับดีไซน์ อิงตามดีไซน์ Daily Report" · CSS only on top of §laUsers3 (last style wins).
     snow #F6F8FB, navy #000F4C, cyan #00BCDF, Inter; white surfaces with coloured figures, no heavy filled tiles. */
  function lauCSSdk(){ var W='#la-uwin', N='#000F4C', C='#00BCDF'; return ''
   +W+'{font-family:Inter,"IBM Plex Sans Thai","Noto Sans Thai",sans-serif;color:#1F2A44;padding:14px}'
   +W+' .shell.dk{max-width:1720px;height:calc(100vh - 28px);max-height:none;background:#F6F8FB;border-radius:16px;border:1px solid #E3E8EF}'
   +W+' .dk .hd{background:#fff;border-bottom:1px solid #E3E8EF;padding:12px 20px;grid-template-columns:1fr auto 1fr}'
   +W+' .dk .hd .bg3 b{font-size:30px;color:#00A9CC;font-weight:800;font-variant-numeric:tabular-nums}'
   +W+' .dk .hd .bg3 span{font-size:13px;color:'+N+';font-weight:800}'
   +W+' .dk .hd .bg3 span i{letter-spacing:.04em;font-size:10.5px;font-weight:600;color:#8A91A3}'
   +W+' .dk .hd .wm{font-size:17px;letter-spacing:.34em;color:'+N+';font-weight:800}'
   +W+' .dk .hd .wm i{color:'+C+';font-size:9.5px;letter-spacing:.42em;margin-bottom:2px}'
   +W+' .dk .b{border-radius:10px;border-color:#D9DFE8;color:'+N+';font-weight:700;background:#fff}'
   +W+' .dk .b:hover{border-color:'+N+'}'
   +W+' .dk .b.pri{background:'+N+';border-color:'+N+';color:#fff}'
   +W+' .dk .b.dl{border-color:#F0C9C2;color:#B23A2B}'
   +W+' .dk .ic{border-radius:10px;border-color:#D9DFE8;color:'+N+'}'
   +W+' .dkg{flex:1;min-height:0;display:flex;padding:14px 16px 0}'
   +W+' .dk .hd .vp{display:flex;gap:4px;margin-left:16px;padding-left:16px;border-left:1px solid #E3E8EF}'
   +W+' .dk .hd .vp button{height:32px;padding:0 13px;border-radius:9px;border:1px solid #D9DFE8;background:#fff;color:'+N+';font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}'
   +W+' .dk .hd .vp button.on{background:'+N+';border-color:'+N+';color:#fff}'
   /* right side */
   +W+' .dk .body{flex:1;min-width:0;padding:0 0 14px;gap:12px}'
   +W+' .dk .stats{display:flex;gap:0;background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -10px rgba(0,15,76,.2);overflow:hidden;flex:none}'
   +W+' .dk .stg{flex:1;height:auto;min-height:60px;border:0;border-right:1px solid #EEF1F6;border-radius:0;background:#fff;color:'+N+';padding:9px 16px;display:flex;flex-direction:row;align-items:center;justify-content:flex-start;gap:11px;position:relative}'
   +W+' .dk .stg:last-child{border-right:0}'
   +W+' .dk .stg:hover{background:#F8FAFD}'
   +W+' .dk .stg u{display:none}'
   +W+' .dk .stg b{order:-1;font-family:inherit;font-size:26px;font-weight:800;line-height:1.05;color:'+N+';font-variant-numeric:tabular-nums}'
   +W+' .dk .stg span{font-size:10px;font-weight:800;letter-spacing:.1em;color:'+N+';width:auto;flex:1}'
   +W+' .dk .stg span i{font-size:11px;letter-spacing:0;font-weight:500;color:#8A91A3;opacity:1}'
   +W+' .dk .stg:first-child b{color:#00A9CC;font-size:34px}'
   +W+' .dk .stg:nth-child(3) b{color:#0C8A5B}'
   +W+' .dk .stg.red b{color:#C7401F}'+W+' .dk .stg.red{color:'+N+';border-color:#EEF1F6}'
   +W+' .dk .stg.on{background:#F1FAFD}'
   +W+' .dk .stg.on::after{content:"";position:absolute;left:0;right:0;bottom:0;height:3px;background:'+C+'}'
   +W+' .dk .tool{border:1px solid #E3E8EF;border-radius:12px;padding:9px 12px;flex:none}'
   +W+' .dk .tool .tl{font-size:10px;font-weight:800;letter-spacing:.1em;color:#8A91A3;margin-right:2px}'
   +W+' .dk .tool select.pill,'+W+' .dk .tool .b{border-radius:9px;border-color:#D9DFE8;background:#fff;color:'+N+'}'
   +W+' .dk .c3,'+W+' .dk .card{border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -10px rgba(0,15,76,.2)}'
   +W+' .dk .g3{grid-template-columns:minmax(0,1fr) minmax(0,1.12fr);gap:14px}'
   /* §uaFlow · people left, one person's page right; each scrolls on its own, the save bar stays in view */
   +W+' .dk .g4{grid-template-columns:380px minmax(0,1fr);height:calc(100vh - 240px);min-height:420px;align-items:stretch}'
   +W+' .dk .g4 > .c3{display:flex;flex-direction:column;min-height:0;overflow:hidden}'
   +W+' .dk .up4{overflow-y:auto !important;display:block !important;position:relative}'
   +W+' .pl4 .plh{padding:10px;display:flex;flex-direction:column;gap:7px;border-bottom:2px solid '+N+';flex:none}'
   +W+' .pl4 .srch3{margin:0}'+W+' .pl4 .srch3 input,'+W+' .pl4 .plh select{width:100%;height:34px;border-radius:9px;border:1px solid #D9DFE8;background:#F6F8FB;font-size:12.5px;font-family:inherit;color:'+N+';outline:none}'
   +W+' .pl4 .plh select{padding:0 9px;font-weight:700}'+W+' .pl4 .srch3 input:focus{border-color:'+N+';background:#fff}'
   +W+' .pl4 .plb{flex:1;min-height:0;overflow-y:auto}'
   +W+' .pl4 .ur{grid-template-columns:minmax(0,1fr) 30px;padding:8px 12px}'
   +W+' .pl4 .dg{position:sticky;top:0;z-index:1}'
   +W+' .pl4 .cp4{display:flex;gap:4px;flex-wrap:wrap;margin-top:5px}'
   +W+' .pl4 .ch{font-size:10.5px;font-weight:700;border:1.5px solid;border-radius:6px;padding:1px 7px;background:#fff;white-space:nowrap;line-height:1.5}'
   +W+' .pl4 .ch.all{background:'+N+';border-color:'+N+';color:#fff}'+W+' .pl4 .ch.none{border-style:dashed;border-color:#D9DFE8;color:#A0A7B5}'
   +W+' .pl4 .bd{border:0;display:inline-block;font-size:10.5px;font-weight:800;border-radius:99px;padding:2px 8px;white-space:nowrap;line-height:1.5}'
   +W+' .pl4 .bd.ap{background:#EAF7F0;color:#0C6B47}'+W+' .pl4 .bd.pr{background:#FDF4E6;color:#9A5B00}'+W+' .pl4 .bd.sl{background:#E3EEF9;color:#185FA5}'
   +W+' .pl4 .mn3{line-height:1.1}'+W+' .pl4 .mn3 small{display:block;font-size:9.5px;font-weight:600;color:#8A91A3}'
   +W+' .pl4 .who3{align-items:flex-start}'
   +W+' .pl4 .plf{flex:none;display:flex;align-items:center;padding:9px 12px;border-top:1px solid #EEF1F6;font-size:12px;color:#8A91A3;font-weight:600}'
   +W+' .dk .sm4{display:flex;border-bottom:1px solid #EEF1F6}'
   +W+' .dk .sm4 > div{flex:1;display:flex;align-items:center;gap:10px;padding:12px 18px;border-right:1px solid #EEF1F6}'+W+' .dk .sm4 > div:last-child{border-right:0}'
   +W+' .dk .sm4 b{font-size:28px;font-weight:800;line-height:1;font-variant-numeric:tabular-nums}'
   +W+' .dk .sm4 span{font-size:12px;font-weight:700;color:'+N+';line-height:1.3}'+W+' .dk .sm4 i{display:block;font-style:normal;font-size:11px;font-weight:500;color:#8A91A3}'
   +W+' .dk .st4{display:flex;align-items:center;gap:10px;padding:16px 18px 8px;flex-wrap:wrap}'
   +W+' .dk .st4 em{flex:none;width:24px;height:24px;border-radius:12px;background:'+N+';color:#fff;font-style:normal;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center}'
   +W+' .dk .st4 b{font-size:15px;color:'+N+';font-weight:800}'+W+' .dk .st4 > span{font-size:12px;color:#8A91A3}'
   +W+' .dk .sx4{margin-left:auto;display:flex;gap:6px}'
   +W+' .dk .sx4 select,'+W+' .dk .fm4 select{height:34px;border-radius:9px;border:1px solid #D9DFE8;background:#fff;padding:0 9px;font-size:12.5px;font-weight:700;font-family:inherit;color:'+N+';outline:none;max-width:100%}'
   +W+' .dk .fm4 select:disabled{background:#F3F5F8;color:#A0A7B5}'
   +W+' .dk .fm4{display:grid;grid-template-columns:auto repeat(3,minmax(0,1fr));gap:12px;padding:2px 18px 6px 52px}'
   +W+' .dk .fm4 label{display:flex;flex-direction:column;gap:5px;font-size:10px;font-weight:800;letter-spacing:.08em;color:#6B7487;min-width:0}'
   +W+' .dk .fm4 .seg3{align-self:flex-start;justify-self:start}'+W+' .dk .fm4 .seg3 button{height:32px;padding:0 14px}'
   +W+' .dk .fm4 .seg3 button.on{background:'+N+';color:#fff}'
   +W+' .dk .ad4{margin:10px 18px 18px 52px;border:1px solid #E3E8EF;border-left:4px solid '+C+';border-radius:10px;padding:12px 14px;font-size:12.5px;color:#6B7487;line-height:1.7}'
   +W+' .dk .ad4 b{display:block;color:'+N+';font-size:13.5px}'
   +W+' .dk .ag4{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;padding:2px 18px 6px 52px;grid-auto-flow:dense}'
   +W+' .dk .ak4{border:1px solid #E3E8EF;border-left:4px solid var(--c);border-radius:10px;padding:9px 11px;min-width:0;background:#fff}'
   +W+' .dk .ak4.off{border-left-color:#D9DFE8}'+W+' .dk .ak4.off .akh b{color:#8A91A3}'
   +W+' .dk .ak4.ex{grid-column:1 / -1}'
   +W+' .dk .akh{display:flex;align-items:center;gap:8px;min-width:0}'+W+' .dk .akh b{font-size:13.5px;color:'+N+';white-space:nowrap}'
   +W+' .dk .akh > span{flex:1;min-width:0;font-size:11px;color:#8A91A3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +W+' .dk .akf{display:flex;align-items:center;gap:10px;margin-top:8px;font-size:11px;color:#8A91A3;font-weight:600}'+W+' .dk .akf .bar3{flex:1}'+W+' .dk .akf .lnk{margin:0;font-size:11.5px}'
   +W+' .dk .mg4{grid-template-columns:repeat(4,minmax(0,1fr));padding:8px 0 2px;margin-top:8px;border-top:1px dashed #E3E8EF}'
   +W+' .dk .up4 .acx{padding:0 18px 12px 52px}'
   +W+' .dk button.ac{cursor:pointer;font-family:inherit;color:#6B7487;padding:6px 12px;font-size:12px}'+W+' .dk button.ac:hover{border-color:'+N+';color:'+N+'}'
   +W+' .dk button.ac.on{color:#0C6B47}'+W+' .dk button.ac.on.lim{border-color:#F3D3A6;background:#FDF4E6;color:#9A5B00}'
   /* §uaFit · the person page ends in one screen: figures in the head line, areas one line each (3 across), ticks in a popup */
   +W+' .dk .up4 .dh3{padding:9px 18px}'
   +W+' .dk .hs4{display:flex;gap:18px;margin-right:10px}'
   +W+' .dk .hs4 span{font-size:11.5px;font-weight:700;color:'+N+';line-height:1.25;display:grid;grid-template-columns:auto auto;column-gap:7px;align-items:center}'
   +W+' .dk .hs4 b{grid-row:1 / 3;font-size:26px;font-weight:800;font-variant-numeric:tabular-nums}'+W+' .dk .hs4 i{font-style:normal;font-size:10.5px;font-weight:500;color:#8A91A3}'
   +W+' .dk .st4{padding:8px 18px 4px}'
   +W+' .dk .ag4{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}'
   +W+' .dk .ak4{display:flex;align-items:center;gap:8px;padding:4px 7px 4px 10px}'
   +W+' .dk .ak4 > b{flex:1;min-width:0;font-size:13px;color:'+N+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+W+' .dk .ak4.off > b{color:#8A91A3}'
   +W+' .dk .pg4{flex:none;border:1px solid #D9DFE8;background:#fff;border-radius:99px;padding:3px 9px;font-size:11px;font-weight:700;font-family:inherit;color:#0E7C9A;cursor:pointer;white-space:nowrap}'
   +W+' .dk .pg4:hover{border-color:'+N+';color:'+N+'}'+W+' .dk .pg4.pt{border-color:#F3D3A6;background:#FDF4E6;color:#9A5B00}'
   +W+' .dk .ak4 .seg3 button{padding:5px 8px;font-size:11px}'
   +W+' .dk .up4 .acr{padding:3px 0;grid-template-columns:84px minmax(0,1fr)}'+W+' .dk .up4 .acx{padding-bottom:8px}'
   +W+' .dk .up4 button.ac{padding:3px 10px;max-width:186px;overflow:hidden;text-overflow:ellipsis}'+W+' .dk .up4 .acr > div{flex-wrap:nowrap;overflow:hidden}'
   +W+' .dk .up4 .fm4{padding-bottom:2px}'
   +W+' .pl4 .plr{display:flex;gap:6px}'+W+' .pl4 .plr select{flex:1;min-width:0}'+W+' .pl4 .dmb{flex:none;height:34px;padding:0 10px;border-radius:9px;white-space:nowrap}'
   +W+' .pp4{max-width:640px;border-top:4px solid var(--c)}'+W+' .pp4 .dh h3 span{font-size:12px;font-weight:500;color:#8A91A3;margin-left:6px}'
   +W+' .pp4 .ppt{display:flex;align-items:center;gap:6px;padding:12px 20px;border-bottom:1px solid #EEF1F6;flex:none}'+W+' .pp4 .ppt .seg3{margin-right:auto;border-radius:9px;border-color:#D9DFE8}'+W+' .pp4 .ppt .seg3 button{padding:7px 14px;font-size:12.5px}'
   +W+' .pp4 .mg4{grid-template-columns:repeat(2,minmax(0,1fr));border:0;margin:0;padding:0;gap:2px 16px}'+W+' .pp4 .mg4 .mh{grid-column:1/-1;font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#8A91A3;padding:10px 0 2px;border-bottom:1px solid #EEF1F6;margin-bottom:2px}'+W+' .pp4 .mg4 .mh:first-child{padding-top:0}'+W+' .pp4 .mg4 .mi small{margin-left:6px;font-size:10.5px;color:#9AA1B2;font-weight:500}'+W+' .pp4 .mg4 .mi.sub{padding-left:14px}'+W+' .pp4 .mi{font-size:13px;padding:6px 0}'
   +W+' .dm4{max-width:1040px;width:94vw;height:min(88vh,760px);display:flex;flex-direction:column;background:#F6F8FB}'
   +W+' .dm4 .dh{background:#fff;gap:18px;justify-content:flex-start;flex:none}'+W+' .dm4 .df{flex:none}'
   +W+' .dm4 .dmh i{display:block;font-style:normal;font-size:9px;font-weight:800;letter-spacing:.34em;color:'+C+'}'+W+' .dm4 .dmh h3{font-size:18px;margin-top:2px}'
   +W+' .dm4 .dms{display:flex;gap:22px;margin-left:auto;margin-right:8px}'
   +W+' .dm4 .dms span{display:flex;align-items:baseline;gap:6px;font-size:11.5px;font-weight:700;color:#6B7487;white-space:nowrap}'+W+' .dm4 .dms b{font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}'
   +W+' .dm4 .db{flex:1;min-height:0;max-height:none;padding:14px;background:#F6F8FB;display:grid;grid-template-columns:284px minmax(0,1fr);gap:14px;overflow:hidden}'
   +W+' .dm4 .dml,'+W+' .dm4 .dmr{background:#fff;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -12px rgba(0,15,76,.2);display:flex;flex-direction:column;min-height:0;overflow:hidden}'
   +W+' .dm4 .dmlh{flex:none;padding:11px 14px 9px;font-size:10px;font-weight:800;letter-spacing:.16em;color:#6B7487;border-bottom:2px solid '+N+';text-transform:uppercase}'+W+' .dm4 .dmlh span{color:'+N+';margin-left:4px}'
   +W+' .dm4 .dmls{flex:1;min-height:0;overflow:auto;padding:6px}'
   +W+' .dm4 .dmi{display:flex;align-items:center;gap:9px;width:100%;min-height:40px;border:1px solid transparent;background:none;border-radius:9px;padding:0 10px 0 8px;font-family:inherit;cursor:pointer;text-align:left;color:'+N+'}'
   +W+' .dm4 .dmi:hover{background:#F6F8FB}'+W+' .dm4 .dmi.on{background:#F1FAFD;border-color:'+N+'}'
   +W+' .dm4 .dmi i{flex:none;width:4px;height:22px;border-radius:2px;background:var(--c,#D9DFE8)}'
   +W+' .dm4 .dmi b{flex:1;min-width:0;font-size:13px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +W+' .dm4 .dmi span{flex:none;font-size:13px;font-weight:800;color:var(--c);font-variant-numeric:tabular-nums}'
   +W+' .dm4 .dmi em,'+W+' .dm4 .dmt em{flex:none;font-style:normal;font-size:10px;font-weight:700;border-radius:99px;padding:2px 8px;background:#EEF1F6;color:#6B7487;white-space:nowrap}'+W+' .dm4 .dmi em,'+W+' .dm4 .dmt em.nw{background:#EAF7F1;color:#0C8A5B}'
   +W+' .dm4 .dmadd{flex:none;display:flex;gap:6px;padding:10px;border-top:1px solid #E3E8EF;background:#FBFCFE}'
   +W+' .dm4 input{flex:1;height:34px;border:1px solid #D9DFE8;border-radius:9px;padding:0 10px;font-size:13px;font-family:inherit;outline:none;min-width:0;background:#fff}'+W+' .dm4 input:focus{border-color:'+N+'}'
   +W+' .dm4 .b.sm{flex:none;border-radius:9px;height:32px;padding:0 12px}'
   +W+' .dm4 .dmhd{flex:none;padding:14px 18px 12px;border-top:4px solid var(--c,#D9DFE8);border-bottom:1px solid #E3E8EF}'
   +W+' .dm4 .dmt{display:flex;align-items:center;gap:10px;min-width:0}'
   +W+' .dm4 .dmt > b{min-width:0;font-size:20px;font-weight:800;color:'+N+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +W+' .dm4 .dmt input{height:38px;font-size:16px;font-weight:700}'
   +W+' .dm4 .dmc{flex:none;margin-left:auto;display:flex;align-items:baseline;gap:5px;font-size:11.5px;font-weight:600;color:#8A91A3}'+W+' .dm4 .dmc b{font-size:30px;font-weight:800;color:var(--c);line-height:1;font-variant-numeric:tabular-nums}'
   +W+' .dm4 .dmx{display:flex;align-items:center;gap:8px;margin-top:10px}'+W+' .dm4 .hint{font-size:11px;color:#8A91A3;margin-top:8px}'
   +W+' .dm4 select{height:32px;border:1px solid #D9DFE8;border-radius:9px;padding:0 8px;font-size:12px;font-weight:700;font-family:inherit;color:'+N+';background:#fff;max-width:220px}'
   +W+' .dm4 .dmb2{flex:1;min-height:0;overflow:auto;padding:0 18px 10px}'
   +W+' .dm4 .dmth{position:sticky;top:0;z-index:1;background:#fff;display:flex;justify-content:space-between;padding:11px 0 8px;font-size:10px;font-weight:800;letter-spacing:.14em;color:#6B7487;border-bottom:2px solid '+N+'}'
   +W+' .dm4 .dmp{display:flex;align-items:center;gap:11px;min-height:48px;border-bottom:1px solid #EEF1F6}'+W+' .dm4 .dmp:hover{background:#FAFCFE}'
   +W+' .dm4 .dmp .av3{flex:none;width:30px;height:30px;border-radius:15px;font-size:10px}'
   +W+' .dm4 .dmp .nm{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}'+W+' .dm4 .dmp .nm b{font-size:13px;font-weight:700;color:'+N+';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'+W+' .dm4 .dmp .nm span{font-size:11px;color:#8A91A3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
   +W+' .dm4 .dmp em{flex:none;font-style:normal;font-size:10.5px;font-weight:700;border-radius:99px;padding:2px 9px;background:#EEF1F6;color:#6B7487}'+W+' .dm4 .dmp em.ad{background:#E8EAF3;color:'+N+'}'
   +W+' .dm4 .dmp select{flex:none;width:170px;font-weight:600;color:#44506A}'+W+' .dm4 .dmp .fx{flex:none;width:170px;font-size:11px;color:#A0A7B5;text-align:right}'
   +W+' .dm4 .dme{margin:auto;padding:40px 24px;text-align:center;font-size:13.5px;font-weight:700;color:#6B7487;line-height:1.7}'+W+' .dm4 .dme span{font-size:11.5px;font-weight:500;color:#A0A7B5}'
   +'@media (max-width:900px){'+W+' .dm4 .db{grid-template-columns:200px minmax(0,1fr)}'+W+' .dm4 .dms{display:none}'+W+' .dm4 .dmp select{width:120px}}'
   /* §uaSmooth · owner: "ตอนจัดการแผนก เวลาเลื่อนมันหน่วงๆ" · the blur behind the window and behind every popup was redrawn on each scroll step; plain dim instead, and long lists only paint the rows on screen */
   +W+'{backdrop-filter:none !important;-webkit-backdrop-filter:none !important;background:rgba(8,14,36,.66)}'
   +W+' .mask{backdrop-filter:none !important;-webkit-backdrop-filter:none !important;background:rgba(8,14,36,.55)}'
   /* §uaSaveStay · not on .pl4 .ur: its rows are 1-3 chip lines tall, so the guessed height moved the list by hundreds of px on every redraw */
   +W+' .dm4 .dmp{content-visibility:auto;contain-intrinsic-size:auto 48px}'
   +W+' .pl4 .dg.fd{cursor:pointer;display:flex;align-items:center;user-select:none}'+W+' .pl4 .dg.fd:hover{filter:brightness(.97)}'
   +W+' .pl4 .dg u{text-decoration:none;display:inline-block;width:16px;font-size:12px;color:#0E7C9A}'
   +W+' .pl4 .dg small{margin-left:auto;font-size:10px;font-weight:600;letter-spacing:0;color:#0E7C9A;opacity:.8}'
   +W+' .pl4 .dg.fo{border-bottom:1px solid #D5E6EC}'
   +W+' .pl4 .plf .lnk.fa{margin-left:14px;margin-right:auto;color:#6B7487;font-weight:700}'+W+' .pl4 .plf .lnk.fa + .lnk{margin-left:0}'
   /* §uaLock · owner: "เวลาเรียกกล่อง User ขึ้นมา พื้นหลังยังเลื่อนได้" · the page behind stays still while the window is open (any way it closes, the lock goes with it) */
   +'html:has(> body > #la-uwin),body:has(> #la-uwin){overflow:hidden !important}'
   +W+','+W+' *{overscroll-behavior:contain}'
   +W+' .ask4{z-index:100003}'+W+' .ask4 .dlg{max-width:440px;border-radius:16px}'
   +W+' .ask4 .aq{padding:22px 24px 18px;border-top:4px solid '+C+'}'
   +W+' .ask4 .aq i{display:block;font-style:normal;font-size:9px;font-weight:800;letter-spacing:.3em;color:'+C+';text-transform:uppercase}'
   +W+' .ask4 .aq h3{margin:4px 0 0;font-size:19px;font-weight:800;color:'+N+'}'
   +W+' .ask4 .aq p{margin:10px 0 0;font-size:13px;line-height:1.6;color:#44506A}'
   +W+' .ask4 .am{display:flex;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap}'
   +W+' .ask4 .am span{max-width:100%;border:1px solid #D9DFE8;border-radius:9px;padding:7px 12px;font-size:14px;font-weight:700;color:#6B7487;background:#F6F8FB;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
   +W+' .ask4 .am span.to{border-color:'+N+';color:'+N+';background:#fff}'+W+' .ask4 .am u{text-decoration:none;font-size:16px;color:#8A91A3}'
   +W+' .ask4 .an{margin-top:12px;font-size:12.5px;font-weight:600;color:#6B7487}'+W+' .ask4 .an b{font-size:20px;font-weight:800;color:#00A9CC;margin-right:2px;font-variant-numeric:tabular-nums}'
   +W+' .ask4 .df{display:flex;justify-content:flex-end;gap:8px;padding:12px 18px}'+W+' .ask4 .df .b{border-radius:9px;height:38px;padding:0 18px;font-size:13px}'
   +W+' .ask4 .b.pri.wr{background:#C2660A;border-color:#C2660A}'
   +'@media (max-width:1500px){'+W+' .dk .hs4 i{display:none}'+W+' .dk .hs4{gap:12px}}'
   +'@media (max-width:1400px){'+W+' .dk .ag4{grid-template-columns:repeat(2,minmax(0,1fr))}}'
   +W+' .dk .sv4{position:sticky;bottom:0;z-index:3;border-top:2px solid '+N+';padding:8px 18px;background:#fff}'
   +W+' .dk .sv4.on{background:#FFF7E8;border-top-color:#E0A23A}'
   +W+' .dk .mh{padding:13px 16px;align-items:center}'+W+' .dk .mh b{font-size:15px;color:'+N+'}'+W+' .dk .mh span{color:#8A91A3}'
   +W+' .dk .lnk{color:#0E7C9A;font-weight:800}'
   +W+' .dk .ur.hd3,'+W+' .dk .mx2 th{background:#F7F9FC;border-top:1px solid #EEF1F6;border-bottom:2px solid '+N+';font-size:10px;font-weight:800;letter-spacing:.08em;color:#6B7487}'
   +W+' .dk .dg,'+W+' .dk .mx2 tr.dg2 td{background:#E3F1F6;color:#0E7C9A;border-left:4px solid #0E7C9A;border-bottom:1px solid #D3E7EF;font-size:12px;font-weight:800;letter-spacing:.02em}'
   +W+' .dk .dg em,'+W+' .dk .mx2 tr.dg2 em{color:#0E7C9A;opacity:.75;font-weight:700}'
   +W+' .dk .ur{border-bottom:1px solid #EEF1F6}'+W+' .dk .ur:hover{background:#F8FAFD}'
   +W+' .dk .ur.on{background:#F1FAFD;box-shadow:inset 4px 0 0 '+C+'}'
   +W+' .dk .u3 b{font-family:inherit;font-weight:800;color:'+N+'}'+W+' .dk .u3 span{color:#6B7487}'
   +W+' .dk .m3{color:#8A91A3}'
   +W+' .dk .mn3,'+W+' .dk .mx2 .r{font-family:inherit;font-weight:800;color:'+N+';font-variant-numeric:tabular-nums}'
   +W+' .dk .strip{gap:4px}'+W+' .dk .sb{height:9px;border-radius:5px}'
   +W+' .dk .tg.st{background:#EAF2FB;color:'+N+'}'
   /* detail */
   +W+' .dk .dh3{padding:16px 18px;border-bottom:1px solid #EEF1F6}'
   +W+' .dk .dh3 .u3 b{font-size:20px}'
   +W+' .dk .tl3{grid-template-columns:repeat(5,minmax(0,1fr));border-top:0;border-bottom:1px solid #EEF1F6}'
   +W+' .dk .tl3 > div{padding:12px 16px;border-right:1px solid #EEF1F6}'
   +W+' .dk .tl3 .kick{font-size:9.5px;letter-spacing:.1em;color:'+N+'}'
   +W+' .dk .tl3 b{font-family:inherit;font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}'
   +W+' .dk .tl3 > div:first-child b{color:#00A9CC !important}'
   +W+' .dk .tl3 i{color:#8A91A3}'
   +W+' .dk .sh3{background:#F7F9FC;border-top:1px solid #EEF1F6;border-bottom:2px solid '+N+';padding:9px 18px}'
   +W+' .dk .sh3 .kick{font-size:10px;letter-spacing:.1em;color:'+N+';font-weight:800}'
   +W+' .dk .sh3 .cnt{font-size:11px;font-weight:800;border-radius:999px;padding:1px 8px;background:#EAF2FB;color:'+N+'}'
   +W+' .dk .ar3{border-bottom:1px solid #EEF1F6;padding:10px 18px}'
   +W+' .dk .ar3 .an b{color:'+N+'}'
   +W+' .dk .seg3{border-radius:9px;border-color:#D9DFE8}'+W+' .dk .seg3 button{padding:6px 12px}'
   +W+' .dk .bar3{height:9px;border-radius:5px}'
   +W+' .dk .acx{padding:6px 18px 10px}'
   +W+' .dk .acr{display:grid;grid-template-columns:96px minmax(0,1fr);gap:10px;align-items:start;padding:6px 0;border-bottom:1px dashed #EEF1F6}'
   +W+' .dk .acr:last-child{border-bottom:0}'
   +W+' .dk .acr > b{font-size:11.5px;color:#6B7487;font-weight:700;padding-top:4px}'
   +W+' .dk .acr > div{display:flex;flex-wrap:wrap;gap:5px}'
   +W+' .dk .ac{font-size:11.5px;font-weight:600;border:1px solid #E3E8EF;color:#A0A7B5;background:#fff;border-radius:999px;padding:3px 10px;white-space:nowrap}'
   +W+' .dk .ac.on{border-color:#9FD9C1;background:#EAF7F0;color:#0C6B47;font-weight:800}'
   +W+' .dk .ac.lim{border-color:#F3D3A6;background:#FDF4E6;color:#9A5B00;font-weight:700}'
   +W+' .dk .ac.none{border-style:dashed}'
   +W+' .dk .sv3{background:#F7F9FC;border-top:1px solid #EEF1F6}'
   +W+' .dk .sv3.on{background:#FFF7E8;color:#9A5B00}'
   +W+' .dk .al3{padding:9px 18px}'
   /* matrix */
   +W+' .dk .mx2 td{border-bottom:1px solid #EEF1F6}'
   +W+' .dk .mx2 td.nm b{font-family:inherit;font-weight:800;color:'+N+'}'
   +W+' .dk .mx2 tr.on td{background:#F1FAFD}'+W+' .dk .mx2 tr.on td.nm{box-shadow:inset 4px 0 0 '+C+'}'
   +W+' .dk .mc{border-radius:8px;font-family:inherit;font-variant-numeric:tabular-nums}'
   +W+' .dk .mx2 thead th{position:sticky;top:0;z-index:2}'
   /* overview: white cards, figures coloured, no gradient block */
   +W+' .dk .ov{gap:14px}'
   +W+' .dk .card h3{font-size:10.5px;font-weight:800;letter-spacing:.1em;color:'+N+';text-transform:uppercase;padding-bottom:10px;border-bottom:2px solid '+N+'}'
   +W+' .dk .bar{background:#fff;border:1px solid #E3E8EF;border-radius:10px}'
   +W+' .dk .bar .t .c{background:#EAF2FB;color:'+N+';font-weight:800}'
   +W+' .dk .bar .tr{height:9px}'+W+' .dk .bar .f1{background:#0C8A5B}'+W+' .dk .bar .f2{background:#9ED8EA}'
   +W+' .dk .note{background:#fff;color:#1F2A44;border:1px solid #E3E8EF;border-radius:12px;box-shadow:0 6px 18px -10px rgba(0,15,76,.2)}'
   +W+' .dk .note .bl{display:none}'
   +W+' .dk .note .kk{background:#FBE0DD;color:#A8362B}'
   +W+' .dk .note h3{color:'+N+';font-size:17px;text-transform:none;letter-spacing:0;border:0;padding:0}'
   +W+' .dk .note p{color:#33405C}'
   +W+' .dk .note .nf{border-top:2px solid '+N+';color:'+N+'}'
   +W+' .dk .note .nf b{background:none;color:#00A9CC;font-size:22px;padding:0}'
   +W+' .dk .ftr{background:#fff;border-top:1px solid #E3E8EF;color:#6B7487}'
   /* dialogs opened inside the window */
   +W+' .dlg{border-radius:14px}'+W+' .dlg .dh{background:#fff;border-bottom:2px solid '+N+'}'+W+' .dlg .dh h3{color:'+N+'}'
   +W+' .dlg .df{background:#F7F9FC}'
   +W+' .b.pri{background:'+N+';border-color:'+N+'}'
   +W+' .ar.open[data-acts] .mn.on{background:#EAF7F0;border-color:#9FD9C1;color:#0C6B47}'
   +'@media (max-width:1250px){'+W+' .dk .g3{grid-template-columns:1fr}'+W+' .dk .g4{grid-template-columns:280px minmax(0,1fr)}'+W+' .dk .fm4{grid-template-columns:repeat(2,minmax(0,1fr))}'+W+' .dk .tl3{grid-template-columns:repeat(3,1fr)}}'
   +'@media (max-width:820px){'+W+' .dk .g4{grid-template-columns:1fr;height:auto}'+W+' .dk .fm4,'+W+' .dk .ag4{grid-template-columns:1fr;padding-left:18px}'+W+' .dk .hd .vp{display:none}'+W+' .dk .stats{flex-wrap:wrap}'+W+' .dk .stg{flex:1 1 33%}}';
  }

  window.__laRender=function(){
    var w=document.getElementById('la-uwin'); if(!w) return;
    var T=window.__laTab;
    var fq=document.activeElement&&document.activeElement.id==='la-q';
    var _sk=lauScrollKeep();   // §laUsers3 · ไม่ให้เด้งกลับขึ้นบนตอนกด
    var US=LAU.rows||[];
    document.getElementById('la-tabs').innerHTML=[['list','รายคน'],['matrix','ตารางสิทธิ์'],['ov','ภาพรวม']].concat(T==='add'?[['add','เพิ่มผู้ใช้']]:[]).map(function(p){
        return '<button class="'+(T===p[0]?'on':'')+'" onclick="__laSetTab(\''+p[0]+'\')">'+p[1]+'</button>'; }).join('');   // §uaFlow
    document.getElementById('la-stats').innerHTML=lauStages(US);
    var bg=document.getElementById('la-big'); if(bg) bg.textContent=LAU.rows?US.length:'—';
    var bgs=document.getElementById('la-bigs'); if(bgs) bgs.textContent=LA_NAV.length+' เมนู · '+LA_AREAS.length+' พื้นที่';
    document.getElementById('la-ftl').textContent = LAU.err ? LAU.err : (US.length+' บัญชี');

    var tool=document.getElementById('la-tool');
    tool.style.display=(T==='matrix')?'':'none';
    if(T==='matrix') tool.innerHTML=lauTool();

    var el=document.getElementById('la-main');
    if(LAU.err){ el.innerHTML='<div class="card" style="text-align:center;padding:36px">'
      +'<div style="font-size:13px;font-weight:700;color:#B4392B">'+esc(LAU.err)+'</div>'
      +'<button class="b" style="margin-top:12px" onclick="__laLoadUsers()">ลองใหม่</button></div>'; return; }
    var F=lauFiltered();
    el.innerHTML = T==='list' ? lauList4(F) : T==='matrix' ? lauMatrix2(F)
                 : T==='ov' ? lauOverview(US) : lauAdd();
    if(T==='add') __laAddHint();
    _sk();
    if(fq){ var qi=document.getElementById('la-q'); if(qi){ qi.focus(); try{ qi.setSelectionRange(qi.value.length,qi.value.length); }catch(_){ } } }
  };

  function lauStats(US){
    var n=US.length, adm=0, ro=0, sl=0;
    US.forEach(function(u){ if(u.role==='admin') adm++;
      else { if(!u.edit.length) ro++; } if(u.salesId) sl++; });
    var S=[['ผู้ใช้ทั้งหมด',n,'คน','#15396B','👥'],
           ['ผู้ดูแลระบบ',adm,'คน','#8A5A00','🔑'],
           ['ดูอย่างเดียว',ro,'คน','#185FA5','👁'],
           ['ผูกกับเซลล์',sl,'คน','#0F6E56','🏷']];
    return S.map(function(x){ return '<div class="stat"><div><span class="k">'+x[0]+'</span>'
      +'<div class="v">'+x[1]+'<small>'+x[2]+'</small></div></div>'
      +'<div class="sic" style="background:'+x[3]+'18;color:'+x[3]+'">'+x[4]+'</div></div>'; }).join('');
  }

  function lauTool(){
    var opt=function(v,t,cur){ return '<option value="'+esc(v)+'"'+(cur===v?' selected':'')+'>'+esc(t)+'</option>'; };
    return '<div class="srch"><i>&#128269;</i>'
      +'<input value="'+esc(LAU.q)+'" placeholder="ค้นหา username หรือ ชื่อ…" oninput="__laFld(\'q\',this.value)"></div>'
      +'<select class="pill" onchange="__laFld(\'dept\',this.value)">'+opt('','ทุกแผนก',LAU.dept)
        +lauDepts().map(function(d){ return opt(d.k,d.t,LAU.dept); }).join('')+'</select>'
      +'<select class="pill" onchange="__laFld(\'area\',this.value)">'+opt('','ทุกพื้นที่',LAU.area)
        +LA_AREAS.map(function(a){ return opt(a.k,lauAT(a.k),LAU.area); }).join('')+'</select>'
      +'<select class="pill" onchange="__laFld(\'role\',this.value)">'+opt('','ทุกบทบาท',LAU.role)
        +opt('admin','admin',LAU.role)+opt('staff','staff',LAU.role)
        +opt('ro','ดูอย่างเดียว',LAU.role)+opt('sales','ผูกกับเซลล์',LAU.role)+'</select>'
      +'<div class="sp"></div>'
      +'<button class="b gh" onclick="__laToggleOff()">'+(LAU.hideOff?'ซ่อนพื้นที่ที่ไม่มีสิทธิ์':'แสดงทุกพื้นที่')+'</button>';
  }

  /* ── รายชื่อ ── */
  function lauList(F){
    if(!F.length) return '<div class="card" style="text-align:center;padding:44px">'
      +'<div style="font-weight:700">ไม่พบผู้ใช้ที่ตรงเงื่อนไข</div>'
      +'<div style="font-size:12px;color:#94A3B8;margin-top:4px">ลองเปลี่ยนคำค้นหรือตัวกรอง</div></div>';
    var by={}; F.forEach(function(u){ (by[u.dept]=by[u.dept]||[]).push(u); });
    return lauDepts().filter(function(d){ return by[d.k]; }).map(function(d){
      var ms=by[d.k];
      return '<div class="grp"><div class="gh"><span class="dot" style="background:'+lauAvC(ms[0])+'"></span>'
        +'<h2>'+esc(d.t)+'</h2><span class="n">'+ms.length+'</span>'
        +'<button class="ad" onclick="__laSetTab(\'add\')">+ เพิ่มผู้ใช้</button></div>'
        +ms.map(lauRow).join('')+'</div>';
    }).join('');
  }
  function lauRow(u){
    var me=lauIsMe(u);
    var bds = u.role==='admin'
      ? '<span class="bd" style="background:#FDF1E4;border-color:#F3E0C6;color:#8A5A00">ทุกพื้นที่ · แก้ได้ทุกอย่าง</span>'
      : LA_AREAS.map(function(a){
          var L=lauLvl(u.role,u.perms,u.edit,a.k);
          if(L==='no') return LAU.hideOff?'':'<span class="bd off">'+esc(lauAT(a.k))+'</span>';
          var g=lauGot(u.perms,a.k), n=lauMenus(a.k).length, C=lauAC(a.k);
          return '<span class="bd" style="background:'+C+'14;border-color:'+C+'33;color:'+C+'">'
            +esc(lauAT(a.k))+(lauPart(u.role,u.perms,a.k)?('<span class="fr">'+g+'/'+n+'</span>'):'')
            +'<span style="font-size:10px;opacity:.9">'+(L==='edit'?'✎':'👁')+'</span></span>';
        }).join('');
    return '<div class="row'+(me?' self':'')+'">'
      +'<div class="who"><div class="av" style="background:'+lauAvC(u)+'">'
        +esc(String(u.name||u.username).trim().slice(0,2).toUpperCase())+'</div>'
        +'<div style="min-width:0"><div class="u">'+esc(u.username)
          +(u.name?(' <em>('+esc(u.name)+')</em>'):'')
          +(u.role==='admin'?'<span class="tg adm">ADMIN</span>':'')
          +(me?'<span class="tg me">คุณ</span>':'')
          +(u.salesId?('<span class="tg sl" title="เห็นเฉพาะเอเยนต์ของเซลล์คนนี้">'+esc(lauSalesName(u.salesId))+'</span>'):'')
        +'</div><div class="m">'+(u.role==='admin'?LA_NAV.length:u.perms.length)+' เมนู · <b>'
          +(u.role==='admin'?'admin':(u.edit.length?(u.edit.length+' พื้นที่แก้ไขได้'):'ดูอย่างเดียว'))+'</b></div></div></div>'
      +'<div class="bds">'+(bds||'<span style="font-size:12px;color:#CBD5E1">ยังไม่มีสิทธิ์เข้าหน้าไหนเลย</span>')+'</div>'
      +'<div class="acts">'
        +'<button class="b sm" onclick="__laRename('+u.id+')">แก้ชื่อ</button>'   /* §userRename */
        +'<button class="b sm" onclick="__laEditPerms('+u.id+')">สิทธิ์</button>'
        +'<button class="b sm" onclick="__laReset('+u.id+')">รหัสผ่าน</button>'
        +'<button class="ic" title="'+(me?'ลบบัญชีตัวเองไม่ได้':'ลบผู้ใช้')+'"'+(me?' disabled':'')
          +' onclick="__laDelUser('+u.id+')">&#128465;</button>'
      +'</div></div>';
  }

  /* ── ตารางสิทธิ์ ── */
  function lauDraftOf(u){ var d=LAU.dirty[u.id]; return d?d:{perms:u.perms,edit:u.edit}; }
  function lauMatrix(F){
    var nd=Object.keys(LAU.dirty).length;
    return '<div class="mx"><table><thead><tr><th class="nm">ผู้ใช้งาน</th><th>แผนก</th>'
      +LA_AREAS.map(function(a){ return '<th>'+esc(lauAT(a.k))
        +'<div style="font-size:9.5px;font-weight:600;color:#94A3B8;margin-top:2px">'+lauMenus(a.k).length+' เมนู</div></th>'; }).join('')
      +'</tr></thead><tbody>'
      +F.map(function(u){ var D=lauDraftOf(u), dirty=!!LAU.dirty[u.id];
        return '<tr class="'+(dirty?'dt':'')+'"><td class="nm"><b style="font-size:13px">'+esc(u.username)+'</b>'
          +(u.name?('<span style="color:#94A3B8;font-weight:600;font-size:11.5px"> ('+esc(u.name)+')</span>'):'')
          +(u.role==='admin'?'<span class="tg adm">ADMIN</span>':'')
          +(lauIsMe(u)?'<span class="tg me">คุณ</span>':'')+'</td>'
          +'<td style="font-size:11.5px;color:#475569;font-weight:600">'+esc(lauDeptT(u.dept))+'</td>'
          +LA_AREAS.map(function(a){
              var L=lauLvl(u.role,D.perms,D.edit,a.k), g=lauGot(D.perms,a.k), n=lauMenus(a.k).length;
              var pt=lauPart(u.role,D.perms,a.k);
              var lab=L==='no'?'·':(pt?(g+'/'+n):(L==='edit'?'✎':'👁'));
              var ti=u.role==='admin'?'admin · แก้ได้ทุกอย่าง'
                : L==='no' ? 'ไม่มีสิทธิ์'
                : (pt?(g+' จาก '+n+' เมนู'):'ทุกเมนู')+' · '+(L==='edit'?'แก้ไขได้':'ดูอย่างเดียว');
              return '<td><button class="cl '+L+(pt?' pt':'')+'" title="'+esc(ti)+'"'
                +(u.role==='admin'?' disabled style="cursor:default"':(' onclick="__laCycle('+u.id+',\''+a.k+'\')"'))
                +'>'+lab+'</button></td>'; }).join('')
          +'</tr>'; }).join('')
      +'</tbody></table>'
      +'<div class="lg">'
        +'<span><span class="cl no" style="display:inline-flex;align-items:center;justify-content:center">&#183;</span> ไม่มีสิทธิ์</span>'
        +'<span><span class="cl view" style="display:inline-flex;align-items:center;justify-content:center">&#128065;</span> ดูอย่างเดียว</span>'
        +'<span><span class="cl edit" style="display:inline-flex;align-items:center;justify-content:center">&#9998;</span> แก้ไขได้</span>'
        +'<span><span class="cl view pt" style="display:inline-flex;align-items:center;justify-content:center;font-size:9px">3/12</span>'
          +' ตัวเลข = ถือไม่ครบทุกหน้า (สียังบอกว่าดูหรือแก้)</span>'
        +'<span style="color:#94A3B8;margin-left:auto">คลิกเพื่อวน · เลือกรายหน้าได้ที่ปุ่ม “สิทธิ์”</span>'
      +'</div></div>'
      +(nd?('<div class="savebar">&#9888; แก้สิทธิ์ไว้ '+nd+' คน ยังไม่ได้บันทึก<div class="sp"></div>'
        +'<button class="b" onclick="__laDirtyDrop()">ทิ้งการแก้ไข</button>'
        +'<button class="b pri" onclick="__laSaveMatrix()">บันทึกทั้งหมด</button></div>'):'');
  }
  window.__laCycle=function(id,k){
    var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u||u.role==='admin') return;
    var D=LAU.dirty[id]||{perms:u.perms.slice(),edit:u.edit.slice()};
    var L=lauLvl(u.role,D.perms,D.edit,k), M=lauMenus(k).map(function(m){return m.v;});
    /* วน ไม่มี → ดู → แก้ไข → ไม่มี · พื้นที่ที่เลือกไว้บางหน้า กดแล้วยังคงหน้าที่เลือกไว้เท่าเดิม
       เปลี่ยนแค่ดู/แก้ · จะเปิดครบทุกหน้าต้องไปกดที่ปุ่ม "สิทธิ์" ซึ่งเห็นรายชื่อหน้าจริง */
    if(L==='no'){ D.perms=D.perms.concat(M); D.edit=D.edit.filter(function(x){return x!==k;}); }
    else if(L==='view'){ D.edit.push(k); }
    else { D.perms=D.perms.filter(function(v){ return M.indexOf(v)<0; });
      D.edit=D.edit.filter(function(x){return x!==k;}); }
    LAU.dirty[id]=D; __laRender();
  };
  window.__laSaveMatrix=function(){
    var ids=Object.keys(LAU.dirty), ok=0, bad=[];
    ids.forEach(function(id){
      var u=(LAU.rows||[]).filter(function(x){return String(x.id)===String(id);})[0]; if(!u) return;
      var D=LAU.dirty[id];
      /* §uaFlow · the user page edits role / dept / sales / special rights in the same draft; a field the draft does not carry goes back as stored */
      var _role=D.role||u.role, _adm=_role==='admin';
      if(lauIsMe(u) && !_adm){ bad.push(u.username+' (ถอดสิทธิ์ admin ของตัวเองไม่ได้)'); return; }
      var _perms=_adm?LA_NAV.map(function(n){return n.v;}):D.perms, _edit=_adm?LA_AREAS.map(function(a){return a.k;}):D.edit;
      var _acts=_adm?[]:(D.acts||u.acts||[]);   /* §actPerm · admin ได้อยู่แล้ว ไม่ต้องเก็บ · ไม่ได้แก้ = ส่งของเดิมกลับ */
      var r=sx('POST','/api/users/perms',JSON.stringify({id:u.id,role:_role,dept:(D.dept!==undefined?D.dept:u.deptRaw),
        perms:laPermSeal(_perms.concat(_acts)),editAreas:_edit,salesId:(D.salesId!==undefined?D.salesId:u.salesId)}),'application/json');
      if(r.status===200){ ok++; delete LAU.dirty[id]; }
      else bad.push(u.username+' ('+((r.json&&r.json.error)||('HTTP '+r.status))+')');
    });
    /* §permSaveErr (2026-11-28) · เดิมล้างร่างทุกคนแล้วโหลดใหม่ทันที · คนที่เซิร์ฟเวอร์ปฏิเสธจึงดูเหมือน "บันทึกแล้วแต่ไม่เปลี่ยน"
       ตอนนี้เก็บร่างของคนที่ไม่ผ่านไว้ให้แก้ต่อ · บอกเหตุผลจากเซิร์ฟเวอร์ · ข้อความค้างจนกดปิด */
    var keep=LAU.dirty;
    __laLoadUsers();
    LAU.dirty=keep; if(bad.length) __laRender();
    lauToast(bad.length?('บันทึกไม่สำเร็จ '+bad.length+' คน: '+bad.join(' · ')):('บันทึกสิทธิ์แล้ว '+ok+' คน'), bad.length);
  };

  /* ── ภาพรวม ── */
  function lauOverview(US){
    var n=US.length||1;
    var bars=LA_AREAS.map(function(a){
      var e=0,v=0;
      US.forEach(function(u){ var L=lauLvl(u.role,u.perms,u.edit,a.k);
        if(L==='no') return; if(L==='edit') e++; else v++; });
      var C=lauAC(a.k);
      return '<div class="bar"><div class="t"><span style="color:'+C+'">'+esc(lauAT(a.k))+'</span>'
        +'<span class="c">'+(e+v)+' คน</span></div>'
        +'<div class="tr"><div class="f1" style="width:'+(e/n*100)+'%"></div>'
          +'<div class="f2" style="width:'+(v/n*100)+'%"></div></div>'
        +'<div class="cap">✎ แก้ไขได้ '+e+' · 👁 ดู/บางส่วน '+v+' · ไม่มีสิทธิ์ '+(US.length-e-v)+'</div></div>';
    }).join('');
    var wide=US.filter(function(u){ return u.role!=='admin' && u.perms.length>=LA_NAV.length*0.6; });
    var none=US.filter(function(u){ return u.role!=='admin' && !u.perms.length; });
    var adm =US.filter(function(u){ return u.role==='admin'; });
    var iss=[];
    if(wide.length) iss.push('<b>'+wide.length+' บัญชีถือสิทธิ์กว้าง</b> — '
      +esc(wide.map(function(u){return u.username;}).join(' · '))+' เข้าได้เกิน 60% ของเมนูทั้งหมด');
    if(none.length) iss.push('<b>'+none.length+' บัญชีเข้าไม่ได้เลย</b> — '
      +esc(none.map(function(u){return u.username;}).join(' · '))+' ล็อกอินได้แต่ไม่มีหน้าให้เปิด');
    if(adm.length>2) iss.push('<b>admin '+adm.length+' บัญชี</b> — '+esc(adm.map(function(u){return u.username;}).join(' · ')));
    if(window.laOpsUserOverview){ var _oi=window.laOpsUserOverview(); if(_oi) iss=_oi; }   /* §opsUsers */
    return '<div class="ov"><div class="card"><h3>สิทธิ์แยกตามพื้นที่</h3><div class="bars">'+bars+'</div></div>'
      +'<div class="note"><div class="bl"></div><div><span class="kk">ตรวจสิทธิ์</span>'
        +'<h3>'+(iss.length?('พบ '+iss.length+' เรื่องที่ควรทบทวน'):'ไม่พบสิทธิ์ที่เกินงาน')+'</h3>'
        +'<p>'+(iss.length?iss.join('<br><br>'):'ทุกบัญชีถือสิทธิ์เท่าที่งานต้องใช้')+'</p></div>'
        +'<div class="nf"><span>บัญชีที่แก้ไขข้อมูลได้</span><b>'
          +US.filter(function(u){ return u.role==='admin'||u.edit.length; }).length+' / '+US.length+'</b></div></div></div>';
  }

  /* ── ตัวเลือกสิทธิ์ · ใช้ร่วมกันทั้งหน้าเพิ่มและหน้าต่างแก้ ── */
  function lauPermHTML(D,pfx){
    return LA_AREAS.map(function(a){
      var M=lauMenus(a.k), g=lauGot(D.perms,a.k), ed=D.edit.indexOf(a.k)>=0;
      var L=!g?'no':(ed?'edit':'view'), pt=(g>0&&g<M.length);
      return '<div class="ar '+(g?'has':'')+'" id="'+pfx+'-ar-'+a.k+'">'
        +'<div class="top"><span class="dot" style="background:'+lauAC(a.k)+'"></span>'
          +'<div class="nm"><b>'+esc(lauAT(a.k))+'</b><span>'+esc(lauAS(a.k))+'</span></div>'
          +'<span class="fr2 '+(pt?'part':(g?'all':''))+'" title="'+(pt?('ถือ '+g+' จาก '+M.length+' หน้า'):(g?'ครบทุกหน้า':'ไม่มีสิทธิ์'))+'">'+g+'/'+M.length+'</span>'
          +'<button class="ex" onclick="document.getElementById(\''+pfx+'-ar-'+a.k+'\').classList.toggle(\'open\')">เมนู &#9662;</button>'
          +'<div class="seg">'
            +'<button class="'+(L==='no'?'on n':'')+'" onclick="__laSetArea(\''+pfx+'\',\''+a.k+'\',\'no\')">ไม่มี</button>'
            +'<button class="'+(L==='view'?'on v':'')+'" onclick="__laSetArea(\''+pfx+'\',\''+a.k+'\',\'view\')">ดู</button>'
            +'<button class="'+(L==='edit'?'on e':'')+'" onclick="__laSetArea(\''+pfx+'\',\''+a.k+'\',\'edit\')">แก้ไข</button>'
          +'</div></div>'
        +'<div class="mns">'+M.map(function(m){
            return '<span class="mn '+(D.perms.indexOf(m.v)>=0?'on':'')+'" onclick="__laTogMenu(\''+pfx+'\',\''+a.k+'\',\''+m.v+'\')">'
              +esc(m.t)+'</span>'; }).join('')+'</div></div>';
    }).join('')
    /* §actPerm · สิทธิ์พิเศษ · แยกจากพื้นที่ · ปุ่ม "ทุกพื้นที่"/ชุดลัด ไม่ติ๊กให้ ต้องกดเองทีละคน */
    +(function(){   /* §bkLim · ข้อจำกัดการมองเห็น · กล่องแยกจากสิทธิ์พิเศษ เพราะความหมายกลับด้าน */
      var LL=LA_ACTS.filter(function(a){ return a.lim; }), on=LL.filter(function(a){ return (D.acts||[]).indexOf(a.v)>=0; }).length;
      return '<div class="ar open '+(on?'has':'')+'" id="'+pfx+'-ar-lims" data-acts="1">'
        +'<div class="top"><span class="dot" style="background:#1272B3"></span>'
          +'<div class="nm"><b>ข้อจำกัดการมองเห็น</b><span>ติ๊ก = เห็นน้อยลงในหน้าที่มีสิทธิ์อยู่แล้ว · ใช้กับคนนอกฝ่ายจองที่ต้องดูยอด</span></div>'
          +'<span class="fr2 '+(on?'all':'')+'">'+on+'/'+LL.length+'</span></div>'
        +'<div class="mns">'+LL.map(function(a){
            return '<span class="mn '+((D.acts||[]).indexOf(a.v)>=0?'on':'')+'" data-act="'+a.v+'" title="'+esc(a.d)+'" onclick="__laTogAct(\''+pfx+'\',\''+a.v+'\')">'
              +esc(a.t)+'</span>'; }).join('')+'</div></div>'; })()
    +'<div class="ar open '+((D.acts||[]).filter(function(k){ return k.indexOf('act-')===0; }).length?'has':'')+'" id="'+pfx+'-ar-acts" data-acts="1">'
      +'<div class="top"><span class="dot" style="background:#A32D2D"></span>'
        +'<div class="nm"><b>สิทธิ์พิเศษ</b><span>ไม่มากับชุดลัดหรือพื้นที่ · ให้เฉพาะคนที่ต้องตัดสินใจกรณีฉุกเฉิน</span></div>'
        +'<span class="fr2 '+((D.acts||[]).filter(function(k){ return k.indexOf('act-')===0; }).length?'all':'')+'">'+(D.acts||[]).filter(function(k){ return k.indexOf('act-')===0; }).length+'/'+LA_ACTS.filter(function(a){ return !a.lim; }).length+'</span></div>'
      +'<div class="mns">'+LA_ACTS.filter(function(a){ return !a.lim; }).map(function(a){
          return '<span class="mn '+((D.acts||[]).indexOf(a.v)>=0?'on':'')+'" data-act="'+a.v+'" title="'+esc(a.d)+'" onclick="__laTogAct(\''+pfx+'\',\''+a.v+'\')">'
            +esc(a.t)+'</span>'; }).join('')+'</div></div>';
  }
  window.__laTogAct=function(pfx,v){
    var D=lauTarget(pfx); if(!D) return; if(!Array.isArray(D.acts)) D.acts=[];
    if(D.acts.indexOf(v)>=0) D.acts=D.acts.filter(function(x){ return x!==v; });
    else { if(v.indexOf('lim-pier-')===0) D.acts=D.acts.filter(function(x){ return x.indexOf('lim-pier-')!==0; });   /* §pierScope · ท่าเดียว */ D.acts.push(v); }
    lauRepaint(pfx);
  };
  function lauTarget(pfx){ return pfx==='a'?LAU.add:LAU.draft; }
  function lauRepaint(pfx){
    var el=document.getElementById(pfx==='a'?'la-aperm':'la-pbody'); if(!el) return;
    var open=[]; Array.prototype.forEach.call(el.querySelectorAll('.ar.open'),function(x){ open.push(x.id); });
    el.innerHTML=lauPermHTML(lauTarget(pfx),pfx);
    open.forEach(function(id){ var n=document.getElementById(id); if(n) n.classList.add('open'); });
  }
  /* ปุ่มชุดนี้ตอบคำถามเดียว · "ดูหรือแก้ได้" · ไม่ใช่ "กี่หน้า"
     กดบนพื้นที่ที่ติ๊กหน้าไว้บางส่วนแล้ว จะคงหน้าที่ติ๊กไว้เท่าเดิม เปลี่ยนแค่สิทธิ์แก้ไข
     (ของเดิมกดแล้วเปิดครบทุกหน้าให้เงียบ ๆ · คนที่ตั้งใจให้เห็นแค่ 4 หน้าจะได้ทั้ง 12 หน้าไปโดยไม่รู้ตัว)
     ยกเว้นพื้นที่ที่ยังไม่มีสิทธิ์เลย · กดดู/แก้ = เปิดให้ทั้งพื้นที่ เพราะเป็นสิ่งที่ตั้งใจแน่ ๆ */
  window.__laSetArea=function(pfx,k,L){
    var D=lauTarget(pfx), M=lauMenus(k).map(function(m){return m.v;});
    var g=lauGot(D.perms,k);
    D.edit=D.edit.filter(function(x){ return x!==k; });
    if(L==='no'){ D.perms=D.perms.filter(function(v){ return M.indexOf(v)<0; }); }
    else {
      if(!g) D.perms=D.perms.concat(M);
      if(L==='edit') D.edit.push(k);
    }
    lauRepaint(pfx);
  };
  window.__laTogMenu=function(pfx,k,v){
    var D=lauTarget(pfx);
    if(D.perms.indexOf(v)>=0) D.perms=D.perms.filter(function(x){ return x!==v; }); else D.perms.push(v);
    var M=lauMenus(k).map(function(m){return m.v;});
    if(!M.some(function(x){ return D.perms.indexOf(x)>=0; })) D.edit=D.edit.filter(function(x){ return x!==k; });
    lauRepaint(pfx);
  };
  function lauPresetKeys(name){
    return name==='ALL'?LA_AREAS.map(function(a){return a.k;}) : name==='NONE'?[] : (LA_PRESETS[name]||[]);
  }
  /* §salesBkView · ชุดลัด → {perms: เมนูที่ดูได้, edit: พื้นที่ที่แก้ได้} · แยกออกมาให้เทสต์ได้ */
  function lauPresetPerms(name){
    var ks=lauPresetKeys(name), perms=[];
    ks.forEach(function(k){ perms=perms.concat(lauMenus(k).map(function(m){return m.v;})); });
    if(name!=='ALL') perms=perms.filter(function(v){ return LA_PRESET_HIDE.indexOf(v)<0; });   /* §permLeak */
    (LA_PRESET_VIEW[name]||[]).forEach(function(v){ if(perms.indexOf(v)<0) perms.push(v); });   /* ดูอย่างเดียว · ไม่เข้า edit */
    return {perms:perms, edit:ks.filter(function(k){ return k!=='overview'; })};
  }
  window.laPresetPerms=lauPresetPerms;
  window.__laPreset=function(pfx,name){
    var D=lauTarget(pfx), P=lauPresetPerms(name);
    D.perms=P.perms; D.edit=P.edit;
    if(name==='NONE') D.acts=[];   /* §actPerm · "ล้าง" ต้องล้างสิทธิ์พิเศษด้วย · ชุดลัดอื่นไม่แตะ */
    lauRepaint(pfx); lauToast('ใช้ชุดลัด '+name);
  };
  function lauPsetHTML(pfx){
    var names=Object.keys(LA_PRESETS).concat(['ALL','NONE']);
    return '<div class="pset"><span class="pl">ชุดลัด:</span>'+names.map(function(n){
      return '<button onclick="__laPreset(\''+pfx+'\',\''+n+'\')">'+(n==='ALL'?'ทุกพื้นที่':n==='NONE'?'ล้าง':n)+'</button>'; }).join('')+'</div>';
  }

  /* ── หน้าต่างสิทธิ์ ── */
  window.__laEditPerms=function(id){
    var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u) return;
    LAU.cur=u; LAU.draft={perms:u.perms.slice(),edit:u.edit.slice(),acts:(u.acts||[]).slice()};
    var w=document.getElementById('la-uwin'); if(!w) return;
    var old=w.querySelector('#la-pmask'); if(old) old.remove();
    var d=document.createElement('div'); d.className='mask'; d.id='la-pmask';
    d.onclick=function(e){ if(e.target===d) d.remove(); };
    d.innerHTML='<div class="dlg"><div class="dh"><div><h3>สิทธิ์เข้าใช้งาน</h3>'
      +'<p>'+esc(u.username)+(u.name?(' ('+esc(u.name)+')'):'')+'</p></div>'
      +'<button class="ic" onclick="document.getElementById(\'la-pmask\').remove()">&#10005;</button></div>'
      +'<div class="db">'
        +'<div class="fg">'
          +'<div class="f"><label>บทบาท</label><select id="la-p-role" onchange="__laDrawPerm()">'
            +'<option value="staff"'+(u.role!=='admin'?' selected':'')+'>staff · สิทธิ์ตามที่ติ๊ก</option>'
            +'<option value="admin"'+(u.role==='admin'?' selected':'')+'>admin · เข้าได้ทุกที่ แก้ได้ทุกอย่าง</option>'
          +'</select></div>'
          +'<div class="f"><label>แผนก</label><select id="la-p-dept">'
            +lauDepts().map(function(x){ return '<option value="'+x.k+'"'+(x.k===u.dept?' selected':'')+'>'+esc(x.t)+'</option>'; }).join('')
          +'</select></div></div>'
        +'<div class="f"><label>เป็นเซลล์คนไหน</label><select id="la-p-sales">'
          +'<option value="">— ไม่จำกัด (เห็นทุกเอเยนต์) —</option>'
          +lauSalesList().map(function(x){ return '<option value="'+esc(x.id)+'"'+(x.id===u.salesId?' selected':'')+'>'
            +esc(x.name||x.code||x.id)+'</option>'; }).join('')
        +'</select><div class="hint">ตั้งไว้แล้วผู้ใช้จะเห็นเฉพาะใบจองของเอเยนต์ที่เซลล์คนนั้นดูแล</div></div>'
        +'<div class="sect">พื้นที่และเมนู</div>'
        +'<div style="font-size:11.5px;color:#94A3B8;line-height:1.75;margin:-2px 0 11px">'
          +'ปุ่ม <b style="color:#185FA5">ดู</b> / <b style="color:#0F6E56">แก้ไข</b> = ทำอะไรได้ &nbsp;·&nbsp; '
          +'ตัวเลข <b style="color:#8A5A00">n/N</b> = เข้าได้กี่หน้าจากทั้งหมด (กด “เมนู” เพื่อเลือกทีละหน้า)</div>'
        /* §permExplicit · บัญชีเก่าที่เก็บสิทธิ์เป็นชื่อกลุ่ม จะถูกกางเป็นรายหน้าให้ดู
           ต้องบอกไว้ ไม่งั้น admin เห็น "ท่าเรือ 18/18" แล้วนึกว่าตัวเองเคยติ๊กไว้เอง */
        +(laPermIsExplicit(u.raw)?'':'<div style="background:#FDF8F0;border:1px solid #F0E1C2;'
          +'border-radius:11px;padding:9px 12px;font-size:11.5px;color:#8A5A00;line-height:1.7;'
          +'margin:-2px 0 11px">บัญชีนี้ยังเก็บสิทธิ์แบบเก่า (เป็นชื่อกลุ่ม) · '
          +'ตัวเลขที่เห็นคือหน้าที่เขาเข้าได้จริงตอนนี้ ซึ่งระบบกางออกมาให้<br>'
          +'<b>กดบันทึกครั้งนี้แล้วจะกลายเป็นรายหน้าตามที่ติ๊กไว้ทันที</b> — ติ๊กออกแล้วจะติ๊กออกจริง '
          +'ไม่ถูกเติมกลับอีก</div>')
        +'<div id="la-pset">'+lauPsetHTML('p')+'</div>'
        +'<div id="la-pbody"></div>'
      +'</div>'
      +'<div class="df"><span style="font-size:11.5px;color:#94A3B8">กด <b style="color:#475569">เมนู &#9662;</b> เพื่อเลือกทีละหน้า</span>'
        +'<div style="display:flex;gap:8px"><button class="b" onclick="document.getElementById(\'la-pmask\').remove()">ยกเลิก</button>'
        +'<button class="b pri" onclick="__laSavePerms('+u.id+')">บันทึกสิทธิ์</button></div></div></div>';
    w.appendChild(d);
    __laDrawPerm();
  };
  window.__laDrawPerm=function(){
    var isAdm=(document.getElementById('la-p-role')||{}).value==='admin';
    var ps=document.getElementById('la-pset'); if(ps) ps.style.display=isAdm?'none':'';
    var el=document.getElementById('la-pbody'); if(!el) return;
    el.innerHTML=isAdm
      ? '<div style="background:#FDF8F0;border:1px solid #F0E1C2;border-radius:14px;padding:14px 16px;'
        +'font-size:12.5px;color:#8A5A00;line-height:1.85"><b>admin เข้าได้ทุกหน้าและแก้ได้ทุกอย่าง</b><br>'
        +'สิทธิ์รายเมนูจะถูกข้ามทั้งหมด · เปลี่ยนกลับเป็น staff ถ้าต้องการจำกัด</div>'
      : lauPermHTML(LAU.draft,'p');
  };
  window.__laSavePerms=function(id){
    var u=LAU.cur; if(!u) return;
    var role=document.getElementById('la-p-role').value;
    if(lauIsMe(u) && role!=='admin'){ lauToast('ถอดสิทธิ์ admin ของตัวเองไม่ได้',1); return; }
    var dept=document.getElementById('la-p-dept').value;
    var salesId=document.getElementById('la-p-sales').value;
    var perms, editAreas;
    if(role==='admin'){ perms=LA_NAV.map(function(n){return n.v;}); editAreas=LA_AREAS.map(function(a){return a.k;}); }
    else { perms=LAU.draft.perms.slice(); editAreas=LAU.draft.edit.slice(); }
    var _acts=(role==='admin')?[]:(LAU.draft.acts||[]).slice();   /* §actPerm · admin ได้อยู่แล้ว ไม่ต้องเก็บ */
    if(role!=='admin' && !perms.length && !LAU_ASKOK){ lauAsk({t:'ยังไม่ได้เลือกสิทธิ์เลย',n:'ผู้ใช้คนนี้จะล็อกอินได้ แต่เปิดหน้าไหนไม่ได้',ok:'บันทึกแบบนี้',warn:1},function(){ __laSavePerms(id); }); return; }
    perms=laPermSeal(perms.concat(_acts));   /* §permExplicit · ติ๊กมาเท่าไรได้เท่านั้น ไม่ให้ตัวยกสิทธิ์เก่าเติมกลับ */
    var r=sx('POST','/api/users/perms',JSON.stringify({id:id,role:role,dept:dept,perms:perms,
      editAreas:editAreas,salesId:salesId}),'application/json');
    if(r.status!==200){ lauToast((r.json&&r.json.error)||'บันทึกไม่สำเร็จ',1); return; }
    var m=document.getElementById('la-pmask'); if(m) m.remove();
    __laLoadUsers(); lauToast('บันทึกสิทธิ์ของ '+u.username+' แล้ว');
  };

  /* ── เพิ่มผู้ใช้ ── */
  function lauAdd(){
    if(!LAU.add) LAU.add={u:'',n:'',pw:'',dept:'rsvn',role:'staff',salesId:'',perms:[],edit:[]};
    var D=LAU.add;
    return '<div class="card">'
      +'<div class="sect" style="margin-top:0;padding-top:0;border-top:0">บัญชี</div>'
      +'<div class="fg">'
        +'<div class="f"><label>Username *</label>'
          +'<input id="la-a-u" value="'+esc(D.u)+'" placeholder="เช่น RSVN07" oninput="__laAddSet(\'u\',this.value)">'
          +'<div class="hint" id="la-a-hint"></div></div>'
        +'<div class="f"><label>ชื่อเรียก</label>'
          +'<input id="la-a-n" value="'+esc(D.n)+'" placeholder="เช่น Joy" oninput="__laAddSet(\'n\',this.value)"></div></div>'
      +'<div class="fg">'
        +'<div class="f"><label>รหัสผ่านเริ่มต้น *</label>'
          +'<input id="la-a-p" type="password" placeholder="อย่างน้อย 6 ตัวอักษร" oninput="__laAddSet(\'pw\',this.value)"></div>'
        +'<div class="f"><label>แผนก</label><select id="la-a-d" onchange="__laAddSet(\'dept\',this.value)">'
          +lauDepts().map(function(x){ return '<option value="'+x.k+'"'+(x.k===D.dept?' selected':'')+'>'+esc(x.t)+'</option>'; }).join('')
        +'</select></div></div>'
      +'<div class="fg">'
        +'<div class="f"><label>บทบาท</label><select onchange="__laAddSet(\'role\',this.value)">'
          +'<option value="staff"'+(D.role==='staff'?' selected':'')+'>staff · สิทธิ์ตามที่ติ๊ก</option>'
          +'<option value="admin"'+(D.role==='admin'?' selected':'')+'>admin · เข้าได้ทุกที่</option></select></div>'
        +'<div class="f"><label>เป็นเซลล์คนไหน</label><select onchange="__laAddSet(\'salesId\',this.value)">'
          +'<option value="">— ไม่จำกัด —</option>'
          +lauSalesList().map(function(x){ return '<option value="'+esc(x.id)+'"'+(x.id===D.salesId?' selected':'')+'>'
            +esc(x.name||x.code||x.id)+'</option>'; }).join('')
        +'</select><div class="hint">ตั้งไว้ = เห็นเฉพาะเอเยนต์ของเซลล์คนนั้น</div></div></div>'
      +(D.role==='admin'
        ? '<div class="sect">สิทธิ์</div><div style="background:#FDF8F0;border:1px solid #F0E1C2;border-radius:14px;'
          +'padding:14px 16px;font-size:12.5px;color:#8A5A00;line-height:1.85">'
          +'<b>admin เข้าได้ทุกหน้าและแก้ได้ทุกอย่างอยู่แล้ว</b><br>ไม่ต้องเลือกสิทธิ์รายเมนู</div>'
        : '<div class="sect">สิทธิ์เข้าใช้งาน</div>'+lauPsetHTML('a')+'<div id="la-aperm">'+lauPermHTML(D,'a')+'</div>')
      +'<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px;padding-top:14px;border-top:1px solid #F1F4F8">'
        +'<button class="b" onclick="__laAddCancel()">ยกเลิก</button>'
        +'<button class="b pri" onclick="__laAddUser()">สร้างบัญชี</button></div></div>';
  }
  window.__laAddHint=function(){
    var el=document.getElementById('la-a-hint'); if(!el) return;
    var v=String((LAU.add&&LAU.add.u)||'').trim();
    if(!v){ el.innerHTML='แผนกจะเดาจากคำนำหน้าให้เอง — RSVN / TRANSFER / Pier / GSA'; return; }
    var g=laGuessDept({username:v,role:(LAU.add.role||'staff')});
    LAU.add.dept=g; var s=document.getElementById('la-a-d'); if(s) s.value=g;
    el.innerHTML='เดาแผนกจากชื่อได้เป็น <b style="color:#475569">'+esc(lauDeptT(g))+'</b> — เปลี่ยนเองได้ที่ช่องแผนก';
  };
  window.__laAddUser=function(){
    var D=LAU.add||{};
    var u=String(D.u||'').trim(), n=String(D.n||'').trim(), p=String(D.pw||'');
    if(!u){ lauToast('ต้องกรอก Username',1); return; }
    if(p.length<6){ lauToast('รหัสผ่านต้องยาวอย่างน้อย 6 ตัวอักษร',1); return; }
    var perms,editAreas;
    if(D.role==='admin'){ perms=LA_NAV.map(function(x){return x.v;}); editAreas=LA_AREAS.map(function(a){return a.k;}); }
    else { perms=D.perms.slice(); editAreas=D.edit.slice();
      if(!perms.length && !LAU_ASKOK){ lauAsk({t:'ยังไม่ได้เลือกสิทธิ์เลย',n:'บัญชีนี้จะล็อกอินได้ แต่เปิดหน้าไหนไม่ได้',ok:'สร้างบัญชีแบบนี้',warn:1},function(){ __laAddUser(); }); return; }
      perms=laPermSeal(perms.concat(D.acts||[])); }   /* §permExplicit · บัญชีใหม่ระบุครบตั้งแต่ต้น · §actPerm */
    var r=sx('POST','/api/users',JSON.stringify({username:u,name:n,password:p,role:D.role||'staff',
      dept:D.dept,perms:perms,editAreas:editAreas,salesId:D.salesId||''}),'application/json');
    if(r.status!==200){ lauToast((r.json&&r.json.error)||'เพิ่มผู้ใช้ไม่สำเร็จ',1); return; }
    LAU.add=null; window.__laTab='list'; __laLoadUsers(); lauToast('สร้างบัญชี '+u+' แล้ว');
  };

  /* ── §userRename (2026-10-14) · แก้ username / ชื่อที่แสดง ──
     owner "ขอให้แก้ชื่อ User ได้หน่อย" · เดิมสร้างแล้วแก้ชื่อไม่ได้ ต้องลบแล้วสร้างใหม่ (สิทธิ์หายหมด)
     ตรวจซ้ำ/ช่องว่างตั้งแต่พิมพ์ · เซิร์ฟเวอร์ตรวจซ้ำอีกชั้น
     เปลี่ยนชื่อตัวเอง (username) → session เดิมถูกตัด · ต้องเข้าใหม่ด้วยชื่อใหม่ จึงรีโหลดให้ */
  window.__laRename=function(id){
    var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u) return;
    LAU.ren=u;
    var w=document.getElementById('la-uwin'); var old=w.querySelector('#la-rmask'); if(old) old.remove();
    var d=document.createElement('div'); d.className='mask'; d.id='la-rmask';
    d.onclick=function(e){ if(e.target===d) d.remove(); };
    d.innerHTML='<div class="dlg sm"><div class="dh"><div><h3>แก้ชื่อผู้ใช้</h3>'
      +'<p>'+esc(u.username)+(u.name?(' ('+esc(u.name)+')'):'')+'</p></div>'
      +'<button class="ic" onclick="document.getElementById(\'la-rmask\').remove()">&#10005;</button></div>'
      +'<div class="db"><div class="f"><label>Username · ใช้ล็อกอิน</label>'
        +'<input id="la-r1" autocomplete="off" spellcheck="false" oninput="__laRenChk()"></div>'
        +'<div class="f"><label>ชื่อที่แสดง</label>'
        +'<input id="la-r2" autocomplete="off" placeholder="เว้นว่าง = ใช้ username" oninput="__laRenChk()">'
        +'<div class="hint" id="la-rmsg">&nbsp;</div></div></div>'
      +'<div class="df"><span></span><div style="display:flex;gap:8px">'
        +'<button class="b" onclick="document.getElementById(\'la-rmask\').remove()">ยกเลิก</button>'
        +'<button class="b pri" id="la-rgo" disabled onclick="__laRenSave()">บันทึกชื่อ</button></div></div></div>';
    w.appendChild(d);
    var a=document.getElementById('la-r1'), b=document.getElementById('la-r2');
    if(a){ a.value=u.username||''; } if(b){ b.value=u.name||''; }
    __laRenChk(); if(a){ a.focus(); a.select(); }
  };
  window.__laRenChk=function(){
    var u=LAU.ren; if(!u) return;
    var a=String((document.getElementById('la-r1')||{}).value||'').trim(), b=String((document.getElementById('la-r2')||{}).value||'').trim();
    var m=document.getElementById('la-rmsg'), go=document.getElementById('la-rgo');
    var dup=(LAU.rows||[]).some(function(x){ return x.id!==u.id && String(x.username).toLowerCase()===a.toLowerCase(); });
    var same=(a===u.username && (b||a)===(u.name||u.username));
    var ok=false, msg='';
    if(!a) msg='<span style="color:#B4392B">ต้องมี username</span>';
    else if(/\s/.test(a)) msg='<span style="color:#B4392B">username ห้ามมีช่องว่าง</span>';
    else if(a.length>60) msg='<span style="color:#B4392B">username ยาวเกิน 60 ตัวอักษร</span>';
    else if(dup) msg='<span style="color:#B4392B">username นี้มีคนใช้อยู่แล้ว</span>';
    else if(b.length>80) msg='<span style="color:#B4392B">ชื่อยาวเกิน 80 ตัวอักษร</span>';
    else if(same) msg='ยังไม่ได้เปลี่ยนอะไร';
    else { ok=true;
      msg=(a.toLowerCase()!==String(u.username).toLowerCase())
        ? ('<span style="color:#9A5B00">เปลี่ยน username แล้ว '+(lauIsMe(u)?'คุณ':esc(u.username))+' ต้องเข้าสู่ระบบใหม่ด้วย <b>'+esc(a)+'</b> · รหัสผ่านเดิม'
           +' · ถ้าเข้าผ่าน Authentik ชื่อต้องตรงกับใน Authentik · งานที่บันทึกไว้แล้วยังขึ้นชื่อเดิม</span>')
        : '<span style="color:#0F6E56">พร้อมบันทึก</span>'; }
    if(m) m.innerHTML=msg||'&nbsp;'; if(go) go.disabled=!ok;
  };
  window.__laRenSave=function(){
    var u=LAU.ren; if(!u) return;
    var a=String((document.getElementById('la-r1')||{}).value||'').trim(), b=String((document.getElementById('la-r2')||{}).value||'').trim();
    var r=sx('POST','/api/users/rename',JSON.stringify({id:u.id,username:a,name:b}),'application/json');
    if(r.status!==200||!r.json||!r.json.ok){ lauToast((r.json&&r.json.error)||('แก้ชื่อไม่สำเร็จ (HTTP '+r.status+')'),1); return; }
    var m=document.getElementById('la-rmask'); if(m) m.remove();
    if(r.json.self && r.json.renamed){
      lauToast('เปลี่ยน username เป็น '+a+' แล้ว · กำลังพาไปเข้าสู่ระบบใหม่');
      setTimeout(function(){ try{ location.reload(); }catch(_){} },1600); return; }
    LAU.ren=null; __laLoadUsers();
    lauToast(r.json.renamed?('เปลี่ยน '+u.username+' เป็น '+a+' แล้ว'):('แก้ชื่อของ '+a+' แล้ว'));
  };

  /* ── รหัสผ่าน ── */
  window.__laReset=function(id){
    var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u) return;
    LAU.pwd=u;
    var w=document.getElementById('la-uwin'); var old=w.querySelector('#la-wmask'); if(old) old.remove();
    var d=document.createElement('div'); d.className='mask'; d.id='la-wmask';
    d.onclick=function(e){ if(e.target===d) d.remove(); };
    d.innerHTML='<div class="dlg sm"><div class="dh"><div><h3>เปลี่ยนรหัสผ่าน</h3>'
      +'<p>'+esc(u.username)+(u.name?(' ('+esc(u.name)+')'):'')+'</p></div>'
      +'<button class="ic" onclick="document.getElementById(\'la-wmask\').remove()">&#10005;</button></div>'
      +'<div class="db"><div class="f"><label>รหัสผ่านใหม่</label>'
        +'<input type="password" id="la-w1" placeholder="อย่างน้อย 6 ตัวอักษร" oninput="__laPwChk()"></div>'
        +'<div class="f"><label>พิมพ์ซ้ำอีกครั้ง</label>'
        +'<input type="password" id="la-w2" placeholder="พิมพ์รหัสผ่านเดิมอีกครั้ง" oninput="__laPwChk()">'
        +'<div class="hint" id="la-wmsg">&nbsp;</div></div></div>'
      +'<div class="df"><span></span><div style="display:flex;gap:8px">'
        +'<button class="b" onclick="document.getElementById(\'la-wmask\').remove()">ยกเลิก</button>'
        +'<button class="b pri" id="la-wgo" disabled onclick="__laPwSave()">บันทึกรหัสผ่าน</button></div></div></div>';
    w.appendChild(d);
    var i=document.getElementById('la-w1'); if(i) i.focus();
  };
  window.__laPwChk=function(){
    var a=(document.getElementById('la-w1')||{}).value||'', b=(document.getElementById('la-w2')||{}).value||'';
    var m=document.getElementById('la-wmsg'), go=document.getElementById('la-wgo');
    var ok=false, msg='&nbsp;';
    if(a && a.length<6) msg='<span style="color:#B4392B">สั้นเกินไป · ต้องอย่างน้อย 6 ตัวอักษร</span>';
    else if(a && b && a!==b) msg='<span style="color:#B4392B">สองช่องไม่ตรงกัน</span>';
    else if(a && b && a===b){ msg='<span style="color:#0F6E56">ตรงกันแล้ว</span>'; ok=true; }
    if(m) m.innerHTML=msg; if(go) go.disabled=!ok;
  };
  window.__laPwSave=function(){
    var u=LAU.pwd; if(!u) return;
    var p=(document.getElementById('la-w1')||{}).value||'';
    var r=sx('POST','/api/users/password',JSON.stringify({id:u.id,password:p}),'application/json');
    if(r.status!==200){ lauToast((r.json&&r.json.error)||'เปลี่ยนรหัสไม่สำเร็จ',1); return; }
    var m=document.getElementById('la-wmask'); if(m) m.remove();
    lauToast('เปลี่ยนรหัสผ่านของ '+u.username+' แล้ว');
  };

  /* ── ลบผู้ใช้ ── */
  window.__laDelUser=function(id){
    var u=(LAU.rows||[]).filter(function(x){return x.id===id;})[0]; if(!u) return;
    if(lauIsMe(u)){ lauToast('ลบบัญชีตัวเองไม่ได้',1); return; }
    LAU.del=u;
    var w=document.getElementById('la-uwin'); var old=w.querySelector('#la-dmask'); if(old) old.remove();
    var d=document.createElement('div'); d.className='mask'; d.id='la-dmask';
    d.onclick=function(e){ if(e.target===d) d.remove(); };
    d.innerHTML='<div class="dlg sm"><div class="db" style="text-align:center;padding:26px 24px 20px">'
      +'<div style="width:48px;height:48px;border-radius:15px;background:#FBEDEB;color:#B4392B;display:flex;'
        +'align-items:center;justify-content:center;font-size:20px;margin:0 auto 12px">&#128465;</div>'
      +'<h3 style="font-size:15.5px;font-weight:800;margin:0 0 6px">ลบผู้ใช้นี้?</h3>'
      +'<p style="font-size:12.5px;color:#475569;margin:0;line-height:1.8"><b>'+esc(u.username)+'</b>'
        +(u.name?(' ('+esc(u.name)+')'):'')+' · '+esc(lauDeptT(u.dept))+'</p>'
      +'<p style="font-size:11.5px;color:#94A3B8;margin:10px 0 0;line-height:1.7">'
        +'ประวัติงานที่ผู้ใช้นี้เคยบันทึกไว้ยังอยู่ครบ · ลบเฉพาะบัญชีเข้าใช้งาน</p></div>'
      +'<div class="df" style="justify-content:center">'
        +'<button class="b" style="flex:1" onclick="document.getElementById(\'la-dmask\').remove()">ยกเลิก</button>'
        +'<button class="b dgr" style="flex:1" onclick="__laDelGo()">ลบบัญชี</button></div></div>';
    w.appendChild(d);
  };
  window.__laDelGo=function(){
    var u=LAU.del; if(!u) return;
    var r=sx('DELETE','/api/users?id='+u.id);
    if(r.status!==200){ lauToast((r.json&&r.json.error)||'ลบไม่สำเร็จ',1); return; }
    var m=document.getElementById('la-dmask'); if(m) m.remove();
    __laLoadUsers(); lauToast('ลบบัญชี '+u.username+' แล้ว');
  };
})();
