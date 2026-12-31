/* ══ §chGrp (2026-12-31) · เรือเช่าแยกตามเจ้าของ + ปฏิทินเรือเช่า (หน้า Boat Status) ══════════════════════════
   owner: "อยากให้สามารถทำกรุ๊ปได้ แยกตามเจ้าของเรือ และก็มีรายการชื่อเรือนั้นๆ และให้มีสรุปหน่อยว่า แบบ ปฏิทิน ว่าแต่ละวันเราจองเรืออะไรไปบ้าง"
   เจ้าของ = ช่อง owner ของเรือ (boats.owner · มีอยู่แล้วใน backend เรือเช่าทุกลำยังว่าง) · ไม่มีช่องใหม่ ไม่มี migration
   วันเช่า = แถวสถานะ available ที่คลุมวันนั้น (getStoredStatus ตัวเดียวกับปฏิทินเรือ) · จอง/ยังไม่จองเจ้าของ = CH_OWN_TAG
   โปรแกรม = TRIPS (กระดาน Boat Operation) · ไฟล์นี้อ่านอย่างเดียว ยกเว้นชื่อเจ้าของ (PATCH /v1/boats/{id} { owner }) */
var CHG_COLS = ['#534AB7','#0B7FAB','#C2408A','#B7791F','#0F7A5A','#C7401F','#5B6B1E','#7A3E9D','#1F5FBF','#8A5A3C'];
var _chg = { on:false, ym:'', day:'', owner:null };   /* owner: null = ทุกเจ้าของ · '' = ยังไม่ระบุ */

function chgName(s){ return String(s==null?'':s).replace(/\s+/g,' ').trim(); }
function chgKey(b){ return chgName(b&&b.owner).toLowerCase(); }
function chgMode(){ try{ return localStorage.getItem('la_bs_chgrp')==='pier'?'pier':'owner'; }catch(_){ return 'owner'; } }
function chgSetMode(m){ try{ localStorage.setItem('la_bs_chgrp', m); }catch(_){} renderBoats(); }
function chgAll(){ return (typeof BOATS!=='undefined'&&Array.isArray(BOATS)?BOATS:[]).filter(function(b){ return b && b.ownership==='charter'; }); }
/* กลุ่มเจ้าของ เรียงตามชื่อ · ยังไม่ระบุอยู่ท้ายสุด · สีมาจากรายชื่อเจ้าของทั้งหมด จึงเหมือนกันทุกที่ในหน้า */
function chgGroups(list){
  var names={}; chgAll().forEach(function(b){ var k=chgKey(b); if(k && !names[k]) names[k]=chgName(b.owner); });
  var keys=Object.keys(names).sort(function(a,z){ return a.localeCompare(z,'th'); });
  return keys.concat(['']).map(function(k){
    return { key:k, name:k?names[k]:'ยังไม่ระบุเจ้าของ', color:k?CHG_COLS[keys.indexOf(k)%CHG_COLS.length]:'#7C8496', boats:list.filter(function(b){ return chgKey(b)===k; }) };
  }).filter(function(g){ return g.boats.length; });
}
/* แถวเช่าของวันนั้น · null = ไม่ได้เช่า */
function chgRow(b, ds){ var e=getStoredStatus(b,ds); return (e && e.from && e.s==='available') ? e : null; }
function chgTrip(b, ds){ var c=(typeof TRIPS!=='undefined'&&TRIPS[ds])?TRIPS[ds][b.id]:null; return (c&&c.route)?c:null; }
function chgCode(rid){ var c=(typeof laRouteCode==='function')?laRouteCode(rid):''; return c||rid; }
function chgDays(ym){ var n=new Date(Date.UTC(+ym.slice(0,4), +ym.slice(5,7), 0)).getUTCDate(), o=[]; for(var i=1;i<=n;i++) o.push(ym+'-'+String(i).padStart(2,'0')); return o; }
function chgMonth(){ return _chg.ym || (_chg.ym=chCapToday().slice(0,7)); }
function chgMonthTh(ym){ return ['มกราคม','กุมภาพันธ์','มีนาคม','เมษายน','พฤษภาคม','มิถุนายน','กรกฎาคม','สิงหาคม','กันยายน','ตุลาคม','พฤศจิกายน','ธันวาคม'][+ym.slice(5,7)-1]+' '+ym.slice(0,4); }
/* วันเช่าครั้งถัดไป (วันนี้ไม่ได้เช่า) · ใช้ในแถวรายการ */
function chgNext(b){
  var now=chCapToday(), L=(b.log||[]).filter(function(e){ return e && e.s==='available' && e.from>now; }).map(function(e){ return e.from; }).sort();
  for(var i=0;i<L.length;i++) if(chgRow(b,L[i])) return L[i];
  return '';
}
function chgRowExtra(b){
  if(chgRow(b,chCapToday())) return '';
  var n=chgNext(b); return n?'<span style="font-size:11px;font-weight:700;color:#4B3FB0;white-space:nowrap">· ครั้งหน้า '+chCapE(chCapD(n).replace(/ \d{4}$/,''))+'</span>':'';
}

