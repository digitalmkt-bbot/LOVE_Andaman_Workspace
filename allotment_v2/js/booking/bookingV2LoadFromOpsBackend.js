// Operation-backend booking query cache. Booking pages load only their visible
// date/month; they never bootstrap a broad operational window.
var _opsBookingRanges = Object.create(null), _opsBookingRangeLoads = Object.create(null);
// §calSkel · _opsBookingSeen survives a write's cache drop (its bookings stay in SB_BOOKINGS), so
// only a range that has never loaded shows a skeleton; _opsBookingFailed = its last load failed.
var _opsBookingSeen = Object.create(null), _opsBookingFailed = Object.create(null);
function _opsBookingYMD(d){
  if(typeof bookingV2LocalYMD==='function') return bookingV2LocalYMD(d);
  var y=d.getFullYear(), m=String(d.getMonth()+1).padStart(2,'0'), day=String(d.getDate()).padStart(2,'0');
  return y+'-'+m+'-'+day;
}
function _opsBookingMonthRange(month){
  var d=new Date(month+'-01T00:00:00'), from=_opsBookingYMD(d);
  d.setMonth(d.getMonth()+1); d.setDate(0);
  return {from:from,to:_opsBookingYMD(d)};
}
/* The key has no page size: a range is always loaded to its end, so the limit only sizes the pages. A load made with
   limit 500 satisfies the same range asked with 100 (it used to be fetched twice). */
function _opsBookingRangeKey(o){ var k=[o.routeId||'',o.from||'',o.to||'']; if(o.agentId) k.push(o.agentId); return k.join('|'); }
/* Page size: the booking list allows up to 5000 (src/routes/operations.ts); 1000 keeps one response modest and covers a
   busy month in one request. A caller may ask for more, never less. */
var OPS_BOOKING_PAGE=1000;
/* §deltaRefresh · when a range last finished loading (an ISO instant, early by a safety margin), so a refresh can ask the
   server only for what changed since (GET /v1/bookings?updated_since=) instead of paging the whole range again. */
var _opsBookingStamp = Object.create(null);
/* parity G2/G3 (2026-11-26) · legacy's SB_BOOKINGS is in booking-id order (relLoad: sb_bookings by its key), code unit by code unit:
   "BK-26090051-W2SC" … "BK-26112867-K0VH", then Love Kingdom's "b2c_LOV-…". Every day list that walks SB_BOOKINGS (van check-in's
   "ยังไม่จัดรถ" rows, Insurance) is drawn in that order. Loaded here range by range, the array was in load order instead (a month
   loaded first, its B2C rows on top). Kept in legacy's order after each merge. */
function bookingV2LegacyOrder(a,b){ var x=String((a&&a.id)||''), y=String((b&&b.id)||''); return x<y?-1:(x>y?1:0); }
function _opsBookingMerge(mapped){
  var at=Object.create(null);
  SB_BOOKINGS.forEach(function(b,i){ at[b.opsId||b.id]=i; });
  mapped.forEach(function(b){
    var k=b.opsId||b.id, i=at[k];
    var O=window.laOps;   /* §ckFresh · a check-in answered in the last seconds beats this copy (it may have been read before the tick) */
    if(i===undefined){ at[k]=SB_BOOKINGS.length; SB_BOOKINGS.push(b); if(O&&O.ckFreshReapply) O.ckFreshReapply(b); return; }
    // §vanKeep · the booking API has no van fields; keep the ones the van-groups load put on
    var V=window.laOps&&window.laOps.vans, kept=V&&V.take?V.take(SB_BOOKINGS[i]):null;
    /* §opsVersionRace (UI parity insurance, 2026-11-28) · as mergeInto: a copy older than the one already applied (a range or delta
       load that crossed a write) changes nothing, else its version went back and the next write was refused 409 stale_version */
    var cur=SB_BOOKINGS[i];
    if(cur && cur.opsVersion!=null && b.opsVersion!=null && +b.opsVersion < +cur.opsVersion) return;
    Object.assign(SB_BOOKINGS[i],b);
    if(kept) V.put(SB_BOOKINGS[i],kept);
    if(O&&O.ckFreshReapply) O.ckFreshReapply(SB_BOOKINGS[i]);
    if(O&&O.boatFreshReapply) O.boatFreshReapply(SB_BOOKINGS[i]);   // §boatFresh (37-ops-boat-assign.js) · same for a boat saved in the last seconds
  });
  SB_BOOKINGS.sort(bookingV2LegacyOrder);
}
/* keepLoaded (the boot call): the page may have started loading its month while the boot was still reading the catalogue; that
   load, or its finished result, is real server data, so only the seed bookings go. Without it, boot dropped the in-flight load
   and the next draw paged the same month again (a busy month is 2 pages of ~750 kB, 5-9 s each). */
