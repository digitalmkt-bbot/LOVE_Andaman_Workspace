/* ════════════════════════════════════════════════════════════════════════
   §opsParkBoard (2026-10-30) · Ticket Management's shared scratch board (lk-inbox §pkBoardShare, 2026-10-29)
   ────────────────────────────────────────────────────────────────────────
   GET  /v1/pier-office/park-board/{date}   → {date, text, updated_at, updated_by}
   PUT  /v1/pier-office/park-board/{date}   {text}   (empty text removes it; who and when are the server's)
   Legacy keeps the board in PIER_CFG.parkBoard[date] = {v, by, at} and saves it with poPersist(), which in ops mode does
   not send it, so every board stayed on one device. Here:
     · pkbGet: the day's board comes from the server (loaded once per day, then the open board is drawn again). Legacy's
       "move the device's own copy up" runs only once the server has answered that it has none, never before.
     · pkbPut: the typed sheet goes to the server 1 s after typing stops (0.2 s for the one-off move up); the device copy
       in localStorage stays as legacy's fallback. A refusal is a red toast; the text stays in the box.
     · pkbRec / pkbWho are legacy's: they read PIER_CFG.parkBoard[date], which only the server's answers fill.
   §pkBoardPier (2026-12-13): one board per pier and day. The open pier (_poPier) goes as ?pier=, and the answer names it.
     · Everything here is kept per slot = legacy's pkbSlot(date, pier): the date for Tub Lamu (whose boards the old ones
       are), "date@pier" for the others. So PIER_CFG.parkBoard and the device copies never mix two piers.
     · A server that does not name the pier in its answer still has one board for every pier: only Tub Lamu's is read
       from it and sent to it; another pier's board then stays on this device until the server can keep it.
   Classic script · after 32-ops-park.js, before 90-ops-boot.js.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;
  var L = { pkbGet: window.pkbGet, pkbPut: window.pkbPut };
  var HOME = 'tublamu';
  var loaded = {}, loading = {}, typed = {}, held = {}, timers = {}, sending = null;

  function enabled(){ return !!(O.enabled && O.enabled()); }
  function day(){ return (typeof _poDate !== 'undefined' && _poDate) || ''; }
  function pier(){ return (typeof _poPier !== 'undefined' && _poPier) ? String(_poPier) : HOME; }
  function slot(d, p){ return (!d || p === HOME) ? String(d || '') : (d + '@' + p); }
  function url(d, p){ return '/v1/pier-office/park-board/' + encodeURIComponent(d) + '?pier=' + encodeURIComponent(p); }
  function localKey(k){ return 'la_pk_board_' + k; }
  function local(k){ try{ return localStorage.getItem(localKey(k)) || ''; }catch(_){ return ''; } }
  function keepLocal(k, v){ try{ if(v) localStorage.setItem(localKey(k), v); else localStorage.removeItem(localKey(k)); }catch(_){} }
  function boards(){
    if(typeof PIER_CFG === 'undefined' || !PIER_CFG) return {};
    if(!PIER_CFG.parkBoard || typeof PIER_CFG.parkBoard !== 'object') PIER_CFG.parkBoard = {};
    return PIER_CFG.parkBoard;
  }
  /* true when the answer is this pier's own board: it names the pier, or it is Tub Lamu's from a server with one board */
  function own(res, p){ return !!res && (res.pier ? res.pier === p : p === HOME); }
  /* the server's answer → legacy's record. After a save the text is what was typed last (more may have been typed while
     it was out); who and when are the server's. */
  function apply(res, d, p){
    if(!res || !res.date) return;
    var k = slot(d, p), M = boards();
    if(!own(res, p)){ held[k] = true; delete M[k]; return; }   // not this pier's board: never shown here
    delete held[k];
    var v = typed[k] != null ? typed[k] : String(res.text || '');
    if(v) M[k] = { v: v, by: res.updated_by || '', at: res.updated_at || '' };
    else delete M[k];
  }
  function typing(){ var a = document.activeElement; return !!(a && a.classList && a.classList.contains('pkb-ta')); }
  function load(d, p){
    var k = slot(d, p);
    if(loading[k]) return loading[k];
    loading[k] = O.get(url(d, p)).then(function(res){
      apply(res, d, p); loaded[k] = true;
      if(held[k]) return;
      if(!(res && res.text) && local(k)) send(d, p, local(k), 200);   // legacy's one-off move up, now that the server said it has none
      else if(day() === d && pier() === p && !typing() && typeof window.renderPierPark === 'function') window.renderPierPark();
    }, function(e){ O.fail('Scratch board not loaded', e); })
      .finally(function(){ delete loading[k]; });
    return loading[k];
  }
  function send(d, p, v, wait){
    var k = slot(d, p);
    clearTimeout(timers[k]);
    timers[k] = setTimeout(function(){
      delete timers[k];
      var text = String(v || '');
      sending = O.queue(function(){ return O.call('PUT', url(d, p), { text: text }); })
        .then(function(res){ apply(res, d, p); }, function(e){ O.fail('Scratch board not saved', e); });
    }, wait);
  }

  window.pkbGet = function(){
    if(!enabled()) return L.pkbGet ? L.pkbGet.apply(this, arguments) : '';
    var d = day(), p = pier(); if(!d) return '';
    var k = slot(d, p);
    if(typed[k] != null) return typed[k];
    var r = boards()[k];
    if(r && typeof r === 'object') return String(r.v || '');
    if(!loaded[k]) load(d, p);
    return local(k);   // until the server answers: this device's copy, shown but not sent
  };
  window.pkbPut = function(v, migrate){
    if(!enabled()) return L.pkbPut ? L.pkbPut.apply(this, arguments) : undefined;
    var d = day(), p = pier(); if(!d) return;
    var k = slot(d, p);
    typed[k] = String(v || '');
    keepLocal(k, v);
    if(held[k]) return;   // the server has no board of this pier's yet: this device keeps it
    send(d, p, v, migrate ? 200 : 1000);
  };

  O.parkBoard = { load: function(d, p){ p = p || pier(); delete loaded[slot(d, p)]; return load(d, p); }, flush: function(){ return sending; } };
})();
