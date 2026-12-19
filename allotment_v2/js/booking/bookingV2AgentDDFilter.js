function bookingV2AgentDDFilter(val){
  _bkV2AgentDDActive = -1;
  { const cb = document.getElementById('bkv2-agent-col'); if(cb){ cb.remove(); const i = document.getElementById('bkv2-agent-input'); if(i) i.style.paddingLeft = ''; } }   /* §ddAgCol2 · typing = no longer the picked agent */
  bookingV2AgentDDRender(val);
  const dd = document.getElementById('bkv2-agent-dd');
  if(dd) dd.classList.add('open');
}