function bookingV2OpsResetCache(keepLoaded){
  if(keepLoaded){
    if(typeof SB_BOOKINGS!=='undefined') for(var i=SB_BOOKINGS.length-1;i>=0;i--) if(!SB_BOOKINGS[i]._fromOpsBackend) SB_BOOKINGS.splice(i,1);
    return;
  }
  _opsBookingRanges=Object.create(null); _opsBookingRangeLoads=Object.create(null); _opsDailyCounts=Object.create(null);
  _opsBookingSeen=Object.create(null); _opsBookingFailed=Object.create(null); _opsBookingStamp=Object.create(null); _opsDashLite=Object.create(null);
  delete window._opsAllStats; delete window._opsAllMonthCounts;
  if(typeof SB_BOOKINGS!=='undefined') SB_BOOKINGS.length=0;
}
/* Return null when this complete range is cached; otherwise return its one
   in-flight Promise. Callers use that distinction to redraw only after a new
   response, avoiding a render/fetch loop. */
function bookingV2EnsureOpsRange(options){
  if(!window.LA_LEGACY_UNAVAILABLE || typeof window.laOpsFetch!=='function') return null;
  options=options||{};
  var from=options.from, to=options.to;
  /* agentId: one agent's bookings; from/to may then be left out (all of that agent's trips).
     The server wants from and to together or neither. refresh: forget a cached load first. */
  if(!options.agentId && (!from || !to)) return null;
  var q={routeId:options.routeId,from:from,to:to,limit:Math.max(+options.limit||0,OPS_BOOKING_PAGE),agentId:options.agentId};
  var key=_opsBookingRangeKey(q);
  /* refresh + delta: ask only for bookings changed since the last load of this range; with no stamp it is a full refresh */
  var since=(options.refresh && options.delta) ? _opsBookingStamp[key] : null, startedAt=new Date(Date.now()-120000).toISOString();
  if(options.refresh && !_opsBookingRangeLoads[key]) delete _opsBookingRanges[key];
  if(_opsBookingRanges[key]) return null;
  if(_opsBookingRangeLoads[key]) return _opsBookingRangeLoads[key];
  var params=[];
  [['agent_id',q.agentId],['route_id',q.routeId],['from',from],['to',to],['updated_since',since],['limit',q.limit]].forEach(function(pair){
    if(pair[1]!==undefined && pair[1]!==null && pair[1]!=='') params.push(encodeURIComponent(pair[0])+'='+encodeURIComponent(pair[1]));
  });
  var base='/v1/bookings?'+params.join('&'), all=[], pages=0, MAX_PAGES=options.maxPages||200;
  function page(cursor){
    return window.laOpsFetch(base+(cursor?'&cursor='+encodeURIComponent(cursor):'')).then(function(r){ return r.ok?r.json():null; }).then(function(j){
      if(!j || !Array.isArray(j.bookings)) throw new Error('booking list did not return bookings');
      Array.prototype.push.apply(all,j.bookings);
      if(j.next_cursor && ++pages<MAX_PAGES) return page(j.next_cursor);
      if(j.next_cursor) console.warn('[opsSync] stopped after '+pages+' pages; '+(q.agentId?('agent '+q.agentId):(from+' → '+to))+' is incomplete');
      var mapped=all.map(bookingV2FromOpsBooking); _opsBookingMerge(mapped); _opsBookingRanges[key]=true; _opsBookingStamp[key]=startedAt;
      _opsBookingSeen[key]=true; delete _opsBookingFailed[key];
      console.log('[opsSync] loaded '+mapped.length+' booking(s) for '+(q.agentId?('agent '+q.agentId):(from+' → '+to))+' from operation-backend');
      return {bookings:all};
    });
  }
  var load=page(null).catch(function(e){ _opsBookingFailed[key]=true; console.warn('[opsSync] failed to load bookings from operation-backend: '+((e&&e.message)||e)); return null; });
  _opsBookingRangeLoads[key]=load.then(function(result){ delete _opsBookingRangeLoads[key]; return result; },function(e){ delete _opsBookingRangeLoads[key]; throw e; });
  return _opsBookingRangeLoads[key];
}
function bookingV2OpsEnsureMonth(month){
  var r=_opsBookingMonthRange(month); return bookingV2EnsureOpsRange(r);
}
function bookingV2OpsEnsureDay(date){ return bookingV2EnsureOpsRange({from:date,to:date}); }
/* §calSkel · 'loading' = in flight and never loaded this session (draw a skeleton, not zeros);
   'failed' = the last load failed (callers stop auto-retrying until bookingV2OpsRetryMonth). */
