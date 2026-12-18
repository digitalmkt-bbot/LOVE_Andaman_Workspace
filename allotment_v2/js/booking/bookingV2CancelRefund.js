/* ══ §cxRefund (2026-12-18) · owner: "กรณีจองแล้ว จ่ายเงินแล้ว จะยกเลิก และทำเรื่องคืนเงินยังไง" → "ต้องแบบ A แต่เราต้องมีออกเอกสาร
   เพื่อส่งเรื่องคืนเงินกับ บช ต่อ มีรายละเอียดการคืนด้วย คืนช่องทางไหน"
   1) Cancel dialog: what the booking's own bills were paid (GET /v1/bookings/:id/refundable), less the fee = to give back;
      คืนเงินลูกค้า / เก็บเป็นเครดิตเอเยนต์ / ไม่คืน; channel โอนบัญชี / พร้อมเพย์ / เงินสด / คืนเข้าบัตร + account, bank-book file.
      Sent as /cancel's `refund`; the server plans the money and refuses a refund larger than what is left.
   2) ใบขอคืนเงิน RF-YYMM-NNNN (print) for accounting.
   3) Accounting card "คืนเงินลูกค้า": รอโอนคืน / โอนแล้ว · บันทึกโอนคืน (date, method, ref, slip) · แก้ช่องทางคืน. ══ */
