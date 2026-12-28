/* §backStep · after = called once the form is really closed (the browser's Back, 11-router.js) */
function bookingV2CloseNewBooking(after){
  const close = () => { _bkV2DoCloseNewBooking(); if(typeof after==='function') after(); };
  if(_bkV2.newBooking){
    const isEditing = !!_bkV2.editingId;
    const d = _bkV2.newBooking;
    const hasData = d.agentId || d.leadPax
      || (typeof after==='function' && (isEditing || d.voucherRef || d.hotelName || d.leadPhone || d.leadEmail || d.notes || (d.trips||[]).some(t => t && t.routeId)));   // Back is easy to press by mistake
    if(hasData){
      bookingV2ConfirmModal({
        title: isEditing ? 'Discard your edits?' : 'Discard this draft?',
        message: isEditing ? ((typeof docCheckEditFrom==='function'&&docCheckEditFrom(_bkV2.editingId)) ? 'Your unsaved changes will be lost and you\'ll return to Document Check.' : 'Your unsaved changes will be lost and you\'ll return to the booking detail.') : 'This booking draft will be discarded.',
        okText: 'Discard', cancelText: 'Keep editing', danger: true,
        onConfirm: close
      });
      return;
    }
  }
  close();
}