function bookingV2OpsMonthStatus(month){
  var r=_opsBookingMonthRange(month), key=_opsBookingRangeKey({from:r.from,to:r.to});
  if(_opsBookingRangeLoads[key] && !_opsBookingSeen[key]) return 'loading';
  return _opsBookingFailed[key] ? 'failed' : '';
}
/* §calDayOnly (2026-11-28) · the same status for one day (the calendar's Selected Day panel loads only its day) */
function bookingV2OpsDayStatus(date){
  var key=_opsBookingRangeKey({from:date,to:date});
  if(_opsBookingRangeLoads[key] && !_opsBookingSeen[key]) return 'loading';
  return _opsBookingFailed[key] ? 'failed' : '';
}
function bookingV2OpsRetryMonth(month){
  var r=_opsBookingMonthRange(month);
  delete _opsBookingFailed[_opsBookingRangeKey({from:r.from,to:r.to})];
  bookingV2Render();
}
/* K5 (parity 2026-11-26c): the All-bookings cards and month chips count the page's bookings (legacy _ctLandBk: the City Tour page
   its land bookings, the marine page the rest), ?land=true|false; one summary per page, kept apart. The title's total is both pages'. */
var _opsSummaryBy=Object.create(null);
function bookingV2OpsEnsureSummary(){
  if(!window.LA_LEGACY_UNAVAILABLE || typeof window.laOpsFetch!=='function') return null;
  var side=window._bkV2CityTourOnly?'land':'marine', key='summary|'+side, land=side==='land'?'true':'false';
  if(_opsBookingRanges[key]){
    var have=_opsSummaryBy[side];
    if(have){ window._opsAllStats=have.stats; window._opsAllMonthCounts=have.monthCounts; }
    return null;
  }
  if(_opsBookingRangeLoads[key]) return _opsBookingRangeLoads[key];
  var got={};
  function fetchStats(){ return window.laOpsFetch('/v1/bookings/stats?land='+land).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(j) got.stats=j; }); }
  function fetchMonthCounts(){ return window.laOpsFetch('/v1/bookings/month-counts?land='+land).then(function(r){ return r.ok?r.json():null; }).then(function(j){ if(j) got.monthCounts=j; }); }
  var load=Promise.all([fetchStats(), fetchMonthCounts()]).then(function(){
    _opsSummaryBy[side]={stats:got.stats, monthCounts:got.monthCounts};
    if((window._bkV2CityTourOnly?'land':'marine')===side){ window._opsAllStats=got.stats; window._opsAllMonthCounts=got.monthCounts; }
    _opsBookingRanges[key]=true;
    return {stats:window._opsAllStats, monthCounts:window._opsAllMonthCounts};
  }).catch(function(e){
    console.warn('[opsSync] failed to load all-time summary: '+((e&&e.message)||e));
    return null;
  });
  _opsBookingRangeLoads[key]=load.then(function(result){ delete _opsBookingRangeLoads[key]; return result; },function(e){ delete _opsBookingRangeLoads[key]; throw e; });
  return _opsBookingRangeLoads[key];
}
function bookingV2OpsEnsureAll(){
  // Lightweight All-time summary: use stats + month-counts + first page of bookings.
  // Not the whole database — the backend returns aggregates and recent records.
  if(!window.LA_LEGACY_UNAVAILABLE || typeof window.laOpsFetch!=='function') return null;
  var key='all';
  if(_opsBookingRanges[key]) return null;
  if(_opsBookingRangeLoads[key]) return _opsBookingRangeLoads[key];
  function fetchFirstPage(){
    return window.laOpsFetch('/v1/bookings?limit=100&order=desc').then(function(r){ return r.ok?r.json():null; }).then(function(j){
      if(j && Array.isArray(j.bookings)){
        var mapped=j.bookings.map(bookingV2FromOpsBooking);
        _opsBookingMerge(mapped);
      }
    });
  }
  var sumLoad = bookingV2OpsEnsureSummary();
  var pSummary = sumLoad ? sumLoad : Promise.resolve();
  var load=Promise.all([pSummary, fetchFirstPage()]).then(function(){
    _opsBookingRanges[key]=true;
    return {stats:window._opsAllStats, monthCounts:window._opsAllMonthCounts};
  }).catch(function(e){
    console.warn('[opsSync] failed to load all-time: '+((e&&e.message)||e));
    _opsBookingRanges[key]=true;
    return null;
  });
  _opsBookingRangeLoads[key]=load.then(function(result){ delete _opsBookingRangeLoads[key]; return result; },function(e){ delete _opsBookingRangeLoads[key]; throw e; });
  return _opsBookingRangeLoads[key];
}
// Recent-booking feed is intentionally requested only by the Dashboard/B2C
// pages. Preferred source is GET /v1/bookings/recent (creation-time range +
// source filter, Bangkok calendar days). Per the backend partial handoff
// (docs/development/tasks/RECENT_BOOKING_FEED_BACKEND_HANDOFF.md) that route
// is not final — agent logins currently 404 on it and its cursor is neither
// signed nor bound to filters — so a 404/405 falls back to the legacy
// newest-first /v1/bookings paging stopped at the creation-date cutoff.
// Nothing here restores a boot preload or an all-history download.
function bookingV2OpsEnsureRecent(days, source){
  days=Math.max(1,+days||7);
  var now=new Date();
  return bookingV2OpsEnsureCreated(_opsBookingYMD(new Date(now.getFullYear(),now.getMonth(),now.getDate()-days+1)),_opsBookingYMD(now),{source:source});
}
/* §dashLite (2026-12-03) · the Dashboard's Live feed and day popup ask GET /v1/bookings/recent?view=lite (operation-backend
   src/domain/booking-lite.ts): ~0.5 KB a row instead of ~4 KB, a 200-row page ~100 kB instead of ~1 MB. A lite row is NOT a
   booking a screen may open or edit (no operations, passengers, add-ons…), so it never goes into SB_BOOKINGS: it is kept here,
   by server id, and only the Dashboard reads it (bookingV2DashRows). A click opens the booking through the full read
   (40-ops-bookings.js §qsOpenAny: not in SB_BOOKINGS → GET /v1/bookings/{id}). A full copy in SB_BOOKINGS always wins. */