var _bkcRf=null;   /* {bkId, opsId, loading, available, invoices[], outcome, channel, amountTyped, docs[] } */
function _rfE(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function _rfM(n){ return '฿'+(Math.round((+n||0)*100)/100).toLocaleString('en-US',{minimumFractionDigits:0,maximumFractionDigits:2}); }
var RF_CHANNELS=[['transfer','โอนบัญชี'],['promptpay','พร้อมเพย์'],['cash','เงินสด'],['card','คืนเข้าบัตร']];
function rfChannelLabel(c){ var x=RF_CHANNELS.find(function(r){ return r[0]===c; }); return x?x[1]:(c||'—'); }
function _rfThDate(iso){
  var s=String(iso||'').slice(0,10); if(!/^\d{4}-\d{2}-\d{2}$/.test(s)) return s||'—';
  var TM=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'], d=s.split('-');
  return (+d[2])+' '+TM[(+d[1])-1]+' '+(+d[0]+543);
}
function _rfMethodTh(m){ return ({transfer:'โอน',cash:'เงินสด',card:'บัตร',credit:'เครดิต',promptpay:'พร้อมเพย์',cheque:'เช็ค'})[m]||m||''; }

/* ── 1 · Cancel dialog section ──────────────────────────────────────────────────────────────── */
function bookingV2CancelRefundHTML(bk){
  _bkcRf={ bkId:bk.id, opsId:bk.opsId||'', loading:true, available:0, invoices:[], outcome:'refund', channel:'transfer', amountTyped:null, docs:[] };
  return '<div id="bkc-rf" style="margin-bottom:14px"></div>';
}
function bookingV2CancelRefundLoad(bk){
  var st=_bkcRf; if(!st || st.bkId!==bk.id) return;
  var O=window.laOps;
  if(!O || !(O.enabled&&O.enabled()) || !bk.opsId){ st.loading=false; st.available=0; bookingV2CancelRefundPaint(); return; }
  bookingV2CancelRefundPaint();
  O.get('/v1/bookings/'+encodeURIComponent(bk.opsId)+'/refundable').then(function(j){
    if(_bkcRf!==st) return;
    st.loading=false; st.available=+(j&&j.available)||0; st.invoices=(j&&j.invoices)||[];
    bookingV2CancelRefundPaint();
  },function(){ if(_bkcRf!==st) return; st.loading=false; st.failed=true; bookingV2CancelRefundPaint(); });
}
/* the fee the dialog will charge now (No / Full / Partial) */
function bookingV2CancelRefundFee(){
  var ct=(document.querySelector('input[name=bkc-charge]:checked')||{}).value||'none';
  if(ct==='none') return 0;
  if(ct==='full'){ var bk=(SB_BOOKINGS||[]).find(function(b){ return _bkcRf&&b.id===_bkcRf.bkId; }); return bk?((typeof acctBookingTotal==='function')?(+acctBookingTotal(bk)||0):(+bk.total||0)):0; }
  return Math.max(0, +((document.getElementById('bkc-amt')||{}).value)||0);
}
function bookingV2CancelRefundLeft(){ var st=_bkcRf; if(!st) return 0; return Math.max(0, Math.round((st.available-Math.min(bookingV2CancelRefundFee(), st.available))*100)/100); }
function bookingV2CancelRefundCalc(){ if(_bkcRf && !_bkcRf.loading) bookingV2CancelRefundPaint(); }
function bookingV2CancelRefundSet(k,v){ var st=_bkcRf; if(!st) return; bookingV2CancelRefundKeep(); st[k]=v; bookingV2CancelRefundPaint(); }
/* keep what was typed across a repaint */
function bookingV2CancelRefundKeep(){
  var st=_bkcRf; if(!st) return;
  ['bank','account_no','account_name','phone'].forEach(function(k){ var el=document.getElementById('bkc-rf-'+k); if(el) st[k]=el.value; });
  var a=document.getElementById('bkc-rf-amt'); if(a) st.amountTyped=(a.value===''?null:+a.value);
}
function bookingV2CancelRefundPaint(){
  var st=_bkcRf, host=document.getElementById('bkc-rf'); if(!st || !host) return;
  if(st.loading){ host.innerHTML='<div style="font-size:11.5px;color:var(--fd-ink-soft);padding:6px 2px">กำลังเช็กยอดที่รับแล้ว…</div>'; return; }
  if(st.failed){ host.innerHTML='<div style="font-size:11.5px;color:#A32D2D;padding:6px 2px">เช็กยอดที่รับแล้วไม่ได้ · ยกเลิกได้ตามปกติ แต่ระบบจะไม่สร้างรายการคืนเงิน</div>'; return; }
  if(!(st.available>0)){ host.innerHTML=''; return; }
  var fee=Math.min(bookingV2CancelRefundFee(), st.available), left=bookingV2CancelRefundLeft();
  var amt=(st.amountTyped==null)?left:st.amountTyped;
  var payRows=st.invoices.map(function(iv){
    var ps=(iv.payments||[]), last=ps.length?ps[ps.length-1]:null;
    return '<div style="display:flex;justify-content:space-between;font-size:12.5px;padding:3px 0;font-variant-numeric:tabular-nums"><span>รับแล้ว · '+_rfE(iv.number)
      +(last?(' · '+_rfE(_rfMethodTh(last.method))+' '+_rfE(_rfThDate(last.paid_on).replace(/ \d{4}$/,''))):'')+(ps.some(function(p){ return (p.slips||[]).length; })?' 📎':'')+'</span><b>'+_rfM(iv.net)+'</b></div>';
  }).join('');
  var seg=function(k,l){ var on=st.outcome===k; return '<button type="button" onclick="bookingV2CancelRefundSet(\'outcome\',\''+k+'\')" style="flex:1;font-family:inherit;font-size:12px;font-weight:600;border:1px solid '+(on?'#000F4C':'var(--fd-line)')+';background:'+(on?'#000F4C':'#fff')+';color:'+(on?'#fff':'var(--fd-ink-soft)')+';border-radius:9px;padding:9px 4px;cursor:pointer">'+l+'</button>'; };
  var chan=function(k,l){ var on=st.channel===k; return '<button type="button" onclick="bookingV2CancelRefundSet(\'channel\',\''+k+'\')" style="font-family:inherit;font-size:11.5px;font-weight:600;border:1px solid '+(on?'#00BCDF':'var(--fd-line)')+';background:'+(on?'#E6F8FC':'#fff')+';color:'+(on?'#006A80':'var(--fd-ink-soft)')+';border-radius:9px;padding:8px 2px;cursor:pointer">'+l+'</button>'; };
  var inp=function(k,lab,ph){ return '<div><div style="font-size:10.5px;color:var(--fd-ink-soft);margin-bottom:3px">'+lab+'</div><input id="bkc-rf-'+k+'" value="'+_rfE(st[k]||'')+'" placeholder="'+_rfE(ph||'')+'" style="width:100%;box-sizing:border-box;font-size:12.5px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:7px 9px"></div>'; };
  var fields='';
  if(st.outcome==='refund'){
    fields='<div style="font-size:11px;font-weight:700;color:var(--fd-ink-soft);text-transform:uppercase;letter-spacing:.04em;margin:2px 0 6px">คืนช่องทาง</div>'
      +'<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-bottom:10px">'+RF_CHANNELS.map(function(c){ return chan(c[0],c[1]); }).join('')+'</div>';
    if(st.channel==='transfer') fields+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">'+inp('bank','ธนาคาร','เช่น กสิกรไทย')+inp('account_no','เลขบัญชี','')+'</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">'+inp('account_name','ชื่อบัญชี','')+inp('phone','เบอร์ติดต่อ','')+'</div>';
    else if(st.channel==='promptpay') fields+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">'+inp('account_no','เบอร์ / เลขบัตร พร้อมเพย์','')+inp('account_name','ชื่อผู้รับ','')+'</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">'+inp('phone','เบอร์ติดต่อ','')+'<div></div></div>';
    else if(st.channel==='card') fields+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">'+inp('bank','บัตร / ช่องทางที่จ่ายมา','เช่น Visa ••4821')+inp('account_name','ชื่อผู้ถือบัตร','')+'</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">'+inp('phone','เบอร์ติดต่อ','')+'<div></div></div>';
    else fields+='<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:8px">'+inp('account_name','ผู้รับเงินคืน','')+inp('phone','เบอร์ติดต่อ','')+'</div>';
    fields+='<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:2px 0 4px"><label style="border:1px dashed #CFE0EF;background:#F6FAFE;color:#185FA5;border-radius:8px;padding:6px 11px;cursor:pointer;font-size:11.5px;font-weight:600">&#128206; แนบหน้าสมุดบัญชี / เอกสาร<input type="file" accept="image/*,application/pdf" multiple style="display:none" onchange="bookingV2CancelRefundPick(this)"></label>'
      +'<span id="bkc-rf-docs" style="font-size:11px;color:var(--fd-ink-soft)">'+st.docs.map(function(d){ return _rfE(d.name||d.filename||'file'); }).join(' · ')+(st.uploading?' · กำลังอัปโหลด…':'')+'</span></div>';
  } else if(st.outcome==='credit'){
    fields='<div style="font-size:11.5px;color:#5B289A;background:#F4EFFC;border-radius:8px;padding:8px 10px">ยอดนี้จะเป็นเครดิตของเอเยนต์ ใช้จ่ายบิลถัดไปได้ (ไม่ต้องโอนคืน)</div>';
  } else {
    fields='<div style="font-size:11.5px;color:#7A4A00;background:#FBF0DD;border-radius:8px;padding:8px 10px">ไม่คืนเงิน · บริษัทเก็บยอดที่เหลือไว้</div>';
  }
  host.innerHTML='<div style="border:1px solid #CFE6DB;background:#F3FBF7;border-radius:12px;padding:12px 14px;margin-bottom:12px">'
    +'<div style="font-size:11px;font-weight:700;color:#0F6E56;text-transform:uppercase;letter-spacing:.04em;margin-bottom:6px">เงินที่รับแล้ว · การคืนเงิน</div>'+payRows
    +(fee>0?'<div style="display:flex;justify-content:space-between;font-size:12.5px;padding:3px 0;font-variant-numeric:tabular-nums"><span>หัก ค่าปรับการยกเลิก</span><b style="color:#A32D2D">− '+_rfM(fee)+'</b></div>':'')
    +'<div style="display:flex;justify-content:space-between;align-items:center;border-top:1px dashed #BFE0CF;margin-top:6px;padding-top:8px"><b style="font-size:14px">'+(st.outcome==='credit'?'เป็นเครดิต':'ต้องคืน')+'</b>'
    +(st.outcome==='none'?'<b style="font-size:14px;color:var(--fd-ink-soft)">'+_rfM(0)+'</b>':'<input id="bkc-rf-amt" type="number" min="0" step="0.01" max="'+left+'" value="'+_rfE(amt)+'" oninput="_bkcRf&&(_bkcRf.amountTyped=(this.value===\'\'?null:+this.value))" style="width:140px;text-align:right;font-weight:700;font-size:14px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:5px 9px;font-variant-numeric:tabular-nums">')
    +'</div>'+(st.outcome!=='none'&&amt>left+0.005?'<div style="font-size:11px;color:#A32D2D;text-align:right;margin-top:4px">เกินยอดที่เหลือ '+_rfM(left)+'</div>':'')+'</div>'
    +'<div style="display:flex;gap:6px;margin-bottom:12px">'+seg('refund','คืนเงินลูกค้า')+seg('credit','เก็บเป็นเครดิตเอเยนต์')+seg('none','ไม่คืน')+'</div>'
    +fields
    +(st.outcome==='refund'?'<label style="font-size:12px;display:flex;gap:7px;align-items:center;margin-top:10px;cursor:pointer"><input type="checkbox" id="bkc-rf-print" '+(st.print===false?'':'checked')+' onchange="_bkcRf&&(_bkcRf.print=this.checked)"> ออกใบขอคืนเงินส่งบัญชีหลังยกเลิก</label>':'');
}
function bookingV2CancelRefundPick(inp){
  var st=_bkcRf, files=[].slice.call((inp&&inp.files)||[]); if(!st||!files.length) return;
  var up=window.laOpsAttachments&&window.laOpsAttachments.upload; if(!up){ alert('Upload is not available'); return; }
  bookingV2CancelRefundKeep(); st.uploading=true; bookingV2CancelRefundPaint();
  Promise.all(files.map(function(f){ return new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){ res({filename:f.name,mime:f.type||'application/octet-stream',data_b64:String(r.result).split(',')[1]||''}); }; r.onerror=rej; r.readAsDataURL(f); }).then(up); }))
    .then(function(metas){ if(_bkcRf!==st) return; metas.forEach(function(m){ if(m&&m.id) st.docs.push({id:m.id,name:m.name||m.filename}); }); },function(e){ alert('Upload failed: '+((e&&e.message)||e)); })
    .then(function(){ if(_bkcRf!==st) return; st.uploading=false; bookingV2CancelRefundPaint(); });
}
/* /cancel's `refund`, or undefined (nothing paid → the old cancel). Returns {error} when the dialog must not close. */
function bookingV2CancelRefundBody(){
  var st=_bkcRf; if(!st || st.loading || st.failed || !(st.available>0)) return undefined;
  bookingV2CancelRefundKeep();
  if(st.uploading) return {error:'รอไฟล์อัปโหลดเสร็จก่อน'};
  if(st.outcome==='none') return {outcome:'none'};
  var left=bookingV2CancelRefundLeft(), amt=(st.amountTyped==null)?left:+st.amountTyped;
  if(!(left>0)) return {outcome:'none'};   /* the fee took it all: nothing to give back */
  if(!(amt>0)) return {error:'ยอดคืนต้องมากกว่า 0 (หรือเลือก "ไม่คืน")'};
  if(amt>left+0.005) return {error:'ยอดคืนเกินยอดที่เหลือหลังหักค่าปรับ ('+_rfM(left)+')'};
  var b={ outcome:st.outcome, amount:Math.round(amt*100)/100 };
  if(st.outcome==='refund'){
    b.channel=st.channel;
    ['bank','account_no','account_name','phone'].forEach(function(k){ var v=String(st[k]||'').trim(); if(v) b[k]=v; });
    if(st.docs.length) b.doc_ids=st.docs.map(function(d){ return d.id; });
  }
  return b;
}
/* after the server took the cancel: reload refunds; open the request document when asked */
function bookingV2CancelRefundAfter(bkId, refund){
  var st=_bkcRf; _bkcRf=null;
  if(!refund || refund.outcome==='none') return;
  var M=window.laOps&&window.laOps.money; if(!M) return;
  M.load().then(function(){
    var bk=(SB_BOOKINGS||[]).find(function(b){ return b.id===bkId; });
    var rows=M.refunds().filter(function(r){ return (r.bookingId===bkId || (bk&&r.serverBookingId===bk.opsId)) && r.reason==='cancel'; });
    var last=rows[rows.length-1];
    if(last && refund.outcome==='refund' && !(st&&st.print===false)) acctRefundDocOpen(last.id);
  }).catch(function(){});
}

