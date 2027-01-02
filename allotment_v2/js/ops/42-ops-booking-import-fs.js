/* ══ §bkImpFS (2027-01-02) · owner "อันนี้เป็นการลงบุคอีกกรุ๊ปนึงนะ เป็นไฟล์แบบนี้เช่นกัน"
   ไฟล์ "EXCURSION ON 03.01.2027" (FS Travel) · 1 ไฟล์ = 1 วัน หลายโปรแกรม
   หน้าตา: หัวตาราง  SUPPLIER | TOUR | HOTEL GUIDE | VOUCHER NO. | GUEST NAME | AD | CH | INF | HOTEL NAME | ROOM NO. | DRIVER | REMARKS
     แถวชื่อโปรแกรม (ช่องเดียว) คั่นแต่ละกลุ่ม · "… - INDIVIDUAL" = เหมาลำ · แถว TOTAL ท้ายแต่ละกลุ่ม
   ใช้หน้าจอ Classic เดิม · ต่างแค่เลือกโปรแกรมแยกทีละกลุ่ม (_bkImp.groups · ticket.g = กลุ่มที่เท่าไร)
   กรอกตามที่พนักงานคีย์ใบของ FS Travel อยู่แล้ว:
     DRIVER "FS TRF" = เขารับส่งลูกค้าเอง → จุดรับเป็นท่าเรือ (self-arrive) · ไม่ใส่โรงแรม · สัญชาติ RU · ไกด์รัสเซีย
     REMARKS "INSPECTION" → FOC ประเภท Inspection · ไม่มีเลข voucher ก็นำเข้าได้
     เหมาลำ: เปิดโหมดเหมาลำไว้ให้ · เรือกับราคาพนักงานใส่เอง
   Load order: after 08-app.js (§bkImp) and 42-ops-booking-import-tl.js. Classic script. */
