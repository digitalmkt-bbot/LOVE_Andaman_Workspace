/* Operation-backend attachment transport. Legacy callers keep their /api/attach behaviour. */
(function(){
  'use strict';
  var O=window.laOps; if(!O) return;
  var originalFetch=window.fetch;
  function on(){ return O.enabled && O.enabled(); }
  function path(id){ return '/v1/attachments/'+encodeURIComponent(id); }
  function legacyPath(id){ return '/api/attach/'+encodeURIComponent(id); }
  function json(r){ return r.text().then(function(t){ var j=null; try{ j=t?JSON.parse(t):null; }catch(_){} if(!r.ok){ var e=new Error((j&& (j.message||j.error))||('HTTP '+r.status)); e.status=r.status; e.body=j; throw e; } return j; }); }
  /* Legacy callers do r.json() then test j.error. The server answers {statusCode,message} on a
     refusal and an empty 204 on delete, so translate both to the legacy shape. */
  function legacyReply(r){
    return r.text().then(function(t){
      var j=null; try{ j=t?JSON.parse(t):null; }catch(_){}
      if(!r.ok){ j={error:(j&&(j.message||j.error))||('HTTP '+r.status), code:(j&&j.code)||null}; return new Response(JSON.stringify(j),{status:r.status,headers:{'Content-Type':'application/json'}}); }
      if(!j) j={ok:true};
      if(j.name&&!j.filename) j.filename=j.name;
      return new Response(JSON.stringify(j),{status:200,headers:{'Content-Type':'application/json'}});
    });
  }
  /* Compatibility only for any unconverted extension callers: route that legacy
     transport in ops mode; all other fetches, including /api/mailimg, are untouched. */
  window.fetch=function(input, opts){
    if(!on() || typeof input!=='string' || input.indexOf('/api/attach')!==0) return originalFetch.apply(this,arguments);
    var m=(opts&&opts.method||'GET').toUpperCase(), id=input.slice('/api/attach/'.length).split('?')[0]; try{ id=decodeURIComponent(id); }catch(_){}
    if(m==='POST'){
      var body={}; try{ body=JSON.parse((opts&&opts.body)||'{}'); }catch(_){}
      return window.laOpsFetch('/v1/attachments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({filename:body.filename,mime:body.mime,data_b64:body.dataB64})}).then(legacyReply);
    }
    if(m==='DELETE') return window.laOpsFetch(path(id),{method:'DELETE'}).then(legacyReply);
    return window.laOpsFetch(path(id),opts);
  };
  function upload(file){
    var body={ filename:file && file.filename, mime:file && file.mime, data_b64:file && (file.data_b64 || file.dataB64) };
    if(on()) return window.laOpsFetch('/v1/attachments',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}).then(json).then(function(meta){ if(meta&&meta.name&&!meta.filename) meta.filename=meta.name; return meta; });
    return originalFetch('/api/attach',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({bookingId:file&&file.bookingId,filename:body.filename,mime:body.mime,dataB64:body.data_b64})}).then(json);
  }
  function remove(id){
    dropCached(id);
    if(on()) return window.laOpsFetch(path(id),{method:'DELETE'}).then(function(r){ if(!r.ok) return json(r); return null; });
    return originalFetch(legacyPath(id),{method:'DELETE'}).then(function(r){ if(!r.ok) return json(r); return null; });
  }
  function blob(id){
    if(!on()) return originalFetch(legacyPath(id)).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.blob(); });
    return window.laOpsFetch(path(id)).then(function(r){ if(!r.ok) throw new Error('HTTP '+r.status); return r.blob(); });
  }
  /* Browser URL consumers cannot carry the Bearer header. Mark them with this
     attribute and the observer below replaces a harmless placeholder with a blob URL. */
  function viewAttr(id){ return on() ? 'data-la-attachment-id="'+String(id).replace(/&/g,'&amp;').replace(/"/g,'&quot;')+'"' : ''; }
  var blank='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
  function viewUrl(id){ return on() ? 'about:blank#la-attachment-'+encodeURIComponent(id) : legacyPath(id); }
  /* §attachKeep (2026-11-30) · owner: "ตรวจเช็คเอกสาร ต้องรีโหลดทุกครั้งที่กด". Every tick / verdict redraws the Doc Check drawer, and
     each new <img>/<iframe> downloaded its file again (blank, then the scan reloading). An attachment id never changes its bytes, so
     one blob URL per id is kept (newest 80; an older one is revoked) and a redrawn element gets it at once, before paint. */
  var urlCache=new Map(), URL_CACHE_MAX=80;
  function cachedUrl(id){
    var c=urlCache.get(id);
    if(c){ urlCache.delete(id); urlCache.set(id,c); return c; }
    c={url:null,p:null};
    c.p=blob(id).then(function(b){ c.url=URL.createObjectURL(b); return c.url; },function(e){ if(urlCache.get(id)===c) urlCache.delete(id); throw e; });
    urlCache.set(id,c);
    while(urlCache.size>URL_CACHE_MAX){ var k=urlCache.keys().next().value, old=urlCache.get(k); urlCache.delete(k); if(old&&old.url){ try{ URL.revokeObjectURL(old.url); }catch(_){} } }
    return c;
  }
  function dropCached(id){ var c=urlCache.get(String(id)); if(!c) return; urlCache.delete(String(id)); if(c.url){ try{ URL.revokeObjectURL(c.url); }catch(_){} } }
  function hydrate(el){
    var id=el&&el.getAttribute&&el.getAttribute('data-la-attachment-id'); if(!id||el.dataset.laAttachmentLoading) return;
    el.dataset.laAttachmentLoading='1';
    var put=function(u){ if(el.tagName==='IMG'||el.tagName==='IFRAME'||el.tagName==='VIDEO') el.src=u; else el.href=u; el.dataset.laAttachmentUrl=u; };
    var c=cachedUrl(id);
    if(c.url){ put(c.url); return; }
    c.p.then(put,function(e){ try{ console.warn('[ops] attachment '+id+' could not be shown: '+e.message); }catch(_){} });
  }
  function legacyView(el){
    if(!on() || !el || !el.getAttribute) return;
    var raw=el.getAttribute('src')||el.getAttribute('href')||'';
    var m=/^\/api\/attach\/([^?#]+)/.exec(raw) || /#la-attachment-([^?#]+)/.exec(raw); if(!m) return;
    el.setAttribute('data-la-attachment-id',decodeURIComponent(m[1]));
    /* §flVideo · a fleet clip plays from a blob copy of the whole file (<= 6 MB): a <video> cannot send the Bearer header, so the server's HTTP Range (206) is for direct fetches only */
    if(el.hasAttribute('src')){ if(el.tagName==='VIDEO') el.removeAttribute('src'); else el.setAttribute('src',el.tagName==='IFRAME'?'about:blank':blank); } else el.setAttribute('href',blank);
    hydrate(el);
  }
  function scan(root){
    if(!root) return;
    if(root.nodeType===1){ legacyView(root); if(root.hasAttribute&&root.hasAttribute('data-la-attachment-id')) hydrate(root); }
    if(root.querySelectorAll){
      Array.prototype.forEach.call(root.querySelectorAll('img[src^="/api/attach/"],iframe[src^="/api/attach/"],video[src^="/api/attach/"],a[href^="/api/attach/"],img[src*="#la-attachment-"],iframe[src*="#la-attachment-"],video[src*="#la-attachment-"],a[href*="#la-attachment-"]'),legacyView);
      Array.prototype.forEach.call(root.querySelectorAll('[data-la-attachment-id]'),hydrate);
    }
  }
  function observe(){ scan(document); new MutationObserver(function(ms){ ms.forEach(function(m){ Array.prototype.forEach.call(m.addedNodes,scan); }); }).observe(document.documentElement,{childList:true,subtree:true}); }
  (window.laDomReady||function(f){f()})(observe);   // §domReady

  /* ---- Print windows, OCR and project documents ------------------------------------
     Print sheets write HTML into a new window with /api/attach/<id> URLs, and Tesseract
     fetches such a URL itself; neither can send the Bearer header.  Fetch the bytes
     first and hand over blob URLs. */
  /* §printBlank (2026-11-30) · viewUrl() writes about:blank#la-attachment-<id>: replace the whole URL, prefix included.
     Matching only "#la-attachment-<id>" left src="about:blankblob:…", so every image of the reference and slip packs
     (Travel Summary, Doc Check) printed as an empty grey box although the files downloaded. */
  var ATTACH_RE=/(?:\/api\/attach\/|(?:about:blank)?#la-attachment-)([A-Za-z0-9_.~%\-]+)/g;
  function idsIn(html){ var out=[],m; ATTACH_RE.lastIndex=0; while((m=ATTACH_RE.exec(String(html)))){ var id=decodeURIComponent(m[1]); if(out.indexOf(id)<0) out.push(id); } return out; }
  function rewriteHtml(html,urls){ return String(html).replace(ATTACH_RE,function(all,enc){ var id=decodeURIComponent(enc); return urls[id]||blank; }); }
  function blobUrls(ids){
    var urls={};
    return Promise.all(ids.map(function(id){ return blob(id).then(function(b){ urls[id]=URL.createObjectURL(b); },function(){}); })).then(function(){ return urls; });
  }
  function wrapGlobal(name,make){
    var orig=window[name]; if(typeof orig!=='function'||orig.__laAttach) return;
    var w=make(orig); w.__laAttach=true; window[name]=w;
  }
  /* The legacy print functions call window.open('','_blank') and document.write() synchronously.
     While one runs, hand it a stand-in window that rewrites the attachment URLs, then writes to the real one. */
  function withStandIn(orig,self,args){
    var realOpen=window.open;
    window.open=function(u){
      var real=realOpen.apply(window,arguments);
      if((u!==''&&u!=null)||!real) return real;
      var buf='', done;
      return { __laReal:real, __laReady:new Promise(function(r){ done=r; }), closed:false,
        focus:function(){ try{real.focus();}catch(_){} }, print:function(){ try{real.print();}catch(_){} },
        /* §pcPrintOpen (2026-11-29) · pcPrintWin calls w.document.open() before write(): without open() here it threw and
           every petty-cash print (สมุดเดินบัญชี, ใบรับรองแทนใบเสร็จ, สรุปตั้งเบิก, ใบตั้งเบิก, ใบเสร็จ) opened a blank window */
        document:{ open:function(){ buf=''; }, write:function(h){ buf+=h; }, close:function(){
          blobUrls(idsIn(buf)).then(function(urls){ real.document.write(rewriteHtml(buf,urls)); real.document.close(); done(real); });
        } } };
    };
    try{ return orig.apply(self,args); } finally{ window.open=realOpen; }
  }
  function installPrint(){
    ['pfmPrintReport','tsPrintSheet','docCheckPrintPack','pcPrintWin'].forEach(function(n){
      wrapGlobal(n,function(orig){ return function(){ return on()?withStandIn(orig,this,arguments):orig.apply(this,arguments); }; });
    });
    wrapGlobal('_docPackDrive',function(orig){ return function(w){
      if(w&&w.__laReal){ var self=this; return w.__laReady.then(function(real){ return orig.call(self,real); }); }
      return orig.apply(this,arguments);
    }; });
    wrapGlobal('_docOcrGetWorker',function(orig){ return function(){
      var p=orig.apply(this,arguments); if(!on()) return p;
      return p.then(function(wk){
        if(!wk||wk.__laProxy) return wk;
        var px=Object.create(wk); px.__laProxy=true;
        px.recognize=function(img){
          var m=typeof img==='string'&&(/^(?:\/api\/attach\/|about:blank#la-attachment-)([^?#]+)/.exec(img)), args=arguments;
          if(!m) return wk.recognize.apply(wk,args);
          return blob(decodeURIComponent(m[1])).then(function(b){ var u=URL.createObjectURL(b);
            var rest=[].slice.call(args,1);
            return wk.recognize.apply(wk,[u].concat(rest)).then(function(r){ URL.revokeObjectURL(u); return r; },function(e){ URL.revokeObjectURL(u); throw e; }); });
        };
        return px;
      });
    }; });
  }
  /* Fleet project documents: upload the file (shim above), then name it to the server. */
  function installFleetDocs(){
    var F=O.fleetDaily; if(!F||!F.projectDoc) return;
    function fail(t){ return function(e){ O.fail(t,e); return null; }; }
    function chain(){ var p=Promise.resolve(); return { add:function(fn){ p=p.then(fn); return p; } }; }
    wrapGlobal('flProjAddPhoto',function(orig){ return function(projId){
      if(!on()) return orig.apply(this,arguments);
      _flProjPickFiles('image/*',true,function(files){
        var c=chain();
        _flProjUploadAll(files,projId,function(meta){ c.add(function(){ return F.projectDoc('POST',projId,'',{attachment_id:meta.id,name:meta.name,type:'photo'}); }).catch(fail('Photo was not added')); },function(){});
      });
    }; });
    wrapGlobal('flProjAttachDoc',function(orig){ return function(projId){
      if(!on()) return orig.apply(this,arguments);
      var nameEl=document.getElementById('proj-doc-name-'+projId), noteEl=document.getElementById('proj-doc-note-'+projId);
      var typed=(nameEl&&nameEl.value.trim())||'', note=(noteEl&&noteEl.value.trim())||'';
      _flProjPickFiles('',true,function(files){
        var c=chain();
        _flProjUploadAll(files,projId,function(meta,f){
          var b={attachment_id:meta.id,name:(files.length===1&&typed)?typed:(meta.name||f.name||'file')}; if(note) b.note=note;
          c.add(function(){ return F.projectDoc('POST',projId,'',b); }).catch(fail('Document was not added'));
        },function(n){ if(n){ if(nameEl) nameEl.value=''; if(noteEl) noteEl.value=''; } });
      });
    }; });
    wrapGlobal('flProjAttachToDoc',function(orig){ return function(projId,docId){
      if(!on()) return orig.apply(this,arguments);
      _flProjPickFiles('',false,function(files){
        var c=chain();
        _flProjUploadAll(files,projId,function(meta){ c.add(function(){ return F.projectDoc('PATCH',projId,docId,{attachment_id:meta.id}); }).catch(fail('File was not attached')); },function(){});
      });
    }; });
    wrapGlobal('flProjAddPhotoUrl',function(orig){ return function(projId){
      if(!on()) return orig.apply(this,arguments);
      var url=prompt('Image URL (paste a link):',''); if(!url) return;
      var cap=prompt('Caption (optional):','')||'', b={type:'photo',url:url.trim()}; if(cap){ b.name=cap; b.note=cap; }
      return F.projectDoc('POST',projId,'',b).catch(fail('Photo was not added'));
    }; });
    wrapGlobal('flProjAddDocRecord',function(orig){ return function(projId,name,url,note){
      if(!on()) return orig.apply(this,arguments);
      var b={name:name}; if(url) b.url=url; if(note) b.note=note;
      return F.projectDoc('POST',projId,'',b).catch(fail('Document was not added'));
    }; });
    wrapGlobal('flProjUpdateDocStatus',function(orig){ return function(projId,docId,status){
      if(!on()) return orig.apply(this,arguments);
      return F.projectDoc('PATCH',projId,docId,{status:status}).catch(fail('Document status was not changed'));
    }; });
    wrapGlobal('flProjDeleteDoc',function(orig){ return function(projId,docId){
      if(!on()) return orig.apply(this,arguments);
      if(!confirm('Delete this document?')) return;
      return F.projectDoc('DELETE',projId,docId).catch(fail('Document was not deleted'));
    }; });
  }
  /* Payment slips. Two homes on the server:
       - a slip on a recorded invoice payment: POST/DELETE /v1/invoices/:id/payments/:pid/slips
       - a slip on the booking itself (the legacy "amount 0, not tied to a payment" slip, the
         only kind pfmSlipsAttach adds): POST /v1/bookings/:id/slips {attachment_id} and
         DELETE /v1/bookings/:id/slips/:slip_id. No If-Match: the server treats it as evidence added
         after the fact.
     The slip list on screen is rebuilt from both; nothing is written to bk.paymentSlips for
     persistence. A booking carries them as bk.slips = [{id, attachmentId, addedAt, addedBy}]
     (mapped in 40-ops-bookings.js). The server holds no name/mime for a booking slip, so the
     upload's own metadata is remembered here for the session. */
  var slipMeta={};
  function slipInvoice(bkId){ return typeof window.acctBookingInvoice==='function' ? window.acctBookingInvoice(bkId) : null; }
  function livePayments(inv){ return ((inv&&inv.payments)||[]).filter(function(p){ return p&&!p.deletedAt; }); }
  function bkOf(bkId){ return (typeof SB_BOOKINGS!=='undefined'?SB_BOOKINGS:[]).find(function(x){ return x&&x.id===bkId; }); }
  function syncSlipView(bkId){
    var b=bkOf(bkId), inv=slipInvoice(bkId); if(!b) return;
    var out=[]; livePayments(inv).forEach(function(p){ (p.slips||[]).forEach(function(s){ if(s&&s.id) out.push({id:s.id,name:s.name,mime:s.mime,size:s.size,kind:'payment',amount:p.amount,at:p.recordedAt,by:p.recordedBy,paymentId:p.id}); }); });
    var onPay={}; out.forEach(function(x){ onPay[x.id]=1; });   /* §pfmSlipCount · a PFM payment's slip is linked to the booking too (31-ops-pfm.js): list the file once */
    (b.slips||[]).forEach(function(s){ if(!s||!s.attachmentId||onPay[s.attachmentId]) return; var m=slipMeta[s.attachmentId]||{}; out.push({id:s.attachmentId,slipId:s.id,name:m.name||'',mime:m.mime||'',size:m.size||0,kind:'booking',amount:0,at:s.addedAt,by:s.addedBy}); });
    b.paymentSlips=out;
  }
  function rerenderSlips(bkId){ syncSlipView(bkId); if(typeof window.pfmSlipsRender==='function') window.pfmSlipsRender(); }
  wrapGlobal('pfmViewSlips',function(orig){ return function(bkId){ if(on()) syncSlipView(bkId); return orig.apply(this,arguments); }; });
  function slipFrom(r){ return { id:r.id, attachmentId:r.attachment_id||r.attachmentId, addedAt:r.added_at||r.addedAt||'', addedBy:r.added_by||r.addedBy||'' }; }
  /* upload, then link to the booking; a refused link removes the upload again */
  function attachSlip(bkId, blobData, mime, name, done){
    var b=bkOf(bkId);
    if(!b||!b.opsId){ alert('This booking is not on the server yet, so a slip cannot be attached.'); return; }
    var fr=new FileReader();
    fr.onload=function(){
      var b64=String(fr.result).split(',')[1]||'';
      upload({filename:name,mime:mime,dataB64:b64}).then(function(meta){
        return O.post('/v1/bookings/'+encodeURIComponent(b.opsId)+'/slips',{attachment_id:meta.id}).then(function(row){
          slipMeta[meta.id]={name:meta.filename||meta.name||name,mime:meta.mime||mime,size:meta.size||0};
          var s=slipFrom(row||{}); if(!s.attachmentId) s.attachmentId=meta.id;
          b.slips=(b.slips||[]).filter(function(x){ return x.id!==s.id&&x.attachmentId!==s.attachmentId; }).concat([s]);
          rerenderSlips(bkId);
          if(typeof done==='function') try{ done({ id:meta.id, name:slipMeta[meta.id].name, mime:slipMeta[meta.id].mime, size:slipMeta[meta.id].size, slipId:s.id }); }catch(_){}
        },function(e){
          O.fail('Slip was not attached',e);
          return remove(meta.id).then(null,function(){});
        });
      },function(e){ O.fail('Slip upload failed',e); });
    };
    fr.readAsDataURL(blobData);
  }
  /* §rsFeeEdit (2026-12-11) · a file picked in "แก้ค่าเลื่อนวัน" (18-rsfee-edit.js) goes on the booking as a booking slip, images downscaled as pfmSlipsAttach does */
  window.laOpsAttachBookingSlip=function(bkId, file, done){
    if(!on()||!file) return;
    if(file.size>6*1024*1024){ alert('File "'+(file.name||'file')+'" is over 6MB'); return; }
    if(/^image\//.test(file.type||'')){
      var dn=(typeof window._bkV2DownscaleImage==='function')?window._bkV2DownscaleImage:function(f,m,cb){ cb(f,f.type); };
      dn(file,1600,function(bl,mi){ if(bl) attachSlip(bkId,bl,mi,((file.name||'file').replace(/\.[^.]+$/,''))+'.jpg',done); else attachSlip(bkId,file,file.type,file.name||'file',done); });
    } else attachSlip(bkId,file,file.type||'application/octet-stream',file.name||'file',done);
  };
  wrapGlobal('pfmSlipsAttach',function(orig){ return function(file, kind){
    if(!on()) return orig.apply(this,arguments);
    var bkId=(typeof _pfmSlipBk!=='undefined'?_pfmSlipBk:null); if(!bkId||!file) return;
    var post=function(bl,mime,name){
      if(bl&&bl.size>6*1024*1024){ alert('File "'+name+'" is over 6MB'); return; }
      attachSlip(bkId,bl,mime,name);
    };
    if(/^image\//.test(file.type||'')){
      var dn=(typeof window._bkV2DownscaleImage==='function')?window._bkV2DownscaleImage:function(f,m,cb){ cb(f,f.type); };
      dn(file,1600,function(bl,mi){ if(bl) post(bl,mi,((file.name||'slip').replace(/\.[^.]+$/,''))+'.jpg'); else post(file,file.type,file.name||'slip'); });
    } else post(file,file.type||'application/octet-stream',file.name||'file');
  }; });
  /* §paySlip (sync 11-16) · the By trip payment window's slip button. Legacy uploaded through pckSlipUpload (a pier slip),
     relabelled it a payment slip of the booking and saved the blob. Here it is a booking slip on the server from the start
     (POST /v1/bookings/:id/slips, as pfmSlipsAttach), so Travel Summary sees it at once. When a payment is then recorded in
     the same window, ops/30 sends these files as the payment's slip_ids and takes the booking-level link off again
     (laOps.paySlips.unlink), so the slip shows once, tied to that payment, as legacy's does. */
  function putPaySlip(bkId, s){
    var M=(typeof _bkV2PaySlips!=='undefined')?_bkV2PaySlips:null; if(!M) return;
    (M[bkId]=M[bkId]||[]).push(s);
    var el=document.getElementById('bkv2-pay-slips'); if(el && typeof window.bookingV2PaySlipList==='function') el.innerHTML=window.bookingV2PaySlipList(bkId);
  }
  wrapGlobal('bookingV2PaySlipPick',function(orig){ return function(bkId, inp){
    if(!on()) return orig.apply(this,arguments);
    var fs=Array.prototype.slice.call((inp&&inp.files)||[]); if(!fs.length) return;
    var el=document.getElementById('bkv2-pay-slips'); if(el) el.textContent='กำลังอัปโหลด…';
    fs.forEach(function(file){
      var post=function(bl,mime,name){
        if(bl&&bl.size>6*1024*1024){ alert('File "'+name+'" is over 6MB'); return; }
        attachSlip(bkId,bl,mime,name,function(s){ putPaySlip(bkId,s); });
      };
      if(/^image\//.test(file.type||'')){
        var dn=(typeof window._bkV2DownscaleImage==='function')?window._bkV2DownscaleImage:function(f,m,cb){ cb(f,f.type); };
        dn(file,1600,function(bl,mi){ if(bl) post(bl,mi,((file.name||'slip').replace(/\.[^.]+$/,''))+'.jpg'); else post(file,file.type,file.name||'slip'); });
      } else post(file,file.type||'application/octet-stream',file.name||'file');
    });
    if(inp) inp.value='';
  }; });
  O.paySlips={
    /* the booking-level link of a slip that has just become a payment's slip */
    unlink:function(bkId, slipId){
      var b=bkOf(bkId); if(!b||!b.opsId||!slipId) return Promise.resolve(null);
      return O.del('/v1/bookings/'+encodeURIComponent(b.opsId)+'/slips/'+encodeURIComponent(slipId)).then(function(){
        b.slips=(b.slips||[]).filter(function(x){ return x.id!==slipId; }); syncSlipView(bkId);
      });
    }
  };
  wrapGlobal('pfmSlipDelete',function(orig){ return function(id){
    if(!on()) return orig.apply(this,arguments);
    var bkId=(typeof _pfmSlipBk!=='undefined'?_pfmSlipBk:null); if(!bkId) return;
    var b=bkOf(bkId), direct=b&&(b.slips||[]).find(function(s){ return s&&s.attachmentId===id; });
    if(direct){
      if(!confirm('Delete this slip permanently?')) return;
      var gone=function(){ b.slips=(b.slips||[]).filter(function(s){ return s.id!==direct.id; }); rerenderSlips(bkId); };
      return O.del('/v1/bookings/'+encodeURIComponent(b.opsId)+'/slips/'+encodeURIComponent(direct.id)).then(function(){
        gone();
        return remove(id).then(null,function(e){ O.fail('Slip file was not deleted',e); });
      },function(e){
        if(e&&e.status===404){ gone(); return remove(id).then(null,function(){}); }   /* the server no longer has it: show what it has */
        O.fail('Slip was not deleted',e);
      });
    }
    var inv=slipInvoice(bkId), pay=livePayments(inv).find(function(p){ return (p.slips||[]).some(function(s){ return s&&s.id===id; }); });
    if(!pay){ alert('This slip is not on the booking or an invoice payment, so it cannot be removed here.'); return; }
    if(!confirm('Delete this slip permanently?')) return;
    return O.money.removePaymentSlip(inv.id,pay.id,id).then(function(){
      rerenderSlips(bkId);
      return remove(id).then(null,function(e){ O.fail('Slip file was not deleted',e); });
    },function(){});
  }; });
  /* §opsDocCheck · Doc Check page (docCheckToggleItem / SetStatus / SetNote and the Pre-Check save) -> the
     document-check commands. Legacy changed bk.docCheck and called _docCheckPersist (-> acctPersistBookings, a no-op
     here), so ticks, verdicts and notes never reached the server. Server first: the local record changes only from the
     booking the server answers with. Day-of writes: no If-Match, so laOps.call through the queue.
       PUT /v1/bookings/{id}/doc-check/items/{item}  {checked}
       PUT /v1/bookings/{id}/doc-check/status        {status:'verified'|'issue', note}  (server stamps by/at + history line)
       PUT /v1/bookings/{id}/doc-check/note          {note}   (typing: debounced, the box is not redrawn)
       PUT /v1/bookings/{id}/doc-check/pre           {at, lang, text, results, auto_tick}  (from docCheckRunPre's save)
     The server spells a pre-check result {result, evidence, detail}; the screen reads {s, ev, detail}: both are kept. */
  (function(){
    function bookingOf(id){ var l=(typeof SB_BOOKINGS!=='undefined'&&Array.isArray(SB_BOOKINGS))?SB_BOOKINGS:[]; return l.find(function(b){ return b&&(b.id===id||b.opsId===id); })||null; }
    function sid(bk){ return encodeURIComponent(bk.opsId||bk.id); }
    function norm(dc){
      if(!dc) return dc;
      var c=JSON.parse(JSON.stringify(dc));
      if(c.pre&&c.pre.results) Object.keys(c.pre.results).forEach(function(k){
        var r=c.pre.results[k]||{}; r.s=r.s||r.result; r.ev=r.ev!=null?r.ev:r.evidence; c.pre.results[k]=r;
      });
      return c;
    }
    function apply(bk,ob){ if(ob&&ob.doc_check) bk.docCheck=norm(ob.doc_check); }
    function redraw(){ try{ if(typeof renderDocCheck==='function') renderDocCheck(); }catch(_){} }
    function guarded(){ return !(typeof window.laGuardEdit==='function' && !window.laGuardEdit('operations')); }
    function put(bk,tail,body,title){
      return O.queue(function(){ return O.call('PUT','/v1/bookings/'+sid(bk)+'/doc-check'+tail,body); }).then(function(ob){
        apply(bk,ob); if(O.wrote) O.wrote('doc-check'); return ob;
      },function(e){ O.fail(title,e); throw e; });
    }
    wrapGlobal('docCheckToggleItem',function(orig){ return function(bkId,k){
      if(!on()) return orig.apply(this,arguments);
      if(!guarded()) return;
      var bk=bookingOf(bkId); if(!bk) return;
      var cur=!!(bk.docCheck&&bk.docCheck.items&&bk.docCheck.items[k]);
      return put(bk,'/items/'+encodeURIComponent(k),{checked:!cur},'Could not save document check').then(redraw,function(){});
    }; });
    wrapGlobal('docCheckSetStatus',function(orig){ return function(bkId,status){
      if(!on()) return orig.apply(this,arguments);
      if(!guarded()) return;
      var bk=bookingOf(bkId); if(!bk) return;
      var note=bk.docCheck&&bk.docCheck.note; if(typeof note!=='string'||note==='') note=null;
      return put(bk,'/status',{status:status,note:note},'Could not save document check').then(function(){
        if(typeof bookingV2AddHistory==='function') bookingV2AddHistory(bk,'edit','Document check · '+(status==='verified'?'✅ verified':status==='issue'?'⚠ issue':status)+(bk.docCheck&&bk.docCheck.note?(' · '+bk.docCheck.note):''),'DocCheck');
        redraw();
      },function(){});
    }; });
    var noteTimer={};
    wrapGlobal('docCheckSetNote',function(orig){ return function(bkId,val){
      if(!on()) return orig.apply(this,arguments);
      var bk=bookingOf(bkId); if(!bk) return;
      bk.docCheck=bk.docCheck||{status:'pending',items:{}}; bk.docCheck.note=val;      // the box keeps what is typed
      clearTimeout(noteTimer[bk.id]);
      noteTimer[bk.id]=setTimeout(function(){
        var text=bk.docCheck&&typeof bk.docCheck.note==='string'?bk.docCheck.note:'';
        O.queue(function(){ return O.call('PUT','/v1/bookings/'+sid(bk)+'/doc-check/note',{note:text===''?null:text}); }).then(function(){ if(O.wrote) O.wrote('doc-check'); },function(e){ O.fail('Could not save document check note',e); });
      },700);
    }; });
    /* docCheckRunPre ends its OCR in _docCheckPersist() (only when the login may edit Operations); _docPre.activeId is
       still the booking then. Send that booking's fresh pre-check once. Any other caller finds nothing to send. */
    var ITEMS=['route','date','lead','pax','voucher','payment','cot','hotel','sreq'], RESULTS=['match','maybe','mismatch','none'];
    wrapGlobal('_docCheckPersist',function(orig){ return function(){
      if(!on()) return orig.apply(this,arguments);
      var id=(typeof _docPre!=='undefined'&&_docPre)?_docPre.activeId:null, bk=id?bookingOf(id):null;
      var pre=bk&&bk.docCheck&&bk.docCheck.pre;
      if(!pre||pre.__sent||!pre.results||pre.error) return;
      pre.__sent=true;
      var results={};
      Object.keys(pre.results).forEach(function(k){
        var r=pre.results[k]||{}; if(ITEMS.indexOf(k)<0||RESULTS.indexOf(r.s||r.result)<0) return;
        results[k]={s:r.s||r.result,ev:r.ev!=null?r.ev:(r.evidence!=null?r.evidence:null),detail:r.detail!=null?r.detail:null};
      });
      var body={at:pre.at,lang:pre.lang||null,text:pre.text||null,results:results,auto_tick:pre.autoTick!==false};
      put(bk,'/pre',body,'Could not save the Pre-Check').then(redraw,function(){ pre.__sent=false; });
    }; });
  })();
  installPrint(); installFleetDocs();
  window.laOpsAttachments={ syncSlipView:syncSlipView, idsIn:idsIn, rewriteHtml:rewriteHtml, legacyReply:legacyReply, upload:upload, remove:remove, blob:blob, viewAttr:viewAttr, viewUrl:viewUrl, scan:scan, responseJson:json };
})();