/* ── 2 · ใบขอคืนเงิน (print) ──────────────────────────────────────────────────────────────── */
function _rfBahtText(n){
  var D=['ศูนย์','หนึ่ง','สอง','สาม','สี่','ห้า','หก','เจ็ด','แปด','เก้า'], P=['','สิบ','ร้อย','พัน','หมื่น','แสน'];
  function grp(num){   /* < 1,000,000 */
    var s='', str=String(num), L=str.length;
    for(var i=0;i<L;i++){ var d=+str[i], pos=L-i-1; if(!d) continue;
      if(pos===1 && d===1) s+='สิบ'; else if(pos===1 && d===2) s+='ยี่สิบ'; else if(pos===0 && d===1 && L>1) s+='เอ็ด'; else s+=D[d]+P[pos]; }
    return s;
  }
  function words(num){ if(num===0) return 'ศูนย์'; var out='', mil=Math.floor(num/1000000), rest=num%1000000; if(mil) out+=words(mil)+'ล้าน'; if(rest) out+=grp(rest); return out; }
  var v=Math.round((+n||0)*100), baht=Math.floor(v/100), sat=v%100;
  return words(baht)+'บาท'+(sat?words(sat)+'สตางค์':'ถ้วน');
}
function acctRefundDocOpen(refundId){
  var M=window.laOps&&window.laOps.money; var r=M?M.refunds().find(function(x){ return x.id===refundId; }):null;
  if(!r){ alert('Refund not found'); return; }
  var bk=(SB_BOOKINGS||[]).find(function(b){ return b.id===r.bookingId || (r.serverBookingId && b.opsId===r.serverBookingId); })||{};
  var ag=(typeof sbGetAgentFor==='function' && bk.id)?sbGetAgentFor(bk):null;
  var trip=(bk.trips||[])[0]||{}, rt=(typeof getRoute==='function')?getRoute(trip.routeId):null;
  var pax=(typeof bk.pax==='number')?bk.pax:((bk.trips||[]).reduce(function(s,t){ return s+(+t.paxTotal||+t.pax_total||0); },0)||'');
  var pays=(typeof SB_PAYMENTS!=='undefined'?SB_PAYMENTS:[]).filter(function(p){ return p.invoiceId===r.invoiceId && (p.type||'payment')==='payment' && !p.deletedAt; });
  var paid=pays.reduce(function(s,p){ return s+(+p.amount||0); },0);
  var feeRows=M.refunds().filter(function(x){ return x.reason==='cancel_fee' && x.invoiceId===r.invoiceId; });
  var fee=feeRows.reduce(function(s,x){ return s+(+x.amount||0); },0);
  var others=M.refunds().filter(function(x){ return x.invoiceId===r.invoiceId && x.id!==r.id && x.reason!=='cancel_fee' && x.createdAt<r.createdAt; });
  var before=others.reduce(function(s,x){ return s+(+x.amount||0); },0);
  var D=r.details||{}, cx=bk.cancellation||{};
  var reasonTxt=({cancel:'ยกเลิกการจอง', weather:'ยกเลิกเพราะสภาพอากาศ', partial_cancel:'ลดจำนวนผู้เดินทาง (Reduce pax)'})[r.reason]||r.reason;
  var why=(bk.cancelReason||bk.cancellationReason||'')||(cx.note||'');
  var lastPay=pays[pays.length-1];
  var row=function(k,v,k2,v2){ return '<tr><td class="k">'+k+'</td><td>'+v+'</td>'+(k2!=null?'<td class="k">'+k2+'</td><td>'+v2+'</td>':'<td></td><td></td>')+'</tr>'; };
  var chRows=[['ช่องทาง','<b>'+_rfE(({transfer:'โอนเข้าบัญชีธนาคาร',promptpay:'พร้อมเพย์',cash:'เงินสด',card:'คืนเข้าบัตร'})[D.channel]||'ยังไม่ระบุ (ให้ฝ่ายบัญชีติดต่อลูกค้า)')+'</b>']];
  if(D.bank) chRows.push([D.channel==='card'?'บัตร / ช่องทาง':'ธนาคาร',_rfE(D.bank)]);
  if(D.account_no) chRows.push([D.channel==='promptpay'?'พร้อมเพย์':'เลขบัญชี','<span style="font-family:\'DM Mono\',monospace;font-weight:700;font-size:14px">'+_rfE(D.account_no)+'</span>']);
  if(D.account_name) chRows.push([D.channel==='cash'?'ผู้รับเงินคืน':'ชื่อบัญชี',_rfE(D.account_name)]);
  if(D.phone) chRows.push(['เบอร์ติดต่อ',_rfE(D.phone)]);
  if((r.docs||[]).length) chRows.push(['เอกสารแนบ',(r.docs||[]).map(function(d){ return _rfE(d.name||d.id); }).join(' · ')]);
  if(D.note) chRows.push(['หมายเหตุ',_rfE(D.note)]);
  var P=r.payout;
  var html='<!doctype html><html><head><meta charset="utf-8"><title>'+_rfE(r.number||'Refund')+'</title><style>'
    +'*{box-sizing:border-box}body{margin:0;background:#E9ECF2;font-family:Inter,"Noto Sans Thai",sans-serif;color:#0F1B3D;padding:24px}'
    +'.p{width:794px;min-height:1123px;background:#fff;margin:0 auto;padding:46px 54px;box-shadow:0 4px 20px rgba(0,0,0,.12)}'
    +'.top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #000F4C;padding-bottom:14px}.co{font-size:13px;line-height:1.5}.co b{font-size:17px;color:#000F4C}'
    +'.ti{text-align:right}.ti h1{margin:0;font-size:24px;color:#000F4C}.en{font-size:11px;letter-spacing:.25em;color:#6B7385}.no{display:inline-block;margin-top:8px;font-family:"DM Mono",monospace;font-weight:700;background:#F6F8FB;border:1px solid #E3E7EE;border-radius:6px;padding:4px 10px;font-size:13px}'
    +'.sec{margin-top:20px}.sh{font-size:11px;font-weight:700;letter-spacing:.08em;color:#00838F;text-transform:uppercase;margin-bottom:8px}'
    +'table{width:100%;border-collapse:collapse;font-size:12.5px}td{padding:6px 8px;border-bottom:1px solid #EEF1F5;vertical-align:top}td.k{color:#6B7385;width:17%;white-space:nowrap}'
    +'.amt td:last-child{text-align:right;font-weight:600;font-variant-numeric:tabular-nums}.big{background:#000F4C;color:#fff;border-radius:10px;padding:14px 18px;display:flex;justify-content:space-between;align-items:center;margin-top:10px}.big .v{font-size:24px;font-weight:700}.big .w{font-size:12px;opacity:.85}'
    +'.chan{border:1.5px solid #00BCDF;border-radius:10px;padding:12px 16px;background:#F2FBFD}.chan td.k{width:24%}'
    +'.sig{display:grid;grid-template-columns:repeat(3,1fr);gap:18px;margin-top:40px}.sig div{text-align:center;font-size:12px}.sig .l{border-bottom:1px solid #9AA3B5;height:50px;margin-bottom:6px}'
    +'.acc{margin-top:24px;border:1.5px dashed #9AA3B5;border-radius:10px;padding:12px 16px}.foot{margin-top:24px;font-size:10px;color:#9AA3B5;display:flex;justify-content:space-between}'
    +'.bar{width:794px;margin:0 auto 12px;text-align:right}.bar button{font-family:inherit;font-size:13px;font-weight:600;background:#000F4C;color:#fff;border:none;border-radius:9px;padding:9px 18px;cursor:pointer}'
    +'@media print{body{background:#fff;padding:0}.p{box-shadow:none;margin:0;width:auto;min-height:0;padding:30px 36px}.bar{display:none}@page{size:A4;margin:10mm}}'
    +'</style></head><body><div class="bar"><button onclick="window.print()">พิมพ์ / บันทึก PDF</button></div><div class="p">'
    +'<div class="top"><div class="co"><b>LOVE ANDAMAN</b><br>ออกโดยระบบ Operation · '+_rfE(_rfThDate(r.createdAt))+'</div><div class="ti"><div class="en">'+(r.kind==='credit'?'CREDIT NOTE':'REFUND REQUEST')+'</div><h1>'+(r.kind==='credit'?'ใบบันทึกเครดิตคืน':'ใบขอคืนเงิน')+'</h1><div class="no">'+_rfE(r.number||r.id)+'</div></div></div>'
    +'<div class="sec"><div class="sh">1 · รายการจอง</div><table>'
    +row('Booking','<b style="white-space:nowrap">'+_rfE(bk.code||bk.id||r.serverBookingId||'—')+'</b>','เอเยนต์',_rfE(ag?ag.name:(r.agentId||'—')))
    +row('ลูกค้า',_rfE(bk.leadPax||bk.customerName||'—')+(pax?(' · '+_rfE(pax)+' ท่าน'):''),'โปรแกรม / วันเดินทาง',_rfE((rt&&rt.name)||trip.routeId||'—')+' · '+_rfE(_rfThDate(trip.date)))
    +row('รายการ',_rfE(reasonTxt)+' · '+_rfE(_rfThDate(r.createdAt))+(r.createdBy?(' โดย '+_rfE(r.createdBy)):''),'เหตุผล',_rfE(why||'—'))
    +'</table></div>'
    +'<div class="sec"><div class="sh">2 · ยอดเงิน</div><table class="amt">'
    +'<tr><td>รับชำระแล้ว · '+_rfE(r.invoiceNumber)+(lastPay?(' · '+_rfE(_rfMethodTh(lastPay.method))+' · '+_rfE(_rfThDate(lastPay.date))):'')+'</td><td>'+_rfM(paid)+'</td></tr>'
    +(before>0?'<tr><td>หัก คืน / เครดิตไปก่อนหน้า</td><td style="color:#A32D2D">− '+_rfM(before)+'</td></tr>':'')
    +(fee>0?'<tr><td>หัก ค่าปรับการยกเลิก</td><td style="color:#A32D2D">− '+_rfM(fee)+'</td></tr>':'')
    +'</table><div class="big"><div><div class="w">'+(r.kind==='credit'?'เป็นเครดิตของเอเยนต์':'ยอดที่ต้องคืน')+'</div><div class="w">('+_rfE(_rfBahtText(r.amount))+')</div></div><div class="v">'+_rfM(r.amount)+'</div></div></div>'
    +(r.kind==='refund'?'<div class="sec"><div class="sh">3 · คืนช่องทาง</div><div class="chan"><table>'+chRows.map(function(x){ return '<tr><td class="k">'+x[0]+'</td><td>'+x[1]+'</td></tr>'; }).join('')+'</table></div></div>':'')
    +'<div class="sig"><div><div class="l"></div>ผู้ขอคืน (ฝ่ายจอง)<br><span style="color:#6B7385">'+_rfE(r.createdBy||'')+' · '+_rfE(_rfThDate(r.createdAt))+'</span></div><div><div class="l"></div>ผู้อนุมัติ<br><span style="color:#6B7385">วันที่ ____/____/______</span></div><div><div class="l"></div>ฝ่ายบัญชี (ผู้โอนคืน)<br><span style="color:#6B7385">วันที่ ____/____/______</span></div></div>'
    +(r.kind==='refund'?'<div class="acc"><div class="sh" style="color:#6B7385">สำหรับฝ่ายบัญชี</div><table>'
      +(P?row('โอนคืนวันที่',_rfE(_rfThDate(P.paid_on)),'วิธี',_rfE(_rfMethodTh(P.method)))+row('เลขอ้างอิง',_rfE(P.ref||'—'),'บันทึกโดย',_rfE(P.paid_out_by||'—'))
        :row('โอนคืนวันที่','__________________','เลขอ้างอิง','__________________')+row('จากบัญชีบริษัท','__________________','แนบสลิปโอนคืน','☐'))
      +'</table></div>':'')
    +'<div class="foot"><span>พิมพ์จากระบบ Operation · สถานะ: '+(r.kind==='credit'?'เก็บเป็นเครดิต':(P?'โอนคืนแล้ว':'รอโอนคืน'))+'</span><span>'+_rfE(r.number||r.id)+'</span></div>'
    +'</div></body></html>';
  var w=window.open('','_blank'); if(!w){ alert('Allow pop-ups to open the refund request'); return; }
  w.document.open(); w.document.write(html); w.document.close();
}