(function(){
  if(typeof bkImpParse!=='function' || typeof bkImpOpen!=='function') return;
  var T=function(v){ return v==null?'':String(v).replace(/\u00a0/g,' ').replace(/\s+/g,' ').trim(); };
  var findCol=function(row, rx){ for(var i=0;i<(row||[]).length;i++){ if(rx.test(T(row[i]))) return i; } return -1; };
  var num=function(v){ var n=parseInt(v,10); return isFinite(n)?n:0; };

  function headRow(R){
    for(var i=0;i<Math.min(R.length,40);i++){ var r=R[i]; if(findCol(r,/^voucher\s*no/i)>=0 && findCol(r,/^guest\s*name/i)>=0 && findCol(r,/^ad$/i)>=0) return i; }
    return -1;
  }
  function parse(R, h){
    var out={fmt:'fs', tour:'Excursion list', date:'', tickets:[], remarks:[], tot:null, people:{}, groups:[]};
    for(var i=0;i<h;i++) (R[i]||[]).forEach(function(v){ var m=T(v).match(/(\d{1,2})[.\/-](\d{1,2})[.\/-](\d{4})/);
      if(m && !out.date && +m[2]>=1 && +m[2]<=12 && +m[1]>=1 && +m[1]<=31) out.date=m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'); });
    var H=R[h], C={sup:findCol(H,/^supplier/i), tour:findCol(H,/^tour/i), guide:findCol(H,/^hotel\s*guide/i), v:findCol(H,/^voucher/i), name:findCol(H,/^guest/i), ad:findCol(H,/^ad$/i), ch:findCol(H,/^chd?$/i),
      inf:findCol(H,/^inf/i), hotel:findCol(H,/^hotel\s*name/i), room:findCol(H,/^room/i), drv:findCol(H,/^driver/i), rem:findCol(H,/^remark/i)};
    var at=function(row, c){ return c<0?'':T(row[c]); };
    var title='';
    var group=function(name){ for(var k=0;k<out.groups.length;k++) if(out.groups[k].title===name) return k;
      out.groups.push({title:name, charter:/individual|private|charter/i.test(name), routeId:'', routeQ:null}); return out.groups.length-1; };
    for(var ri=h+1; ri<R.length; ri++){
      var row=R[ri]||[], vals=row.map(T).filter(Boolean); if(!vals.length) continue;
      if(findCol(row,/^(grand\s+)?total$/i)>=0){
        if(/^grand/i.test(vals[0])) continue;   /* ยอดรวมทั้งไฟล์ซ้ำกับยอดกลุ่ม */
        out.tot=out.tot||{ad:0,chd:0,inf:0}; out.tot.ad+=num(row[C.ad]); out.tot.chd+=C.ch<0?0:num(row[C.ch]); out.tot.inf+=C.inf<0?0:num(row[C.inf]); title=''; continue; }
      var nm=at(row,C.name), ad=num(row[C.ad]), ch=C.ch<0?0:num(row[C.ch]), inf=C.inf<0?0:num(row[C.inf]);
      if(!nm && !(ad+ch+inf)){ if(vals.length===1 && !/^love\s*andaman$/i.test(vals[0])) title=vals[0]; continue; }
      if(at(row,C.v) && /^voucher/i.test(at(row,C.v))) continue;   /* หัวตารางซ้ำ */
      var v=at(row,C.v), noV=!/\d/.test(v), rem=at(row,C.rem), drv=at(row,C.drv);
      out.tickets.push({fs:1, g:group(title||at(row,C.tour)||'(no program)'), ticket:noV?'no voucher':v, noV:noV, seller:at(row,C.guide), names:nm?[nm]:[], ad:ad, chd:ch, inf:inf, trf:drv,
        ownTrf:/\bTRF\b|\btransfer\b/i.test(drv) && !/love/i.test(drv), foc:/\binspection\b|\bFOC\b/i.test(rem), hotel:at(row,C.hotel), room:at(row,C.room), phone:'', remark:rem});
    }
    /* แถวของกลุ่มเดียวกันต้องอยู่ติดกัน (หัวกลุ่มวาดตอนเปลี่ยนกลุ่ม) */
    out.tickets.sort(function(a,b){ return a.g-b.g; });
    if(out.tickets.some(function(t){ return /^FS\b/i.test(t.trf); })) out.tour='FS Travel excursion list';
    return out;
  }
  var origParse=bkImpParse;
  window.bkImpParse=function(wb){
    var info=(wb.Workbook&&wb.Workbook.Sheets)||[], hit=[];
    wb.SheetNames.forEach(function(n,i){ if(info[i]&&info[i].Hidden) return;
      var R=XLSX.utils.sheet_to_json(wb.Sheets[n],{header:1, raw:true, defval:null, blankrows:true}), h=headRow(R); if(h>=0) hit.push({n:n, R:R, h:h}); });
    if(!hit.length) return origParse(wb);
    var P=parse(hit[0].R, hit[0].h);
    if(hit.length>1) P.groups.otherSheets=hit.slice(1).map(function(x){ return x.n; });
    return P;
  };

  /* ค่าเริ่มต้น: เอเยนต์จาก "FS TRF" · โปรแกรมที่เลือกไว้ครั้งก่อน ไม่มีก็ตามที่พนักงานคีย์อยู่ (ดูใบ 20 Dec - 3 Jan) · แก้ได้ในหน้าตรวจ */
  function guessRoute(g){
    var name=/similan/i.test(g.title)?'early similan islands exclusive':/phi\s*phi/i.test(g.title)&&/bamboo/i.test(g.title)?(g.charter?'phi phi bamboo by speedboat':'early phi phi bamboo'):'';
    var r=name&&(ROUTES||[]).find(function(x){ return x && x.active!==false && _bkImpNorm(x.name)===name; }); return r?r.id:'';
  }
  window.bkImpFsInit=function(D){
    var P=bkImpPrefs();
    if(!D.agentId && D.tour==='FS Travel excursion list'){ var a=(SB_AGENTS||[]).find(function(x){ return x && x.active!==false && x.code==='FSTRAVEL'; }); if(a) D.agentId=a.id; }
    D.groups.forEach(function(g){ var p=(P['fs:'+_bkImpNorm(g.title)]||{}).routeId, ok=p&&(ROUTES||[]).some(function(r){ return r && r.id===p && r.active!==false; }); g.routeId=ok?p:guessRoute(g); });
  };

  /* ── ใบนี้อยู่ในระบบแล้วหรือยัง · เฉพาะใบของเอเยนต์นี้
     เลข voucher ตรง → ใช่ · ใบในระบบที่ลืมใส่ voucher / แถวในไฟล์ไม่มี voucher → ดูชื่อ + วัน (+ จำนวนคน) */
  var DEAD=['cancelled','rejected','cancelled_weather'];
  var trip=function(b){ return (b.trips&&b.trips[0])||b; };
  function pax(b){ var o={ad:0,chd:0,inf:0,foc:0}, px=trip(b).pax||{}; if(typeof px==='object') Object.keys(px).forEach(function(k){ var m=k.match(/^(ad|chd|inf|foc)(_|$)/); if(m) o[m[1]]+=(+px[k]||0); }); o.all=o.ad+o.chd+o.inf+o.foc; return o; }
  window.bkImpFsFind=function(t){
    var D=_bkImp; if(!D) return null;
    var L=(SB_BOOKINGS||[]).filter(function(b){ return b && !DEAD.includes(b.status) && (!D.agentId || b.agentId===D.agentId); });
    var v=_bkImpNorm(t.ticket), hit=t.noV?null:L.find(function(b){ return _bkImpNorm(b.voucherRef)===v; }); if(hit) return hit;
    var k=_bkImpNameKey(t.names[0]); if(!k) return null;
    return L.find(function(b){ return !_bkImpNorm(b.voucherRef) && trip(b).date===D.date && _bkImpNameKey(b.leadPax)===k && (t.noV || pax(b).all===t.ad+t.chd+t.inf); })||null;
  };
  var origDiff=window.bkImpDiff;
  window.bkImpDiff=function(t, ex){
    if(!t||!t.fs) return origDiff?origDiff(t, ex):[];
    var D=_bkImp, L=[], p=pax(ex), tr=trip(ex), g=D.groups[t.g]||{}, rn=function(id){ return ((ROUTES||[]).find(function(r){ return r.id===id; })||{}).name||id; };
    if(!t.noV && !_bkImpNorm(ex.voucherRef)) L.push('ใบในระบบยังไม่ได้ใส่เลข voucher → '+t.ticket);
    if(p.all>0 && (p.ad+p.foc!==t.ad || p.chd!==t.chd || p.inf!==t.inf)) L.push('จำนวนคน: ระบบ '+(p.ad+p.foc)+'/'+p.chd+'/'+p.inf+' → ไฟล์ '+t.ad+'/'+t.chd+'/'+t.inf);
    if(tr.date && D.date && tr.date!==D.date) L.push('วันเที่ยว: ระบบ '+tr.date+' → ไฟล์ '+D.date);
    if(tr.routeId && g.routeId && tr.routeId!==g.routeId) L.push('โปรแกรม: ระบบ "'+rn(tr.routeId)+'" · ไฟล์เลือก "'+rn(g.routeId)+'"');
    return L;
  };
  /* ไฟล์นี้มีครบทุกโปรแกรมของวัน · ใบเรือของเอเยนต์ในวันนั้นที่ไม่มีแถวไหนตรง = อาจยกเลิก/ย้ายวัน */
  var origMissing=window.bkImpMissing;
  window.bkImpMissing=function(D){
    if(!D||!D.groups) return origMissing?origMissing(D):[];
    if(!D.agentId||!D.date) return [];
    var have={}; D.tickets.forEach(function(t){ var b=window.bkImpFsFind(t); if(b) have[b.id]=1; });
    return (SB_BOOKINGS||[]).filter(function(b){ return b && b.agentId===D.agentId && !DEAD.includes(b.status) && !have[b.id] && trip(b).date===D.date
      && bkImpIsBoat((ROUTES||[]).find(function(r){ return r.id===trip(b).routeId; })); });
  };

  /* ── หน้าตรวจ ── */
  window.bkImpFsNote=function(D){
    var o=D.groups.otherSheets;
    return '<div style="font-size:12px;color:#6B7489;align-self:end;padding-bottom:8px">ไฟล์นี้มี '+D.groups.length+' โปรแกรม · เลือกโปรแกรมที่หัวของแต่ละกลุ่มด้านล่าง'
      +(o?'<div style="color:#A32D2D;font-weight:700">อ่านแค่ชีตแรก · ยังไม่ได้อ่านชีต '+_bkImpEsc(o.join(', '))+'</div>':'')+'</div>';
  };
  window.bkImpFsHead=function(D, gi, rts, allow){
    var g=D.groups[gi], e=_bkImpEsc, L=D.tickets.filter(function(t){ return t.g===gi; }), s=function(k){ return L.reduce(function(a,t){ return a+t[k]; },0); };
    var r=(ROUTES||[]).find(function(x){ return x.id===g.routeId; });
    return '<tr style="background:#EAF1FB"><td colspan="5" style="padding:8px"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'
      +'<div style="flex:1 1 300px;min-width:0"><b style="font-size:13px">'+e(g.title)+'</b>'+(g.charter?' <span style="background:#FDE7C8;color:#8A3B00;border-radius:8px;padding:2px 8px;font-size:11px;font-weight:800;white-space:nowrap">เหมาลำ</span>':'')
        +'<div style="font-size:11.5px;color:#6B7489">'+L.length+' tickets · '+s('ad')+' AD · '+s('chd')+' CHD · '+s('inf')+' INF'+(g.charter?' · เรือกับราคาใส่เองในฟอร์ม':'')+'</div></div>'
      +'<div style="flex:1 1 300px;min-width:0"><input list="bkimp-rt-l'+gi+'" aria-label="Program for '+e(g.title)+'" autocomplete="off" value="'+e(g.routeQ!=null?g.routeQ:(r?bkImpRtLbl(r,allow):''))+'" placeholder="type program name" onchange="bkImpPick(\'route\',this.value,'+gi+')" style="height:32px;box-sizing:border-box;border:1.5px solid '+(g.routeId?'#B9C7E0':'#E8A39B')+';border-radius:9px;padding:0 10px;font-family:inherit;font-size:13px;font-weight:700;color:#0F1B3D;background:#fff;width:100%">'
        +'<datalist id="bkimp-rt-l'+gi+'">'+rts.map(function(x){ return '<option value="'+e(bkImpRtLbl(x,allow))+'"></option>'; }).join('')+'</datalist>'
        +(g.routeId?'':'<span style="display:block;color:#A32D2D;font-size:11px;font-weight:700;margin-top:3px">'+(g.routeQ?('No boat program matches "'+e(g.routeQ)+'"'):'เลือกโปรแกรมก่อน')+'</span>')+'</div>'
      +'</div></td></tr>';
  };
  window.bkImpFsSub=function(D, t){
    var e=_bkImpEsc;
    return '<div style="font-size:10.5px;color:#0F6E56">'+(t.ownTrf?('&rarr; เอเยนต์รับส่งเอง ('+e(t.trf)+') · จุดรับ = ท่าเรือ'):'&rarr; เลือกจุดรับในฟอร์ม')+'</div>'
      +(t.remark?('<div style="font-size:11px;color:#7A4300">'+(t.foc?'<b>FOC</b> · ':'')+e(t.remark)+'</div>'):'');
  };

  /* ── เปิดฟอร์ม ── */
  var PIER={panwa:'nt-panwa-pier', tublamu:'nt-tublamu-pier'};
  var origOpen=bkImpOpen;
  window.bkImpOpen=function(i){
    var before=_bkV2&&_bkV2.newBooking;
    origOpen(i);
    var D=_bkImp, t=D&&D.tickets[i], d=_bkV2&&_bkV2.newBooking; if(!t||!t.fs||!d||d===before) return;   /* d===before = ผู้ใช้ไม่ยอมทิ้งฟอร์มเดิม */
    var g=D.groups[t.g]||{}, tr=d.trips[0], N=[];
    if(t.noV) d.voucherRef='';
    if(/^FS\b/i.test(t.trf)){ d.leadNationality='RU'; d.guides=Object.assign({english:false,chinese:false,otherLang:''}, d.guides||{}, {russian:true}); }
    var th=d.leadNationality==='TH'?'_th':'_fr', px={ad_fr:0,chd_fr:0,inf_fr:0,foc_fr:0,ad_th:0,chd_th:0,inf_th:0,foc_th:0};   /* ลงใหม่ตามสัญชาติที่ตั้งข้างบน */
    px[(t.foc?'foc':'ad')+th]=t.ad; px[(t.foc?'foc':'chd')+th]+=t.chd; px['inf'+th]=t.inf; tr.pax=px;
    if(t.foc){ if(/inspection/i.test(t.remark)) d.focType='insp'; d.focReason=t.remark; }
    if(typeof bookingV2SyncPassengers==='function') bookingV2SyncPassengers();
    if(g.charter){ tr.bookingMode='charter'; N.push('Private Boat'+(t.ownTrf?' - Transfer by agent':'')); }
    if(t.remark && !t.foc && !(t.ownTrf && /^pick\s*-?\s*up/i.test(t.remark))) N.push(t.remark);
    d.notes=N.join(' · ');
    if(t.ownTrf){
      var r=(ROUTES||[]).find(function(x){ return x.id===tr.routeId; }), a=r&&PIER[r.pier];
      d.hotelName=''; d.roomNumber='';
      if(a && bookingV2GetArea(a)){ bookingV2SetPickupArea(a); return; }
      d.pickupAreaId=null;
    }
    bookingV2Render();
  };
})();
