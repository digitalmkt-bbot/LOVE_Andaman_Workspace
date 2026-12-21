/* ══ §bkImpTL (2026-12-15) · owner "อันนี้เป็นการ Import บุคกิ้งอีกฟอร์มนึง ช่วยดูให้หน่อย อาจต้องแยกจาก Classic mode"
   ไฟล์ "FINAL EXCURSION TRANSFER LIST with reservation details" (SAYAMA · RU DMC) · 1 ไฟล์ = 1 โปรแกรม 1 วัน
   หน้าตา: ช่องหัว "(Phuket) Phi Phi + Bamboo (Group)\n16/12/2026\nPHUKET\nTRANSFER LIST" · ตลาด (RU) มุมขวาบน
     หัวตาราง  Cooperate staff | Voucher | Tourist name | Adl | Chd | Inf | Hotel | Room | Time | Touroperator | Res No
     ใต้แต่ละ voucher มีหัวย่อย "Res.tourist name | Birth date | Passport | Dep.date | Dep.flight" + รายชื่อทุกคน
     "Voucher notes: …" ใต้บาง voucher · ท้ายไฟล์ "Grand total: 56 Pax ( 54 Adult, 2 Child, 0 Inf )" + HOTEL TOTALS
   ใช้หน้าจอ Classic เดิมทั้งหมด (รายการตรวจ · เลือก Agent/โปรแกรม · เปิดฟอร์มทีละใบ) แค่เพิ่มตัวอ่านไฟล์แบบนี้
     Classic รู้เองจากหัวตาราง (มี "Voucher" + "Tourist name") · ไฟล์แบบเดิม (Ticket No) อ่านแบบเดิม
   ไม่เก็บพาสปอร์ต / วันเกิด / เที่ยวบิน (ตามที่ตกลงไว้กับ Classic) · วันเกิดใช้แค่ดูว่าใครเป็นเด็ก/ทารก ณ วันเที่ยว
   Load order: after 08-app.js (§bkImp). Classic script. */
