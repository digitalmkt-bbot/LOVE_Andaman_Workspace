// Effective pickup zone for VAN OPS ONLY (never for seat pricing — that stays on t.zone). A No-Transfer
// seat with a private van uses the van's zone. Mirror van-groups.ts outboundZone.
function bookingV2EffZone(b, t){
  if(t && t.bookingMode !== 'charter' && b?.trips?.length === 1 && b.dropoffSame === false &&
     (b.pickupZone === 'PK' || b.pickupZone === 'KL') && (t.zone === 'PK' || t.zone === 'KL')) return b.pickupZone;
  const base = (t && t.zone) || (b && b.pickupZone) || '';
  if(base && base !== 'NoTransfer' && base !== 'NT') return base;
  const pv = bookingV2TripPrivateVan(b, t);
  return (pv && pv.zone && pv.zone !== 'NoTransfer') ? pv.zone : base;
}