var _opsDashLite = Object.create(null);
/* The fields _dashLiveFeedHtml / _ddRows read, in the client's shape (as fromServer names them). Not fromServer itself: that one
   also keeps the row as the base of the next save (§targetedWrites), which a lite row must never be. */
function bookingV2FromOpsLite(ob){
  var pb = {seat:+ob.price_seat||0, addon:+ob.price_addon||0, focDiscount:+ob.price_foc_discount||0, discount:+ob.price_discount||0, extra:+ob.price_extra||0};
  pb.total = ob.total!=null ? +ob.total : 0;
  return { id: ob.external_id||ob.id, opsId: ob.id, schemaVer: 2, status: ob.status||'confirmed', _opsLite: true, _fromOpsBackend: true,
    opsVersion: ob.version!=null ? +ob.version : null, code: ob.code||'', voucherRef: ob.voucher_ref||'',
    createdAt: ob.created_at||ob.booked_at||'', bookedAt: ob.booked_at||'', bookingDate: ob.booking_date||'',
    history: ob.made_at ? [{at: ob.made_at, kind: 'created', tag: 'Created', by: '', text: ''}] : [],
    agentId: ob.agent_id||null, purpose: ob.purpose||'', staffId: ob.staff_id||'',
    leadPax: ob.lead_pax||'', leadNationality: ob.lead_nationality||'', hotelName: ob.hotel_name||'', pickupArea: ob.pickup_area||'',
    total: pb.total, priceBreakdown: pb, feeItems: (ob.fee_items||[]).map(function(f){ return {amount: +f.amount||0}; }),
    trips: (ob.trips||[]).map(function(t){ return {routeId: t.route_id, date: t.service_date, bookingMode: t.booking_mode||'seat', pax: Object.assign({}, t.pax||{})}; }),
    srvFlags: { isB2C: !!ob.is_b2c_legacy, isInternal: !!ob.is_internal, isCompany: !!ob.is_company, internalFree: !!ob.internal_free,
                owed: +ob.owed||0, b2cChannel: ob.b2c_channel!=null ? String(ob.b2c_channel) : '', reportMarket: ob.report_market!=null ? String(ob.report_market) : '' } };
}
/* What the Dashboard walks: SB_BOOKINGS, plus the lite rows of bookings it does not hold. */
function bookingV2DashRows(){
  var BK=(typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]), ids=Object.keys(_opsDashLite);
  if(!ids.length) return BK;
  var have=Object.create(null); BK.forEach(function(b){ if(b){ have[b.opsId||b.id]=1; have[b.id]=1; } });
  var out=BK.slice();
  ids.forEach(function(sid){ var b=_opsDashLite[sid]; if(!have[sid] && !have[b.id]) out.push(b); });
  return out;
}
/* Bookings created fromYMD..toYMD (Bangkok days), newest first. opts.maxPages
   caps the paging: {maxPages:1} is "the newest page", not the whole range.
   opts.lite (§dashLite): ask for lite rows, kept in _opsDashLite, not SB_BOOKINGS. A server that does not know view=lite
   answers full rows; each row is sorted by its own `view`, so a full row is merged as before. */