/* ── 3 · Accounting card ──────────────────────────────────────────────────────────────────── */
var _acctRfTab='pending';
function acctRefundsCardHtml(){
  var M=window.laOps&&window.laOps.money; if(!M || !(window.laOps.enabled&&window.laOps.enabled())) return '';
  var all=M.refunds().filter(function(r){ return r.reason!=='cancel_fee'; });
  if(!all.length) return '';
  var pend=all.filter(function(r){ return r.kind==='refund' && !r.payout; }), done=all.filter(function(r){ return r.kind==='refund' && r.payout; });
  var list=(_acctRfTab==='pending'?pend:_acctRfTab==='done'?done:all).slice().sort(function(a,b){ return (b.createdAt||'').localeCompare(a.createdAt||''); });
  var CAP=60, shown=list.slice(0,CAP);
  var tab=function(k,l){ var on=_acctRfTab===k; return '<button type="button" onclick="_acctRfTab=\''+k+'\';renderAccounting()" style="font-family:inherit;font-size:11.5px;font-weight:600;border:1px solid '+(on?'#000F4C':'var(--fd-line)')+';background:'+(on?'#000F4C':'#fff')+';color:'+(on?'#fff':'var(--fd-ink-soft)')+';border-radius:14px;padding:4px 11px;margin-left:6px;cursor:pointer">'+l+'</button>'; };
  var btn='font-family:inherit;font-size:10.5px;border-radius:7px;padding:5px 11px;border:1px solid var(--fd-line);background:#fff;color:var(--fd-ink);cursor:pointer;margin-left:5px';
  var rows=shown.map(function(r){
    var bk=(SB_BOOKINGS||[]).find(function(b){ return b.id===r.bookingId || (r.serverBookingId && b.opsId===r.serverBookingId); })||{};
    var ag=(typeof sbGetAgentFor==='function' && bk.id)?sbGetAgentFor(bk):null;
    var D=r.details||{};
    var why=({cancel:'ยกเลิก', weather:'Weather', partial_cancel:'Reduce pax'})[r.reason]||r.reason;
    var chan=r.kind==='credit'?'เครดิตเอเยนต์':(D.channel?_rfE(rfChannelLabel(D.channel))+(D.bank?(' · '+_rfE(D.bank)):''):'<span style="color:#A32D2D">ยังไม่ระบุ</span>');
    var sub=r.kind==='refund'&&D.account_no?'<div style="font-size:10.5px;color:var(--fd-ink-soft);font-family:\'DM Mono\',monospace">'+_rfE(D.account_no)+'</div>':'';
    var st=r.kind==='credit'?'<span style="display:inline-block;font-size:10.5px;font-weight:700;border-radius:7px;padding:3px 8px;background:#EDE7FB;color:#5B289A">เก็บเป็นเครดิต</span>'
      :r.payout?'<span style="display:inline-block;font-size:10.5px;font-weight:700;border-radius:7px;padding:3px 8px;background:#E1F5EE;color:#0F6E56">&#10003; โอนแล้ว '+_rfE(_rfThDate(r.payout.paid_on).replace(/ \d{4}$/,''))+'</span>'
        +((r.payout.slips||[]).length&&typeof laSlipClickAttr==='function'?'<div style="font-size:10.5px;color:#185FA5;cursor:pointer;margin-top:2px" '+laSlipClickAttr(r.payout.slips,'สลิปโอนคืน '+(r.number||''))+'>&#128206; สลิป'+(r.payout.ref?(' · '+_rfE(r.payout.ref)):'')+'</div>':(r.payout.ref?'<div style="font-size:10.5px;color:var(--fd-ink-soft)">ref '+_rfE(r.payout.ref)+'</div>':''))
      :'<span style="display:inline-block;font-size:10.5px;font-weight:700;border-radius:7px;padding:3px 8px;background:#FBF0DD;color:#7A4A00">รอโอนคืน</span>';
    var acts='<button type="button" style="'+btn+'" onclick="acctRefundDocOpen(\''+_rfE(r.id)+'\')">&#128424; ใบขอคืน</button>'
      +(r.kind==='refund'&&!r.payout?'<button type="button" style="'+btn+'" onclick="acctRefundEditOpen(\''+_rfE(r.id)+'\')">แก้ช่องทาง</button><button type="button" style="'+btn+';background:#0F7A5A;border-color:#0F7A5A;color:#fff;font-weight:600" onclick="acctRefundPayOpen(\''+_rfE(r.id)+'\')">บันทึกโอนคืน</button>':'');
    return '<tr style="border-top:0.5px solid var(--fd-line-soft)"><td style="padding:10px;font-size:11.5px;font-family:\'DM Mono\',monospace;font-weight:600;white-space:nowrap">'+_rfE(r.number||'—')+'</td>'
      +'<td style="padding:10px;font-size:12px"><b>'+_rfE(bk.code||bk.id||r.serverBookingId||'—')+'</b><div style="font-size:10.5px;color:var(--fd-ink-soft)">'+_rfE(bk.leadPax||bk.customerName||'')+(ag?(' · '+_rfE(ag.name)):'')+' · '+_rfE(_rfThDate(r.createdAt).replace(/ \d{4}$/,''))+'</div></td>'
      +'<td style="padding:10px;font-size:12px">'+_rfE(why)+'<div style="font-size:10.5px;color:var(--fd-ink-soft)">'+_rfE(r.invoiceNumber)+'</div></td>'
      +'<td style="padding:10px;font-size:12px;text-align:right;font-variant-numeric:tabular-nums"><b>'+_rfM(r.amount)+'</b></td>'
      +'<td style="padding:10px;font-size:12px">'+chan+sub+'</td><td style="padding:10px">'+st+'</td><td style="padding:10px;text-align:right;white-space:nowrap">'+acts+'</td></tr>';
  }).join('');
  var th=function(l,r){ return '<th style="padding:8px 10px;text-align:'+(r?'right':'left')+';font-size:9.5px;color:var(--fd-ink-soft);text-transform:uppercase;letter-spacing:.05em">'+l+'</th>'; };
  var pendSum=pend.reduce(function(s,r){ return s+(+r.amount||0); },0);
  return '<div data-acct-refunds="1" style="background:#fff;border:0.5px solid var(--fd-line-soft);border-radius:12px;overflow:hidden;margin-bottom:16px">'
    +'<div style="display:flex;align-items:center;justify-content:space-between;padding:12px 15px;border-bottom:0.5px solid var(--fd-line-soft)"><div style="font-size:13px;font-weight:600">คืนเงินลูกค้า '
    +(pend.length?'<span style="color:#A32D2D;font-weight:700;margin-left:6px">รอโอนคืน '+_rfM(pendSum)+' · '+pend.length+' ใบ</span>':'<span style="color:var(--fd-ink-soft);font-weight:400">· ไม่มีรายการรอโอน</span>')+'</div>'
    +'<div>'+tab('pending','รอโอนคืน '+pend.length)+tab('done','โอนแล้ว '+done.length)+tab('all','ทั้งหมด '+all.length)+'</div></div>'
    +(shown.length?'<table style="width:100%;border-collapse:collapse"><thead><tr style="background:#fafaf8">'+th('เลขที่')+th('Booking / ลูกค้า')+th('สาเหตุ')+th('ยอดคืน',1)+th('คืนช่องทาง')+th('สถานะ')+'<th></th></tr></thead><tbody>'+rows+'</tbody></table>'
      +(list.length>CAP?'<div style="padding:8px 15px;font-size:11px;color:var(--fd-ink-soft)">แสดง '+CAP+' จาก '+list.length+' รายการ</div>':'')
      :'<div style="padding:22px;text-align:center;color:var(--fd-ink-soft);font-size:12px">ไม่มีรายการ</div>')
    +'</div>';
}
var _acctRfPay=null;
function _acctRfFind(id){ var M=window.laOps&&window.laOps.money; return M?M.refunds().find(function(x){ return x.id===id; }):null; }
function acctRefundPayOpen(id){
  var r=_acctRfFind(id); if(!r) return;
  var D=r.details||{};
  _acctRfPay={ id:id, slips:[], method:(D.channel==='promptpay'||D.channel==='cash'||D.channel==='card')?D.channel:'transfer' };
  var today=(typeof todayStr==='function')?todayStr():new Date().toISOString().slice(0,10);
  var opt=function(v,l){ return '<option value="'+v+'"'+(_acctRfPay.method===v?' selected':'')+'>'+l+'</option>'; };
  acctModal('<div style="padding:15px 20px;border-bottom:1px solid var(--fd-line);display:flex;justify-content:space-between;align-items:center"><div style="font-size:15px;font-weight:700">บันทึกโอนคืน · '+_rfE(r.number||'')+'</div><button onclick="acctModalClose()" style="background:transparent;border:none;font-size:20px;color:var(--fd-ink-soft);cursor:pointer">✕</button></div>'
    +'<div style="padding:15px 20px"><div style="font-size:12.5px;margin-bottom:10px">คืน <b>'+_rfM(r.amount)+'</b>'+(D.account_name?(' ให้ '+_rfE(D.account_name)):'')+(D.channel?(' · '+_rfE(rfChannelLabel(D.channel))):'')+(D.bank?(' '+_rfE(D.bank)):'')+(D.account_no?(' '+_rfE(D.account_no)):'')+'</div>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px"><div><div style="font-size:10.5px;color:var(--fd-ink-soft);margin-bottom:3px">วันที่โอน</div><input id="rfp-date" type="date" value="'+today+'" style="width:100%;box-sizing:border-box;height:34px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:2px 8px"></div>'
    +'<div><div style="font-size:10.5px;color:var(--fd-ink-soft);margin-bottom:3px">วิธี</div><select id="rfp-method" style="width:100%;height:34px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:2px 6px;background:#fff">'+opt('transfer','โอน')+opt('promptpay','พร้อมเพย์')+opt('cash','เงินสด')+opt('card','คืนเข้าบัตร')+opt('cheque','เช็ค')+'</select></div></div>'
    +'<div style="font-size:10.5px;color:var(--fd-ink-soft);margin-bottom:3px">เลขอ้างอิง</div><input id="rfp-ref" style="width:100%;box-sizing:border-box;height:34px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:2px 9px;margin-bottom:10px">'
    +'<div style="display:flex;gap:8px;align-items:center;margin-bottom:14px"><label style="border:1px dashed #CFE0EF;background:#F6FAFE;color:#185FA5;border-radius:8px;padding:6px 11px;cursor:pointer;font-size:11.5px;font-weight:600">&#128206; แนบสลิปโอนคืน<input type="file" accept="image/*,application/pdf" multiple style="display:none" onchange="acctRefundPaySlip(this)"></label><span id="rfp-slips" style="font-size:11px;color:var(--fd-ink-soft)"></span></div>'
    +'<div style="display:flex;justify-content:flex-end;gap:8px"><button onclick="acctModalClose()" style="background:#fff;border:1px solid var(--fd-line);font-family:inherit;font-size:12px;padding:9px 14px;border-radius:9px;cursor:pointer">ปิด</button><button id="rfp-go" onclick="acctRefundPaySave()" style="background:#0F7A5A;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:600;padding:9px 16px;border-radius:9px;cursor:pointer">บันทึกว่าโอนคืนแล้ว</button></div></div>');
}
function acctRefundPaySlip(inp){
  var st=_acctRfPay, files=[].slice.call((inp&&inp.files)||[]); if(!st||!files.length) return;
  var up=window.laOpsAttachments&&window.laOpsAttachments.upload; if(!up) return;
  var lab=document.getElementById('rfp-slips'); if(lab) lab.textContent='กำลังอัปโหลด…'; st.uploading=true;
  Promise.all(files.map(function(f){ return new Promise(function(res,rej){ var r=new FileReader(); r.onload=function(){ res({filename:f.name,mime:f.type||'application/octet-stream',data_b64:String(r.result).split(',')[1]||''}); }; r.onerror=rej; r.readAsDataURL(f); }).then(up); }))
    .then(function(ms){ ms.forEach(function(m){ if(m&&m.id) st.slips.push({id:m.id,name:m.name||m.filename}); }); },function(e){ alert('Upload failed: '+((e&&e.message)||e)); })
    .then(function(){ st.uploading=false; var l=document.getElementById('rfp-slips'); if(l) l.textContent=st.slips.map(function(s){ return s.name; }).join(' · '); });
}
function acctRefundPaySave(){
  var st=_acctRfPay; if(!st) return; if(st.uploading){ alert('Wait for the upload to finish'); return; }
  var go=document.getElementById('rfp-go'); if(go){ go.disabled=true; go.textContent='กำลังบันทึก…'; }
  var p=window.acctRefundPayout&&window.acctRefundPayout(st.id,{ method:(document.getElementById('rfp-method')||{}).value||'transfer', paid_on:(document.getElementById('rfp-date')||{}).value||'', ref:((document.getElementById('rfp-ref')||{}).value||'').trim()||undefined, slip_ids:st.slips.map(function(s){ return s.id; }) });
  if(!p){ alert('Not available offline'); return; }
  p.then(function(){ _acctRfPay=null; acctModalClose(); if(typeof renderAccounting==='function') renderAccounting(); },function(){ if(go){ go.disabled=false; go.textContent='บันทึกว่าโอนคืนแล้ว'; } });
}
var _acctRfEdit=null;
function acctRefundEditOpen(id){
  var r=_acctRfFind(id); if(!r) return;
  var D=r.details||{};
  _acctRfEdit={ id:id, channel:D.channel||'transfer' };
  var inp=function(k,lab){ return '<div><div style="font-size:10.5px;color:var(--fd-ink-soft);margin-bottom:3px">'+lab+'</div><input id="rfe-'+k+'" value="'+_rfE(D[k]||'')+'" style="width:100%;box-sizing:border-box;height:34px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:2px 9px"></div>'; };
  acctModal('<div style="padding:15px 20px;border-bottom:1px solid var(--fd-line);display:flex;justify-content:space-between;align-items:center"><div style="font-size:15px;font-weight:700">ช่องทางคืน · '+_rfE(r.number||'')+'</div><button onclick="acctModalClose()" style="background:transparent;border:none;font-size:20px;color:var(--fd-ink-soft);cursor:pointer">✕</button></div>'
    +'<div style="padding:15px 20px"><div style="font-size:10.5px;color:var(--fd-ink-soft);margin-bottom:3px">ช่องทาง</div><select id="rfe-channel" style="width:100%;height:34px;font-family:inherit;border:1px solid var(--fd-line);border-radius:8px;padding:2px 6px;background:#fff;margin-bottom:10px">'
    +RF_CHANNELS.map(function(c){ return '<option value="'+c[0]+'"'+(_acctRfEdit.channel===c[0]?' selected':'')+'>'+c[1]+'</option>'; }).join('')+'</select>'
    +'<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">'+inp('bank','ธนาคาร / บัตร')+inp('account_no','เลขบัญชี / พร้อมเพย์')+inp('account_name','ชื่อบัญชี / ผู้รับ')+inp('phone','เบอร์ติดต่อ')+'</div>'
    +inp('note','หมายเหตุ')
    +'<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button onclick="acctModalClose()" style="background:#fff;border:1px solid var(--fd-line);font-family:inherit;font-size:12px;padding:9px 14px;border-radius:9px;cursor:pointer">ปิด</button><button id="rfe-go" onclick="acctRefundEditSave()" style="background:#000F4C;color:#fff;border:none;font-family:inherit;font-size:12px;font-weight:600;padding:9px 16px;border-radius:9px;cursor:pointer">บันทึก</button></div></div>');
}
function acctRefundEditSave(){
  var st=_acctRfEdit; if(!st) return;
  var v=function(k){ return ((document.getElementById('rfe-'+k)||{}).value||'').trim(); };
  var body={ channel:v('channel')||'transfer', bank:v('bank'), account_no:v('account_no'), account_name:v('account_name'), phone:v('phone'), note:v('note') };
  var go=document.getElementById('rfe-go'); if(go){ go.disabled=true; go.textContent='กำลังบันทึก…'; }
  var p=window.acctRefundPatch&&window.acctRefundPatch(st.id, body);
  if(!p){ alert('Not available offline'); return; }
  p.then(function(){ _acctRfEdit=null; acctModalClose(); if(typeof renderAccounting==='function') renderAccounting(); },function(){ if(go){ go.disabled=false; go.textContent='บันทึก'; } });
}

