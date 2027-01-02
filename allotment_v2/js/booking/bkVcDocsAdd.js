/* §bkDocsAdd (2027-01-02) · owner: "ให้สามารถแนบ VC จากหน้านี้ได้เลย" · on the booking page's "Attached documents" card.
   Before, a voucher could only be added in Edit: open the whole form, attach, save. Here the file goes straight onto the booking:
     POST /v1/attachments (the file) → POST /v1/bookings/{id}/attachments {id, kind} (If-Match)
   Ways in: Upload file (several at once) · Capture screen · paste · drop on the card. Same image size and 6 MB limit as the Edit form.
   Server first: a file shows on the card only after the server has put it on the booking; a refused one is taken off the server again.
   Removing a document stays in Edit. */
var _bkVcDocs = { left:{}, err:{} };   // booking id → files still going up · last refusal shown on the card

function bkVcDocsCanAdd(bk){
  if(!bk || !bk.opsId || !window.laOps || !laOps.enabled()) return false;
  return (typeof acctCanEditBookings!=='function') || acctCanEditBookings();
}
/* the buttons under the card's title · '' for a view-only login */
function bkVcDocsAddHtml(bk){
  if(!bkVcDocsCanAdd(bk)) return '';
  var left=_bkVcDocs.left[bk.id]||0, err=_bkVcDocs.err[bk.id]||'';
  var b='display:flex;align-items:center;justify-content:center;gap:6px;height:38px;border-radius:10px;font-family:inherit;font-size:13px;font-weight:700;white-space:nowrap;box-sizing:border-box;';
  var esc=function(s){ return String(s).replace(/[&<>"']/g,function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); };
  var html;
  if(left) html='<div data-docs-busy="1" style="'+b+'background:#EEF2F8;color:#0B1E5B">กำลังแนบ '+left+' ไฟล์…</div>';
  else {
    var canCap=!!(navigator.mediaDevices&&navigator.mediaDevices.getDisplayMedia);   // phones have no screen capture
    html='<div style="display:grid;grid-template-columns:'+(canCap?'1fr 1fr':'1fr')+';gap:8px">'
      +'<label style="'+b+'background:#0B1E5B;color:#fff;cursor:pointer">📎 แนบ Voucher<input type="file" accept="image/*,application/pdf" multiple style="display:none" onchange="bkVcDocsPick(this)"></label>'
      +(canCap?'<button type="button" onclick="bkVcDocsCapture()" style="'+b+'border:1px solid #D5DBE6;background:#fff;color:#0B1E5B;cursor:pointer">🖥 Capture</button>':'')
    +'</div>'
    +'<div style="margin-top:6px;font-size:11.5px;color:#6B7693;text-align:center">หรือกด '+(_bkV2IsMac()?'Cmd+V':'Ctrl+V')+' วางรูป · ลากไฟล์มาวาง</div>';
  }
  return '<div style="margin:10px 0 12px">'+html+(err?'<div data-docs-err="1" style="margin-top:8px;padding:8px 10px;border-radius:9px;background:#FDEEEC;color:#A32D2D;font-size:12px;line-height:1.45">'+esc(err)+'</div>':'')+'</div>';
}
/* redraw this card only, and only while its booking is the one on screen */
function bkVcDocsDraw(bkId){
  var bk=(typeof bookingV2GetDetailBooking==='function')?bookingV2GetDetailBooking():null, el=document.querySelector('.bkvc2-docs');
  if(bk && el && bk.id===bkId) el.outerHTML=bkVcDocsCard(bk);
}
function bkVcDocsPick(inp){ var fs=Array.prototype.slice.call((inp&&inp.files)||[]); if(inp) inp.value=''; bkVcDocsAdd(fs,'upload'); }
function bkVcDocsCapture(){
  var bk=bookingV2GetDetailBooking(); if(!bk) return;
  var id=bk.id; bookingV2AttachCapture(function(f){ bkVcDocsAdd([f],'capture',id); });   // the booking Capture was pressed on, whatever is open after
}
function bkVcDocsDrag(e){ if(!bkVcDocsCanAdd(bookingV2GetDetailBooking())) return; if(Array.prototype.indexOf.call((e.dataTransfer&&e.dataTransfer.types)||[],'Files')<0) return; e.preventDefault(); e.currentTarget.style.boxShadow='0 0 0 2px #00BCDF'; }
function bkVcDocsDragOut(e){ e.currentTarget.style.boxShadow=''; }
function bkVcDocsDrop(e){ bkVcDocsDragOut(e); var fs=Array.prototype.slice.call((e.dataTransfer&&e.dataTransfer.files)||[]); if(!fs.length) return; e.preventDefault(); bkVcDocsAdd(fs,'upload'); }

/* a picture is brought down to 2400px JPEG, as in the Edit form; anything else goes as it is → {blob,mime,name} */
function _bkVcDocsPrep(file){
  return new Promise(function(ok,no){
    var out=function(bl,mime,name){ if(bl.size>6*1024*1024) no(new Error('ไฟล์ใหญ่เกิน 6MB')); else ok({blob:bl,mime:mime,name:name}); };
    if(/^image\//.test(file.type||'')) _bkV2DownscaleImage(file,2400,function(b,m){ if(b) out(b,m,((file.name||'image').replace(/\.[^.]+$/,''))+'.jpg'); else out(file,file.type,file.name||'image'); });
    else if(file.type==='application/pdf') out(file,file.type,file.name||'file.pdf');
    else no(new Error('แนบได้เฉพาะรูปหรือ PDF'));
  });
}
function _bkVcDocsB64(blob){ return new Promise(function(ok,no){ var fr=new FileReader(); fr.onload=function(){ ok(String(fr.result).split(',')[1]||''); }; fr.onerror=function(){ no(new Error('อ่านไฟล์ไม่ได้')); }; fr.readAsDataURL(blob); }); }
/* put an uploaded file on the booking · another desk saved it meanwhile (stale_version): read it again and send once more, adding a file overwrites nothing */
function _bkVcDocsLink(bkId,meta,kind){
  var O=window.laOps, find=function(){ return SB_BOOKINGS.find(function(b){ return b&&b.id===bkId; }); };
  var send=function(){ return O.anyway(function(f){
    return O.queue(function(){ var bk=find(); if(!bk||!bk.opsId) throw new Error('ไม่พบบุคกิ้งนี้แล้ว');
      return O.bookingWrite('POST','/v1/bookings/'+encodeURIComponent(bk.opsId)+'/attachments',bk,Object.assign({id:meta.id,kind:kind},f)); });
  },{ booking_closed:{ flag:'edit_anyway', ask:function(){ var bk=find(); return 'This booking is '+((bk&&bk.status)||'closed')+'. Attach the document anyway?'; } } }); };
  return send().catch(function(e){
    if(!e||e.code!=='stale_version') throw e;
    return O.bookings.reload(bkId).then(send);
  }).then(function(j){ var bk=find(); if(bk&&j&&j.id) O.bookings.mergeInto(bk,j); O.wrote('booking'); });
}
/* one file after another; a file that fails does not stop the rest */
function bkVcDocsAdd(files,kind,bkId){
  var on=bookingV2GetDetailBooking(), id=bkId||(on&&on.id), bk=id&&SB_BOOKINGS.find(function(b){ return b&&b.id===id; });
  if(!files||!files.length||!bkVcDocsCanAdd(bk)) return Promise.resolve();
  _bkVcDocs.left[id]=(_bkVcDocs.left[id]||0)+files.length; _bkVcDocs.err[id]=''; bkVcDocsDraw(id);
  var A=laOpsAttachments, bad=[];
  return files.reduce(function(p,file){ return p.then(function(){
    return _bkVcDocsPrep(file).then(function(x){ return _bkVcDocsB64(x.blob).then(function(b64){ return A.upload({filename:x.name,mime:x.mime,dataB64:b64}); }); })
      .then(function(meta){ return _bkVcDocsLink(id,meta,kind).catch(function(e){ A.remove(meta.id).catch(function(){}); throw e; }); })   // the server keeps a file that did get linked (409 attachment_in_use)
      .catch(function(e){ if(!(e&&e.declined)) bad.push((file.name||'file')+': '+((e&&e.message)||'error')); })
      .then(function(){ _bkVcDocs.left[id]--; if(bad.length) _bkVcDocs.err[id]='แนบไม่สำเร็จ · '+bad.join(' · '); bkVcDocsDraw(id); });
  }); },Promise.resolve());
}
/* paste on the booking page · text pasted into a box, and the Edit form's own paste, are left alone */
document.addEventListener('paste',function(e){ try{
  if(!document.querySelector('.bkvc2-docs')||document.getElementById('bkv2-attach-sec')) return;
  var t=e.target; if(t&&t.closest&&t.closest('input,textarea,select,[contenteditable="true"]')) return;
  var v=document.getElementById('view-booking'); if(v&&!v.classList.contains('active')) return;
  var fs=Array.prototype.slice.call((e.clipboardData&&e.clipboardData.files)||[]).filter(function(f){ return /^image\/|^application\/pdf$/.test(f.type||''); });
  if(!fs.length||!bkVcDocsCanAdd(bookingV2GetDetailBooking())) return;
  e.preventDefault(); bkVcDocsAdd(fs,'paste');
}catch(_){} });