function bookingV2OpsEnsureCreated(fromYMD, toYMD, opts){
  if(!window.LA_LEGACY_UNAVAILABLE || typeof window.laOpsFetch!=='function') return null;
  opts=opts||{};
  var source=(opts.source==='b2c'||opts.source==='b2b')?opts.source:'all';
  var stamp=toYMD, MAX_PAGES=Math.max(1,+opts.maxPages||200), lite=!!opts.lite;
  var key='recent|'+fromYMD+'|'+stamp+'|'+source+'|'+MAX_PAGES+(lite?'|lite':'');
  if(_opsBookingRanges[key]) return null;
  if(_opsBookingRangeLoads[key]) return _opsBookingRangeLoads[key];
  var all=[], pages=0, liteRows=[];
  var cutoff=new Date(fromYMD+'T00:00:00').getTime();
  function finish(via){
    _opsBookingMerge(all); _opsBookingRanges[key]=true;
    liteRows.forEach(function(b){ _opsDashLite[b.opsId]=b; });
    if(liteRows.length) console.log('[opsSync] kept '+liteRows.length+' lite booking row(s) for the Dashboard');
    console.log('[opsSync] loaded '+all.length+' recent booking(s) via '+via+' for '+fromYMD+' → '+stamp+' source='+source);
    return {bookings:all, via:via};
  }
  /* 200 is the endpoint's maximum page. Every page is a cross-origin request
     with Authorization, so it also costs a CORS preflight; bigger pages halve
     both. A build that still caps at 100 answers 400, so drop back to 100. */
  var pageLimit=200;
  function recentPage(cursor){
    var qp='created_from='+encodeURIComponent(fromYMD)+'&created_to='+encodeURIComponent(stamp)+'&source='+encodeURIComponent(source)+'&limit='+pageLimit+(lite?'&view=lite':'')+(cursor?'&cursor='+encodeURIComponent(cursor):'');
    return window.laOpsFetch('/v1/bookings/recent?'+qp).then(function(r){
      if(r.status===400 && pageLimit>100){ pageLimit=100; return { retry: true }; }
      if(r.status===404||r.status===405){ var e=new Error('recent endpoint unavailable (HTTP '+r.status+')'); e.code='recent_unsupported'; throw e; }
      return r.ok?r.json():null;
    }).then(function(j){
      if(j && j.retry) return recentPage(cursor);
      if(!j || !Array.isArray(j.bookings)) throw new Error('recent booking list did not return bookings');
      j.bookings.forEach(function(ob){ if(ob && ob.view==='lite') liteRows.push(bookingV2FromOpsLite(ob)); else all.push(bookingV2FromOpsBooking(ob)); });
      // At exhaustion next_cursor is omitted (not null) — either ends paging.
      if(j.next_cursor && ++pages<MAX_PAGES) return recentPage(j.next_cursor);
      if(j.next_cursor && !opts.maxPages) console.warn('[opsSync] stopped after '+pages+' recent pages; '+fromYMD+' → '+stamp+' is incomplete');
      return finish('recent');
    });
  }
  function legacyPage(cursor){
    var path='/v1/bookings?limit=100'+(cursor?'&cursor='+encodeURIComponent(cursor):'');
    return window.laOpsFetch(path).then(function(r){ return r.ok?r.json():null; }).then(function(j){
      if(!j || !Array.isArray(j.bookings)) throw new Error('recent booking list did not return bookings');
      var mapped=j.bookings.map(bookingV2FromOpsBooking); Array.prototype.push.apply(all,mapped);
      var oldest=0; mapped.forEach(function(b){ var t=Date.parse(b.createdAt||b.bookingDate||''); if(t && (!oldest||t<oldest)) oldest=t; });
      if(j.next_cursor && ++pages<MAX_PAGES && (!oldest || oldest>=cutoff)) return legacyPage(j.next_cursor);
      return finish('legacy-list');
    });
  }
  var load=recentPage(null).catch(function(e){
    if(e && e.code==='recent_unsupported'){ all=[]; pages=0; return legacyPage(null); }
    console.warn('[opsSync] failed to load recent bookings: '+((e&&e.message)||e)); return null;
  }).catch(function(e){ console.warn('[opsSync] failed to load recent bookings: '+((e&&e.message)||e)); return null; });
  _opsBookingRangeLoads[key]=load.then(function(result){ delete _opsBookingRangeLoads[key]; return result; },function(e){ delete _opsBookingRangeLoads[key]; throw e; });
  return _opsBookingRangeLoads[key];
}
/* Bookings + first-trip pax per sale day, counted by the server
   (GET /v1/bookings/daily-counts). bookingV2OpsDailyCounts() reads the cached
   answer as {YYYY-MM-DD:{bk,pax}}, or null before it has arrived. withMarkets
   (Booking Flow) also asks the server for each day's bookings per market id and
   adds it as mk. */
