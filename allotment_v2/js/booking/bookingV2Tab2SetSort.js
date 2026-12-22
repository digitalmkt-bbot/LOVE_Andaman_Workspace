// §zoneRoad · click order: A-Z, Z-A, then back to the normal order (zone along the road to the pier)
function bookingV2Tab2SetSort(col){
  if(_bkV2T2Sort.col!==col) _bkV2T2Sort = {col, dir:'asc'};
  else if(_bkV2T2Sort.dir==='asc') _bkV2T2Sort.dir = 'desc';
  else _bkV2T2Sort = {col:'', dir:'asc'};
  bookingV2RenderKeep();
}
