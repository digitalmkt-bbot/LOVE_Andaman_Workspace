/* ══════════════════════════════════════════════════════════════════════════
   §opsApi (2026-10-05) · operation-backend client · shared core
   ──────────────────────────────────────────────────────────────────────────
   Every operation-backend endpoint is wired from js/ops/*.js. This file is the
   plumbing they share:

     laOps.enabled()      on only when server.js is out of the picture
                          (LA_LEGACY_UNAVAILABLE) and a login token exists
     laOps.get/post/...   JSON in, JSON out · a refused call throws LaOpsError
                          carrying the server's {statusCode, message, code}
     laOps.bookingWrite   a booking write with If-Match: the version it read
                          goes out, the one it is answered with is kept
     laOps.queue(fn)      ONE write at a time, in order. Locks must exist on the
                          server before a booking draws from them, and a charter
                          boat must be deployed before the charter is saved.
                          Never call queue() from inside a queued fn (deadlock)
                          · use the un-queued helpers there.
     laOps.queueRead(fn)  a READ (or a sum nothing stores) that must come after the
                          writes already waiting: same order as queue(), but it is
                          not a save · no "Saving..." badge, no reload warning, and
                          a GET it starts is given up after 20 s (§readInLine)
     laOps.runBatch(ops)  several calls as one unit · if one fails, the ones
                          already done are undone in reverse (best effort)
     laOps.fail(title,e)  the server's message, to a person, as a red toast

   "Server first" (user's call, 2026-10-05): a write the server refuses must
   not stay on screen. Booking actions ask the server before touching local
   state. Bulk writers (commit, locks, Boat Operation) snapshot, run, sync,
   and restore the snapshot if the server says no.

   Load order: after js/booking/*.js, before 11-router.js. Classic script.
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';

  /* §opsTokHold (2026-11-29) · "หน้าตารางงานหน่วง" · enabled() is asked inside per-cell helpers (the ops wrappers of paCell,
     paRouteCode, paHasJob …): one roster draw asked sessionStorage ~10,000 times through the Storage.prototype shim of
     01-auth-sync.js, ~25% of the draw on a phone. A synchronous draw can wrap itself in laOps.tokenHold(fn): inside it the
     token is read once. Everywhere else, and after the draw, it is read fresh every time, as before. */
  var tokHold = 0, tokMemo = null;
  function readToken(){ try{ return sessionStorage.getItem('la_ops_token') || ''; }catch(_){ return ''; } }
  function token(){
    if(!tokHold) return readToken();
    if(tokMemo === null) tokMemo = readToken();
    return tokMemo;
  }
  function tokenHold(fn){
    if(!tokHold) tokMemo = null;
    tokHold++;
    try{ return fn(); } finally { tokHold--; if(!tokHold) tokMemo = null; }
  }
  function enabled(){ return !!window.LA_LEGACY_UNAVAILABLE && typeof window.laOpsFetch === 'function' && !!token(); }

  function LaOpsError(status, body, path){
    var msg = (body && (body.message || body.error)) || ('HTTP ' + status);
    var e = new Error(msg);
    e.name = 'LaOpsError'; e.status = status; e.code = (body && body.code) || ''; e.path = path || '';
    e.body = body || null;     // the whole answer · seats_short lists its days in body.short, boat_taken its blockers
    return e;
  }

  /* §btOneDraw (2026-11-28) · how many reads are on their way: bookingV2RedrawAfterLoad waits for them (a little) so a day's answers draw once */
  var readsOut = 0;
  function send(method, path, body, headers){
    if(method === 'GET'){ readsOut++; var left = false, leave = function(){ if(!left){ left = true; readsOut--; } };
      return send2(method, path, body, headers).then(function(r){ leave(); return r; }, function(e){ leave(); throw e; }); }
    return send2(method, path, body, headers);
  }
  /* §writeTimeout (2026-11-30) · a write had no time limit, and writes go one at a time (queue): on a weak signal one request
     that never answers held every later save behind "Saving..." (a check-in tick, the next cell) with nothing said. Now a
     write that has no answer after WRITE_TIMEOUT_MS is given up: its caller gets an error like any refusal (code 'timeout',
     the red toast says the change may not be saved) and the queue goes on. Reads keep no limit: they hold nobody, and a
     long report may take its time. Production writes answer in 0.1-1 s (Railway http log), so 60 s is only ever a dead line. */
  var WRITE_TIMEOUT_MS = 60000;
  function send2(method, path, body, headers){
    var opts = { method: method, headers: Object.assign({}, headers || {}) };
    if(body !== undefined){ opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    var ctl = null, timer = null, timedOut = false;
    /* §readInLine · a GET started by a queueRead() job stands in the write line, so it gets a limit too (READ_LINE_MS) */
    var limit = method !== 'GET' ? WRITE_TIMEOUT_MS : (inReadJob ? READ_LINE_MS : 0);
    if(limit && typeof AbortController === 'function'){
      ctl = new AbortController(); opts.signal = ctl.signal;
      timer = setTimeout(function(){ timedOut = true; try{ ctl.abort(); }catch(_){} }, limit);
    }
    var done = function(){ if(timer){ clearTimeout(timer); timer = null; } };
    return window.laOpsFetch(path, opts).then(function(r){
      if(r.status === 204){ done(); return { status: 204, ok: true, text: '' }; }
      return r.text().then(function(t){ done(); return { status: r.status, ok: r.ok, text: t }; });
    }).catch(function(e){
      done();
      if(!timedOut) throw e;
      if(method === 'GET'){ var re = new Error('The server did not answer in ' + Math.round(limit / 1000) + ' s'); re.name = 'LaOpsError'; re.status = 0; re.code = 'timeout'; re.path = method + ' ' + path; re.body = null; throw re; }
      var te = new Error('\u0e40\u0e0b\u0e34\u0e23\u0e4c\u0e1f\u0e40\u0e27\u0e2d\u0e23\u0e4c\u0e44\u0e21\u0e48\u0e15\u0e2d\u0e1a\u0e43\u0e19 ' + Math.round(WRITE_TIMEOUT_MS / 1000) + ' \u0e27\u0e34 (\u0e40\u0e19\u0e47\u0e15\u0e0a\u0e49\u0e32\u0e2b\u0e23\u0e37\u0e2d\u0e2b\u0e25\u0e38\u0e14) \u00b7 \u0e23\u0e32\u0e22\u0e01\u0e32\u0e23\u0e19\u0e35\u0e49\u0e2d\u0e32\u0e08\u0e22\u0e31\u0e07\u0e44\u0e21\u0e48\u0e16\u0e39\u0e01\u0e1a\u0e31\u0e19\u0e17\u0e36\u0e01 \u0e15\u0e23\u0e27\u0e08\u0e41\u0e25\u0e49\u0e27\u0e25\u0e2d\u0e07\u0e43\u0e2b\u0e21\u0e48');
      te.name = 'LaOpsError'; te.status = 0; te.code = 'timeout'; te.path = method + ' ' + path; te.body = null;
      throw te;
    });
  }
  function answer(res, method, path){
    if(res.status === 204) return null;
    var j = null; try{ j = res.text ? JSON.parse(res.text) : null; }catch(_){}
    if(!res.ok) throw LaOpsError(res.status, j, method + ' ' + path);
    return j;
  }
  /* §vanGuard (2026-11-05) · taking the outbound van off a booking the van already picked up (or after its date) is refused
     with 409 van_reason_required until a reason comes with it (header X-Van-Reason, URI-encoded). Every van command can meet it,
     so it is asked here, once per command, in legacy's words (bkVanAuditScan). Cancel keeps the van: the refusal goes on to the
     caller with e.declined, and nothing was changed. The van history lines themselves are the server's (kind van, tag Van). */
  function vanReasonAsk(e){
    var list = String(e.message || '').replace(/\n*Send the reason[\s\S]*$/, '');
    var r = null;
    try{ r = prompt(list + '\n\nType the reason to continue, or press Cancel to keep the van.', ''); }catch(_){ r = null; }
    return String(r || '').trim();
  }
  function call(method, path, body, headers){
    if(method !== 'GET') forgetShared();
    return send(method, path, body, headers).then(function(res){ return answer(res, method, path); }).catch(function(e){
      if(!e || e.status !== 409 || e.code !== 'van_reason_required' || (headers && headers['X-Van-Reason'])) throw e;
      var why = vanReasonAsk(e);
      if(!why){ e.declined = true; throw e; }
      return call(method, path, body, Object.assign({}, headers || {}, { 'X-Van-Reason': encodeURIComponent(why) }));
    });
  }

  /* §bootShare (2026-10-26) · the same GET asked again while the first is still on its way joins it instead
     of going out twice (at boot the catalogue and the fleet boats both asked for /v1/boats). Only while it is in
     flight: a GET made after the answer came always asks the server again. Callers share the answer's TEXT and
     each parses its own copy, so no caller sees another's edits. A write (any non-GET here) or a change-feed
     event detaches the GETs in flight, so a GET made after it is sent fresh. */
  var shared = {};
  function forgetShared(){ shared = {}; }
  function sharedGet(path){
    /* §readInLine · a read in the write line asks by itself: joining a GET already out would wait as long as that one does (no limit),
       and one joining this would be cut off with it */
    if(inReadJob) return send('GET', path).then(function(res){ return answer(res, 'GET', path); });
    var entry = shared[path];
    if(!entry){
      entry = shared[path] = { p: null };
      var done = function(){ if(shared[path] === entry) delete shared[path]; };
      entry.p = send('GET', path).then(function(res){ done(); return res; }, function(e){ done(); throw e; });
    }
    return entry.p.then(function(res){ return answer(res, 'GET', path); });
  }

  /* §bootLater (2026-10-26) · data the first screen does not need loads AFTER the boot's first draw, two
     requests at a time, instead of every adapter loading at once when its script runs. Production's log for
     one login: ~40 reads in 0.6 s, so reads that take 0.2 s alone waited up to 3 s for each other.
       laOps.later(name, fn, rank)  queue a load (fn returns a promise); a lower rank runs first
       laOps.later.start()      90-ops-boot.js, after the first draw: run the queue, two at a time
       laOps.later.now()        a screen is opened before the queue is through: run everything left at once
       laOps.later.whenDone(cb) cb once, when every queued load has finished (90-ops-boot.js redraws then)
     A load that fails is reported by its own adapter (O.fail) and counted as finished. If nothing starts the
     queue (no boot), it starts by itself 20 s after the first load is queued.
     §loadOnOpen (2026-10-28) · laOps.later(name, fn, rank, views): a load only some screens read waits until one
     of them is opened, so a login that never opens them never downloads it. `views` lists view ids; 'fl-*' is a
     prefix. start() and done() leave such loads out; open(view) runs the ones that view needs (and anything the
     queue still holds), now() runs all of them.
       laOps.later.open(view)   90-ops-boot.js, on opening a screen: resolves true when it started a load the
                                screen waited for (the boot then draws the screen again) */
  var later = (function(){
    var tasks = [], running = 0, started = false, waiting = [], fallback = null, MAX = 2, nextView = null;
    /* Vue Dashboard owns its API reads and does not consume the legacy money/fleet collections.
       Retain their loaders for other screens; do not run them just because Dashboard was opened. */
    function auto(t){
      var view = nextView === null ? activeView() : nextView;
      var scoped = typeof window.laPierScoped === 'function' && window.laPierScoped();
      return !t.views && (scoped || (view !== 'dashboard' && view !== 'dashboard-vue'));
    }
    function wants(t, view){
      return !!view && t.views.some(function(v){ return v === view || (v.slice(-1) === '*' && view.indexOf(v.slice(0, -1)) === 0); });
    }
    function done(){ return tasks.every(function(t){ return t.finished || !auto(t); }); }
    function settle(){
      if(!done()) return;
      var cbs = waiting; waiting = [];
      cbs.forEach(function(cb){ try{ cb(); }catch(_){} });
    }
    function run(t){
      if(t.p) return t.p;
      running++;
      t.p = Promise.resolve().then(t.fn).catch(function(e){
        try{ console.warn('[ops] background load ' + t.name + ' · ' + (e && e.message)); }catch(_){}
      }).then(function(){ t.finished = true; running--; pump(); settle(); });
      return t.p;
    }
    function pump(){ for(var i = 0; i < tasks.length && running < MAX; i++) if(!tasks[i].p && auto(tasks[i])) run(tasks[i]); }
    function start(){ if(fallback){ clearTimeout(fallback); fallback = null; } started = true; pump(); }
    function queueLoad(name, fn, rank, views){
      var t = { name: name, fn: fn, rank: rank == null ? 99 : rank, views: Array.isArray(views) && views.length ? views.slice() : null, p: null, finished: false }, i = tasks.length;
      while(i > 0 && tasks[i - 1].rank > t.rank) i--;
      tasks.splice(i, 0, t);
      if(!auto(t)) return;
      if(started) pump();
      else if(!fallback) fallback = setTimeout(start, 20000);
    }
    queueLoad.start = start;
    queueLoad.now = function(){ start(); return Promise.all(tasks.map(run)); };
    queueLoad.open = function(view){
      // nav's wrapper calls us before the DOM switches, so use the destination, not the old active item.
      nextView = view;
      start();
      var mine = tasks.filter(function(t){ return t.views && wants(t, view); });
      var selected = tasks.filter(function(t){ return auto(t) || mine.indexOf(t) >= 0; });
      var fresh = selected.some(function(t){ return !t.finished; });
      return Promise.all(selected.map(run)).then(function(){ return fresh; });
    };
    queueLoad.done = done;
    queueLoad.whenDone = function(cb){ if(done()) cb(); else waiting.push(cb); };
    queueLoad.names = function(){ return tasks.map(function(t){ return t.name + (t.finished ? ' ✓' : t.p ? ' …' : ''); }); };
    return queueLoad;
  })();

  /* §opsVersion (2026-10-09) · a booking write sends the version it read and keeps the one it is
     answered with. The server refuses a write from a stale copy with 409 stale_version and changes
     nothing; the booking is then reloaded (laOps.bookings.reload) so the screen shows what is there.
     Use it for: PATCH /v1/bookings/{id}, /confirm /approve /reject /cancel-weather /cancel /restore
     /partial-cancel /reschedule, PUT …/meals, and /upgrade (which bumps the version). NOT for the
     day-of writes (trip-ops, check-in, van groups, van stops, doc check, reconfirm): those neither
     check the version nor move it (API team, 2026-10-09) · they go through call() as they are. */
  /* §opsVersionMax (UI parity insurance, 2026-11-28) · the highest version this browser was answered with, per server booking id.
     A booking's version only goes up, so a copy that says less is older than one already seen. Several reads can put an older
     copy back after a write answered (a list or delta load merged unchecked, a pier-money read that crossed the write): the
     next write then sent it and was refused 409 stale_version ("you have version 2, it is now 3") although nobody else had
     written. The If-Match is never lower than the version this browser's own writes were answered with. */
  var maxVersion = {};
  function noteVersion(id, v){ if(id && v != null && Number.isFinite(+v) && !(maxVersion[id] >= +v)) maxVersion[id] = +v; }
  function bookingWrite(method, path, bk, body){
    var h = {}, vid = bk && (bk.opsId || null);
    if(bk && vid && maxVersion[vid] != null && (bk.opsVersion == null || +bk.opsVersion < maxVersion[vid])) bk.opsVersion = maxVersion[vid];
    if(bk && bk.opsVersion != null) h['If-Match'] = '"' + bk.opsVersion + '"';
    return call(method, path, body, h).then(function(j){
      if(j && j.version != null && j.id) noteVersion(j.id, j.version);
      if(bk && j && j.version != null && (!bk.opsId || j.id === bk.opsId)) bk.opsVersion = +j.version;
      return j;
    }, function(e){
      // after the caller's own refusal handling (rollback, form back) has run · that's all microtasks
      if(e && e.code === 'stale_version' && bk) setTimeout(function(){
        var B = window.laOps && window.laOps.bookings; if(B && B.reload) B.reload(bk.id);
      }, 0);
      throw e;
    });
  }

  function qs(params){
    var out = [];
    Object.keys(params || {}).forEach(function(k){
      var v = params[k];
      if(v === undefined || v === null || v === '') return;
      (Array.isArray(v) ? v : [v]).forEach(function(x){ out.push(encodeURIComponent(k) + '=' + encodeURIComponent(x)); });
    });
    return out.length ? '?' + out.join('&') : '';
  }

  /* §opsAnyway (2026-10-13) · the server refuses a risky action with 409 + a code and accepts the same
     request again with a flag once the person has agreed. send(extra) makes the call (extra holds the
     flags to add to the body or query); rules maps a refusal code to { flag, ask?(err) → question }.
     The question defaults to the server's own message. OK → resend with the flag; Cancel → the refusal
     goes on to the caller (e.declined), nothing was changed. preset = flags already agreed to. */
  function anyway(send, rules, preset){
    function once(extra){
      return send(extra).catch(function(e){
        var r = e && e.status === 409 && rules[e.code];
        if(!r || extra[r.flag]) throw e;
        var q = (typeof r.ask === 'function' ? r.ask(e) : '') || e.message;
        if(!confirm(q)){ e.declined = true; throw e; }
        var next = Object.assign({}, extra); next[r.flag] = true;
        return once(next);
      });
    }
    return once(Object.assign({}, preset || {}));
  }

  /* one write at a time · a failed job doesn't block the next one */
  var chain = Promise.resolve();
  var inQueue = 0;
  /* §writeTimeout · a save still waiting after SLOW_SAVE_MS says so on the badge, so "Saving..." that stays is explained */
  var SLOW_SAVE_MS = 8000, slowTimer = null, slowSave = false;
  function queue(fn){
    inQueue++; savingBadge();
    var p = chain.then(function(){ return fn(); });
    chain = p.catch(function(){});
    chain.then(function(){ inQueue--; slowReset(); savingBadge(); });
    return p;
  }
  /* §readInLine (2026-12-26) · owner, twice: "Saving... ใช้เวลานานกว่าปกติ" on Trip P&L with nothing being saved. Some reads stand in
     the write line on purpose, to read what was just saved (the day's van groups, fl_audit, a costing sum), and each was counted as a
     save: on a slow server the badge came up on whatever page was open (the today-unarranged popup reads the van groups on every
     page), and a GET has no time limit, so one that never answered kept the badge AND every later save waiting for good.
     queueRead(fn) keeps the order (after the writes already waiting, before the ones that follow) but is not a save: it is not
     counted (no badge, no reload warning), and a GET that fn starts is given up after READ_LINE_MS, so a save never waits longer
     than that behind a read. The reader gets the 'timeout' error like any failed read. */
  var READ_LINE_MS = 20000, inReadJob = false;
  function queueRead(fn){
    var p = chain.then(function(){ inReadJob = true; try{ return fn(); } finally { inReadJob = false; } });
    chain = p.catch(function(){});
    return p;
  }
  /* one save answered: the wait is counted afresh for the next one */
  function slowReset(){
    if(slowTimer){ clearTimeout(slowTimer); slowTimer = null; }
    if(slowSave){ slowSave = false; try{ var b = document.getElementById('laops-saving'); if(b){ b.textContent = 'Saving...'; b.style.background = '#1f2937'; } }catch(_){} }
  }
  /* writes still waiting: a reload now would lose them silently, so the browser is asked to confirm and a badge says so */
  function pending(){ return inQueue; }
  function savingBadge(){
    try{
      var el = document.getElementById('laops-saving');
      if(inQueue > 0 && !el && document.body){
        el = document.createElement('div'); el.id = 'laops-saving'; el.textContent = 'Saving...';
        el.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:99999;background:#1f2937;color:#fff;font:600 12px sans-serif;padding:6px 12px;border-radius:14px;opacity:.92;pointer-events:none';
        document.body.appendChild(el);
      } else if(inQueue <= 0 && el){ el.parentNode.removeChild(el); }
      if(inQueue > 0){
        if(!slowTimer && !slowSave) slowTimer = setTimeout(function(){
          slowTimer = null; if(inQueue <= 0) return;
          slowSave = true;
          var b = document.getElementById('laops-saving');
          if(b){ b.textContent = 'Saving... ใช้เวลานานกว่าปกติ'; b.style.background = '#B45309'; }
        }, SLOW_SAVE_MS);
      } else { if(slowTimer){ clearTimeout(slowTimer); slowTimer = null; } slowSave = false; }
    }catch(_){}
  }
  if(typeof window.addEventListener === 'function') window.addEventListener('beforeunload', function(ev){
    if(inQueue > 0){ ev.preventDefault(); ev.returnValue = 'Changes are still being saved.'; return ev.returnValue; }
  });

  /* ops: [{label, run: () => Promise<result>, undo?: (result) => Promise}] · sequential */
  function runBatch(ops){
    var done = [];
    var i = 0;
    function next(){
      if(i >= ops.length) return Promise.resolve(done.map(function(d){ return d.result; }));
      var op = ops[i++];
      return Promise.resolve().then(op.run).then(function(result){
        done.push({ op: op, result: result });
        return next();
      }, function(err){
        err.failedOp = op.label || '';
        // undo what already went through, newest first · an undo that fails is logged, not thrown
        var undos = done.slice().reverse().filter(function(d){ return typeof d.op.undo === 'function'; });
        return undos.reduce(function(p, d){
          return p.then(function(){ return d.op.undo(d.result); }).catch(function(u){
            try{ console.error('[ops] undo failed for ' + (d.op.label || '?') + ': ' + (u && u.message)); }catch(_){}
          });
        }, Promise.resolve()).then(function(){ throw err; });
      });
    }
    return next();
  }

  function toast(o){ try{ if(typeof laSaveToast === 'function') laSaveToast(o); }catch(_){} }
  function fail(title, err){
    if(err && err.declined && err.code === 'van_reason_required'){ toast({ kind: 'neutral', title: 'Van kept', status: 'INFO', sub: 'No reason given: nothing was changed', dur: 5000 }); return; }
    var m = (err && err.message) || String(err || 'unknown error');
    try{ console.warn('[ops] ' + title + ' · ' + m + (err && err.failedOp ? ' · at ' + err.failedOp : '')); }catch(_){}
    /* §embed403 · CS's embed token (Love Kingdom's Booking Calendar frame) reads the calendar and By-trip pages only, so a
       load those pages do not need is refused by design. The loads are skipped under the token; this catches any still
       missed, so a refusal the person cannot act on stays in the console instead of stacking red cards over the page. */
    if(window.__laEmbedToken && err && err.status === 403) return;
    toast({ kind: 'error', title: title, status: err && err.status ? ('HTTP ' + err.status) : 'ERROR', sub: m, dur: 9000 });
  }

  function clone(x){ return x == null ? x : JSON.parse(JSON.stringify(x)); }
  /* put an object's contents back without replacing the object · other code holds references */
  function restoreInPlace(target, snap){
    if(Array.isArray(target)){ target.length = 0; Array.prototype.push.apply(target, clone(snap) || []); return; }
    Object.keys(target).forEach(function(k){ delete target[k]; });
    Object.assign(target, clone(snap) || {});
  }

  /* a user is mid-edit → don't redraw under them.
     §busyVisible (2026-11-25, UI parity N7) · only an edit the person can see counts. A new booking left open on the
     Bookings page while another page is shown (legacy keeps the draft to come back to), a field still focused on a
     page they left (hidden with its view), a focused checkbox or radio: none of them is "mid-edit" on the page shown.
     Before, any of them made every repaint skip, and a page that shows "Loading…" until its server answer lands stayed
     on "Loading…" (Action Board, Vehicles, PR/PO, Operations report, Market data). */
  function shown(el){ return !!(el && el.isConnected && el.getClientRects && el.getClientRects().length); }
  /* §busyChrome (2026-11-26, UI parity N7/N1/gap 6) · a field in the app's frame (the sidebar's "Search menu..." box, the
     topbar) is never redrawn by a page, so it is no edit either. The menu search keeps focus after its × (clear.onclick
     focuses it again) or after typing a menu name; while it held focus every whenFree repaint waited for good: Action Board,
     Vehicles, PR/PO, Operations report stayed on "Loading…", the park month on its one-day fallback and Market data on
     "No daily data yet" (reproduced: dashboard day-detail dialog closed with ×, then any of those pages). */
  function frameField(el){ try{ return !!(el.closest && el.closest('.sidebar, .topbar')); }catch(_){ return false; } }
  function busy(){
    var a = typeof document !== 'undefined' ? document.activeElement : null;
    // Boat notes and slot labels are editable divs/spans saved on blur.
    if(a && a.isContentEditable && shown(a) && !frameField(a)) return true;
    if(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !/^(checkbox|radio|button|submit|reset)$/i.test(a.type || '') && shown(a) && !frameField(a)) return true;
    try{ if(typeof _bkV2 !== 'undefined' && _bkV2 && _bkV2.newBooking && typeof document !== 'undefined' && shown(document.getElementById('bkv2-host'))) return true; }catch(_){}
    return false;
  }
  /* run fn now when the person is not mid-edit, else as soon as they are done (the field loses focus, or the next
     1.5 s tick that finds them free). A repaint that lands while someone types is kept, not dropped: dropping it left
     the "Loading…" placeholder on screen for good. One pending call per fn. */
  var freeQ = [], freeTimer = null;
  function flushFree(){
    if(!freeQ.length || busy()) return;
    var q = freeQ; freeQ = [];
    if(freeTimer){ clearInterval(freeTimer); freeTimer = null; }
    q.forEach(function(fn){ try{ fn(); }catch(e){ console.warn('[ops] deferred redraw', e && e.message); } });
  }
  function whenFree(fn){
    if(typeof fn !== 'function') return;
    if(!busy()){ fn(); return; }
    if(freeQ.indexOf(fn) < 0) freeQ.push(fn);
    if(!freeTimer) freeTimer = setInterval(flushFree, 1500);
  }
  try{ document.addEventListener('focusout', function(){ setTimeout(flushFree, 0); }, true); }catch(_){}
  /* §redrawLater (2026-11-26, UI parity: Pier check-in 19 s) · a read that lands asks for the page to be drawn again. Pier check-in had
     seven such reads, each redrawing the whole sheet (~0.7 s each, back to back). redrawLater(name, view) draws window[name] ONCE for
     every ask that comes within the same moment (a timer of 40 ms; asks made while a draw runs join the next one), and only if the
     page on screen is still 'view' (when given) and nobody is typing (whenFree). */
  var laterT = {};
  function redrawLater(name, view){
    if(laterT[name]) return;
    laterT[name] = setTimeout(function(){
      delete laterT[name];
      if(view && activeView() !== view) return;
      whenFree(function(){ try{ if(typeof window[name] === 'function') window[name](); }catch(e){ try{ console.warn('[ops] redraw ' + name + ' failed', e); }catch(_){} } });
    }, 40);
  }
  /* placeholder while a view waits on operation-backend: spinner + label (css .la-ops-loading in 01-base.css) */
  function loadingHtml(label){
    var t = String(label == null ? 'Loading…' : label).replace(/[&<>"']/g, function(c){ return '&#' + c.charCodeAt(0) + ';'; });
    return '<div class="la-ops-loading" role="status" aria-live="polite"><span class="la-ops-loading-ring"></span><span>' + t + '</span></div>';
  }
  /* §loadingOver (2026-11-26, UI parity G17) · a screen waiting for the answer to a NEW choice (another range, another
     salesperson): an empty host gets the placeholder; a host still showing the previous choice keeps it (its buttons
     stay usable) under a loading line on top, so the old figures are never read as the new range's. The render that
     follows the answer rewrites the host and the line goes with it. */
  function loadingOver(host, label){
    if(!host) return;
    if(!host.firstChild){ host.innerHTML = loadingHtml(label); return; }
    var first = host.firstElementChild;
    if(first && first.getAttribute && first.getAttribute('data-ops-loading') === '1') return;
    var d = document.createElement('div');
    d.setAttribute('data-ops-loading', '1');
    d.innerHTML = loadingHtml(label);
    host.insertBefore(d, host.firstChild);
  }
  /* §skel · shimmer placeholder shaped like a page: o.kpis KPI cards, o.panels wide cards, then a
     table of o.rows × o.cols. The label is read out to screen readers only (css .la-skel* in 01-base.css). */
  function skeletonHtml(o){
    o = o || {};
    var t = String(o.label == null ? 'Loading…' : o.label).replace(/[&<>"']/g, function(c){ return '&#' + c.charCodeAt(0) + ';'; });
    function sk(w, h, more){ return '<span class="la-skel" style="width:' + w + ';height:' + h + 'px' + (more ? ';' + more : '') + '"></span>'; }
    function cards(n, tall){
      var h = '';
      for(var i = 0; i < n; i++) h += '<div class="la-skel-card"' + (tall ? ' style="min-width:250px;min-height:150px"' : '') + '>' + sk('46%', 9) + sk(tall ? '80%' : '58%', tall ? 12 : 20) + (tall ? sk('64%', 12) + sk('72%', 12) : '') + '</div>';
      return '<div class="la-skel-kpis">' + h + '</div>';
    }
    var cols = o.cols || 6, W = ['13%', '20%', '11%', '12%', '12%', '10%', '9%', '8%'], rows = '';
    for(var r = 0; r < (o.rows == null ? 8 : o.rows); r++){
      rows += '<div class="la-skel-tr">';
      for(var c = 0; c < cols; c++) rows += sk(W[c % W.length], 11, c === cols - 1 ? 'margin-left:auto' : '');
      rows += '</div>';
    }
    return '<div class="la-skel-wrap" role="status" aria-live="polite"><span class="la-skel-sr">' + t + '</span>'
      + (o.kpis ? cards(o.kpis) : '') + (o.panels ? cards(o.panels, true) : '')
      + (o.rows === 0 ? '' : '<div class="la-skel-table"><div style="padding:13px 15px">' + sk('22%', 13) + '</div>' + rows + '</div>')
      + '</div>';
  }
  function activeView(){ var el = document.querySelector('.nav-item.active[data-view]'); return el ? el.dataset.view : ''; }

  function ymd(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function shift(ds, days){ var d = new Date(ds + 'T00:00:00'); d.setDate(d.getDate() + days); return ymd(d); }
  function today(){ return ymd(new Date()); }

  /* §pickupOneParser (2026-11-24) · laOps.clock / pickupWindow / pickupText are the one pickup reader in
     00-ops-pickup.js (loaded just before this file): a typed time as HH:MM, a typed pickup as the server's three
     fields, the three fields back as legacy's text. Looked up when called, so a test that loads this file alone and
     never reads a pickup does not need it; one that does loads 00-ops-pickup.js first. */
  function pickupLib(){ return window.laOpsPickup; }
  function clock(text){ return pickupLib().clock(text); }
  function pickupWindow(text){ return pickupLib().pickupWindow(text); }
  function pickupText(start, end, atPier){ return pickupLib().pickupText(start, end, atPier); }

  /* Write listeners invalidate local caches after this tab saves. Change listeners receive
     the durable server event first, then the feed client invokes wrote('remote:…') so
     existing cache invalidators also refresh after someone else's save. */
  /* §changeOnly (2026-12-26) · a change row may say the ONE part of the record that changed (`only`, operation-backend migration 784);
     today 'reconfirm': a booking whose re-confirmation alone changed. On 26 Dec 15:15 about 100 re-confirms in 9 minutes made
     every open window read its lists again after each one (seat locks, availability, van days, ...: 430 → 1,560 requests a minute,
     the whole server at p50 3.4 s), though only the booking itself and By trip's re-confirm figure show it.
     Such a row is handed only to the listeners that said they show that part: onWrite(fn, {reconfirm:1}) / onChange(fn, {reconfirm:1}).
     Every other listener keeps what it holds. A word this file does not know, a row with no `only`, and every write of
     this window itself go to everyone, as before. */
  /* 'doc_check' (26 Dec 17:00-17:27: ~340 document-check ticks in 23 minutes, each one made every window read its lists again):
     the booking's document check alone changed. Shown by the booking itself, Travel Summary and Daily Report. */
  var ONLY_PARTS = { reconfirm: 1, doc_check: 1 };
  function onlyOf(change){
    var o = change && change.only;
    return (typeof o === 'string' && ONLY_PARTS[o] === 1 && change.kind === 'booking' && change.action === 'updated') ? o : '';
  }
  function shows(l, only){ return !only || !!(l.also && l.also[only] === 1); }
  var listeners = [], changeListeners = [];
  function onWrite(fn, also){ listeners.push({ fn: fn, also: also || null }); }
  function wrote(kind, only){
    only = (typeof only === 'string' && ONLY_PARTS[only] === 1 && /^remote:/.test(String(kind || ''))) ? only : '';
    forgetShared(); listeners.forEach(function(l){ if(!shows(l, only)) return; try{ l.fn(kind); }catch(_){} });
  }
  function onChange(fn, also){ changeListeners.push({ fn: fn, also: also || null }); }
  function changed(change){
    var only = onlyOf(change);
    lastChange = change || null; forgetShared(); changeListeners.forEach(function(l){ if(!shows(l, only)) return; try{ l.fn(change); }catch(_){} });
  }
  /* §remoteDays (2026-11-30) · owner: "ทำไมมันไปวาดด้วยกันทั้งหมด ทั้งๆที่มันแยกแท็บและหน้าต่างแล้ว". Every other person's save reaches
     every open window (~40) through /v1/changes, and wrote('remote:…') made each one drop ALL it held, whatever day the save was
     about (Railway 30 Nov 14:49-15:21 Thai: GET /v1/after-trip 371 times in 32 min). For a remote change that names its days
     (route_days, as touches() reads them) this answers those service dates, so a cache kept per day can drop only them; for
     this window's own writes, or a change that names no days, it answers null = drop everything, as before. */
  var lastChange = null;
  function writeDays(kind){
    if(!/^remote:/.test(String(kind || '')) || !lastChange) return null;
    var days = lastChange.route_days;
    if(!Array.isArray(days) || !days.length) return null;
    var out = [];
    for(var i = 0; i < days.length; i++){ var d = days[i] && days[i].service_date; if(!d || !/^\d{4}-\d{2}-\d{2}$/.test(String(d))) return null; if(out.indexOf(String(d)) < 0) out.push(String(d)); }
    return out;
  }
  /* §vanRefetchCalm (2026-11-28) · whether a /v1/changes event can change what a screen holds for `date`: its kind is in
     `kinds` and, when it names its days (route_days), one of them is `date`. A change that names no days (a van, a route)
     touches every day; no `date` asks about any day. Before this every save anywhere made each open tab read the van
     day again (GET /operations/van-jobs ~4/s in production, 2026-11-28), whatever the save was about. */
  var VAN_DAY_KINDS = { booking:1, van:1, van_day:1, van_stop:1, van_group:1, route:1, pickup_area:1, pickup_profile:1, config:1 };
  function touches(change, kinds, date){
    if(!change || !(kinds || VAN_DAY_KINDS)[change.kind]) return false;
    var days = change.route_days;
    if(!date || !Array.isArray(days) || !days.length) return true;
    return days.some(function(d){ return d && d.service_date === date; });
  }
  /* a write this tab made (not the feed's 'remote:…' echo of someone else's, which onChange already saw) */
  function ownWrite(kind){ return String(kind || '').indexOf('remote:') !== 0; }

  /* §keepTyping v2 (2026-11-29) · owner: "ต้องรอให้ระบบ Saving ก่อนแปปนึง ถึงจะสามารถทำอย่างอื่น หรือคีย์ข้อมูลอื่นต่อได้".
     A save's answer redraws the whole sheet (Daily Fleet Log flRenderDR, pier / van check-in) by replacing its innerHTML. The
     cell the person had already moved on to was thrown away with it: focus gone, what they were typing lost (Chrome even sends
     the half-typed figure). So people waited for "Saving..." to end before typing the next cell.
     While a cell of one of these sheets has focus we remember it; when a redraw takes it out of the page we put the focus
     (and what was typed, with the caret) into the same cell of the new sheet, and the typed figure is sent when the person
     leaves it. "The same cell" = the one new field with the same id / name / on* handlers / data-* (Daily Fleet Log cells
     carry date, boat and column in their onchange); no single match → nothing is done.
     v1 (PR 188, reverted by PR 189) did this on every screen and broke the new-booking form: its lead-name field redraws the
     form in its own onblur, which Chrome runs before focusout, so the click to the next field was undone ("John" + "Thai" →
     "JohnThai"). So now: ONLY the sheets in KEEP_HOSTS (never forms, dialogs, popups), and a field the person is leaving
     (click / touch elsewhere, Tab / Enter / Escape, focus moved) is never restored, whoever redraws in between. */
  /* §pcKeepType (2026-11-30) · + petty cash (เงินสดย่อย, #pc-host-<pier>): staff "พิมพ์ๆ แล้วมันก็ขึ้นเซฟวิ่งแล้วก็เด้งๆ" ·
     every save there redraws the whole page 3-5 times (day, month, claims, refund-match answers) */
  var KEEP_HOSTS = '#fl-dr-body, #piercheckin-host, #vancheckin-host, #landcheckin-host, [id^="pc-host-"]';
  var KEEP_NOT = 'form, dialog, [role="dialog"], .modal, .modal-overlay, .overlay, .popup, .drawer, #bkv2-host';
  function inSheet(el){
    try{ return !!(el.closest && el.closest(KEEP_HOSTS) && !el.closest(KEEP_NOT)); }catch(_){ return false; }
  }
  var KEEP_SKIP = /^(checkbox|radio|button|submit|reset|file|hidden|image|range|color|date|time|datetime-local|month|week)$/i;
  var keptEl = null, keptKey = '', leaveFrom = null;
  function fieldKey(el){
    if(!el || !el.attributes) return '';
    var parts = [];
    for(var i = 0; i < el.attributes.length; i++){
      var a = el.attributes[i], n = a.name;
      if(n === 'id' || n === 'name' || n === 'type' || /^on/.test(n) || /^data-/.test(n)) parts.push(n + '=' + a.value);
    }
    var hasOwn = parts.some(function(x){ return !/^type=/.test(x); });
    return hasOwn ? el.tagName + '|' + parts.sort().join('|') : '';
  }
  function keepable(el){
    return !!(el && /^(INPUT|TEXTAREA)$/.test(el.tagName) && !KEEP_SKIP.test(el.type || '') && !el.readOnly && !el.disabled && inSheet(el));
  }
  function sameFields(key, tag){
    var out = [];
    try{ document.querySelectorAll(tag).forEach(function(x){ if(fieldKey(x) === key && inSheet(x)) out.push(x); }); }catch(_){}
    return out;
  }
  /* the new field holds a figure the person typed but did not send yet: send it when they leave, as the old field would have */
  function sendOnLeave(el){
    if(el.__laKeepSend) return;
    el.__laKeepSend = true;
    var sent = false;
    el.addEventListener('change', function(){ sent = true; });
    el.addEventListener('blur', function(){
      if(sent || !el.isConnected || el.value === el.defaultValue) return;
      sent = true;
      try{ el.dispatchEvent(new Event('change', { bubbles: true })); }catch(_){}
    });
  }
  function keepRestore(){
    var old = keptEl, key = keptKey;
    if(!old || old.isConnected) return;
    keptEl = null; keptKey = '';
    if(leaveFrom === old){ leaveFrom = null; return; }   // the person is leaving it (click / Tab): its own blur handler redrew the form
    var a = document.activeElement;
    if(a && a !== document.body && a !== document.documentElement) return;   // the redraw (or the person) put focus somewhere on purpose
    var found = sameFields(key, old.tagName);
    if(found.length !== 1 || !shown(found[0])) return;
    var el = found[0];
    var typed = old.tagName !== 'SELECT' && old.value !== old.defaultValue;
    var sel = null;
    try{ sel = [old.selectionStart, old.selectionEnd]; }catch(_){ sel = null; }
    try{ el.focus({ preventScroll: true }); }catch(_){ try{ el.focus(); }catch(__){} }
    if(typed && el.value !== old.value){
      el.value = old.value;
      sendOnLeave(el);
    }
    if(sel && sel[0] != null && el.setSelectionRange){ try{ el.setSelectionRange(sel[0], sel[1]); }catch(_){} }
    keptEl = el; keptKey = key;
  }
  try{
    document.addEventListener('focusin', function(ev){
      var t = ev && ev.target;
      if(keepable(t)){ var k = fieldKey(t); if(k){ keptEl = t; keptKey = k; return; } }
      keptEl = null; keptKey = '';
    }, true);
    /* Chrome blurs a field as a redraw takes it out (focusout while it is still on the page), so "left" is told by the cause:
       a click / touch somewhere else, or Tab / Enter / Escape, made while that field had focus; or focus going straight to
       another element. Any other blur is kept for this moment only: the redraw's removal is seen right after it (observer below). */
    var markLeave = function(ev){
      var a = document.activeElement;
      if(!a || a !== keptEl) return;
      if(ev && ev.type !== 'keydown' && ev.target === a) return;   // a click inside the field itself moves the caret, it does not leave
      leaveFrom = a;
    };
    document.addEventListener('pointerdown', markLeave, true);
    document.addEventListener('mousedown', markLeave, true);
    document.addEventListener('touchstart', markLeave, true);
    document.addEventListener('keydown', function(ev){ if(/^(Tab|Enter|Escape)$/.test(ev.key || '')) markLeave(ev); }, true);
    document.addEventListener('focusout', function(ev){
      if(!ev || !keptEl || ev.target !== keptEl) return;
      if(leaveFrom === ev.target || ev.relatedTarget){ keptEl = null; keptKey = ''; leaveFrom = null; return; }
      var el = keptEl;
      setTimeout(function(){ if(keptEl === el && el.isConnected && document.activeElement !== el){ keptEl = null; keptKey = ''; } }, 0);
    }, true);
    if(typeof MutationObserver === 'function'){
      new MutationObserver(function(){ if(keptEl && !keptEl.isConnected) keepRestore(); })
        .observe(document.documentElement, { childList: true, subtree: true });
    }
  }catch(_){}

  window.laOps = {
    enabled: enabled, tokenHold: tokenHold, call: call, qs: qs, bookingWrite: bookingWrite,
    get: function(p, q){ return sharedGet(p + qs(q)); },
    readsOut: function(){ return readsOut; },
    later: later,
    post: function(p, b){ return call('POST', p, b === undefined ? {} : b); },
    patch: function(p, b){ return call('PATCH', p, b); },
    del: function(p){ return call('DELETE', p); },
    queue: queue, queueRead: queueRead, pending: pending, runBatch: runBatch, anyway: anyway,
    toast: toast, fail: fail, clone: clone, restoreInPlace: restoreInPlace,
    busy: busy, whenFree: whenFree, keepRestore: keepRestore, redrawLater: redrawLater, activeView: activeView, loadingHtml: loadingHtml, loadingOver: loadingOver, skeletonHtml: skeletonHtml,
    ymd: ymd, shift: shift, today: today, clock: clock, pickupWindow: pickupWindow, pickupText: pickupText,
    onWrite: onWrite, wrote: wrote, writeDays: writeDays, onChange: onChange, changed: changed, onlyOf: onlyOf, touches: touches, ownWrite: ownWrite, VAN_DAY_KINDS: VAN_DAY_KINDS,
    state: { loaded: false }
  };
})();