var _opsDailyCounts = Object.create(null);
/* w6-d · daily-counts?markets=1 answers {market: {bookings, pax}} per day (it was a bare booking count); Booking Flow's bars count bookings */
function _opsMkBookings(m){ if(!m) return null; var o={}; Object.keys(m).forEach(function(k){ var v=m[k]; o[k]=(v&&typeof v==='object')?(+v.bookings||0):(+v||0); }); return o; }
function bookingV2OpsEnsureDailyCounts(fromYMD, toYMD, withMarkets){
  if(!window.LA_LEGACY_UNAVAILABLE || typeof window.laOpsFetch!=='function') return null;
  var key='daily|'+fromYMD+'|'+toYMD+(withMarkets?'|mk':'');
  if(_opsDailyCounts[key]) return null;
  if(_opsBookingRangeLoads[key]) return _opsBookingRangeLoads[key];
  var load=window.laOpsFetch('/v1/bookings/daily-counts?'+(withMarkets?'markets=1&':'')+'from='+encodeURIComponent(fromYMD)+'&to='+encodeURIComponent(toYMD)).then(function(r){
    if(!r.ok) throw new Error('daily-counts HTTP '+r.status);
    return r.json();
  }).then(function(j){
    if(!j || !Array.isArray(j.days)) throw new Error('daily-counts did not return days');
    var m=Object.create(null); j.days.forEach(function(d){ m[d.date]=withMarkets?{bk:+d.bookings||0, pax:+d.pax||0, mk:_opsMkBookings(d.markets)}:{bk:+d.bookings||0, pax:+d.pax||0}; });
    _opsDailyCounts[key]=m;
    return j;
  }).catch(function(e){ console.warn('[opsSync] failed to load daily booking counts: '+((e&&e.message)||e)); return null; });
  _opsBookingRangeLoads[key]=load.then(function(result){ delete _opsBookingRangeLoads[key]; return result; });
  return _opsBookingRangeLoads[key];
}
function bookingV2OpsDailyCounts(fromYMD, toYMD){ return _opsDailyCounts['daily|'+fromYMD+'|'+toYMD+'|mk']||_opsDailyCounts['daily|'+fromYMD+'|'+toYMD]||null; }
/* Everything the Dashboard reads for selected day ds, in parallel, one or two
   requests each: the newest page of bookings (Live feed rows), every booking
   created on ds (the feed's day summary), and 60 days of daily counts ending
   on ds (Bookings/day, 30 days plus the 30 before for its trend). Returns null
   when all three are cached. */
function _opsDashCountsFrom(ds){ var d=new Date(ds+'T00:00:00'); return _opsBookingYMD(new Date(d.getFullYear(),d.getMonth(),d.getDate()-59)); }
function bookingV2OpsDashboardCounts(ds){ return bookingV2OpsDailyCounts(_opsDashCountsFrom(ds),ds); }
function bookingV2OpsEnsureDashboard(ds){
  var now=new Date(), today=_opsBookingYMD(now);
  var loads=[
    bookingV2OpsEnsureCreated(_opsBookingYMD(new Date(now.getFullYear(),now.getMonth(),now.getDate()-29)),today,{maxPages:1,lite:true}),
    bookingV2OpsEnsureCreated(ds,ds,{lite:true}),
    bookingV2OpsEnsureDailyCounts(_opsDashCountsFrom(ds),ds),
  ].filter(Boolean);
  if(!loads.length) return null;
  return Promise.all(loads).then(function(rs){ return rs.every(Boolean)?rs:null; });
}
// Compatibility for explicit callers; no default bulk preload is allowed.
function bookingV2LoadFromOpsBackend(options){
  options=options||{};
  if(!options.from || !options.to) return Promise.resolve(null);
  return bookingV2EnsureOpsRange(options)||Promise.resolve({bookings:[]});
}
var _opsBookingWriteHook=false;
/* A booking changed: the cached totals and the "newest bookings" feeds are stale; the loaded ranges are not (the
   changed booking itself is merged into SB_BOOKINGS, which every screen filters). */
function _opsDropBookingAggregates(){
  _opsDailyCounts=Object.create(null);
  delete window._opsAllStats; delete window._opsAllMonthCounts; _opsSummaryBy=Object.create(null);
  Object.keys(_opsBookingRanges).forEach(function(k){ if(k.indexOf('summary')===0||k==='all'||k.indexOf('recent|')===0) delete _opsBookingRanges[k]; });
}
/* Local writes that move OTHER bookings' fields on the server (check-in, van arrival, trip arrangement, deployments,
   pickups): the loaded days are re-read on next use, as before.
   §ckNoDayReload (2026-12-01) · a check-in command (trip-checkin) is NOT one of them: it changes one booking, and its answer
   (res.trip) is already merged into that booking. Dropping the ranges made every pier / van tick re-read the whole day
   (GET /v1/bookings?from=D&to=D) and redraw the whole screen a second time when it landed: the "กระตุก" after each tick. */