/* ── 4 · booking detail · the refund requests of this booking (§cxRefundLink, 2026-12-18) ──────────────
   owner: "กดดูเอกสารขอเงินคืนได้" from the cancelled booking. One button per refund / credit row (the fee row is not a request). */
var _bkRfLoadAsked=false;
function bookingV2RefundDocsHTML(bk){
  var M=window.laOps&&window.laOps.money; if(!M || !bk || !(window.laOps.enabled&&window.laOps.enabled())) return '';
  if(!M.loaded()){
    if(!_bkRfLoadAsked){ _bkRfLoadAsked=true; M.load().then(function(){ if(typeof bookingV2Render==='function') bookingV2Render(); }, function(){}); }
    return '';
  }
  var rows=M.refunds().filter(function(r){ return r.reason!=='cancel_fee' && (r.bookingId===bk.id || (bk.opsId && r.serverBookingId===bk.opsId)); })
    .sort(function(a,b){ return (a.createdAt||'').localeCompare(b.createdAt||''); });
  if(!rows.length) return '';
  return '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:9px">'+rows.map(function(r){
    var st=r.kind==='credit'?['#EDE7FB','#5B289A','เก็บเป็นเครดิต']:r.payout?['#E1F5EE','#0F6E56','\u2713 โอนแล้ว']:['#FBF0DD','#7A4A00','รอโอนคืน'];
    return '<button type="button" onclick="acctRefundDocOpen(\''+_rfE(r.id)+'\')" title="เปิดใบขอคืนเงิน" style="display:inline-flex;align-items:center;gap:8px;font-family:inherit;font-size:11.5px;font-weight:600;color:#0B1E5B;background:#fff;border:1px solid #E89A92;border-radius:8px;padding:6px 10px;cursor:pointer">'
      +'&#128424; ใบขอคืนเงิน <span style="font-family:\'DM Mono\',monospace">'+_rfE(r.number||'')+'</span> · '+_rfM(r.amount)
      +'<span style="font-size:10px;font-weight:700;border-radius:6px;padding:2px 7px;background:'+st[0]+';color:'+st[1]+'">'+st[2]+'</span></button>';
  }).join('')+'</div>';
}
