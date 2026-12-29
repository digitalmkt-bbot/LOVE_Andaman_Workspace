/* ══ §staffByDept (2026-12-29) · owner "ตัวเลือกนี้ ขอแยก แผนกให้หน่อย" + "ให้พิมพ์ได้ด้วย" ══
   "Staff member" on New / Edit Booking = type-to-search list, one group per department.
   Departments follow the Staff & Welfare page (biggest first, no department last) · names A-Z inside.
   Typing alone never changes the booking: only a pick does, and leaving the field puts the picked name back.
   Emptying the field and leaving it takes the person off. */
var _bkV2StaffDDActive = -1;
function bookingV2StaffDDEsc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
/* names on file have double spaces and "เเ" (two เ) typed for "แ" */
function bookingV2StaffDDNorm(s){ return String(s==null?'':s).normalize('NFC').toLowerCase().replace(/เเ/g,'แ').replace(/\s+/g,' ').trim(); }
function bookingV2StaffDDName(id){ const s = id ? staffGet(id) : null; return s ? String(s.name||s.code||'').trim() : ''; }
function bookingV2StaffGroups(q){
  const words = bookingV2StaffDDNorm(q).split(' ').filter(Boolean), groups = {};
  (typeof SB_STAFF!=='undefined'?SB_STAFF:[]).filter(s=>s.active).forEach(s=>{
    const k = staffDeptKey(s.dept), name = k==='__none' ? 'ไม่ระบุแผนก' : String(s.dept).trim();
    const g = groups[k] || (groups[k] = { k, name, n:0, list:[] });
    g.n++;
    const blob = bookingV2StaffDDNorm(`${s.name} ${s.code} ${name}`);
    if(words.every(w=>blob.includes(w))) g.list.push(s);
  });
  const label = s => String(s.name||s.code||'').trim();
  return Object.values(groups).filter(g=>g.list.length)
    .sort((a,b)=>(a.k==='__none')-(b.k==='__none') || b.n-a.n || a.name.localeCompare(b.name,'th'))
    .map(g=>{ g.list.sort((a,b)=>label(a).localeCompare(label(b),'th')); return g; });
}
function bookingV2StaffDDField(selId){
  return `<div class="bkv2-nb-ddwrap"><input id="bkv2-staff-input" class="bkv2-nb-input" type="text" autocomplete="off" placeholder="พิมพ์ชื่อหรือแผนก…" value="${bookingV2StaffDDEsc(bookingV2StaffDDName(selId))}" onfocus="this.select();bookingV2StaffDDShow('')" onclick="bookingV2StaffDDReopen()" oninput="bookingV2StaffDDShow(this.value)" onkeydown="bookingV2StaffDDKey(event)" onblur="bookingV2StaffDDLeave()" style="text-overflow:ellipsis"><div id="bkv2-staff-dd" class="bkv2-nb-dd" style="right:auto;min-width:max(100%,300px);max-height:min(460px,56vh)" onmousedown="event.preventDefault()"></div></div>`;
}
function bookingV2StaffDDShow(q){
  const dd = document.getElementById('bkv2-staff-dd'); if(!dd) return;
  const esc = bookingV2StaffDDEsc, cur = _bkV2.newBooking && _bkV2.newBooking.staffId, groups = bookingV2StaffGroups(q);
  _bkV2StaffDDActive = -1;
  dd.innerHTML = groups.length ? groups.map(g=>`<div class="bkv2-nb-dd-hd" style="font-size:11px;font-weight:700;color:#5B6170"><span>${esc(g.name)}</span><span style="font-weight:500">${g.list.length}</span><span style="flex:1;height:1px;background:#ECEBE6"></span></div>`
    + g.list.map(s=>`<div class="bkv2-nb-dd-item" data-id="${esc(s.id)}" onclick="bookingV2StaffDDPick(this.dataset.id)" style="font-size:13px;padding-left:16px${s.id===cur?';font-weight:700;color:#1683C7':''}"><span style="flex:1;min-width:0">${esc(String(s.name||s.code||'').trim())}</span><span class="bkv2-nb-dd-code">${s.id===cur?'✓':esc(s.name?s.code:'')}</span></div>`).join('')).join('')
    : '<div class="bkv2-nb-dd-empty">ไม่พบพนักงาน</div>';
  dd.classList.add('open'); dd.scrollTop = 0;
}
function bookingV2StaffDDReopen(){ const dd = document.getElementById('bkv2-staff-dd'); if(dd && !dd.classList.contains('open')) bookingV2StaffDDShow(''); }
function bookingV2StaffDDHide(){ const dd = document.getElementById('bkv2-staff-dd'); if(dd) dd.classList.remove('open'); }
function bookingV2StaffDDKey(e){
  const dd = document.getElementById('bkv2-staff-dd'); if(!dd || e.isComposing) return;
  const open = dd.classList.contains('open');
  if(e.key==='ArrowDown' || e.key==='ArrowUp'){
    e.preventDefault();
    if(!open) bookingV2StaffDDShow('');
    const items = dd.querySelectorAll('.bkv2-nb-dd-item');
    _bkV2StaffDDActive = Math.max(0, Math.min(items.length-1, _bkV2StaffDDActive + (e.key==='ArrowDown'?1:-1)));
    items.forEach((el,i)=>el.classList.toggle('active', i===_bkV2StaffDDActive));
    if(items[_bkV2StaffDDActive]) items[_bkV2StaffDDActive].scrollIntoView({block:'nearest'});
  } else if(e.key==='Enter'){
    e.preventDefault(); if(!open) return;
    /* Enter takes the highlighted row, or the only match · it never guesses among several */
    const items = dd.querySelectorAll('.bkv2-nb-dd-item'), hit = items[_bkV2StaffDDActive] || (items.length===1 ? items[0] : null);
    if(hit) bookingV2StaffDDPick(hit.dataset.id);
  } else if(e.key==='Escape'){
    const i = document.getElementById('bkv2-staff-input'); if(i) i.value = bookingV2StaffDDName(_bkV2.newBooking && _bkV2.newBooking.staffId);
    bookingV2StaffDDHide();
  }
}
function bookingV2StaffDDPick(id){
  const i = document.getElementById('bkv2-staff-input');
  if(i){ i.onblur = null; i.value = bookingV2StaffDDName(id); i.blur(); }
  bookingV2StaffDDHide();
  bookingV2SetBookingField('staffId', id);
}
function bookingV2StaffDDLeave(){
  bookingV2StaffDDHide();
  const i = document.getElementById('bkv2-staff-input'), d = _bkV2.newBooking; if(!i || !d) return;
  if(!i.value.trim() && d.staffId){
    d.staffId = '';
    setTimeout(()=>{ if(_bkV2.newBooking===d) bookingV2SetBookingField('staffId', d.staffId); }, 200);   /* let the click that left the field land first */
    return;
  }
  i.value = bookingV2StaffDDName(d.staffId);
}
