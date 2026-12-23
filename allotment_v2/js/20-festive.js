/* ══════════════════════════════════════════════════════════════════════════
   §festive (2026-12-23) · owner: "ช่วงเทศกาลสำคัญ สร้างอิโมจิ หรือ animation เล็กๆ เบาๆ
   ในวันนั้นๆ ให้ User ได้สนุกกับระบบ · เทศกาลนึงเราก็เปลี่ยน"

   Small holiday touches in the TOP OF THE SIDEBAR only (never over the work area):
   IN THE SIDEBAR only (never over the work area): emoji falling down the whole bar BEHIND the menu
   text, a small scene at the foot of the bar (Christmas tree...), a string of lights on the top edge,
   a badge on the avatar, a holiday greeting instead of "Good day", one runner above OVERVIEW.
   - On only on the dates in FESTS (Bangkok date). Any other day this file adds nothing.
   - Motion plays about 35 s, then everything is still (no CPU while people work). Click the scene = once more.
   - Nothing here takes clicks except the one button, which turns it off / on for this computer,
     for that holiday only: the next holiday starts on again.
   - Not printed. No motion when the computer asks for reduced motion.
   - Preview any holiday: add ?festive=<id> to the address, e.g. ?festive=songkran
   Next year: update the moon-calendar dates in FESTS (cny, veg, loy) and Children's Day.
   revert = remove this file's script tag from allotment_v2.html
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  var OFF='la_festive_off';
  /* on: [from,to] · 'MM-DD' = every year · 'YYYY-MM-DD' = that year only */
  var FESTS=[
    {id:'xmas', scene:[['⛄',28,8],['🎄',62,33],['🎁',22,66],['🦌',28,78]], ground:'#FFFFFF', on:[['12-24','12-25']], th:'สุขสันต์วันคริสต์มาส', en:'Merry Christmas', btn:'🎄', badge:'hat', fall:['❄️'], run:'🎅🛷', lights:['#E5484D','#2FA66A','#F5B93A','#00BCDF']},
    {id:'newyear', scene:[['🎈',28,8],['🍾',44,30],['🥂',36,54],['🎁',24,80]], on:[['12-31','12-31'],['01-01','01-02']], th:'สวัสดีปีใหม่ {y}', en:'Happy New Year {y}', btn:'🎉', badge:'🥳', fall:['✨','🎊','⭐','🎈','✨'], run:'🥂🎉', lights:['#F5B93A','#FFD978','#00BCDF','#B58CF0']},
    {id:'kids', scene:[['🧸',34,10],['🎠',50,38],['🪁',28,74]], on:[['2027-01-09','2027-01-09']], th:'สุขสันต์วันเด็ก', en:"Happy Children's Day", btn:'🎈', badge:'🎈', fall:['🎈','🍭','⭐','🧸','🪁'], run:'🚂🚃🚃', lights:['#FF7AA8','#F5B93A','#4CC38A','#5AA9F8']},
    {id:'cny', scene:[['🏮',30,7],['🐉',52,32],['🧧',28,64],['🍊',22,83]], on:[['2027-02-05','2027-02-07']], th:'ซินเจียยู่อี่ ซินนี้ฮวดไช้', en:'Happy Chinese New Year', btn:'🧧', badge:'🏮', fall:['🧧','🏮','🪙','🌸','🍊'], run:'🐉', lights:['#E5484D','#F5B93A','#E5484D','#FFD978']},
    {id:'valentine', scene:[['🌹',30,9],['💝',48,37],['🧸',32,70]], on:[['02-14','02-14']], th:'สุขสันต์วันวาเลนไทน์', en:"Happy Valentine's Day", btn:'💖', badge:'💘', fall:['💗','🌹','💕','💗','💌'], run:'🕊️💌', lights:['#FF7AA8','#E5484D','#FFB3CC','#FF7AA8']},
    {id:'songkran', scene:[['🌴',42,5],['🐘',48,34],['🪣',26,66],['🌺',24,84]], ground:'#BFE9F7', on:[['04-13','04-15']], th:'สุขสันต์วันสงกรานต์', en:'Happy Songkran', btn:'💦', badge:'🌼', fall:['💧','💦','🌼','💧','🌺'], run:'🐘💦', lights:['#5AA9F8','#00BCDF','#F5B93A','#FF7AA8']},
    {id:'veg', scene:[['🥕',26,8],['🥬',46,33],['🍄',30,63],['🏮',24,83]], on:[['2027-09-30','2027-10-08']], th:'เทศกาลถือศีลกินผัก', en:'Vegetarian Festival', btn:'🥬', badge:'🥬', fall:['🥬','🥕','🍄','🌽','🥬'], run:'🏮🏮', lights:['#F5B93A','#E5484D','#F5B93A','#FFD978']},
    {id:'halloween', scene:[['🕸️',26,6],['🎃',50,33],['👻',32,64],['🍬',20,85]], on:[['10-31','10-31']], th:'สุขสันต์วันฮาโลวีน', en:'Happy Halloween', btn:'🎃', badge:'🎃', fall:['🦇','🍬','👻','🦇','🍭'], run:'👻', lights:['#F28C28','#8E5BD0','#F28C28','#4CC38A']},
    {id:'loy', scene:[['🌕',26,7],['🪷',46,34],['🕯️',24,64],['🪷',26,79]], ground:'#CFE6FA', on:[['2027-11-13','2027-11-13']], th:'สุขสันต์วันลอยกระทง', en:'Happy Loy Krathong', btn:'🪷', badge:'🪷', fall:['✨','🪷','🕯️','✨','🌕'], run:'🪷🕯️', lights:['#F5B93A','#FFD978','#F28C28','#FFD978']}
  ];
  function bkk(){ return new Date(Date.now()+7*3600e3).toISOString().slice(0,10); }
  function pick(day){
    for(var i=0;i<FESTS.length;i++) for(var j=0;j<FESTS[i].on.length;j++){
      var r=FESTS[i].on[j], d=r[0].length===5?day.slice(5):day;
      if(d>=r[0] && d<=r[1]) return FESTS[i];
    }
    return null;
  }
  window.laFestiveFor=pick;
  if(window.__laEmbed) return;
  var forced=null;
  try{ var q=new URLSearchParams(location.search).get('festive'); if(q) forced=FESTS.filter(function(f){return f.id===q;})[0]||null; }catch(_){}
  /* §festiveOffOne (2026-12-23) · owner: "เปิดใหม่เองทุกเทศกาล" · turning it off lasts for THAT holiday only.
     Stored as "<id>|<time>" · counts only for the same holiday within 20 days, so the next holiday
     (and the same one next year) starts on again. */
  function off(){
    try{ var v=String(localStorage.getItem(OFF)||'').split('|'); return !!cur && v[0]===cur.id && Date.now()-(+v[1]||0) < 20*864e5; }catch(_){ return false; }
  }
  function lang(){ try{ return window.laLangGet && window.laLangGet()==='en' ? 'en':'th'; }catch(_){ return 'th'; } }
  var HAT='<svg viewBox="0 0 32 26"><path d="M4 20C6 8 14 2 22 4c5 1 7 6 7 11l-3 1c0-4-2-6-4-6 2 3 3 6 3 10z" fill="#E5484D"/><rect x="1" y="18" width="26" height="7" rx="3.5" fill="#fff" stroke="#DDE3EE" stroke-width=".8"/><circle cx="28" cy="16" r="3.6" fill="#fff" stroke="#DDE3EE" stroke-width=".8"/></svg>';
  var cur=null, still=0;

  function css(){
    if(document.getElementById('la-fz-css')) return;
    var s=document.createElement('style'); s.id='la-fz-css';
    s.textContent=
      '.la-fz{position:absolute;left:0;right:0;top:0;pointer-events:none;overflow:hidden}'+
      /* whole-bar layer: a zero-height sticky holder keeps it still while the menu scrolls; drawn behind the menu text */
      '#la-fz-sky{position:sticky;top:0;height:0;flex:none;z-index:-1;pointer-events:none}'+
      '#la-fz-fall{left:calc(var(--pl,8px)*-1);right:auto;top:calc(var(--pt,10px)*-1);width:var(--w,250px);height:var(--h,800px)}'+
      '#la-fz-fall i{position:absolute;top:-24px;font-style:normal;opacity:0;line-height:1}'+
      '#la-fz-top{height:15px;z-index:0}#la-fz-top svg{display:block;width:100%;height:15px}'+
      '#la-fz-run{top:143px;height:24px;z-index:0}'+
      '#la-fz-run b{position:absolute;left:0;top:2px;font:400 16px/20px sans-serif;white-space:nowrap;opacity:0}'+
      '#la-fz-badge{position:absolute;pointer-events:none;left:23px;top:-6px;font-size:15px;line-height:1}'+
      '#la-fz-badge.hat{left:8px;top:-9px;width:29px;transform:rotate(8deg)}#la-fz-badge svg{display:block;width:100%}'+
      /* bottom scene: sticks to the bottom of the bar (above the user badge), takes its own room so no menu is lost under it */
      '#la-fz-scene{position:sticky;bottom:calc(var(--ub,0px) - var(--pb,10px));flex:none;height:92px;margin:6px calc(var(--pl,8px)*-1) calc(var(--pb,10px)*-1);z-index:2;cursor:pointer;overflow:hidden;'+
        'background:linear-gradient(rgba(244,250,253,0),rgba(244,250,253,.96) 34%);-webkit-tap-highlight-color:transparent}'+
      'html[data-sb-theme="dark"] #la-fz-scene{background:linear-gradient(rgba(4,16,74,0),rgba(4,16,74,.96) 34%)}'+
      '#la-fz-scene svg{position:absolute;left:0;bottom:0;width:100%;height:26px;display:block}'+
      '#la-fz-scene i{position:absolute;bottom:9px;font-style:normal;line-height:1}'+
      '.sb-profile{position:relative}'+
      '.sb-greet[data-fz]{font-size:0 !important;white-space:normal}'+
      '.sb-greet[data-fz]::after{content:attr(data-fz);font-size:11px;font-weight:600;line-height:1.35}'+
      '#la-fz-btn{width:24px;height:24px;flex:none;border:none;border-radius:7px;background:rgba(255,255,255,.72);cursor:pointer;font-size:13px;line-height:24px;padding:0;text-align:center}'+
      '#la-fz-btn.off{filter:grayscale(1);opacity:.55}'+
      'html[data-sb-theme="dark"] #la-fz-btn{background:rgba(255,255,255,.12)}'+
      '.sidebar.sb-collapsed #la-fz-btn,.sidebar.sb-collapsed #la-fz-run,.sidebar.sb-collapsed #la-fz-scene i:not(.fz-main),.sidebar.sb-collapsed #la-fz-fall i:nth-child(n+7){display:none}'+
      '.sidebar.sb-collapsed #la-fz-scene i.fz-main{left:50% !important;transform:translateX(-50%);font-size:40px !important}'+
      '.la-fz-on #la-fz-fall i{animation:laFzFall var(--d) linear var(--dl) 2 both}'+
      '.la-fz-on #la-fz-run b{animation:laFzRun 9s linear 1.2s 2 both}'+
      '.la-fz-on #la-fz-top circle{animation:laFzTw 1.6s ease-in-out var(--dl) 20}'+
      '.la-fz-on #la-fz-scene i.fz-main{animation:laFzSway 3.2s ease-in-out 10;transform-origin:50% 100%}'+
      '@keyframes laFzFall{0%{transform:translate3d(0,0,0);opacity:0}6%{opacity:.85}88%{opacity:.75}100%{transform:translate3d(var(--x),var(--h,800px),0) rotate(var(--r));opacity:0}}'+
      '@keyframes laFzRun{0%{transform:translate3d(260px,0,0);opacity:1}100%{transform:translate3d(-70px,0,0);opacity:1}}'+
      '@keyframes laFzTw{50%{opacity:.3}}'+
      '@keyframes laFzSway{50%{transform:rotate(2.5deg)}}'+
      '.sidebar.sb-collapsed.la-fz-on #la-fz-scene i.fz-main{animation:none}'+
      '@media (prefers-reduced-motion:reduce){#la-fz-fall,#la-fz-run{display:none}.la-fz-on #la-fz-top circle,.la-fz-on #la-fz-scene i.fz-main{animation:none}}'+
      '@media print{.la-fz,#la-fz-sky,#la-fz-scene,#la-fz-badge,#la-fz-btn{display:none !important}.sb-greet[data-fz]{font-size:11px !important}.sb-greet[data-fz]::after{content:none}}';
    document.head.appendChild(s);
  }
  var ro=null, mo=null;
  function clear(){
    clearTimeout(still);
    if(ro){ try{ ro.disconnect(); }catch(_){} ro=null; }
    if(mo){ try{ mo.disconnect(); }catch(_){} mo=null; }
    ['la-fz-sky','la-fz-top','la-fz-run','la-fz-badge','la-fz-scene'].forEach(function(id){ var e=document.getElementById(id); if(e) e.remove(); });
    var g=document.querySelector('.sb-greet'); if(g) g.removeAttribute('data-fz');
    var sb=document.querySelector('.sidebar'); if(sb){ sb.classList.remove('la-fz-on'); ['--w','--h','--pt','--pl','--pb','--ub'].forEach(function(k){ sb.style.removeProperty(k); }); }
  }
  function greet(){
    var g=document.querySelector('.sb-greet'); if(!g||!cur||off()) return;
    var d=bkk(), y=+d.slice(0,4)+(d.slice(5,7)==='12'?1:0), l=lang();
    g.setAttribute('data-fz', cur[l].replace('{y}', l==='th'?y+543:y));
  }
  /* sizes the whole-bar layer to the bar, and lifts the bottom scene above the user badge that sits on the bar's foot */
  function fit(){
    var sb=document.querySelector('.sidebar'); if(!sb||!document.getElementById('la-fz-sky')) return;
    var cs=getComputedStyle(sb), ub=document.getElementById('la-userbadge'), lift=0;
    if(ub && ub.offsetHeight){ var r=sb.getBoundingClientRect(), u=ub.getBoundingClientRect(); if(u.top<r.bottom && u.right>r.left) lift=Math.max(0, Math.round(r.bottom-u.top)); }
    var v={'--w':sb.clientWidth+'px','--h':sb.clientHeight+'px','--pt':cs.paddingTop,'--pl':cs.paddingLeft,'--pb':cs.paddingBottom,'--ub':lift+'px'};
    for(var k in v) if(sb.style.getPropertyValue(k)!==v[k]) sb.style.setProperty(k,v[k]);
  }
  function layer(id,html){ var e=document.createElement('div'); e.id=id; e.className='la-fz'; e.setAttribute('aria-hidden','true'); e.innerHTML=html; return e; }
  function play(){
    var sb=document.querySelector('.sidebar'); if(!sb) return;
    clearTimeout(still);
    sb.classList.remove('la-fz-on'); void sb.offsetWidth; sb.classList.add('la-fz-on');
    still=setTimeout(function(){ sb.classList.remove('la-fz-on'); }, 36000);
  }
  function draw(){
    var sb=document.querySelector('.sidebar'), pf=sb&&sb.querySelector('.sb-profile'); if(!pf) return;
    clear();
    var f=cur, i, h='';
    for(i=0;i<16;i++) h+='<i style="left:'+(3+((i*37)%94))+'%;font-size:'+(11+(i*5)%7)+'px;--d:'+(10+(i*3)%6)+'s;--dl:'+((i*1.3)%8).toFixed(1)+'s;--x:'+(((i*7)%5)*8-16)+'px;--r:'+(((i*5)%7)*30-90)+'deg">'+f.fall[i%f.fall.length]+'</i>';
    var sky=document.createElement('div'); sky.id='la-fz-sky'; sky.setAttribute('aria-hidden','true');
    sky.appendChild(layer('la-fz-fall',h));
    sb.insertBefore(sky, sb.firstChild);
    var p='M0 1', c='';
    for(i=0;i<8;i++){ p+=' q15.6 11 31.25 0'; c+='<circle cx="'+(15.6+i*31.25).toFixed(1)+'" cy="9.4" r="2.9" fill="'+f.lights[i%f.lights.length]+'" style="--dl:'+((i%4)*.4)+'s"/>'; }
    sb.appendChild(layer('la-fz-top','<svg viewBox="0 0 250 15" preserveAspectRatio="none"><path d="'+p+'" fill="none" stroke="#7F8CA8" stroke-width=".9"/>'+c+'</svg>'));
    sb.appendChild(layer('la-fz-run','<b>'+f.run+'</b>'));
    var b=document.createElement('span'); b.id='la-fz-badge'; b.setAttribute('aria-hidden','true');
    if(f.badge==='hat'){ b.className='hat'; b.innerHTML=HAT; } else b.textContent=f.badge;
    pf.appendChild(b);
    /* bottom scene · click = play the motion once more */
    var sc=document.createElement('div'); sc.id='la-fz-scene'; sc.setAttribute('aria-hidden','true');
    var big=0; f.scene.forEach(function(e,k){ if(e[1]>f.scene[big][1]) big=k; });
    h = f.ground ? '<svg viewBox="0 0 250 26" preserveAspectRatio="none"><path d="M0 26V13Q40 2 92 9T190 7T250 11V26Z" fill="'+f.ground+'" stroke="rgba(0,15,76,.10)" stroke-width="1"/></svg>' : '';
    f.scene.forEach(function(e,k){ h+='<i'+(k===big?' class="fz-main"':'')+' style="left:'+e[2]+'%;font-size:'+e[1]+'px">'+e[0]+'</i>'; });
    sc.innerHTML=h; sc.onclick=play;
    sb.appendChild(sc);
    greet(); fit();
    try{
      ro=new ResizeObserver(fit); ro.observe(sb);
      var seen=null, watch=function(){ var ub=document.getElementById('la-userbadge'); if(ub!==seen){ if(ub) ro.observe(ub); seen=ub; fit(); } };
      watch();
      mo=new MutationObserver(watch); mo.observe(document.body,{childList:true});   /* the badge is added to body after sign-in · direct children only */
    }catch(_){}
    setTimeout(fit,1200);
    play();
  }
  function button(){
    var th=document.querySelector('.sb-profile .sb-theme'); if(!th) return;
    var b=document.getElementById('la-fz-btn');
    if(!cur){ if(b) b.remove(); return; }
    if(!b){
      b=document.createElement('button'); b.id='la-fz-btn'; b.type='button';
      b.onclick=function(){ try{ if(off()) localStorage.removeItem(OFF); else localStorage.setItem(OFF, cur.id+'|'+Date.now()); }catch(_){} show(); };
      th.parentNode.insertBefore(b, th.nextSibling);
    }
    b.textContent=cur.btn; b.classList.toggle('off',off());
    var t = lang()==='en' ? (off()?'Turn holiday fun on':'Turn holiday fun off') : (off()?'เปิดลูกเล่นเทศกาล':'ปิดลูกเล่นเทศกาล');
    b.title=t; b.setAttribute('aria-label',t);
  }
  function show(){ css(); button(); if(cur && !off()) draw(); else clear(); }
  function check(){
    var f=forced||pick(bkk());
    if(f===cur) return;
    if(!document.querySelector('.sb-profile')) return;      /* sidebar header not built yet · next check */
    cur=f; show();
  }
  function start(){
    check(); setTimeout(check,1500);
    setInterval(check,600000);                               /* a page left open over midnight */
    document.addEventListener('visibilitychange',function(){ if(!document.hidden) check(); });
    document.addEventListener('click',function(e){ if(cur && e.target.closest && e.target.closest('.sb-lang')) setTimeout(function(){ greet(); button(); },0); });
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',start); else start();
})();
