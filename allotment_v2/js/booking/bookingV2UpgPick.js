function bookingV2UpgPick(k,v){ var U=_bkUpg; if(!U) return;
  if(k==='to'){ U.to=v; /* §freeCrossDest · ต่างปลายทาง = อัพเกรดฟรีไม่ได้ · เปิดช่องเก็บเพิ่มให้เลย */ try{ var _x=bookingV2UpgTargets(U.date, U.from, U.bkId).filter(function(x){ return x.rid===v; })[0]; if(_x && _x.cross) U.chargeOn=true; }catch(_){}
    if(U.kind==='promise'){ var B=_bkUpgRoomBoats(U); if(!B.some(function(x){ return x.boatId===U.boat; })) U.boat=(B.length===1?B[0].boatId:''); } }
  else if(k==='kind'){ if(!U.to) return; U.kind=v; if(v==='promise' && !U.boat){ var B2=_bkUpgRoomBoats(U); if(B2.length===1) U.boat=B2[0].boatId; } }
  else if(k==='boat'){ U.boat=v; }
  else if(k==='chg'){ if(!v && U.to){ var _c=bookingV2UpgTargets(U.date, U.from, U.bkId).filter(function(x){ return x.rid===U.to; })[0]; if(_c && _c.cross) return; }   /* §freeCrossDest */
    U.chargeOn=!!v; if(!v) U.charge=''; }
  bookingV2UpgModal();
  if(k==='chg' && v){ var ci=document.getElementById('bkupg-charge'); if(ci) ci.focus(); }
}
