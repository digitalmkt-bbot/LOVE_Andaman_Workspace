function bookingV2AreaDDPick(kind, label){
  const inp = document.getElementById('bkv2-area-input-' + kind);
  if(inp) inp.value = label;
  bookingV2AreaDDHide();
  if(kind === 'pickup') bookingV2PickPickupAreaByText(label);
  else if(kind === 'dropoff') bookingV2PickDropoffAreaByText(label);
  else if(/^tr\d+$/.test(kind) && typeof bookingV2TransferAreaPick==='function') bookingV2TransferAreaPick(parseInt(kind.slice(2),10), label);   /* §trArea */
}
