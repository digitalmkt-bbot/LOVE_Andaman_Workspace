function bookingV2RenderKeep(){
  if(typeof bookingV2Render!=='function') return;
  /* §btScrollCalm (2026-12-24) · a draw replaces the table, which cuts off a scroll under way (the table stops, or springs back
     to where the draw began). Several modules call this straight when their data lands. While the person is scrolling, and did
     not click or type in the last ACT ms, the draw is for data: it waits with the others until the scroll stops. */
  if(!_bkV2LoadRedraw.drawing && Date.now()-_bkV2WheelAt<350 && Date.now()-_bkV2ActAt>1500){ bookingV2RedrawForData(); return; }
  /* §btQWait · this draw already uses the text typed so far, and the By-trip search box keeps its cursor: the box is a new
     element after a draw, so a redraw for data while somebody typed in it dropped the letters that followed */
  if(typeof _bkV2QTimer!=='undefined' && _bkV2QTimer){ clearTimeout(_bkV2QTimer); _bkV2QTimer = null; }
  var a = document.activeElement, q = (a && a.id==='bt-q') ? [a.selectionStart, a.selectionEnd] : null;
  _bkV2OwnScrollUntil = Date.now() + 150; bookingV2KeepScroll(bookingV2Render);
  if(q){ try{ var el = document.getElementById('bt-q'); if(el && el!==document.activeElement){ el.focus({ preventScroll:true }); el.setSelectionRange(q[0], q[1]); } }catch(_){} }
}

/* ══ §btLoadJump (2026-11-28) · "By trip date เลื่อนไปวันถัดไป แล้ว scroll down เลย จะค้างและเด้งใหม่" ══
   Moving to another day starts several reads for that day (its bookings, /operations/by-trip, the van board,
   the overnight holds, the manifests). Each answer redrew the whole page with bookingV2Render() as soon as it
   landed: 3-5 full redraws in a row (the page froze), and the ones without bookingV2KeepScroll put the table
   back at the top (the page jumped) while the person was already scrolling down.
   A redraw that follows a load now goes through bookingV2RedrawAfterLoad(still):
     · answers that land together are drawn once (one redraw per burst, not one per answer)
     · it waits while the person is scrolling (wheel / touch / scroll in the last 350 ms), at most 15 s (§btScrollCalm · was 3 s: a long scroll was cut)
     · it keeps every scroll position (bookingV2KeepScroll)
     · still() is asked again when it draws: an answer for a day no longer on screen draws nothing */
var _bkV2LastScrollAt = 0, _bkV2OwnScrollUntil = 0;   // the scroll events bookingV2KeepScroll itself causes are not the person's
var _bkV2WheelAt = 0, _bkV2ActAt = 0;   // §btScrollCalm · last real scroll input · last click or key
(function(){
  try{
    ['wheel','touchmove'].forEach(function(ev){ document.addEventListener(ev, function(){ _bkV2WheelAt = Date.now(); }, { capture:true, passive:true }); });
    ['click','change','keydown','drop'].forEach(function(ev){ document.addEventListener(ev, function(){ _bkV2ActAt = Date.now(); }, true); });
    var mark = function(){ _bkV2LastScrollAt = Date.now(); };
    ['wheel','touchmove'].forEach(function(ev){ document.addEventListener(ev, mark, { capture:true, passive:true }); });
    document.addEventListener('scroll', function(){ if(Date.now() > _bkV2OwnScrollUntil) mark(); }, { capture:true, passive:true });   // scrollbar drag, momentum
    document.addEventListener('keydown', function(e){
      if(/^(PageDown|PageUp|ArrowDown|ArrowUp|Home|End| )$/.test(e.key)) mark();
    }, { capture:true, passive:true });
  }catch(_){}
})();
var _bkV2LoadRedraw = { timer:null, since:0, stills:[], lastAt:0, ownAt:0, quietSince:0 };
/* §boatPick1 (2026-12-03) · own saves (not another desk's, those arrive as 'remote:…') are noted, so the redraw that follows
   one waits for the whole burst of reads that save starts (see run below) */
