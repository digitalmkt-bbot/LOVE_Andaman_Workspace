/* ════════════════════════════════════════════════════════════════════════
   §opsPierCashClaims · petty cash claims (ตั้งเบิก) and refund matching on operation-backend
   ────────────────────────────────────────────────────────────────────────
   POST   /v1/pier-cash/{pier}/days/{date}/claims   {name, row_ids}      → {claim, day}
   GET    /v1/pier-cash/{pier}/claims                                    → {claims, totals}  every month (legacy pcClmAll)
   PATCH  /v1/pier-cash/claims/{id}                 {name}               → {claim}
   DELETE /v1/pier-cash/claims/{id}                                      → {claim, released, day}
   DELETE /v1/pier-cash/claims/{id}/rows/{row_id}                        → {claim, day}
   GET    /v1/pier-cash/{pier}/refund-match[?as_of=yyyy-mm-dd]           → {first_claim_date, units, refunds}

   Legacy kept the claims in the blob (po_cash_claims) and put `claim` on rows it held in the browser, so a
   claim lasted on one device and refund matching saw only the days loaded there. In ops mode:
     · a line's claim comes with the day ledger (46-ops-pier-cash.js legacyRow / applyDay)
     · the pier's claims of every month are read here and kept in pcClmArr() (what pcClmOn / pcClmList / pcClmAll read):
       legacy holds them all, and the home card "ยังไม่เลือกคนรับเงิน N รายการ · M บรรทัด" counts every month's
     · pcClmRows answers from the claim's server lines (the claim's days may not be loaded)
     · pcClmSave / pcClmDel / pcClmRename / pcClmUnline call the server and redraw from its answer
     · pcRefundMatch is built from the server's answer (it reads the pier's whole ledger)
   Legacy alerts are kept; a refused write is shown with alert(message) (the server's 409 texts are legacy's).
   Not wired here: the printed claim form (pcPrintClaim with an id) still uses the browser's rows.
   Legacy mode: every wrapper delegates to the captured original when !enabled().
   Classic script · loads after 46-ops-pier-cash.js, before 90-ops-boot.js.
   ════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O || !O.pierCash) return;
  var enc = encodeURIComponent, L = {};
  ['renderPierCash','pcClmRows','pcClmSave','pcClmDel','pcClmRename','pcClmUnline','pcRefundMatch'].forEach(function(n){ L[n] = window[n]; });
  function on(){ return !!(O.enabled && O.enabled()); }

  /* payee: row id -> {id, name} (the payee of a claimed line, from the claim's lines) · rcpt: claim id -> {with_payee, lines} (99-ops-pc-payees.js reads both) */
  var st = { months: {}, pendM: {}, failM: {}, lines: {}, refund: {}, refundOld: {}, pendR: {}, failR: {}, epoch: 0, payee: {}, rcpt: {} };
  function arr(){ return typeof window.pcClmArr === 'function' ? window.pcClmArr() : []; }
  function keep(){ try{ if(typeof window.pcKeep === 'function') window.pcKeep(); else if(typeof window.renderPierCash === 'function') window.renderPierCash(window._pcPier); }catch(_){} }
  /* §pcCalm · a read that lands draws once, after typing, and not at all when the page comes out the same */
  function landed(){ try{ if(typeof window.pcKeepSoon === 'function') window.pcKeepSoon(); else keep(); }catch(_){} }
  function guard(){ return !(typeof window.pcGuard === 'function') || window.pcGuard(); }
  function getClaim(id){ return typeof window.pcClmGet === 'function' ? window.pcClmGet(id) : null; }
  function mapClaim(c){ return { id: c.id, pier: c.pier, date: c.date, name: c.name || '', by: c.created_by || '', ts: c.created_at || '' }; }
  function dropClaim(id){ var a = arr(); for(var i = a.length - 1; i >= 0; i--) if(a[i] && a[i].id === id) a.splice(i, 1); (st.lines[id] || []).forEach(function(l){ delete st.payee[l.row_id]; }); delete st.lines[id]; delete st.rcpt[id]; }
  function putClaim(c){
    var a = arr(), m = mapClaim(c), hit = false;
    a.forEach(function(x, i){ if(x && x.id === c.id){ a[i] = m; hit = true; } });
    if(!hit) a.push(m);
    if(c.lines){
      st.lines[c.id] = c.lines;
      c.lines.forEach(function(l){ if(l.payee) st.payee[l.row_id] = l.payee; else delete st.payee[l.row_id]; });   // §pcRcpt: BE-2, the payee of each claimed line
    }
    if(c.receipts) st.rcpt[c.id] = c.receipts;
  }

  /* ── the pier's claims (every month) ───────────────────────────────── */
  /* §pcClmOne (2026-12-26) · one read of a pier's claims at a time. Every write makes this page read them again, and held
     changes are handed over in one go (70-ops-changes.js release): one window sent the same read 289 times within seconds
     (Railway 26 Dec 10:46 Thai) and every other request waited behind them. A write that lands while a read is under way
     now asks for ONE more read after it, shared by all of them. A read with no answer for CLM_WAIT_MS no longer holds
     the next one back (reads have no time limit). */
  var CLM_WAIT_MS = 20000, clmRun = {};
  function loadClaims(pier){
    var run = clmRun[pier];
    if(run && Date.now() - run.at < CLM_WAIT_MS){
      if(!run.next) run.next = run.p.then(function(){ return loadClaims(pier); });
      return run.next;
    }
    run = clmRun[pier] = { at: Date.now(), next: null, p: null };
    var free = function(ok){ if(clmRun[pier] === run) delete clmRun[pier]; return ok; };
    run.p = readClaims(pier).then(free, function(e){ free(); throw e; });
    return run.p;
  }
  function readClaims(pier){
    var k = pier, my = st.epoch;
    st.pendM[k] = true;
    return O.get('/v1/pier-cash/' + enc(pier) + '/claims').then(function(j){
      delete st.pendM[k];
      if(my !== st.epoch) return false;
      var a = arr();
      for(var i = a.length - 1; i >= 0; i--) if(a[i] && a[i].pier === pier) a.splice(i, 1);
      ((j && j.claims) || []).forEach(putClaim);
      st.months[k] = true; return true;
    }, function(e){
      delete st.pendM[k]; st.failM[k] = true;
      O.fail('Petty cash claims did not load', e); return false;
    });
  }
  function ensureClaims(){
    var p = window._pcPier; if(!p) return;
    var k = p;
    if(st.months[k] || st.pendM[k] || st.failM[k]) return;
    loadClaims(p).then(function(ok){ if(ok) landed(); });
  }
  window.renderPierCash = function(){
    var r = L.renderPierCash.apply(this, arguments);
    if(on()) ensureClaims();
    return r;
  };
  // every cash write (row, pull, claim) can change a claim's amount or status and every refund match
  O.onWrite(function(){
    /* §pcCalm · the refund match on screen stays until the new one lands (it showed empty in between: the
       "ค้างรับคืน" card and the refund lines blinked on every write anywhere in the system) */
    Object.keys(st.refund).forEach(function(k){ st.refundOld[k] = st.refund[k]; });
    st.epoch++; st.months = {}; st.refund = {}; st.failM = {}; st.failR = {};
    if(on() && /^pop-/.test(O.activeView() || '') && window._pcPier && window._pcYM){
      var p = window._pcPier;
      loadClaims(p).then(function(ok){ if(ok) landed(); });
    }
  });

  window.pcClmRows = function(pier, id){
    if(!on() || !st.lines[id]) return L.pcClmRows.apply(this, arguments);
    var SRC = { longtail: 'lt', park: 'pk', dock: 'dock' };
    return st.lines[id].map(function(l){
      return { ds: l.date, x: { id: l.row_id, txt: l.description || '', amt: +l.amount || 0, at: l.time || '', src: SRC[l.source] || '', claim: id, payee: l.payee || null } };
    });
  };

  /* ── writes ─────────────────────────────────────────────────────────── */
  function done(j){
    if(j && j.day && O.pierCash.applyDay) O.pierCash.applyDay(j.day);
  }
  function refused(e, c){
    alert((e && e.message) || 'Not saved');
    if(c && O.pierCash.loadCurrent) return O.pierCash.loadCurrent(c.p, c.d, true).then(keep);
  }

  window.pcClmSave = function(){
    if(!on()) return L.pcClmSave.apply(this, arguments);
    if(!guard() || !window._pcClmForm) return;
    var inp = document.getElementById('pc-clm-name');
    var name = String(inp ? inp.value : (window._pcClmForm.name || '')).replace(/\s+/g, ' ').trim();
    if(!name){ if(inp){ inp.classList.add('bad'); inp.focus(); } return; }
    var D = window.pcDay(window._pcPier, window._pcDate, false); if(!D) return;
    var ids = {}; window.pcClmPick().ok.forEach(function(x){ ids[x.id] = 1; });
    var rows = (D.out || []).filter(function(x){ return x && ids[x.id] && !window.pcClmOn(x); });
    if(!rows.length){ alert('Nothing to claim: the ticked lines are gone or already claimed.'); return; }
    var c = { p: window._pcPier, d: window._pcDate };
    return O.queue(function(){
      return O.post('/v1/pier-cash/' + enc(c.p) + '/days/' + enc(c.d) + '/claims', { name: name, row_ids: rows.map(function(x){ return x.id; }) });
    }).then(function(j){
      done(j);
      if(j && j.claim) putClaim(j.claim);
      window._pcClmForm = null; window._pcSel = {};
      if(j && j.claim && window._pcClmOpen) window._pcClmOpen[j.claim.id] = 1;
      O.wrote('pier'); keep();
    }, function(e){ return refused(e, c); });
  };

  window.pcClmDel = function(id){
    if(!on()) return L.pcClmDel.apply(this, arguments);
    if(!guard()) return;
    var c = getClaim(id); if(!c) return;
    if(!confirm('Remove this claim?\nThe lines stay in the ledger; only the claim is removed.')) return;
    return O.queue(function(){ return O.del('/v1/pier-cash/claims/' + enc(id)); }).then(function(j){
      done(j); dropClaim(id);
      if(window._pcClmOpen) delete window._pcClmOpen[id];
      O.wrote('pier'); keep();
    }, function(e){ return refused(e, { p: window._pcPier, d: window._pcDate }); });
  };

  window.pcClmRename = function(id){
    if(!on()) return L.pcClmRename.apply(this, arguments);
    if(!guard()) return;
    var c = getClaim(id); if(!c) return;
    var v = prompt('Claim name:', c.name || ''); if(v == null) return;
    v = String(v).replace(/\s+/g, ' ').trim(); if(!v || v === c.name) return;
    return O.queue(function(){ return O.patch('/v1/pier-cash/claims/' + enc(id), { name: v }); }).then(function(j){
      if(j && j.claim){ var keepLines = st.lines[id]; putClaim(j.claim); if(!j.claim.lines && keepLines) st.lines[id] = keepLines; }
      O.wrote('pier'); keep();
    }, function(e){ return refused(e, null); });
  };

  window.pcClmUnline = function(id, rowId){
    if(!on()) return L.pcClmUnline.apply(this, arguments);
    if(!guard()) return;
    var c = getClaim(id); if(!c) return;
    return O.queue(function(){ return O.del('/v1/pier-cash/claims/' + enc(id) + '/rows/' + enc(rowId)); }).then(function(j){
      done(j);
      if(j && j.claim) putClaim(j.claim);
      O.wrote('pier'); keep();
    }, function(e){ return refused(e, { p: window._pcPier, d: window._pcDate }); });
  };

  /* ── refund matching ────────────────────────────────────────────────── */
  function emptyMatch(){ return { claim: {}, rem: {}, list: [], res: {}, by: {}, U: {}, keys: [], urem: {}, uby: {}, c0: '' }; }
  function build(a){
    var M = emptyMatch();
    (a.units || []).forEach(function(u){
      M.U[u.key] = { k: u.key, ds: u.date, amt: u.amount, name: u.name || '', cid: u.claim_id || '', ts: u.created_at || '' };
      M.keys.push(u.key);
      M.urem[u.key] = u.left;
      M.uby[u.key] = (u.returned_by || []).map(function(b){ return { ref: b.ref_date, id: b.row_id, amt: b.amount }; });
    });
    (a.refunds || []).forEach(function(r){
      M.res[r.row_id] = { ds: r.date, amt: r.amount, days: (r.days || []).slice(), units: (r.covers || []).map(function(c){ return c.key; }),
        cov: (r.covers || []).map(function(c){ return { k: c.key, ds: c.date, name: c.name || '', amt: c.amount, full: c.full }; }),
        how: r.how, diff: r.diff, exact: r.exact };
    });
    M.keys.forEach(function(k){
      var d = M.U[k].ds;
      if(M.claim[d] == null){ M.claim[d] = 0; M.rem[d] = 0; M.list.push(d); }
      M.claim[d] += M.U[k].amt; M.rem[d] += M.urem[k];
      if(M.uby[k].length) M.by[d] = (M.by[d] || []).concat(M.uby[k]);
    });
    M.c0 = a.first_claim_date || '';
    return M;
  }
  window.pcRefundMatch = function(pier, upto){
    if(!on()) return L.pcRefundMatch.apply(this, arguments);
    var k = pier + '|' + (upto || '');
    if(st.refund[k]) return st.refund[k];
    if(!st.pendR[k] && !st.failR[k]){
      var my = st.epoch; st.pendR[k] = true;
      O.get('/v1/pier-cash/' + enc(pier) + '/refund-match', upto ? { as_of: upto } : undefined).then(function(a){
        delete st.pendR[k];
        if(my !== st.epoch) return;
        st.refund[k] = build(a || {}); delete st.refundOld[k]; landed();
      }, function(e){
        delete st.pendR[k]; st.failR[k] = true;
        O.fail('Refund matching did not load', e);
      });
    }
    return st.refundOld[k] || emptyMatch();      // until the server answers: the last answer (§pcCalm), never the browser's partial calculation
  };

  /* §pcPrintWait (2026-11-28) · the claim prints read the refund status from pcRefundMatch, which answers empty until the
     server's /refund-match is back, and every cash save empties it. Printing right after saving a refund row printed
     "ยังไม่ได้รับคืน" and no refunded amount. Until the answer is in, the print is not made: the read is started and
     the user is asked to press print again (printing later from a promise would be stopped by the popup blocker). */
  function matchReady(pier){
    var k = pier + '|';
    if(st.refund[k]) return true;
    delete st.failR[k];                 // a failed read is asked again here
    window.pcRefundMatch(pier);
    O.toast({ kind: 'neutral', title: 'กำลังโหลดสถานะเงินคืน', status: 'PRINT', sub: 'กดพิมพ์อีกครั้งในอีกสักครู่', dur: 4000 });
    return false;
  }
  L.pcPrintClaim = window.pcPrintClaim;
  if(typeof L.pcPrintClaim === 'function') window.pcPrintClaim = function(){
    if(on() && !matchReady(window._pcPier)) return;
    return L.pcPrintClaim.apply(this, arguments);
  };

  O.pierCashClaims = { state: st };
})();