/* ── รายการซ้าย ── */
function chgBar(){
  var m=chgMode(), noOwn=chgAll().filter(function(b){ return !b.retired && !chgKey(b); }).length;
  var seg=function(v,t){ return '<button type="button" onclick="chgSetMode(\''+v+'\')" aria-pressed="'+(m===v)+'" style="flex:1;height:28px;border:0;background:'+(m===v?'#4B3FB0':'transparent')+';color:'+(m===v?'#fff':'#3C4459')+';font:700 11.5px inherit;font-family:inherit;cursor:pointer;white-space:nowrap">'+t+'</button>'; };
  var btn='height:30px;padding:0 11px;border-radius:9px;border:1px solid #C9C2F2;background:#fff;color:#4B3FB0;font:700 11.5px inherit;font-family:inherit;cursor:pointer;white-space:nowrap';
  return '<div style="display:flex;gap:6px;margin:0 10px 8px"><div style="flex:1;display:flex;border:1px solid #C9C2F2;border-radius:9px;overflow:hidden;background:#fff">'+seg('owner','ตามเจ้าของ')+seg('pier','ตามท่า')+'</div>'
    +'<button type="button" onclick="chgMgrOpen()" style="'+btn+'">จัดกลุ่ม'+(noOwn?' <span style="color:#86198F">('+noOwn+')</span>':'')+'</button>'
    +'<button type="button" onclick="chgCalOpen()" style="'+btn+(_chg.on?';background:#E7E5FB':'')+'">ปฏิทิน</button></div>';
}
function chgFolded(k){ return !!(window._chgFold && window._chgFold[k]); }
function chgFold(i){ var g=(window._chgG||[])[i]; if(!g) return; (window._chgFold=window._chgFold||{})[g.key]=!chgFolded(g.key); renderBoats(); }
function chgList(list, rowFn){
  if(!list.length) return '<div style="font-size:11px;color:#6B7385;text-align:center;padding:12px">ไม่ตรงกับ filter</div>';
  var now=chCapToday(), rank=function(b){ return chgRow(b,now)?'0':(chgNext(b)||'9'); };
  var G=window._chgG=chgGroups(list), q=String(window._bsQ||'').trim();
  return G.map(function(g,i){
    var shut=chgFolded(g.key)&&!q;
    var rows=g.boats.map(function(b){ return { b:b, r:rank(b) }; }).sort(function(a,z){ return a.r<z.r?-1:a.r>z.r?1:String(a.b.name).localeCompare(String(z.b.name),'th'); });
    var up=rows.filter(function(x){ return x.r!=='9'; }).length;
    return '<button type="button" data-chowner="'+chCapE(g.key)+'" aria-expanded="'+!shut+'" onclick="chgFold('+i+')" style="display:flex;align-items:center;gap:7px;width:calc(100% - 20px);margin:10px 10px 6px;padding:5px 4px 6px 9px;border:0;border-left:4px solid '+g.color+';border-bottom:1px solid #E3E8EF;background:none;text-align:left;font-family:inherit;cursor:pointer">'
      +'<span style="font-size:12.5px;font-weight:800;color:'+(g.key?'#000F4C':'#5B6478')+';min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+chCapE(g.name)+'</span>'
      +'<span style="flex:none;font-size:11px;font-weight:600;color:#5B6478">'+g.boats.length+' ลำ'+(up?' · เช่าอยู่/ถัดไป '+up:'')+'</span>'
      +'<span aria-hidden="true" style="margin-left:auto;font-size:10px;color:#5B6478">'+(shut?'▸':'▾')+'</span></button>'
      +(shut?'':rows.map(function(x){ return rowFn(x.b,true); }).join(''));
  }).join('');
}