var OPS_WRITE_DROPS_RANGES=/^(trip-(?!checkin)|van-arrival|deployments|pickup|booking-reconfirm-all)/;
var OPS_WRITE_BOOKING=/^(booking|doc-check|invoice|deposit|refund)/;
var _opsRemoteBookingIds=Object.create(null), _opsRemoteBookingSince=null, _opsRemoteBookingTimer=null;
function _opsRemoveBooking(id){
  for(var i=SB_BOOKINGS.length-1;i>=0;i--){ var b=SB_BOOKINGS[i]; if(b.opsId===id||b.id===id) SB_BOOKINGS.splice(i,1); }
  for(var k in _opsDashLite){ var x=_opsDashLite[k]; if(k===id||x.id===id) delete _opsDashLite[k]; }
}
/* §heldOnly (2026-12-27) · owner "เป็นเฉพาะช่วง 15.00-15.30 หนักสุด". Railway's log of 27 Dec 15:00-15:26: GET /v1/bookings/{id} was the
   path with the most time of all (4,512 reads, half over 9 s); it rose from 27 to 167 a minute when a run of document checks and
   re-confirms began, because EVERY open window read each booking another desk touched, also the windows that never loaded it.
   A change that says it is a re-confirm or a document check alone (`only`, §changeOnly) cannot move the booking to another day,
   list or total: a window that does not hold the booking has nothing to bring up to date, and reads it with its day when that day
   is opened. Any other change (no `only`) is read by every window, as before: it may be a booking this window should now show. */
function _opsHoldsBooking(id){
  for(var i=0;i<SB_BOOKINGS.length;i++){ var b=SB_BOOKINGS[i]; if(b && (b.opsId===id||b.id===id)) return true; }
  for(var k in _opsDashLite){ var x=_opsDashLite[k]; if(k===id||(x&&x.id===id)) return true; }
  return false;
}
function _opsSkipsRemoteBooking(change){
  var O=window.laOps;
  return !!(O && typeof O.onlyOf==='function' && O.onlyOf(change) && !_opsHoldsBooking(String(change.entity_id)));
}
/* §remoteBooking · another user wrote a booking: re-read just that booking (GET /v1/bookings/{id}); a burst of more than 8
   is read as one list since the first change (updated_since). Deleted or gone (404) = removed from the screen's list. */
