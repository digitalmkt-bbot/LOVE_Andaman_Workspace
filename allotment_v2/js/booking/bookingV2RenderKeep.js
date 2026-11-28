function bookingV2RenderKeep(){ if(typeof bookingV2Render==='function'){ _bkV2OwnScrollUntil = Date.now() + 150; bookingV2KeepScroll(bookingV2Render); } }

/* ══ §btLoadJump (2026-11-28) · "By trip date เลื่อนไปวันถัดไป แล้ว scroll down เลย จะค้างและเด้งใหม่" ══
   Moving to another day starts several reads for that day (its bookings, /operations/by-trip, the van board,
   the overnight holds, the manifests). Each answer redrew the whole page with bookingV2Render() as soon as it
   landed: 3-5 full redraws in a row (the page froze), and the ones without bookingV2KeepScroll put the table
   back at the top (the page jumped) while the person was already scrolling down.
   A redraw that follows a load now goes through bookingV2RedrawAfterLoad(still):
     · answers that land together are drawn once, and it waits for the open day's other reads (§btOneDraw below)
     · it waits while the person is scrolling (wheel / touch / scroll in the last 350 ms), at most 3 s
     · it keeps every scroll position (bookingV2KeepScroll)
     · still() is asked again when it draws: an answer for a day no longer on screen draws nothing */
var _bkV2LastScrollAt = 0, _bkV2OwnScrollUntil = 0;   // the scroll events bookingV2KeepScroll itself causes are not the person's
(function(){
  try{
    var mark = function(){ _bkV2LastScrollAt = Date.now(); };
    ['wheel','touchmove'].forEach(function(ev){ document.addEventListener(ev, mark, { capture:true, passive:true }); });
    document.addEventListener('scroll', function(){ if(Date.now() > _bkV2OwnScrollUntil) mark(); }, { capture:true, passive:true });   // scrollbar drag, momentum
    document.addEventListener('keydown', function(e){
      if(/^(PageDown|PageUp|ArrowDown|ArrowUp|Home|End| )$/.test(e.key)) mark();
    }, { capture:true, passive:true });
  }catch(_){}
})();
/* §btOneDraw (2026-11-28) · after #140 a day change still drew the page 3-5 times: the day's answers land 0.1-1.5 s apart (manifests,
   then bookings, by-trip, van board), more than the 30 ms that merged them, and each full draw of a busy day costs ~0.4 s on a fast
   machine (layout of the whole table), 1-2 s on an office PC. The reads of the open day now say they are out
   (bookingV2LoadPending); the redraw waits until none is left, then draws once. */
var _bkV2LoadsOut = 0, _bkV2LoadsAt = 0;
function bookingV2LoadPending(p){
  if(!p || typeof p.then !== 'function') return p;
  _bkV2LoadsOut++; _bkV2LoadsAt = Date.now();
  var done = function(){ _bkV2LoadsOut = Math.max(0, _bkV2LoadsOut - 1); };
  p.then(done, done);
  return p;
}
var _bkV2LoadRedraw = { timer:null, since:0, stills:[] };
function bookingV2RedrawAfterLoad(still){
  var q = _bkV2LoadRedraw;
  q.stills.push(typeof still === 'function' ? still : function(){ return true; });
  if(q.timer) return;
  if(!q.since) q.since = Date.now();
  var IDLE = 350, MAX_WAIT = 3000;
  var run = function(){
    q.timer = null;
    var quietFor = Date.now() - _bkV2LastScrollAt;
    if(quietFor < IDLE && Date.now() - q.since < MAX_WAIT){ q.timer = setTimeout(run, IDLE - quietFor + 20); return; }
    if(_bkV2LoadsOut > 0 && Date.now() - q.since < MAX_WAIT && Date.now() - _bkV2LoadsAt < 10000){ q.timer = setTimeout(run, 60); return; }   /* §btOneDraw · the day's other reads first */
    var stills = q.stills; q.stills = []; q.since = 0;
    var go = false;
    stills.forEach(function(fn){ try{ if(fn()) go = true; }catch(_){} });
    if(!go || !document.getElementById('bkv2-host')) return;
    try{ bookingV2RenderKeep(); }catch(e){ console.warn('[bookingV2RedrawAfterLoad] redraw failed', e); }
  };
  q.timer = setTimeout(run, 80);
}