/* ── ปฏิทิน (แผงขวา) ── */
function chgCalOpen(){ _chg.on=true; chgMonth(); renderBoats(); chgEnsure(); }
function chgCalClose(){ _chg.on=false; renderBoats(); }
function chgStep(n){ var y=+_chg.ym.slice(0,4), m=+_chg.ym.slice(5,7)-1+n, d=new Date(Date.UTC(y,m,1)); _chg.ym=d.toISOString().slice(0,7); _chg.day=''; chgCal(); chgEnsure(); }
function chgNow(){ _chg.ym=chCapToday().slice(0,7); _chg.day=''; chgCal(); }
function chgDay(ds){ _chg.day=ds; chgCal(); }
function chgOwner(i){ var g=(window._chgCG||[])[i]; _chg.owner=(!g||_chg.owner===g.key)?null:g.key; chgCal(); }
function chgBoat(id){ _chg.on=false; selectBoat(id); }
/* เดือนนอกช่วงที่โหลดไว้ · อ่านกระดานเรือของเดือนนั้นเพิ่ม */
function chgEnsure(){
  var D=window.laOps&&window.laOps.deployments; if(!D||typeof D.ensureDays!=='function') return;
  var days=chgDays(chgMonth()), p=D.ensureDays([days[0],days[days.length-1]]);
  if(p&&p.then) p.then(function(){ if(_chg.on) chgCal(); });
}
function chgPierOf(b, ds){ var p=b.pier; try{ if(typeof getBoatCurrentPier==='function') p=getBoatCurrentPier(b,ds); }catch(_){} return p||''; }
function chgPierOk(b, ds){ return typeof boatPier==='undefined' || boatPier==='all' || chgPierOf(b,ds)===boatPier; }
/* §chgPier (2026-12-31) · owner: "ให้กรองท่าเรือด้วย" · แถบท่าในปฏิทิน = ตัวกรองท่าตัวเดียวกับรายการซ้าย (boatPier) สองฝั่งจึงตรงกันเสมอ
   ตัวเลข = จำนวนเรือที่มีวันเช่าในเดือนนั้น · บัญชีที่ผูกท่าเดียว (laPierScoped) ไม่มีแถบนี้ */