var OPS_LEFT_OUT_MAX=40, OPS_LEFT_OUT_GAP_MS=5000;
/* the rest of a long catch-up: OPS_LEFT_OUT_MAX more each time, then the open check-in sheet is drawn with them. Hidden again: wait. */
function _opsReadLeftOut(ids,one){
  if(typeof document!=='undefined' && document.hidden){ setTimeout(function(){ _opsReadLeftOut(ids,one); },OPS_LEFT_OUT_GAP_MS); return; }
  var now=ids.splice(0,OPS_LEFT_OUT_MAX), next=function(){ var id=now.shift(); return id===undefined?null:one(id).then(next); };
  Promise.all([next(),next(),next(),next()]).then(function(){
    var O=window.laOps; if(O && O.redrawLater){ O.redrawLater('renderVanCheckin','vancheckin'); O.redrawLater('renderPierCheckin','piercheckin'); O.redrawLater('renderLandCheckin','landcheckin'); }
    if(ids.length) setTimeout(function(){ _opsReadLeftOut(ids,one); },OPS_LEFT_OUT_GAP_MS);
  });
}
function _opsRefreshRemoteBookings(){
  var ids=Object.keys(_opsRemoteBookingIds).filter(function(id){ return _opsRemoteBookingIds[id]!=='deleted'; }), since=_opsRemoteBookingSince;
  _opsRemoteBookingIds=Object.create(null); _opsRemoteBookingSince=null; _opsRemoteBookingTimer=null;
  if(!ids.length || typeof window.laOpsFetch!=='function') return;
  var one=function(id){
    return window.laOpsFetch('/v1/bookings/'+encodeURIComponent(id)).then(function(r){
      if(r.status===404){ _opsRemoveBooking(id); return null; }
      return r.ok?r.json():null;
    }).then(function(j){ if(j && j.id) _opsBookingMerge([bookingV2FromOpsBooking(j)]); }).catch(function(e){ console.warn('[opsSync] could not refresh booking '+id+': '+((e&&e.message)||e)); });
  }, work;
  if(ids.length>8 && since){
    var all=[], answered=true, page=function(cursor){
      return window.laOpsFetch('/v1/bookings?updated_since='+encodeURIComponent(since)+'&limit='+OPS_BOOKING_PAGE+(cursor?'&cursor='+encodeURIComponent(cursor):'')).then(function(r){ return r.ok?r.json():null; }).then(function(j){
        if(!j || !Array.isArray(j.bookings)){ answered=false; return; }
        Array.prototype.push.apply(all,j.bookings);
        if(j.next_cursor && all.length<20000) return page(j.next_cursor);
      });
    };
    work=page(null).then(function(){
      _opsBookingMerge(all.map(bookingV2FromOpsBooking));
      /* §ckManyTicks (2026-12-28) · owner: "กดแล้วเด้ง กดใหม่". A check-in does not move its booking's updated_at, so this list does not
         carry it: when more than 8 changed bookings came together (a window that was hidden, a list left open), their ticks never
         reached this screen, the rows stayed Standby and staff ticked them again. The bookings the list left out are read one by
         one, only those this window holds (any other is read with its day), 4 at a time and OPS_LEFT_OUT_MAX in one go: the
         rest follow after OPS_LEFT_OUT_GAP_MS. A list that failed is not made up for with single reads: the server is in trouble then. */
      if(!answered){ console.warn('[opsSync] the list of changed bookings failed: '+ids.length+' not refreshed'); return; }
      var got=Object.create(null); all.forEach(function(j){ if(j && j.id) got[String(j.id)]=true; });
      var left=ids.filter(function(id){ return !got[id] && _opsHoldsBooking(id); }), rest=left.splice(OPS_LEFT_OUT_MAX);
      var next=function(){ var id=left.shift(); return id===undefined?null:one(id).then(next); };
      return Promise.all([next(),next(),next(),next()]).then(function(){ if(rest.length) setTimeout(function(){ _opsReadLeftOut(rest,one); },OPS_LEFT_OUT_GAP_MS); });
    }).catch(function(e){ console.warn('[opsSync] could not refresh changed bookings: '+((e&&e.message)||e)); });
  }else work=Promise.all(ids.map(one));
  /* §ckLiveMerge · the read on its way is kept, so a redraw that asks while it runs waits for it (_opsRemoteBookingsFlush) */
  var mine=work.then(function(){ if(_opsRemoteBookingWork===mine) _opsRemoteBookingWork=null; });
  _opsRemoteBookingWork=mine;
  return mine;
}
var _opsRemoteBookingWork=null;
/* §holdOnBooking (2026-11-28) · the "โหลดเลย" click (ops/70-ops-changes.js) merges the changed bookings now, then redraws */
window._opsRemoteBookingsFlush=function(){ if(_opsRemoteBookingTimer){ clearTimeout(_opsRemoteBookingTimer); } var before=_opsRemoteBookingWork, now=_opsRefreshRemoteBookings(); return Promise.all([before,now]); };
function bookingV2OpsAttachWriteInvalidation(){
  if(_opsBookingWriteHook || !window.laOps || !window.laOps.onWrite) return;
  _opsBookingWriteHook=true;
  window.laOps.onWrite(function(kind){
    kind=String(kind||'');
    // Only a booking write makes the totals stale. A remote van, fleet, config, lock, payment or ui event leaves the cache
    // alone (it used to empty every range, so the next draw re-paged whole months). A remote booking is merged by the
    // onChange hook below, one GET /v1/bookings/{id}.
    if(kind==='remote:booking'){ _opsDropBookingAggregates(); return; }
    if(/^remote:/.test(kind)) return;
    if(OPS_WRITE_DROPS_RANGES.test(kind)){
      _opsBookingRanges=Object.create(null); _opsDailyCounts=Object.create(null);
      delete window._opsAllStats; delete window._opsAllMonthCounts; _opsSummaryBy=Object.create(null);
      return;
    }
    if(OPS_WRITE_BOOKING.test(kind)) _opsDropBookingAggregates();
  });
  /* §ckLiveFirst · the check-in screen asks for a changed booking ahead of the hand-over (ops/70-ops-changes.js): the booking
     is noted for the next read with no timer (the screen's redraw reads it at once, _opsRemoteBookingsFlush), and the
     hand-over that follows does not read it a second time */
  window._opsRemoteBookingMark=function(change){
    if(!change || change.kind!=='booking' || !change.entity_id || change.action==='deleted') return;
    if(_opsSkipsRemoteBooking(change)){ change.__bookingRead=true; return; }   // §heldOnly
    _opsRemoteBookingIds[String(change.entity_id)]=true;
    var at=change.changed_at||new Date(Date.now()-60000).toISOString();
    if(!_opsRemoteBookingSince || at<_opsRemoteBookingSince) _opsRemoteBookingSince=at;
    change.__bookingRead=true;
  };
  if(window.laOps.onChange) window.laOps.onChange(function(change){
    if(!change || change.kind!=='booking' || !change.entity_id) return;
    if(change.__bookingRead) return;
    if(_opsSkipsRemoteBooking(change)) return;   // §heldOnly
    var id=String(change.entity_id);
    if(change.action==='deleted'){ _opsRemoveBooking(id); _opsRemoteBookingIds[id]='deleted'; }
    else _opsRemoteBookingIds[id]=true;
    var at=change.changed_at||new Date(Date.now()-60000).toISOString();
    if(!_opsRemoteBookingSince || at<_opsRemoteBookingSince) _opsRemoteBookingSince=at;
    if(!_opsRemoteBookingTimer) _opsRemoteBookingTimer=setTimeout(_opsRefreshRemoteBookings,400);
  }, { reconfirm: 1, doc_check: 1 });   // §changeOnly · the changed booking is read again (one GET), also when only its re-confirm changed
}