(function(){
  if(typeof bkImpParse!=='function' || typeof bkImpOpen!=='function') return;
  var T=function(v){ return v==null?'':String(v).replace(/ /g,' ').trim(); };
  var findCol=function(row, rx){ for(var i=0;i<(row||[]).length;i++){ if(rx.test(T(row[i]))) return i; } return -1; };

  function isTL(R){
    for(var i=0;i<Math.min(R.length,40);i++){ var r=R[i]||[]; if(findCol(r,/^voucher$/i)>=0 && findCol(r,/^tourist\s*name/i)>=0 && findCol(r,/^adl/i)>=0) return i; }
    return -1;
  }
  /* อายุ ณ วันเที่ยว จาก dd.mm.yyyy */
  function ageOn(birth, ymd){
    var m=T(birth).match(/^(\d{1,2})[.\/](\d{1,2})[.\/](\d{4})$/), d=String(ymd||'').split('-'); if(!m||d.length!==3) return null;
    var a=(+d[0])-(+m[3]); if((+d[1])<(+m[2]) || ((+d[1])===(+m[2]) && (+d[2])<(+m[1]))) a--; return a;
  }
  /* วันที่จากข้อความหรือช่องวันที่ของ Excel · ปี 2 หลัก = 20xx · รับเฉพาะปี 2020-2099 */
  var MO={jan:1,feb:2,mar:3,apr:4,may:5,jun:6,jul:7,aug:8,sep:9,oct:10,nov:11,dec:12};
  function tlDate(s, raw){
    if(typeof raw==='number' && raw>43831 && raw<80000 && Math.floor(raw)===raw) return _bkImpYMD(raw);
    if(raw instanceof Date && !isNaN(raw)) return _bkImpYMD(raw);
    s=String(s||''); var m, y, mo, d;
    if((m=s.match(/(^|[^\d])(\d{1,2})\s*[.\/-]\s*(\d{1,2})\s*[.\/-]\s*(\d{4}|\d{2})(?!\d)/))){ d=+m[2]; mo=+m[3]; y=+m[4]; if(y<100) y+=2000; }
    else if((m=s.match(/(\d{1,2})\s*[- ]?\s*([A-Za-z]{3})[A-Za-z]*\.?\s*[- ,]?\s*(\d{4})/)) && MO[m[2].toLowerCase()]){ d=+m[1]; mo=MO[m[2].toLowerCase()]; y=+m[3]; }
    else if((m=s.match(/([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{1,2}),?\s+(\d{4})/)) && MO[m[1].toLowerCase()]){ d=+m[2]; mo=MO[m[1].toLowerCase()]; y=+m[3]; }
    if(!y || y<2020 || y>2099 || mo<1 || mo>12 || d<1 || d>31) return '';
    return y+'-'+String(mo).padStart(2,'0')+'-'+String(d).padStart(2,'0');
  }
  function parseTL(R, h, HL, RAW){
    var out={tour:'', date:'', tickets:[], remarks:[], tot:null, people:{}, fmt:'tl', market:''};
    /* ช่องหัว (หลายบรรทัด) · ตลาด = ช่องตัวพิมพ์ใหญ่ 2 ตัวในแถวบน
       §bkImpTL3 (2026-12-21) ไฟล์ 21 Dec ขึ้น "(no tour name) · (no date)" · หัวไฟล์ไม่ได้อยู่ในรูป "ชื่อทัวร์\n16/12/2026" ช่องเดียวเสมอ
       → หาชื่อทัวร์กับวันที่แยกกัน จากทุกช่องเหนือหัวตาราง · วันที่รับหลายแบบ (16/12/2026 · 16.12.2026 · 16-12-2026 · 16/12/26 · 16 Dec 2026 · ช่องวันที่ของ Excel) */
    var lines=[];
    for(var i=0;i<h;i++){ (R[i]||[]).forEach(function(v,ci){ var s=T(v); if(!s) return;
      if(!out.market && /^[A-Z]{2}$/.test(s)) out.market=s;
      var rv=(RAW&&RAW[i])?RAW[i][ci]:null;
      s.split(/[\r\n]+/).map(T).filter(Boolean).forEach(function(x){ lines.push({s:x, raw:rv}); }); }); }
    lines.forEach(function(L){ if(!out.date) out.date=tlDate(L.s, L.raw); });
    var CITY=/^\((phuket|krabi|khao\s*lak|phang\s*nga)\)\s*/i;
    var tl=lines.find(function(L){ return CITY.test(L.s); });
    var clean=function(x){ return T(String(x).replace(CITY,'').replace(/\d{1,2}\s*[.\/-]\s*\d{1,2}\s*[.\/-]\s*\d{2,4}/,'').replace(/\b\d{1,2}\s+[A-Za-z]{3,9}\.?\s+\d{4}\b/,'').replace(/\b(phuket\s+)?transfer\s+list\b/i,'').replace(/\s+phuket$/i,'')); };
    if(!tl){   /* ไม่มีวงเล็บเมือง · ใช้บรรทัดแรกที่ตัดวันที่ / PHUKET / TRANSFER LIST ออกแล้วยังเหลือชื่อ */
      tl=lines.find(function(L){ var x=clean(L.s); return x.length>3 && /[a-z]/i.test(x) && !/^[A-Z]{2}$/.test(L.s) && !/^(phuket|krabi|khao\s*lak|phang\s*nga)$/i.test(x) && !/^final\b|^page\s*\d/i.test(x); }); }
    if(tl) out.tour=clean(tl.s);
    var H=R[h], C={rep:findCol(H,/^cooperate/i), v:findCol(H,/^voucher$/i), name:findCol(H,/^tourist\s*name/i), ad:findCol(H,/^adl/i), chd:findCol(H,/^chd/i), inf:findCol(H,/^inf/i),
      hotel:findCol(H,/^hotel/i), room:findCol(H,/^room/i), time:findCol(H,/^time/i), op:findCol(H,/^tour\s*operator|^touroperator/i), res:findCol(H,/^res\.?\s*no/i)};
    var num=function(v){ var n=parseInt(v,10); return isFinite(n)?n:0; };
    var cur=null, sub=null;
    for(var ri=h+1; ri<R.length; ri++){
      var row=R[ri]||[], flat=row.map(T).filter(Boolean).join(' ');
      if(/^hotel totals/i.test(flat)) break;
      if(/^grand total/i.test(flat)){
        var g=flat.match(/(\d+)\s*adult[^\d]*(\d+)\s*child[^\d]*(\d+)\s*inf/i); if(g){ out.tot=out.tot||{ad:0,chd:0,inf:0}; out.tot.ad+=+g[1]; out.tot.chd+=+g[2]; out.tot.inf+=+g[3]; }   /* ไฟล์อัพเดทมีหลายบล็อก · รวมยอดทุกบล็อก */
        cur=null; continue;
      }
      var vc=T(row[C.v]);
      if(/^\d{4,}$/.test(vc)){
        var room=T(row[C.room]); if(room==='0') room='';
        var rep=T(row[C.rep]).replace(/\s+T\.\s*/,' · ').replace(/(\d{9,10})\s+\1$/,'$1');
        cur={ticket:vc, seller:'', names:[], ad:num(row[C.ad]), chd:C.chd>=0?num(row[C.chd]):0, inf:C.inf>=0?num(row[C.inf]):0, trf:'',
             hotel:T(row[C.hotel]), room:room, phone:'', lead:T(row[C.name]), time:C.time>=0?T(row[C.time]):'',
             hl:!!(HL&&HL[ri]), op:C.op>=0?T(row[C.op]):'', resNo:C.res>=0?T(row[C.res]):'', rep:rep, vnotes:[], kinds:{}, births:{}};
        out.tickets.push(cur); sub=null; continue;
      }
      if(!cur) continue;
      var sn=findCol(row,/^res\.?\s*tourist\s*name/i);
      if(sn>=0){ sub={name:sn, birth:findCol(row,/^birth/i)}; continue; }
      var vn=flat.match(/^voucher notes?\s*:?\s*(.*)$/i);
      if(vn){ var tx=T(vn[1]).replace(/^[?\s]+/,''); if(tx) cur.vnotes.push(tx); continue; }
      if(sub){ var nm=T(row[sub.name]); if(!nm) continue;
        var a=sub.birth>=0?ageOn(row[sub.birth], out.date):null;
        cur.kinds[nm]=(a!=null && a<2)?'INF':((a!=null && a<12)?'CHD':'AD');
        if(sub.birth>=0) cur.births[nm]=T(row[sub.birth]);
        cur.names.push(nm);
        (out.people[cur.ticket]=out.people[cur.ticket]||[]).push({key:_bkImpNameKey(nm), name:nm, country:out.market}); }
    }
    /* หัวหน้ากลุ่ม = Tourist name ขึ้นก่อน · ถ้ารายชื่อย่อยว่างใช้ชื่อนั้น */
    out.tickets.forEach(function(t){
      var i=t.names.indexOf(t.lead);
      if(i>0){ t.names.splice(i,1); t.names.unshift(t.lead); }
      else if(i<0 && t.lead){ if(t.names.length) t.bookedBy=t.lead; else { t.names.push(t.lead); t.kinds[t.lead]='AD'; } }   /* คนจองไม่ได้ไปเอง → หมายเหตุ */
      /* เบอร์ลูกค้าที่เอเยนต์พิมพ์ไว้ใน Voucher notes → ช่องเบอร์ */
      t.vnotes=t.vnotes.filter(function(x){ var m=x.replace(/[?\s\u00a0]/g,'').match(/^\+?\d[\d-]{8,}$/); if(m && !t.phone){ t.phone=m[0].replace(/-/g,''); return false; } return true; });
      /* Classic ดูประเภทจากคำนำหน้า CHD/INF ในชื่อ · ใส่ให้ แล้วตัดออกตอนเปิดฟอร์ม */
      t.names=t.names.map(function(n){ var k=t.kinds[n]; return k==='AD'?n:(k+' '+n); });
      if(t.vnotes.length) out.remarks.push(t.ticket+': '+t.vnotes.join(' · '));
    });
    return out;
  }

  /* แถวที่เอเยนต์ไฮไลต์สี (ช่อง Voucher มีสีพื้นที่ไม่ใช่ขาว/เทา) · ต้องอ่านไฟล์ด้วย cellStyles */
  function hlRows(ws){
    var o={}, n=0; Object.keys(ws||{}).forEach(function(a){ if(a[0]==='!') return; var c=ws[a], f=c&&c.s&&c.s.patternType==='solid'&&c.s.fgColor&&c.s.fgColor.rgb; if(!f) return;
      f=String(f).slice(-6).toUpperCase(); if(f==='FFFFFF'||f==='C0C0C0'||f==='000000') return; o[XLSX.utils.decode_cell(a).r]=1; n++; });
    return n?o:null;
  }
  var origRead=XLSX.read;   /* Classic เรียก XLSX.read แบบไม่ขอสี · ขอสีเพิ่มให้ (ไม่กระทบค่าที่อ่านได้) */
  XLSX.read=function(d, o){ return origRead.call(XLSX, d, Object.assign({cellStyles:true}, o||{})); };

  /* §bkImpTL2 · ไฟล์อัพเดท (เอเยนต์ส่งไฟล์เดิมมาใหม่) · เทียบ voucher ที่อยู่ในระบบแล้วกับไฟล์ใหม่ · แค่บอก ไม่แก้ใบให้เอง */
  function sysPax(b){ var o={ad:0,chd:0,inf:0}; var px=(b.trips&&b.trips[0]&&b.trips[0].pax)||b.pax||{};
    if(typeof px==='object') Object.keys(px).forEach(function(k){ var m=k.match(/^(ad|chd|inf)_/); if(m) o[m[1]]+=(+px[k]||0); }); return o; }
  window.bkImpDiff=function(t, ex){
    if(!t||!ex||t.resNo==null) return [];
    var L=[], p=sysPax(ex);
    if(p.ad+p.chd+p.inf>0 && (p.ad!==t.ad||p.chd!==t.chd||p.inf!==t.inf)) L.push('จำนวนคน: ระบบ '+p.ad+'/'+p.chd+'/'+p.inf+' → ไฟล์ '+t.ad+'/'+t.chd+'/'+t.inf);
    var hk=function(x){ return typeof bookingV2HotelKey==='function'?bookingV2HotelKey(x):String(x||'').toLowerCase(); };
    var H=bkImpHotel(t.hotel);
    if(ex.hotelName && t.hotel && hk(ex.hotelName)!==hk(H.name) && hk(ex.hotelName)!==hk(t.hotel)) L.push('โรงแรม: ระบบ "'+ex.hotelName+'" → ไฟล์ "'+t.hotel+'"');
    var nr=function(x){ return String(x==null?'':x).trim().toUpperCase(); };
    if(t.room && nr(ex.roomNumber)!==nr(t.room)) L.push('ห้อง: ระบบ '+(nr(ex.roomNumber)||'—')+' → ไฟล์ '+t.room);
    return L;
  };
  /* ใบของ Agent + โปรแกรม + วันนี้ ที่มี voucher แต่ไม่อยู่ในไฟล์ใหม่ = เอเยนต์อาจยกเลิก/ย้ายวัน */
  window.bkImpMissing=function(D){
    if(!D||!D.agentId||!D.routeId||!D.date||!D.tickets.length||D.tickets[0].resNo==null) return [];
    var have={}; D.tickets.forEach(function(t){ have[_bkImpNorm(t.ticket)]=1; });
    return (SB_BOOKINGS||[]).filter(function(b){ if(!b||b.agentId!==D.agentId) return false; if(['cancelled','rejected','cancelled_weather'].includes(b.status)) return false;
      var tr=(b.trips&&b.trips[0])||b; if((tr.routeId||b.routeId)!==D.routeId || (tr.date||b.date)!==D.date) return false;
      var v=_bkImpNorm(b.voucherRef); return /^\d{4,}$/.test(v) && !have[v]; });
  };

  var origParse=bkImpParse;
  window.bkImpParse=function(wb){
    try{
      var R=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1, raw:false, defval:null, blankrows:true});
      var h=isTL(R); if(h>=0) return parseTL(R, h, hlRows(wb.Sheets[wb.SheetNames[0]]), XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1, raw:true, defval:null, blankrows:true}));
    }catch(_){}
    return origParse(wb);
  };
  window.bkImpParseTL=function(wb){ var R=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1, raw:false, defval:null, blankrows:true}); var h=isTL(R); return h>=0?parseTL(R,h,null,XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1, raw:true, defval:null, blankrows:true})):null; };

  /* §bkImpTL3 · ไฟล์ไม่มีวันที่ที่อ่านได้ → พนักงานเลือกวันเองในหน้าตรวจ · คิดเด็ก/ทารกจากวันเกิดใหม่ตามวันนั้น */
  window.bkImpSetDate=function(ymd){
    var D=_bkImp; if(!D || !/^\d{4}-\d{2}-\d{2}$/.test(ymd||'')) return;
    D.date=ymd; D.dateSet=1;
    if(D.fmt==='tl') D.tickets.forEach(function(t){ if(!t.births) return;
      t.names=t.names.map(function(n){ var nm=String(n).replace(/^(CHD|INF)\s+/,''), b=t.births[nm]; if(b==null) return n;
        var a=ageOn(b, ymd), k=(a!=null && a<2)?'INF':((a!=null && a<12)?'CHD':'AD'); t.kinds[nm]=k; return k==='AD'?nm:(k+' '+nm); }); });
    bkImpRender();
  };

  /* เปิดฟอร์ม: ตัดคำนำหน้า CHD/INF ที่ใส่ไว้ · หมายเหตุ = Res No / Tour operator / เวลารับ / Voucher notes / เจ้าหน้าที่เอเยนต์ */
  var origOpen=bkImpOpen;
  window.bkImpOpen=function(i){
    origOpen(i);
    var D=_bkImp, t=D&&D.tickets[i], d=_bkV2&&_bkV2.newBooking; if(!t||!d||t.resNo==null) return;
    var strip=function(s){ return String(s||'').replace(/^(CHD|INF)\s+/,''); };
    d.leadPax=strip(d.leadPax);
    (d.passengers||[]).forEach(function(p){ p.name=strip(p.name); });
    var N=[];
    if(t.resNo) N.push('Res No '+t.resNo+(t.op?(' ('+t.op+')'):''));
    if(t.bookedBy) N.push('Booked by '+t.bookedBy);
    if(t.time) N.push('Pick-up '+t.time);
    if(t.vnotes.length) N.push('Voucher notes: '+t.vnotes.join(' · '));
    if(t.rep) N.push('Agent staff: '+t.rep);
    d.notes=N.join(' · ');
    if(typeof bookingV2Render==='function') bookingV2Render();
  };
})();