function chgPiers(ym){
  var days=chgDays(ym), n={}, all=0;
  chgAll().forEach(function(b){ var seen={}; days.forEach(function(d){ if(chgRow(b,d)||chgTrip(b,d)) seen[chgPierOf(b,d)]=1; });
    var k=Object.keys(seen); if(k.length) all++; k.forEach(function(p){ n[p]=(n[p]||0)+1; }); });
  return [['all','ทุกท่า',all]].concat([['tublamu','Tub Lamu'],['panwa','Visit Panwa'],['ranong','Ranong'],['rawai','Rawai'],['shop','In shop']]
    .filter(function(p){ return n[p[0]] || boatPier===p[0]; }).map(function(p){ return [p[0],p[1],n[p[0]]||0]; }));
}
function chgPierBar(ym){
  if(typeof laPierScoped==='function' && laPierScoped()) return '';
  var P=chgPiers(ym); if(P.length<3 && boatPier==='all') return '';
  return '<div class="pr" role="group" aria-label="กรองท่าเรือ">'+P.map(function(p){ var on=boatPier===p[0];
    return '<button type="button" class="'+(on?'on':'')+'" aria-pressed="'+on+'" onclick="setBoatPier(\''+p[0]+'\',null)">'+p[1]+' <span>'+p[2]+'</span></button>'; }).join('')+'</div>';
}
/* ทุกอย่างของเดือน · rent[ds] = เรือที่เช่า · cxl[ds] = ยกเลิก · odd[ds] = อยู่ในโปรแกรมแต่ไม่มีวันเช่า */
function chgData(ym){
  var days=chgDays(ym), G=chgGroups(chgAll()), out={ days:days, groups:G, rent:{}, cxl:{}, odd:{}, full:[], n:{} };
  days.forEach(function(d){ out.rent[d]=[]; out.cxl[d]=[]; out.odd[d]=[]; });
  G.forEach(function(g){ g.boats.forEach(function(b){
    var mine=[];
    days.forEach(function(d){
      if(!chgPierOk(b,d)) return;
      var e=chgRow(b,d), t=chgTrip(b,d), it={ b:b, g:g, e:e, t:t, no:!!(e&&chOwnPending(e)) };
      if(e){ out.rent[d].push(it); mine.push(it); }
      else if(t) out.odd[d].push(it);
      else { var s=getStoredStatus(b,d); if(chCxlIs(s)) out.cxl[d].push(Object.assign(it,{ why:chCxlWhy(s) })); }
    });
    if(mine.length) out.n[b.id]={ days:mine.length, no:mine.filter(function(x){ return x.no; }).length, run:mine.filter(function(x){ return x.t; }).length };
    if(mine.length===days.length) out.full.push({ b:b, g:g });
  }); });
  return out;
}
function chgCss(){
  if(document.getElementById('chg-css')) return;
  var s=document.createElement('style'); s.id='chg-css', s.textContent=
   '#chg{padding:16px 18px 20px;color:#1F2A44;font-family:Inter,"IBM Plex Sans Thai",sans-serif}'
  +'#chg button{font-family:inherit}'
  +'#chg .hd{display:flex;align-items:center;gap:8px;flex-wrap:wrap}#chg h2{margin:0 6px 0 0;font-size:20px;font-weight:800;color:#000F4C}'
  +'#chg .nv{height:32px;min-width:32px;padding:0 10px;border:1px solid #C9D2DF;border-radius:9px;background:#fff;color:#000F4C;font-size:13px;font-weight:700;cursor:pointer}'
  +'#chg .mo{font-size:15px;font-weight:800;color:#000F4C;min-width:128px;text-align:center}'
  +'#chg .pr{display:inline-flex;max-width:100%;overflow-x:auto;margin-top:12px;border:1px solid #C9D2DF;border-radius:9px;background:#fff}'
  +'#chg .pr button{flex:none;height:32px;padding:0 14px;border:0;border-left:1px solid #E3E8EF;background:none;color:#1F2A44;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}#chg .pr button:first-child{border-left:0}'
  +'#chg .pr button span{font-weight:600;color:#5B6478;margin-left:3px}#chg .pr button.on{background:#000F4C;color:#fff}#chg .pr button.on span{color:#C9D2DF}'
  +'#chg .ow{display:flex;gap:6px;flex-wrap:wrap;margin:12px 0 10px}'
  +'#chg .oc{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 11px;border:1px solid #C9D2DF;border-radius:14px;background:#fff;color:#1F2A44;font-size:12px;font-weight:700;cursor:pointer}'
  +'#chg .oc i{width:10px;height:10px;border-radius:3px}#chg .oc.on{border-color:#000F4C;box-shadow:0 0 0 1px #000F4C}'
  +'#chg .fm{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;font-weight:700;color:#3C4459;margin-bottom:10px}'
  +'#chg .gr{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border:1px solid #C9D2DF;border-radius:10px;overflow:hidden;background:#D3DAE5;gap:1px}'
  +'#chg .wd{background:#000F4C;color:#fff;text-align:center;font-size:11.5px;font-weight:700;padding:6px 0}'
  +'#chg .dy{background:#fff;min-height:84px;padding:5px 5px 6px;cursor:pointer;min-width:0}#chg .dy:hover{background:#F6F9FD}'
  +'#chg .dy.off{background:#F3F5F9;cursor:default}#chg .dy.past{background:#FAFBFD}#chg .dy.sel{box-shadow:inset 0 0 0 2px #000F4C}'
  +'#chg .dn{display:flex;align-items:center;font-size:12px;font-weight:800;color:#000F4C;margin-bottom:4px;background:none;border:0;padding:0;width:100%;cursor:pointer}#chg .dn em{margin-left:auto;font-style:normal;font-size:10.5px;font-weight:700;color:#5B6478}'
  +'#chg .today .dn b{background:#00BCDF;border-radius:9px;padding:1px 7px}'
  +'#chg .cp{display:flex;align-items:center;gap:4px;height:20px;padding:0 5px;margin-top:3px;border:1px solid #C9D2DF;border-left:4px solid var(--c);border-radius:5px;background:#fff;font-size:11.5px;font-weight:700;color:#000F4C;overflow:hidden;white-space:nowrap}'
  +'#chg .cp span{overflow:hidden;text-overflow:ellipsis}#chg .cp small{margin-left:auto;flex:none;font-size:10px;font-weight:700;color:#5B6478}'
  +'#chg .cp.no{border:1px dashed #C026D3;border-left:4px solid var(--c);background:#FBE8FA;color:#86198F}#chg .cp.no small{color:#86198F}'
  +'#chg .cp.odd{border-color:#E4572E;border-left-color:var(--c);background:#FFF4F1;color:#A8362B}#chg .cp.odd small{color:#A8362B}'
  +'#chg .lg{display:flex;gap:14px;flex-wrap:wrap;margin:9px 2px 0;font-size:11.5px;color:#3C4459}#chg .lg span{display:inline-flex;align-items:center;gap:5px}#chg .lg i{width:20px;height:12px;border-radius:4px;border:1px solid #9AA7BC;background:#fff}'
  +'#chg .tw{display:grid;grid-template-columns:repeat(auto-fit,minmax(330px,1fr));gap:14px;margin-top:16px;align-items:start}'
  +'#chg .bx{border:1px solid #C9D2DF;border-radius:10px;overflow:hidden}#chg .bx h3{margin:0;padding:9px 12px;font-size:13px;font-weight:800;color:#000F4C;background:#EEF3FB;border-bottom:1px solid #C9D2DF}'
  +'#chg .ln{display:flex;align-items:center;gap:8px;padding:7px 12px;border-bottom:1px solid #EEF1F6;font-size:12.5px;width:100%;box-sizing:border-box}#chg .ln:last-child{border-bottom:0}'
  +'#chg .ln>i{flex:none;width:4px;height:26px;border-radius:2px;background:var(--c)}#chg .ln .nm{border:0;background:none;padding:0;font-size:13px;font-weight:800;color:#000F4C;cursor:pointer;text-align:left}#chg .ln .nm:hover{text-decoration:underline}'
  +'#chg .ln .sb{display:block;font-size:11.5px;font-weight:500;color:#5B6478}#chg .ln .rt{margin-left:auto;text-align:right;font-weight:700;font-size:12px;color:#1F2A44}'
  +'#chg .tg{display:inline-block;padding:1px 8px;border-radius:9px;font-size:11px;font-weight:700;background:#D8F4E8;color:#0C6B47;white-space:nowrap}#chg .tg.no{background:#FBE8FA;color:#86198F}#chg .tg.cx{background:#E6E8EE;color:#3E4658}#chg .tg.od{background:#FBE0DD;color:#A8362B}'
  +'#chg .gh{display:flex;gap:8px;padding:8px 12px 5px;font-size:12px;font-weight:800;color:#000F4C;border-left:4px solid var(--c);background:#FAFBFD}#chg .gh b{margin-left:auto}'
  +'#chg .mt{padding:14px 12px;font-size:12.5px;color:#5B6478}'
  +'@media(max-width:820px){#chg{padding:12px 8px}#chg .dy{min-height:58px;padding:3px}#chg .cp small,#chg .dn em{display:none}#chg .cp{font-size:10px;padding:0 2px}#chg .tw{grid-template-columns:1fr}}';
  document.head.appendChild(s);
}
/* ช่องเดียวของเรือในวันหนึ่ง */
function chgChip(x, odd){
  var tip=x.b.name+' · '+x.g.name+' · '+(odd?'อยู่ในโปรแกรมแต่ไม่มีวันเช่าในระบบ':x.no?'ยังไม่จองเจ้าของ':'จองเจ้าของแล้ว')+' · '+(x.t?bopDRouteName(x.t.route):'ยังไม่จัดโปรแกรม');
  return '<div class="cp'+(odd?' odd':x.no?' no':'')+'" style="--c:'+x.g.color+'" title="'+chCapE(tip)+'"><span>'+chCapE(x.b.name)+'</span><small>'+(x.t?chCapE(chgCode(x.t.route)):'–')+'</small></div>';
}
function chgCal(){
  var mount=document.getElementById('bs-detail-mount'); if(!mount) return;
  chgCss();
  var ym=chgMonth(), D=chgData(ym), now=chCapToday(), E=chCapE;
  /* กลุ่มที่มีเรือเช่าในเดือนนี้เท่านั้น */
  var act={}; D.days.forEach(function(d){ D.rent[d].concat(D.odd[d],D.cxl[d]).forEach(function(x){ act[x.g.key]=1; }); });
  var G=window._chgCG=D.groups.filter(function(g){ return act[g.key]; });
  if(_chg.owner!==null && !act[_chg.owner]) _chg.owner=null;
  var f=function(L){ return _chg.owner===null?L:L.filter(function(x){ return x.g.key===_chg.owner; }); };
  var full={}; D.full.forEach(function(x){ full[x.b.id]=1; });
  var sel=_chg.day||(now.slice(0,7)===ym?now:D.days[0]);
  var tot=0, no=0; D.days.forEach(function(d){ f(D.rent[d]).forEach(function(x){ tot++; if(x.no) no++; }); });
  var h='<div id="chg"><div class="hd"><h2>ปฏิทินเรือเช่า</h2>'
    +'<button class="nv" onclick="chgStep(-1)" aria-label="เดือนก่อน">‹</button><span class="mo">'+chgMonthTh(ym)+'</span><button class="nv" onclick="chgStep(1)" aria-label="เดือนถัดไป">›</button>'
    +'<button class="nv" onclick="chgNow()">เดือนนี้</button>'
    +'<span style="margin-left:auto;font-size:12.5px;font-weight:700;color:#1F2A44">รวม '+tot+' วันเช่า'+(no?' · <span style="color:#86198F">ยังไม่จองเจ้าของ '+no+'</span>':'')+'</span>'
    +'<button class="nv" onclick="chgCalClose()" aria-label="ปิดปฏิทิน">✕</button></div>';
  h+=chgPierBar(ym)+'<div class="ow">'+(G.length>1?G.map(function(g,i){ return '<button class="oc'+(_chg.owner===g.key?' on':'')+'" aria-pressed="'+(_chg.owner===g.key)+'" onclick="chgOwner('+i+')"><i style="background:'+g.color+'"></i>'+E(g.name)+'</button>'; }).join(''):'')+'</div>';
  var fl=f(D.full);
  if(fl.length) h+='<div class="fm">เช่าทั้งเดือน '+fl.map(function(x){ return '<span class="cp" style="--c:'+x.g.color+';margin:0">'+E(x.b.name)+'</span>'; }).join('')+'</div>';
  h+='<div class="gr">'+['อา.','จ.','อ.','พ.','พฤ.','ศ.','ส.'].map(function(w){ return '<div class="wd">'+w+'</div>'; }).join('');
  var lead=new Date(D.days[0]+'T00:00:00Z').getUTCDay(), i;
  for(i=0;i<lead;i++) h+='<div class="dy off"></div>';
  var anyOdd=false;
  D.days.forEach(function(d){
    var R=f(D.rent[d]), L=R.filter(function(x){ return !full[x.b.id] || x.no; }), O=f(D.odd[d]); if(O.length) anyOdd=true;
    h+='<div class="dy'+(d<now?' past':'')+(d===now?' today':'')+(d===sel?' sel':'')+'" data-d="'+d+'" onclick="chgDay(\''+d+'\')"><button type="button" class="dn"><b>'+(+d.slice(8))+'</b>'+(R.length?'<em>'+R.length+' ลำ</em>':'')+'</button>'
      +L.map(function(x){ return chgChip(x); }).join('')+O.map(function(x){ return chgChip(x,true); }).join('')+'</div>';
  });
  for(i=(lead+D.days.length)%7; i&&i<7; i++) h+='<div class="dy off"></div>';
  h+='</div><div class="lg"><span><i></i>จองเจ้าของแล้ว</span><span><i style="border:1px dashed #C026D3;background:#FBE8FA"></i>ยังไม่จองเจ้าของ</span>'+(anyOdd?'<span><i style="border-color:#E4572E;background:#FFF4F1"></i>จัดโปรแกรมแล้ว แต่ไม่มีวันเช่า</span>':'')+'<span>– = ยังไม่จัดโปรแกรม</span></div>';
  /* วันที่เลือก */
  var line=function(x,tag,sub){ return '<div class="ln" style="--c:'+x.g.color+'"><i></i><div style="min-width:0"><button class="nm" onclick="chgBoat(\''+E(x.b.id)+'\')">'+E(x.b.name)+'</button><span class="sb">'+E(x.g.name+' · '+(x.b.cap||'?')+' ที่นั่ง')+'</span></div><div class="rt">'+tag+'<span class="sb">'+E(sub)+'</span></div></div>'; };
  var prog=function(x){ return x.t?bopDRouteName(x.t.route):'ยังไม่จัดโปรแกรม'; };
  var day=f(D.rent[sel]).map(function(x){ return line(x,'<span class="tg'+(x.no?' no':'')+'">'+(x.no?'ยังไม่จอง':'จองแล้ว')+'</span>',prog(x)); }).join('')
    +f(D.odd[sel]).map(function(x){ return line(x,'<span class="tg od">ไม่มีวันเช่า</span>',prog(x)); }).join('')
    +f(D.cxl[sel]).map(function(x){ return line(x,'<span class="tg cx">ยกเลิกเช่า</span>',x.why||''); }).join('');
  h+='<div class="tw"><div class="bx"><h3>'+E(chCapD(sel))+' · '+f(D.rent[sel]).length+' ลำ</h3>'+(day||'<div class="mt">ไม่มีเรือเช่า</div>')+'</div>';
  /* สรุปเดือน แยกตามเจ้าของ */
  h+='<div class="bx"><h3>สรุป '+chgMonthTh(ym)+' แยกตามเจ้าของ</h3>';
  var any=false;
  G.forEach(function(g){
    if(_chg.owner!==null&&_chg.owner!==g.key) return;
    var bs=g.boats.filter(function(b){ return D.n[b.id]; }); if(!bs.length) return; any=true;
    bs.sort(function(a,z){ return D.n[z.id].days-D.n[a.id].days; });
    h+='<div class="gh" style="--c:'+g.color+'">'+E(g.name)+'<b>'+bs.reduce(function(s,b){ return s+D.n[b.id].days; },0)+' วัน</b></div>'
      +bs.map(function(b){ var n=D.n[b.id]; return '<div class="ln"><button class="nm" onclick="chgBoat(\''+E(b.id)+'\')">'+E(b.name)+'</button>'+(n.no?'<span class="tg no">ยังไม่จอง '+n.no+'</span>':'')+'<div class="rt">'+n.days+' วัน<span class="sb">จัดโปรแกรม '+n.run+'</span></div></div>'; }).join('');
  });
  h+=(any?'':'<div class="mt">เดือนนี้ไม่มีเรือเช่า</div>')+'</div></div></div>';
  var keep=mount.scrollTop; mount.innerHTML=h; mount.scrollTop=keep;
}

