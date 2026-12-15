/* Independent trip services. Offers, ceilings and prices come from /v1/quote.
   Existing booking-wide services retain their original behavior. */
(function(){
  'use strict';
  var O=window.laOps, Q=window.laOpsQuote;
  if(!O || !Q) return;
  function on(){ return O.enabled(); }
  function draft(){ return window._bkV2 && _bkV2.newBooking; }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function redraw(){ bookingV2Render(); }
  function name(t){
    var r=(typeof ROUTES!=='undefined'?ROUTES:[]).find(r=>r.id===t.routeId);
    return t.date+' · '+((r&&r.name)||t.routeId);
  }
  function groups(){ var a=Q.answered(); return a && a.quote.trip_add_on_offers; }
  function tripGroup(t){ return (groups()||[]).find(g=>g.trip_route_id===t.routeId && g.trip_date===t.date); }
  function legacy(a){ return needsScope(a) && !a.tripRouteId && !a.tripDate; }
  function matches(a,t){ return !legacy(a) && bookingV2AddOnApplies(draft(),a,t.routeId,t.date); }
  function unresolved(a){ return !legacy(a) && !draft().trips.some(t=>!t.ovnLeg && matches(a,t)); }
  function needsScope(a){ return /longtail|หางยาว|^transfer-/i.test(a.type+' '+(a.label||'')) || a.tripRouteId || a.tripDate; }
  function b2c(d){ return typeof bookingV2IsB2CBk==='function' && bookingV2IsB2CBk(d); }

  window.laTripAddOnToggle=function(ti,oi){
    var d=draft(), t=d&&d.trips[ti], g=t&&tripGroup(t), o=g&&g.offers[oi];
    if(!o || o.locked) return;
    var i=d.addOns.findIndex(a=>a.type===o.type && matches(a,t));
    if(i<0 && d.addOns.some(a=>a.type===o.type&&legacy(a))) return;
    if(i>=0) d.addOns.splice(i,1);
    else {
      var a={type:o.type,qty:1,tripRouteId:t.routeId,tripDate:t.date};
      if(o.kind==='join'){ a.jAd=g.max_adults; a.jChd=g.max_children; }
      d.addOns.push(a);
      if(o.kind==='private-van'){
        if(t.zone) t.zone='NoTransfer';
        var area=d.pickupAreaId && typeof bookingV2GetArea==='function' && bookingV2GetArea(d.pickupAreaId);
        if(area && /^(NoTransfer|NT)$/.test(area.zone)){ d.pickupAreaId=null; d.pickupZoneFilter=null; }
      }
    }
    redraw();
  };
  window.laTripAddOnSet=function(i,key,value){
    var d=draft(), a=d&&d.addOns[i]; if(!a) return;
    if(key==='note'){ a.note=value; return; }
    var t=d.trips.find(t=>matches(a,t)), g=t&&tripGroup(t);
    var n=Math.max(key==='qty'?1:0,Math.floor(+value||0));
    if(g && key==='jAd') n=Math.min(n,g.max_adults);
    if(g && key==='jChd') n=Math.min(n,g.max_children);
    if(!['qty','jAd','jChd'].includes(key)) return;
    a[key]=n; redraw();
  };
  window.laTripAddOnAssign=function(i,ti){
    var d=draft(), a=d&&d.addOns[i], t=d&&d.trips[+ti];
    if(!a || ti==='' || !t || t.ovnLeg) return;
    if(d.addOns.some((x,j)=>j!==i && x.type===a.type && matches(x,t))){ alert('This trip already has that add-on. Edit its quantity instead.'); return; }
    if(a.type.startsWith('transfer-') && !a.type.startsWith('transfer-'+t.routeId+'-')){ alert('Choose a trip matching this transfer route.'); return; }
    a.tripRouteId=t.routeId; a.tripDate=t.date; redraw();
  };
  window.laTripAddOnRemove=function(i){ var d=draft(); if(d){ d.addOns.splice(i,1); redraw(); } };

  var render=window.bookingV2RenderAddOnsSection;
  function body(){
    var d=draft(); if(!d) return '';
    if(!Array.isArray(d.addOns)) d.addOns=[];
    var gs=groups(), company=typeof laIsCompanyBk==='function' && laIsCompanyBk(d);
    var kept=d.addOns.map((a,i)=>!legacy(a)?'':'<div style="padding:10px;margin-bottom:8px;background:#F3F4F6;border-radius:8px"><b>'+esc(a.label||a.type)+'</b> · qty '+esc(a.qty||1)
      +'<div>Existing booking-wide service — unchanged / คงบริการเดิม</div>'
      +(a.type==='longtail-join'
        ? '<label>Adults <input aria-label="Existing add-on adults" type="number" min="0" value="'+esc(a.jAd==null?'':a.jAd)+'" onchange="laTripAddOnSet('+i+',\'jAd\',this.value)"></label> <label>Children <input aria-label="Existing add-on children" type="number" min="0" value="'+esc(a.jChd==null?'':a.jChd)+'" onchange="laTripAddOnSet('+i+',\'jChd\',this.value)"></label>'
        : '<label>Quantity <input aria-label="Existing add-on quantity" type="number" min="1" value="'+esc(a.qty||1)+'" onchange="laTripAddOnSet('+i+',\'qty\',this.value)"></label>')
      +'<input aria-label="Existing add-on note" placeholder="Note / หมายเหตุ" value="'+esc(a.note||'')+'" oninput="laTripAddOnSet('+i+',\'note\',this.value)">'
      +'<small>Remove only if replacing it with trip-specific selections.</small> <button type="button" onclick="laTripAddOnRemove('+i+')">Remove</button></div>').join('');
    var pending=d.addOns.map((a,i)=>{
      if(!needsScope(a) || !unresolved(a)) return '';
      return '<div style="background:#FFF3CD;color:#805500;padding:10px;margin-bottom:8px;border-radius:8px"><b>'+esc(a.label||a.type)+' × '+esc(a.qty||1)+'</b> — Choose trip / เลือกทริป'
        +'<select aria-label="Choose trip for add-on" onchange="laTripAddOnAssign('+i+',this.value)"><option value="">Choose trip…</option>'
        +d.trips.map((t,ti)=>!t.routeId||!t.date||t.ovnLeg?'':'<option value="'+ti+'">'+esc(name(t))+'</option>').join('')
        +'</select> <button type="button" onclick="laTripAddOnRemove('+i+')">Remove</button></div>';
    }).join('');
    pending=kept+pending;
    if(!d.trips.some(t=>t.routeId&&t.date&&!t.ovnLeg)) return pending+'<div>Pick trips first to see their add-ons.</div>';
    if(!gs) return pending+'<div>Loading trip add-ons…</div>';
    return pending+(company?'<div style="color:#805500;margin-bottom:8px">Company services only · quantities do not change the manual Total.</div>':'')
      +d.trips.map((t,ti)=>{
        if(!t.routeId||!t.date||t.ovnLeg) return '';
        var g=tripGroup(t); if(!g) return '';
        var cards=g.offers.map((o,oi)=>{
          var i=d.addOns.findIndex(a=>a.type===o.type && matches(a,t)), a=d.addOns[i], selected=!!a, controls='';
          var keptType=d.addOns.some(a=>a.type===o.type&&legacy(a)), disabled=o.locked||(!selected&&keptType);
          function number(key,label,val,max){
            return '<label style="display:inline-flex;gap:6px;align-items:center;margin:6px 10px 0 0">'+label+' <input aria-label="'+label+'" type="number" min="'+(key==='qty'?1:0)+'" '+(max==null?'':'max="'+max+'" ')+'value="'+val+'" style="width:72px" onchange="laTripAddOnSet('+i+',\''+key+'\',this.value)"></label>';
          }
          if(selected){
            controls=o.kind==='join'?number('jAd','Adults / FOC',a.jAd==null?g.max_adults:a.jAd,g.max_adults)+number('jChd','Children',a.jChd==null?g.max_children:a.jChd,g.max_children)
              :number('qty',o.kind==='charter'?'Boats':'Vehicles',a.qty||1);
            controls+='<input aria-label="Add-on note" placeholder="Note / หมายเหตุ" value="'+esc(a.note||'')+'" style="width:100%;box-sizing:border-box;margin-top:6px" oninput="laTripAddOnSet('+i+',\'note\',this.value)">';
          }
          var price=selected?bookingV2AddOnInfo(o.type,a).total*(a.qty||1):o.amount;
          return '<div class="bkv2-nb-addon '+(selected?'on':'')+'" style="display:block"><label style="display:flex;gap:8px;align-items:center"><input type="checkbox" '+(selected?'checked ':'')+(disabled?'disabled ':'')+'onchange="laTripAddOnToggle('+ti+','+oi+')"><b>'+esc(o.label)+'</b><span style="margin-left:auto">'+(keptType?'Existing service retained':o.locked?'Included / bundled':'฿'+Number(price||0).toLocaleString())+'</span></label>'+controls+'</div>';
        }).join('');
        var retained=d.addOns.map((a,i)=>matches(a,t) && !g.offers.some(o=>o.type===a.type)
          ? '<div>'+esc(a.label||a.type)+' × '+esc(a.qty||1)+' · saved service <button type="button" onclick="laTripAddOnRemove('+i+')">Remove</button></div>':'').join('');
        return '<section style="margin-bottom:14px"><h4 style="margin:8px 0">'+esc(name(t))+'</h4><div class="bkv2-nb-addons">'+(cards||'<span>No add-ons offered for this trip.</span>')+retained+'</div></section>';
      }).join('');
  }
  window.bookingV2RenderAddOnsSection=function(){
    if(!on() || b2c(draft())) return render.apply(this,arguments);
    return '<div id="nbf-trip-addons">'+body()+'</div>';
  };
  var available=window.bookingV2HasAvailableAddOns;
  window.bookingV2HasAvailableAddOns=function(){
    return on() && !b2c(draft()) ? true : available.apply(this,arguments);
  };

  var info=window.bookingV2AddOnInfo;
  window.bookingV2AddOnInfo=function(type,selected){
    if(!on() || !selected) return info.apply(this,arguments);
    var d=draft(), ans=Q.answered(), list=(d.addOns||[]).filter(a=>a&&a.type), i=list.indexOf(selected);
    var line=ans && ans.quote.add_ons && ans.quote.add_ons[i];
    var t=d.trips.find(t=>matches(selected,t)), g=t&&tripGroup(t), offer=g&&g.offers.find(o=>o.type===type);
    var label=offer?offer.label:(selected.label||type);
    if(type==='longtail-join') label='Longtail Join';
    if(type==='longtail-charter') label='Longtail Charter';
    return {label:label,total:line?line.amount/(selected.qty||1):(offer?offer.amount:(+selected.amount||0)/(selected.qty||1)),
      joinAd:selected.jAd,joinChd:selected.jChd,server:!!line};
  };
  var prune=window.bookingV2PruneLtAddOns;
  window.bookingV2PruneLtAddOns=function(){
    // Surface stale scope after trip/rate edits, never silently erase a selected service.
    return on()&&!b2c(draft())?0:prune.apply(this,arguments);
  };
  var commit=window.bookingV2CommitBooking;
  window.bookingV2CommitBooking=function(){
    var d=draft();
    if(on() && d && !b2c(d) && d.addOns.some(a=>needsScope(a)&&unresolved(a))){
      alert('Choose a trip for each add-on before saving. Existing services have not been assigned automatically.');
      return;
    }
    return commit.apply(this,arguments);
  };
  if(Q.onAnswer) Q.onAnswer(function(key){
    var a=Q.answered();
    if(!a || a.key!==key || !draft()) return;
    var host=document.getElementById('nbf-trip-addons');
    if(host && !host.contains(document.activeElement)) host.innerHTML=body();
  });
})();
