/* §paxType (2026-12-15) · owner: "ให้ User สามารถพิมตัวเลขได้" (New Booking / Edit Booking pax boxes)
   The number between − and + is now a text box. Typing changes nothing on screen until the box is
   left (Tab, Enter, click elsewhere): only then the form redraws, so the cursor never jumps while
   typing (the pk-cnt-stay bounce). If focus went to another pax box, it is put back there after
   the redraw. The change goes through bookingV2BumpPax / bookingV2BumpNat, so every rule they apply
   (Thai-real row follow, names list size, caps) stays the same as pressing the buttons. */
function _bkV2PaxTypeApply(run){
  setTimeout(() => {
    const a = document.activeElement;
    const next = a && a.dataset ? a.dataset.bkpax : '';
    run();
    if(next){
      const el = document.querySelector('input[data-bkpax="'+next+'"]');
      if(el){ el.focus(); try{ el.select(); }catch(_){} }
    }
  }, 0);
}
function bookingV2TypePax(idx, paxKey, raw){
  const d = _bkV2.newBooking; if(!d) return;
  const t = d.trips && d.trips[idx]; if(!t || !t.pax) return;
  const n = Math.max(0, Math.min(999, parseInt(String(raw).replace(/[^0-9]/g,''), 10) || 0));
  const delta = n - (+t.pax[paxKey] || 0);
  _bkV2PaxTypeApply(() => { if(delta) bookingV2BumpPax(idx, paxKey, delta); else bookingV2Render(); });
}
function bookingV2TypeNat(idx, k, raw){
  const d = _bkV2.newBooking; if(!d) return;
  const t = d.trips && d.trips[idx]; if(!t || !t.pax) return;
  const n = Math.max(0, parseInt(String(raw).replace(/[^0-9]/g,''), 10) || 0);
  const delta = n - (+bkNatTH(t, k) || 0);
  _bkV2PaxTypeApply(() => { if(delta) bookingV2BumpNat(idx, k, delta); else bookingV2Render(); });
}
function bookingV2TypePaxKey(e, el){
  if(e.key === 'Enter'){ e.preventDefault(); el.blur(); }
  else if(e.key === 'Escape'){ el.value = el.defaultValue; el.blur(); }
  else if(e.key === 'ArrowUp' || e.key === 'ArrowDown'){
    e.preventDefault();
    el.value = String(Math.max(0, (parseInt(el.value,10)||0) + (e.key === 'ArrowUp' ? 1 : -1)));
  }
}