/* ── ช่อง "เจ้าของเรือ" ในกล่องเพิ่ม/แก้ไขเรือเช่า ── */
function chgOwnersDl(){ var dl=document.getElementById('chg-owners'); if(!dl){ dl=document.createElement('datalist'); dl.id='chg-owners'; document.body.appendChild(dl); }
  dl.innerHTML=chgGroups(chgAll()).filter(function(g){ return g.key; }).map(function(g){ return '<option value="'+chCapE(g.name)+'">'; }).join(''); }
/* ชื่อที่พิมพ์ตรงกับเจ้าของที่มีอยู่ (ต่างแค่ตัวใหญ่เล็ก/เว้นวรรค) = ใช้ชื่อเดิม */
function chgCanon(v){ v=chgName(v); var g=chgGroups(chgAll()).find(function(x){ return x.key && x.key===v.toLowerCase(); }); return g?g.name:v; }
function chgFormLoad(b, show){ var r=document.getElementById('ch-owner-row'), i=document.getElementById('ch-owner'); if(!r||!i) return; r.style.display=show?'':'none'; i.value=b?chgName(b.owner):''; chgOwnersDl(); }
function chgFormVal(){ var i=document.getElementById('ch-owner'); return i?chgCanon(i.value):''; }

/* ── กล่อง "จัดกลุ่มเจ้าของเรือ" · ติ๊กหลายลำ แล้วใส่ชื่อเจ้าของครั้งเดียว ── */
function chgMgrClose(){ var o=document.getElementById('chg-mgr'); if(o) o.remove(); }
function chgMgrOpen(){
  if(typeof window.laGuardEdit==='function' && !window.laGuardEdit('fleet')) return;
  chgMgrClose(); chgOwnersDl();
  var ov=document.createElement('div'); ov.id='chg-mgr';
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(0,15,76,.42);display:flex;align-items:center;justify-content:center;padding:14px;font-family:Inter,"IBM Plex Sans Thai",sans-serif;color:#1F2A44';
  ov.innerHTML='<div role="dialog" aria-modal="true" aria-label="จัดกลุ่มเจ้าของเรือ" style="background:#fff;border-radius:14px;width:min(520px,100%);max-height:90vh;display:flex;flex-direction:column;box-shadow:0 18px 50px rgba(0,15,76,.3)">'
    +'<div style="display:flex;align-items:center;padding:16px 18px 10px"><div><div style="font-size:18px;font-weight:800;color:#000F4C">จัดกลุ่มเจ้าของเรือ</div><div style="font-size:12.5px;color:#5B6478;margin-top:2px">ติ๊กเรือ แล้วใส่ชื่อเจ้าของด้านล่าง</div></div>'
    +'<button type="button" onclick="chgMgrClose()" aria-label="ปิด" style="margin-left:auto;width:34px;height:34px;border:1px solid #C9D2DF;border-radius:17px;background:#fff;font-size:15px;cursor:pointer">✕</button></div>'
    +'<div id="chg-mgr-l" style="overflow:auto;padding:0 18px;flex:1"></div>'
    +'<div style="padding:12px 18px 16px;border-top:1px solid #E3E8EF"><div style="display:flex;gap:8px"><input id="chg-mgr-o" list="chg-owners" maxlength="80" autocomplete="off" aria-label="ชื่อเจ้าของเรือ" placeholder="ชื่อเจ้าของเรือ" style="flex:1;min-width:0;height:40px;box-sizing:border-box;padding:0 12px;border:1px solid #C9D2DF;border-radius:10px;font:600 14px inherit;font-family:inherit;color:#000F4C">'
    +'<button type="button" id="chg-mgr-s" onclick="chgMgrSave()" style="height:40px;padding:0 18px;border:0;border-radius:10px;background:#000F4C;color:#fff;font:700 13px inherit;font-family:inherit;cursor:pointer;white-space:nowrap"></button></div>'
    +'<div id="chg-mgr-m" role="status" style="font-size:12px;color:#5B6478;margin-top:7px;min-height:16px"></div></div></div>';
  ov.addEventListener('mousedown',function(e){ if(e.target===ov) chgMgrClose(); });
  ov.addEventListener('change',function(e){ var g=e.target.getAttribute&&e.target.getAttribute('data-g');
    if(g!=null) ov.querySelectorAll('input[data-b][data-of="'+g+'"]').forEach(function(x){ x.checked=e.target.checked; }); chgMgrSync(); });
  ov.addEventListener('input',function(e){ if(e.target.id==='chg-mgr-o') chgMgrSync(); });
  document.body.appendChild(ov); chgMgrDraw();
}
function chgMgrDraw(){
  var l=document.getElementById('chg-mgr-l'); if(!l) return;
  var G=chgGroups(chgAll().filter(function(b){ return !b.retired; }));
  if(G.length && !G[G.length-1].key) G.unshift(G.pop());   /* ยังไม่ระบุ ขึ้นก่อน · งานที่ต้องทำ */
  var PL={ tublamu:'Tub Lamu', panwa:'Visit Panwa', ranong:'Ranong', rawai:'Rawai' };
  l.innerHTML=G.map(function(g,i){
    return '<label style="display:flex;align-items:center;gap:9px;position:sticky;top:0;background:#fff;padding:9px 0 6px;border-bottom:2px solid '+g.color+';font-size:13px;font-weight:800;color:#000F4C;cursor:pointer"><input type="checkbox" data-g="'+i+'" style="width:16px;height:16px">'+chCapE(g.name)+'<span style="font-weight:600;color:#5B6478;font-size:12px">'+g.boats.length+' ลำ</span></label>'
      +g.boats.map(function(b){ return '<label style="display:flex;align-items:center;gap:9px;padding:7px 0;border-bottom:1px solid #EEF1F6;font-size:13px;cursor:pointer"><input type="checkbox" data-b="'+chCapE(b.id)+'" data-of="'+i+'" style="width:16px;height:16px"><b style="color:#000F4C">'+chCapE(b.name)+'</b><span style="margin-left:auto;font-size:12px;color:#5B6478">'+chCapE((b.type||'')+' · '+(b.cap||'?')+' ที่นั่ง · '+(PL[b.pier]||b.pier||''))+'</span></label>'; }).join('');
  }).join('')||'<div style="padding:20px 0;color:#5B6478">ยังไม่มีเรือเช่า</div>';
  chgMgrSync();
}
function chgMgrPicked(){ return [].map.call(document.querySelectorAll('#chg-mgr input[data-b]:checked'),function(x){ return x.getAttribute('data-b'); }); }
function chgMgrSync(){
  var s=document.getElementById('chg-mgr-s'), o=document.getElementById('chg-mgr-o'); if(!s||!o) return;
  var n=chgMgrPicked().length, v=chgName(o.value);
  s.disabled=!n; s.style.opacity=n?'1':'.45'; s.style.cursor=n?'pointer':'not-allowed';
  s.textContent=(v||!n?'บันทึก':'ลบชื่อเจ้าของ')+(n?' '+n+' ลำ':'');
}
function chgMgrSave(){
  var ids=chgMgrPicked(), o=document.getElementById('chg-mgr-o'), s=document.getElementById('chg-mgr-s'), m=document.getElementById('chg-mgr-m');
  if(!ids.length||s.disabled) return Promise.resolve();
  var v=chgCanon(o.value), O=window.laOps, live=O&&O.enabled&&O.enabled(), done=0;
  var todo=ids.map(getBoat).filter(function(b){ return b && chgName(b.owner)!==v; });
  s.disabled=true; m.textContent='กำลังบันทึก...';
  var one=function(b){
    var ok=function(){ var x=getBoat(b.id)||b; x.owner=v||null; done++; if(typeof flAudMark==='function') flAudMark([b.id],'u'); };
    return live ? O.queue(function(){ return O.patch('/v1/boats/'+encodeURIComponent(b.id),{ owner:v||null }); }).then(ok) : Promise.resolve(ok());
  };
  return todo.reduce(function(p,b){ return p.then(function(){ return one(b); }); },Promise.resolve()).then(function(){
    if(!live && typeof save==='function') save('config');
    return true;
  }).catch(function(e){ O.fail('Could not save the boat owner', e); return false; }).then(function(ok){
    if(done && live && O.wrote) O.wrote('boat');
    chgOwnersDl(); renderBoats();
    if(document.getElementById('chg-mgr')){ if(ok) o.value=''; chgMgrDraw(); m.textContent=ok?'บันทึกแล้ว '+ids.length+' ลำ':'บันทึกได้ '+done+' จาก '+todo.length+' ลำ'; }
  });
}