try{ window.addEventListener('DOMContentLoaded', function(){ try{
  if(window.laOps && typeof window.laOps.onWrite === 'function')
    window.laOps.onWrite(function(k){ if(!/^remote:/.test(String(k || ''))) _bkV2LoadRedraw.ownAt = Date.now(); });
}catch(_){} }); }catch(_){}
function bookingV2RedrawAfterLoad(still){
  var q = _bkV2LoadRedraw;
  q.stills.push(typeof still === 'function' ? still : function(){ return true; });
  if(q.timer) return;
  if(!q.since) q.since = Date.now();
  /* §boatOneDraw (2026-12-02) · staff: "เปลี่ยนเรือหน้าบุ๊คกิ้ง ชอบค้าง ช้า". One boat pick on By trip (production, 2 Dec, 745 bookings)
     was followed by 9 whole-page redraws of ~0.5 s each over ~9 s: the reads a save starts (van jobs, van groups, stops, arrivals
     for the day and the next, by-trip, after-trip, manifests) answered 0.4-4 s apart, so a 0.9 s SETTLE drew several times, and
     the van loaders drew on their own. SETTLE is now 2.5 s and two redraws for data are at least GAP ms apart; what the person
     did is drawn at once by its own caller, so only the follow-up data waits. */
  var IDLE = 350, MAX_WAIT = 15000, SETTLE = 2500, GAP = 1500;
  var run = function(){
    q.timer = null;
    var quietFor = Date.now() - _bkV2LastScrollAt;
    if(quietFor < IDLE && Date.now() - q.since < MAX_WAIT){ q.timer = setTimeout(run, IDLE - quietFor + 20); return; }
    /* §btOneDraw (2026-11-28) · a day's answers land 0.3-0.6 s apart (manifests and van board, then the boat panel and
       availability, then the amounts): each drew the whole table again (a 0.5 s freeze each, 4-5 per day change in the
       2026-11-28 trace). While other reads are still on their way, wait for them, at most SETTLE ms after the first answer. */
    var out = 0; try{ out = (window.laOps && typeof window.laOps.readsOut === 'function') ? window.laOps.readsOut() : 0; }catch(_){ out = 0; }
    /* §boatPick1 (2026-12-03) · owner "Assign เรือหน่วง" (4 Dec, 230 rows: one draw ~0.6 s). A boat pick was drawn at once, then
       3 more whole-page draws followed at ~1.2 s, ~1.9 s and ~3.7 s: its reads come in waves (van jobs / check-in / capacity
       0-1.4 s, bookings + availability to 2.6 s, then van groups / stops / arrivals 3.0-3.8 s) with short quiet gaps between,
       and each gap drew the page. Within 5 s of this window's own save, the follow-up draw waits until reads have been quiet
       for QUIET ms, up to SETTLE_OWN after the first answer: one follow-up draw. Day changes and other desks' saves keep the
       quick SETTLE (the person waits for those rows). */
    var own = Date.now() - q.ownAt < 5000, SETTLE_OWN = 4500, QUIET = 700;
    if(out > 0) q.quietSince = 0; else if(!q.quietSince) q.quietSince = Date.now();
    if(own && Date.now() - q.since < SETTLE_OWN && (out > 0 || Date.now() - q.quietSince < QUIET)){ q.timer = setTimeout(run, 60); return; }
    if(out > 0 && Date.now() - q.since < SETTLE){ q.timer = setTimeout(run, 60); return; }
    var sinceLast = Date.now() - q.lastAt;
    if(sinceLast < GAP){ q.timer = setTimeout(run, GAP - sinceLast + 20); return; }
    var stills = q.stills; q.stills = []; q.since = 0; q.quietSince = 0;
    var go = false;
    stills.forEach(function(fn){ try{ if(fn()) go = true; }catch(_){} });
    if(!go || !document.getElementById('bkv2-host')) return;
    q.lastAt = Date.now();
    q.drawing = true;
    try{ bookingV2RenderKeep(); }catch(e){ console.warn('[bookingV2RedrawAfterLoad] redraw failed', e); }
    finally{ q.drawing = false; }
  };
  q.timer = setTimeout(run, 30);
}
/* §btOneDraw · a redraw of the booking page because some data arrived: through bookingV2RedrawAfterLoad (one draw per burst,
   not while scrolling, scroll kept), only while the booking page is the one on screen */
function bookingV2RedrawForData(){
  var onBooking = function(){ try{ return !window.laOps || !window.laOps.activeView || window.laOps.activeView() === 'booking'; }catch(_){ return true; } };
  bookingV2RedrawAfterLoad(onBooking);
}
