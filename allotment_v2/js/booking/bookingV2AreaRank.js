/* §zoneRoad (2026-12-22) · owner: "บุคกิ้งที่เข้ามา สามารถให้เรียงโซนให้เลยได้ไหม"
   Place of a pickup area on the road to the pier, farthest pickup first, so rows of one area sit
   together and next to the areas a van passes. One flat reading of ROAD_LINES in operation-backend
   src/domain/van-auto-group.ts (owner's van rules, 2026-12-09). Display order only. */
const BKV2_AREA_ROAD = (() => {
  const EAST = ['monument','pakhlok','yamu','aopor','kokaeo','sapam','town','siray','aoyon','panwa'];
  const KL = ['numkhem','bangsak','pakwip','pakarang','khukkhak','bangniang','nanglao','khaolak','merlin','poseidon','tublamuhotel'];
  const south = ['naiharn','saiyuan','rawai','chalong','chaofa'];
  return {
    // to Panwa: north > Bangtao side > Patong side > Kata/Karon > south > east side and town
    panwa: ['maikhao','airport','naiyang','naithon','talang', 'layan','bangtao','laguna','surin','cherngtalay',
      'kamala','kalim','patong','tritrang','kathu', 'karon','kata', ...south, ...EAST, ...KL],
    // to Tub Lamu: every line leaves the island northward
    tublamu: ['panwa','aoyon','siray','town','sapam','kokaeo','aopor','yamu','pakhlok','monument', ...south, 'kata','karon',
      'tritrang','kathu','patong','kalim','kamala', 'surin','bangtao','laguna','layan','cherngtalay','talang',
      'naithon','naiyang','airport','maikhao', 'natai','khokkloi','thai-mueang', ...KL],
  };
})();
function bookingV2AreaRank(bk, pier){
  const road = BKV2_AREA_ROAD[pier] || BKV2_AREA_ROAD.tublamu;
  const nm = String((bk && bk.pickupArea) || '').trim().toLowerCase();
  let id = String((bk && bk.pickupAreaId) || '');
  if(!id && nm){ const a = (SB_PICKUP_AREAS||[]).find(x => x && String(x.name||'').trim().toLowerCase() === nm); id = a ? a.id : ''; }
  if(!id) return nm ? 900 : 999;   // typed text not linked to an area · then no area at all
  const i = road.indexOf(id.replace(/^[a-z]+-/, ''));
  return i < 0 ? 800 : i;          // an area added later: after the known ones
}
/* Same key New Booking uses to match hotel names, minus the area's own name ("The Kee Resort & Spa Patong" = "KEE Resort and Spa"). */
function bookingV2AreaHotel(bk){ return String((bk && (bk.hotelName||bk.pickup||bk.pickupHotelName)) || '').replace(/\s+/g,' ').trim(); }
function bookingV2AreaHotelKey(bk){
  const words = bookingV2HotelKey(bookingV2AreaHotel(bk)).split(' ').filter(Boolean);
  const area = String((bk && bk.pickupArea) || '').toLowerCase().split(/[^a-z0-9]+/);
  const own = words.filter(w => area.indexOf(w) < 0);
  return (own.length ? own : words).join(' ');
}
/* Compare for one list of rows: area, then hotel (all its rows together, hotels by their earliest pickup), then pickup time.
   0 = keep the order the rows came in. */
function bookingV2AreaCmpFor(rows, pier, timeOf){
  const info = new Map(), first = {}, name = {};
  rows.forEach(r => {
    const bk = r.bk, rank = bookingV2AreaRank(bk, pier);
    const area = rank >= 800 ? rank + String(bk.pickupArea||bk.pickupAreaId||'').trim().toLowerCase() : String(rank);
    const x = { rank, area, hotel: bookingV2AreaHotelKey(bk), time: timeOf(r) || '~~', raw: bookingV2AreaHotel(bk).toLowerCase() };
    info.set(r, x);
    const k = area + '|' + x.hotel;
    if(!(k in first) || x.time < first[k]) first[k] = x.time;
    if(!(k in name) || x.raw < name[k]) name[k] = x.raw;
  });
  const by = (x, y) => x < y ? -1 : x > y ? 1 : 0;
  return (a, b) => { const x = info.get(a), y = info.get(b);
    const p = x.area+'|'+x.hotel, q = y.area+'|'+y.hotel;
    return (x.rank - y.rank) || by(x.area, y.area)
      || ((x.hotel ? 0 : 1) - (y.hotel ? 0 : 1))
      || by(first[p], first[q]) || by(name[p], name[q]) || by(p, q) || by(x.raw, y.raw) || by(x.time, y.time); };
}
