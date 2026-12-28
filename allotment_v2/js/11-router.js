/* ══════════════════════════════════════════════════════════════════════════
   §router (2026-10-05) · hash routing · phase 1
   ──────────────────────────────────────────────────────────────────────────
   Before this, the page you were on lived only in the DOM (.nav-item.active
   + .view.active). Refresh fell back to Dashboard (or to the per-tab
   sessionStorage snapshot), Back/Forward did nothing, and no page could be
   linked to. Now the URL says which page is open:

     #/dashboard
     #/fl-maintenance
     #/po-panwa
     #/booking?tab=bytrip&date=2026-10-05&route=r3
     #/booking?citytour=1&tab=cal

   Path = the nav item's data-view (the same names nav() already switches on).
   Hash rather than /paths: the app is one static HTML file, and real paths
   would need server rewrites.

   How it hooks in (nothing else had to change for the 71 sidebar items and the
   ~52 nav(document.querySelector(...)) jump buttons):
     · window.nav is wrapped · after a page switch the URL is written with
       history.pushState (pushState fires no hashchange, so no loop)
     · window.bookingV2Render is wrapped · keeps tab/date/route in the URL
       (tab change = new history entry, date stepping = replace, so Back
       doesn't walk through every day you clicked past)
     · hashchange/popstate (Back/Forward, typed or pasted URL) → laRouter.go
     · boot · _laRestoreView (01-auth-sync, 850ms after perms settle) asks
       laRouter for the URL the page was OPENED with, captured below at load,
       because laApplyPerms may already have clicked a fallback page by then

   Permissions: a URL for a page this account can't open is ignored and the URL
   is put back to the current page. That's UX only · the server is the wall.

   §backStep (2026-12-28) · owner: "ให้สามารถกดกลับไปที่หน้าที่เรามาได้ไหม" · one press of the browser's Back = one step of the person:
     · a jump that opens a page and then a tab / a booking on it (Dashboard → a booking) is one entry, not two
     · the New / Edit booking form has an entry of its own · Back closes the form (asking first when it holds typed data)
       instead of leaving the Booking page. history.state.laForm = the address the form was opened from
     · a jump to another day on By trip (popup, "Go to …") can be stepped back from · stepping day by day still replaces
     · going back to a page puts its scroll back where it was

   Embed mode (10-embed.js · ?embed=1) owns its own landing · router stays off.
   Load order: last <script> in <body> · classic script, no defer/async/module.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  if(window.__laEmbed) return;
  if(!window.history || typeof history.pushState !== 'function') return;

  var TAB_OK = ['cal','bytrip','all','locks','approvals','cancel'];
  var RX_DATE = /^\d{4}-\d{2}-\d{2}$/;
  var RX_ROUTE = /^[A-Za-z0-9_-]{1,40}$/;
  var RX_DETAIL = /^[A-Za-z0-9_.:-]{1,80}$/;   // §vcBack · a booking id (BK-…, b2c_LOV-…, lg_…)

  var booted = false;          // until boot, URL writes replace (no junk history entries)
  var applying = false;        // inside go() · syncs must not push
  var initialHash = location.hash || '';

  function bk(){ return (typeof _bkV2 !== 'undefined' && _bkV2) ? _bkV2 : (window._bkV2 || null); }

  /* '#/booking?tab=bytrip&date=…' → {view, params} · null if not a route */
  function parse(h){
    h = String(h == null ? location.hash : h);
    if(h.indexOf('#/') !== 0) return null;
    var s = h.slice(2), q = '', i = s.indexOf('?');
    if(i >= 0){ q = s.slice(i + 1); s = s.slice(0, i); }
    var view = decodeURIComponent(s).replace(/\/+$/, '');
    if(!view || !/^[a-z0-9-]+$/i.test(view)) return null;
    if(view === 'dashboard-vue') view = 'dashboard';   // Vue is now the only Dashboard, with the original permission key
    var params = {};
    try{ new URLSearchParams(q).forEach(function(v, k){ params[k] = v; }); }catch(_){}
    return { view: view, params: params };
  }

  function build(r){
    var q = [];
    Object.keys(r.params || {}).forEach(function(k){
      var v = r.params[k];
      if(v != null && v !== '') q.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
    });
    return '#/' + r.view + (q.length ? '?' + q.join('&') : '');
  }

  /* what the screen shows right now, as a route */
  function current(){
    var el = document.querySelector('.nav-item.active[data-view]');
    if(!el) return null;
    var r = { view: el.dataset.view, params: {} };
    if(r.view === 'booking'){
      if(el.dataset.citytour === '1') r.params.citytour = '1';
      if(el.dataset.lavoya === '1') r.params.lavoya = '1';   /* §lavoyaPage */
      var b = bk();
      if(b){
        if(b.tab && b.tab !== 'cal') r.params.tab = b.tab;
        if(b.tab === 'bytrip' && b.filterDate) r.params.date = b.filterDate;
        if(b.filterRoute) r.params.route = b.filterRoute;
        if(b.detailId && RX_DETAIL.test(String(b.detailId))) r.params.detail = String(b.detailId);   // §vcBack
      }
    }
    return r;
  }

  /* ── §backStep ── */
  var inputAt = 0;            // last press / key of the person
  var pageAt = 0, pageFrom = '';   // last page switch written to history, and the address before it
  var jumping = false;        // inside a jump to another day
  var leaving = false;        // the form is closing because Back was pressed
  var settling = false;
  var pos = {};               // address → where the page was scrolled when it was left
  if(typeof document.addEventListener === 'function') ['pointerdown', 'touchstart', 'keydown'].forEach(function(ev){
    document.addEventListener(ev, function(){ inputAt = Date.now(); }, { capture: true, passive: true }); });

  function draft(){ var b = bk(); return (b && b.newBooking) || null; }
  function formOn(){ return !!draft() && !!document.querySelector('.nav-item.active[data-view="booking"]'); }
  function hState(){ return history.state || {}; }
  function urlOf(hash){ return location.pathname + location.search + hash; }
  function pageOf(hash){ var r = parse(hash); return r ? [r.view, r.params.citytour || '', r.params.lavoya || ''].join('|') : ''; }
  // the app itself is still finishing the jump that switched the page (the person pressed nothing since)
  function sameJump(){ return !!pageAt && inputAt <= pageAt && Date.now() - pageAt < 8000; }
  function jump(){ jumping = true; setTimeout(function(){ jumping = false; }, 0); }

  /* the form has closed · runs after the code that closed it is done, as that may open another page */
  function settle(){
    if(settling) return;
    settling = true;
    setTimeout(function(){
      settling = false;
      var from = hState().laForm, back = leaving;
      leaving = false;
      if(!from || draft()) return;
      var r = current(), cur = r ? build(r) : location.hash;
      if(back || cur === from){ history.back(); return; }      // the page under the form is where we are · no second entry for it
      var f = parse(from), d = r && r.params.detail;
      var overList = d && f && f.view === 'booking' && !f.params.detail && (f.params.tab || 'cal') === (r.params.tab || 'cal');
      history.replaceState(overList ? { laDetail: d } : null, '', urlOf(cur));
    }, 0);
  }

  /* true = the form's entry took care of it */
  function writeForm(hash){
    var from = hState().laForm;
    if(from && !draft()){ history.replaceState({ laForm: from }, '', urlOf(hash)); settle(); return true; }
    if(!formOn() || applying) return false;
    if(from) history.replaceState({ laForm: from }, '', urlOf(hash));
    else if(sameJump()) history.replaceState({ laForm: pageFrom }, '', urlOf(hash));
    else {
      from = location.hash;
      history.pushState({ laForm: from }, '', urlOf(hash));
      if(pageOf(from) !== pageOf(hash)){ pageAt = Date.now(); pageFrom = from; }
    }
    return true;
  }

  function remember(key){
    try{
      var m = document.querySelector('main');
      pos[key] = { inner: typeof _laScrollSnap === 'function' ? _laScrollSnap() : [], sc: m ? m.scrollTop : 0, scw: window.scrollY || 0,
        mark: typeof bookingV2ListMark === 'function' ? bookingV2ListMark() : null };
    }catch(_){}
  }
  function restore(key){
    var p = pos[key]; if(!p) return;
    if(p.mark && bk() && typeof window.bookingV2ListBack === 'function'){ bk().listMark = p.mark; window.bookingV2ListBack(); return; }
    var t0 = Date.now(), put = function(){
      if(location.hash !== key || inputAt > t0 || (typeof _laUserMoveAt !== 'undefined' && _laUserMoveAt > t0)) return;
      try{
        var m = document.querySelector('main'); if(m && p.sc) m.scrollTop = p.sc;
        if(p.scw) window.scrollTo(0, p.scw);
        if(typeof _laScrollBack === 'function') _laScrollBack(p.inner);
      }catch(_){}
    };
    put();
    [80, 250, 600, 1200].forEach(function(ms){ setTimeout(put, ms); });   // the page may still be drawing
  }

  function write(hash, push, st){
    if(booted && writeForm(hash)) return;
    if(hash === location.hash) return;
    var url = urlOf(hash);
    if(pageOf(hash) !== pageOf(location.hash)){
      st = null;                                               // a booking opened from another page · the entry below is not its list
      if(push && booted && !applying){ pageAt = Date.now(); pageFrom = location.hash; }
    }
    else if(sameJump()) push = false;
    else if(jumping) push = true;
    try{
      if(push && booted && !applying) history.pushState(st || null, '', url);
      else history.replaceState((st && !st.fresh) ? st : null, '', url);   // §vcBack · a fresh mark only on an entry of its own
    }catch(_){}
  }

  function sync(push){ var r = current(); if(r) write(build(r), push); }

  function findNav(r){
    var sel = '.nav-item[data-view="' + r.view.replace(/"/g, '') + '"]';
    if(r.view === 'booking'){
      var want = r.params.citytour === '1', wantLv = r.params.lavoya === '1';
      var all = document.querySelectorAll(sel);
      for(var i = 0; i < all.length; i++){ if((all[i].dataset.citytour === '1') === want && (all[i].dataset.lavoya === '1') === wantLv) return all[i]; }
    }
    return document.querySelector(sel);
  }

  /* booking URL params → _bkV2 · only validated values reach state */
  function applyBookingParams(p){
    var b = bk(); if(!b) return;
    var tab = String(p.tab || 'cal').toLowerCase();
    // §vue1open · state goes through js/shared/laOpenBooking.js like every other jump-in
    laBookingState({
      tab: TAB_OK.indexOf(tab) >= 0 ? tab : 'cal',
      date: (p.date && RX_DATE.test(p.date)) ? p.date : undefined,
      route: (p.route && RX_ROUTE.test(p.route)) ? p.route : null
    });
    /* §vcBack · Forward (or a reload) onto an open booking · the ops layer reads it from the server if this browser lacks it.
       A pier-scoped login only gets a booking of its own pier (same check as bookingV2OpenDetail) */
    if(p.detail && RX_DETAIL.test(p.detail)){
      var ok = true;
      try{ if(typeof laPierScoped === 'function' && laPierScoped()){
        var x = (typeof SB_BOOKINGS !== 'undefined' ? SB_BOOKINGS : []).find(function(q){ return q && q.id === p.detail; });
        ok = !!(x && typeof laBkOk === 'function' && laBkOk(x));
      } }catch(_){ ok = false; }
      if(ok) b.detailId = p.detail;
    }
  }

  /* open the page a route names · false if it can't (unknown / not allowed) */
  function go(r){
    if(!r) return false;
    var el = findNav(r);
    if(!el || el.style.display === 'none') return false;
    if(typeof window.laAllowed === 'function' && !window.laAllowed(r.view)) return false;
    applying = true;
    var same = false;
    try{
      var cur = current();
      var wasDetail = !!(bk() && bk().detailId);   // §vcBack
      if(cur) remember(build(cur));
      if(wasDetail && r.view !== 'booking') bk().detailId = null;   // stepped back out of it · the next visit starts at the list
      if(r.view === 'booking' && !(hState().laForm && draft())) applyBookingParams(r.params);   // back onto the open form · keep what was typed
      same = !!cur && cur.view === r.view && el.classList.contains('active');
      // same page, only booking params changed → re-render in place, don't reset the page
      if(same && r.view === 'booking' && typeof window.bookingV2Render === 'function'){
        window.bookingV2Render();
        /* §vcBack · Back out of a booking → the list goes back to the row it was opened from */
        if(wasDetail && !bk().detailId && typeof window.bookingV2ListBack === 'function') window.bookingV2ListBack();
        else if(bk().detailId && !wasDetail){ try{ document.querySelector('main') && document.querySelector('main').scrollTo({top:0}); window.scrollTo({top:0}); }catch(_){} }
      }
      else if(!same) window.nav(el);
    }catch(e){ try{ console.error('[router] go failed:', e); }catch(_){} }
    finally{ applying = false; }
    sync(false);
    if(!same) restore(location.hash);
    return true;
  }

  function onUrl(){
    if(!booted) return;
    var r = parse();
    if(!r) return;                     // a plain #anchor · not ours
    pageAt = 0;
    var cur = current(), from = hState().laForm;
    /* Back pressed on the form · keep its entry while the form asks, then step back for real once it is closed */
    if(formOn() && !from){
      history.pushState({ laForm: location.hash }, '', urlOf(build(cur)));
      if(!draft()._savingTransfer && !document.getElementById('bkv2-confirm-modal')) window.bookingV2CloseNewBooking(function(){ leaving = true; settle(); });
      return;
    }
    if(from && !draft() && cur && build(cur) === from){ settle(); return; }   // Forward onto a form that is closed
    if(cur && build(cur) === build(r)) return;
    if(!go(r)) sync(false);            // refused → put the URL back to what's on screen
  }

  /* ── hooks ── */
  function wrapNav(){
    if(typeof window.nav !== 'function' || window.nav.__laRouted) return;
    var orig = window.nav;
    var w = function(el){
      var before = document.querySelector('.nav-item.active');
      if(booted && !applying && el !== before) remember(location.hash);
      // finally · nav() flips .active before it renders, so a render that throws
      // still leaves the user on the new page · the URL must follow either way
      try{ return orig.apply(this, arguments); }
      finally{
        var after = document.querySelector('.nav-item.active');
        if(after !== before || !location.hash) sync(true);
      }
    };
    w.__laRouted = true;
    window.nav = w;
  }

  function wrapBooking(){
    if(typeof window.bookingV2Render !== 'function' || window.bookingV2Render.__laRouted) return;
    var orig = window.bookingV2Render;
    var w = function(){
      try{ return orig.apply(this, arguments); }
      finally{ try{
        var act = document.querySelector('.nav-item.active[data-view="booking"]');
        if(act && !applying){
          var was = parse(), r = current();
          var tabWas = (was && was.view === 'booking') ? (was.params.tab || 'cal') : null;
          var tabNow = (r && r.params.tab) || 'cal';
          /* §vcBack · opening a booking is its own history entry, so the browser's Back closes it (back to the list, same
             place) instead of leaving the Booking tab. history.state.laDetail marks that entry for "Back to list". */
          var dWas = (was && was.view === 'booking') ? (was.params.detail || '') : '';
          var dNow = (r && r.params.detail) || '';
          var openD = !!dNow && dNow !== dWas && !dWas;
          var keepSt = (dNow && history.state && history.state.laDetail === dNow) ? { laDetail: dNow } : null;
          write(build(r), tabWas !== tabNow || openD, dNow ? (openD ? { laDetail: dNow, fresh: 1 } : keepSt) : null);
        }
      }catch(_){} }
    };
    w.__laRouted = true;
    window.bookingV2Render = w;
  }

  /* jumps to a day · each may redraw By trip in place */
  function wrapJump(name){
    var orig = window[name];
    if(typeof orig !== 'function') return;
    window[name] = function(){ jump(); return orig.apply(this, arguments); };
  }

  wrapNav();
  wrapBooking();
  wrapJump('laOpenBooking');
  wrapJump('bookingV2GoBooking');
  window.addEventListener('hashchange', onUrl);
  window.addEventListener('popstate', onUrl);

  /* ── boot · called from _laRestoreView ──
     returns the route the page was opened with (once), or null */
  function takeInitial(){
    var r = parse(initialHash);
    initialHash = '';
    return r;
  }
  function live(){ booted = true; if(hState().laForm) try{ history.replaceState(null, '', location.href); }catch(_){} }   // reloaded on a form · it is gone
  function boot(){ if(booted) return; live(); sync(false); }

  /* fallback · if _laRestoreView never runs (e.g. auth path changes), still go live */
  setTimeout(function(){
    if(booted) return;
    var r = takeInitial();
    live();
    if(!(r && go(r))) sync(false);
  }, 4000);

  window.laRouter = {
    parse: parse, build: build, current: current, go: go,
    applyBookingParams: applyBookingParams,
    takeInitial: takeInitial, boot: boot, sync: sync, jump: jump
  };
})();
