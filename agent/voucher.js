/* §agentVoucher · the booking confirmation on the agent booking page. Draws operation-backend's
 * GET /v1/portal/bookings/:id/voucher (a confirmed booking only) in the staff page's voucher look (08-app.js bkVcDoc),
 * agent copy (Billing total) or guest copy (no Billing box). A display client: every value comes from the server.
 * window.laAgentVoucher.doc(v, mode) -> HTML. Classic script, before agent.js. */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var NAVY = '#0B1E5B', CY = '#00B4E0', MUT = '#6B7693', SUB = '#3E4A6B', LINE = '#DCE3EC', YEL = '#FFE45C';
  var MONO = "font-family:'DM Mono',monospace;";
  var LAB = 'font-size:10.5px;font-weight:700;letter-spacing:.09em;color:' + MUT + ';text-transform:uppercase;';
  var MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
  var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var money = function (n) { return '฿' + Math.round(+n || 0).toLocaleString('en-US'); };
  /** "2026-12-04" or an ISO time -> "04 DEC 2026" (Bangkok for a time). */
  function vDate(s) {
    if (!s) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) { var p = s.split('-'); return p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0]; }
    var d = new Date(new Date(s).getTime() + 7 * 3600000); if (isNaN(d.getTime())) return '';
    return ('0' + d.getUTCDate()).slice(-2) + ' ' + MON[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  function vTime(s) { var d = new Date(new Date(s).getTime() + 7 * 3600000); if (!s || String(s).length <= 10 || isNaN(d.getTime())) return ''; return ('0' + d.getUTCHours()).slice(-2) + ':' + ('0' + d.getUTCMinutes()).slice(-2); }
  function dow(s) { if (!/^\d{4}-\d{2}-\d{2}$/.test(s || '')) return ''; var p = s.split('-'); return DOW[new Date(+p[0], +p[1] - 1, +p[2]).getDay()]; }

  function doc(v, mode) {
    var guest = mode === 'guest';
    var vref = v.voucher_ref || '', code = v.code || '', agName = v.agent_name || '';
    var trips = v.trips || [], pk = v.pickup || {}, lead = v.lead || {};
    var paxAll = 0; trips.forEach(function (t) { if ((t.pax || {}).total > paxAll) paxAll = t.pax.total; });
    var leadBits = [lead.phone, lead.email, lead.nationality, paxAll ? paxAll + ' guest' + (paxAll === 1 ? '' : 's') : ''].filter(Boolean);
    var zoneTxt = [pk.area, pk.zone].filter(Boolean).join(' · ');

    var tripRows = trips.map(function (t) {
      var px = t.pax || {}, tm = t.pickup_time || '';
      var cell = function (l, n) {
        return '<span style="flex:1;text-align:center"><span style="display:block;font-size:10px;font-weight:700;letter-spacing:.06em;color:' + MUT + '">' + l + '</span>'
          + '<span style="display:block;' + MONO + 'font-size:15px;font-weight:500;color:' + (n ? NAVY : '#B4BDCF') + '">' + (n || '·') + '</span></span>';
      };
      var paxBox = '<div style="display:flex;align-items:center;border-radius:8px;background:#EEF2F8;padding:5px 4px">' + cell('ADULT', px.ad) + cell('CHILD', px.chd) + cell('INFANT', px.inf) + cell('FOC', px.foc) + cell('TOTAL', px.total) + '</div>';
      var pick;
      if (t.self_arrive) {
        var short = tm.replace(/\s*at\s+(the\s+)?pier\s*$/i, '');
        pick = '<div style="margin-top:10px;padding:10px 14px;border:1.5px dashed #C4611A;border-radius:8px;background:#FFF8EC;color:#7A4300;font-size:13.5px;display:flex;gap:14px;align-items:center">'
          + '<div style="flex:1;min-width:0"><b>SELF-ARRIVE · no transfer arranged</b>'
          + (t.pier ? '<br>Please make your own way to <b>' + esc(t.pier) + ' pier</b>' + (tm ? '.' : ' before departure time.') : '') + '</div>'
          + (tm ? '<div style="flex:none;text-align:center;white-space:nowrap;padding:6px 14px;border-radius:8px;background:' + YEL + '"><div style="font-size:10.5px;font-weight:700;letter-spacing:.08em;color:#5E4300">BE AT THE PIER</div>'
            + '<div style="' + MONO + 'font-size:18px;font-weight:500;color:' + NAVY + '">' + esc(short || tm) + '</div></div>' : '')
          + '</div>';
      } else {
        pick = '<div style="margin-top:10px;padding:10px 14px;border-radius:8px;background:#F4F6FA;display:flex;gap:14px;align-items:center">'
          + '<div style="flex:1;min-width:0"><div style="' + LAB + '">Pickup</div>'
          + '<div style="margin-top:1px;font-size:18px;font-weight:700;line-height:1.25">' + (esc(pk.hotel) || '<span style="color:#B4BDCF">not set</span>') + '</div>'
          + (pk.room ? '<div style="font-size:16px;font-weight:600">Room ' + esc(pk.room) + '</div>' : '')
          + (zoneTxt ? '<div style="font-size:12.5px;color:' + SUB + '">' + esc(zoneTxt) + '</div>' : '')
          + (pk.dropoff ? '' : '<div style="margin-top:3px;font-size:12.5px;color:' + SUB + '">Drop-off: same place</div>')
          + '</div>'
          + (pk.dropoff ? '<div style="flex:1;min-width:0;align-self:stretch;padding-left:14px;border-left:2px solid ' + LINE + '"><div style="' + LAB + 'color:#C4611A">Drop-off · different place</div>'
            + '<div style="margin-top:1px;font-size:18px;font-weight:700;line-height:1.25">' + esc(pk.dropoff) + '</div></div>' : '')
          + '<div style="flex:none;text-align:center;white-space:nowrap;padding:6px 14px;border-radius:8px;background:' + YEL + '"><div style="font-size:10.5px;font-weight:700;letter-spacing:.08em;color:#5E4300">PICKUP TIME</div>'
          + '<div style="' + MONO + 'font-size:18px;font-weight:500;color:' + NAVY + '">' + (esc(tm) || 'to be confirmed') + '</div></div>'
          + '</div>';
      }
      return '<div style="display:grid;grid-template-columns:5px minmax(0,1fr);gap:14px;padding:14px 0;border-bottom:1px solid ' + LINE + '">'
        + '<div style="border-radius:3px;background:' + (t.color || CY) + '"></div><div>'
        + '<div style="display:flex;align-items:baseline;gap:10px;flex-wrap:wrap"><span style="font-size:16px;font-weight:700">' + esc(t.route_name || t.route_id || '—') + '</span>'
        + (t.charter ? '<span style="padding:1px 8px;border-radius:6px;background:#EEF2F8;font-size:11.5px;font-weight:600;color:' + SUB + '">Charter</span>' : '') + '</div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr 1.5fr;gap:12px;margin-top:8px;align-items:start">'
        + '<div><div style="' + LAB + '">Trip date</div><div style="display:inline-block;margin-top:2px;padding:2px 9px;border-radius:6px;background:' + YEL + ';' + MONO + 'font-size:17px;font-weight:500;color:' + NAVY + '">' + esc(vDate(t.service_date) || '—') + '</div>'
        + (dow(t.service_date) ? '<div style="font-size:12px;color:' + MUT + '">' + dow(t.service_date) + '</div>' : '') + '</div>'
        + '<div><div style="' + LAB + '">Pier</div><div style="font-size:14px;font-weight:600">' + (esc(t.pier) || '—') + '</div>' + (t.departs ? '<div style="font-size:12px;color:' + MUT + '">Departs ' + esc(t.departs) + '</div>' : '') + '</div>'
        + paxBox + '</div>' + pick + '</div></div>';
    }).join('') || '<div style="padding:18px;text-align:center;color:' + MUT + '">No trip on this booking</div>';

    var alts = v.alt_pickups || [];
    var altHtml = alts.length ? '<div style="margin-top:12px;padding:10px 14px;border-radius:8px;background:#F3EEFB"><div style="' + LAB + 'color:#5B289A">Split pickup · ' + alts.length + ' more place' + (alts.length === 1 ? '' : 's') + '</div>'
      + alts.map(function (a) {
        return '<div style="display:flex;gap:10px;align-items:baseline;margin-top:4px;font-size:14px"><span style="' + MONO + 'font-weight:500;white-space:nowrap">' + a.qty + ' pax</span><span style="font-weight:600">' + esc(a.place || '—') + '</span>'
          + (a.dropoff ? '<span style="color:#B4541A;font-weight:600">&rarr; Drop-off: ' + esc(a.dropoff) + '</span>' : '') + '</div>';
      }).join('') + '</div>' : '';
    var svc = (v.add_ons || []).map(function (a) { return a.label + (a.qty > 1 ? ' ×' + a.qty : ''); });
    var svcHtml = svc.length ? '<div style="display:flex;gap:10px;margin-top:12px;font-size:13.5px;align-items:baseline"><span style="' + LAB + 'white-space:nowrap">Add-ons</span><span style="flex:1;font-weight:600">' + svc.map(esc).join(' · ') + '</span></div>' : '';
    var cot = v.cash_on_tour, cotTxt = cot ? (cot.currency && cot.currency !== 'THB' ? cot.currency + ' ' + Math.round(cot.amount).toLocaleString('en-US') : money(cot.amount)) : '';
    var cotHtml = cot ? '<div style="margin-top:12px;padding:9px 14px;border:1.5px dashed #C4611A;border-radius:8px;background:#FFF8EC;color:#7A4300;font-size:13.5px"><b>Cash on tour · ' + cotTxt + '</b> — the guest pays this at the pier on the day.</div>' : '';

    var gl = v.guests || [], GMAX = 10, gMore = gl.length > GMAX ? gl.length - GMAX : 0;
    var guestsHtml = '<div style="' + LAB + '">Guests' + (gl.length > GMAX ? ' · ' + gl.length : '') + '</div>' + (gl.length ? (gMore ? gl.slice(0, GMAX) : gl).map(function (g, i) {
      return '<div style="display:flex;gap:12px;padding:7px 0;border-bottom:1px dashed ' + LINE + ';font-size:14px"><span style="width:18px;color:' + MUT + '">' + (i + 1) + '.</span>'
        + '<span style="flex:1;font-weight:600">' + esc(g.name) + (g.lead ? ' <span style="font-weight:400;color:' + MUT + '">(lead)</span>' : '') + '</span>'
        + '<span style="width:60px;color:' + SUB + '">' + esc(g.type || '') + '</span><span style="width:90px;text-align:right;color:' + SUB + '">' + esc(g.nationality || '') + '</span></div>';
    }).join('') + (gMore ? '<div style="padding:8px 0;font-size:13.5px;font-weight:600;color:' + SUB + '">+ ' + gMore + ' more guest' + (gMore === 1 ? '' : 's') + '</div>' : '')
      : '<div style="padding:7px 0;font-size:13px;color:' + MUT + '">No guest names on this booking</div>');

    var rq = [], r = v.requests || {};
    if ((r.meals || []).length) rq.push('<b>Diet:</b> ' + esc(r.meals.join(' · ')));
    if ((r.allergies || []).length) rq.push('<b>Allergy:</b> ' + esc(r.allergies.join(' · ')));
    if (r.large_luggage) rq.push('<b>Luggage:</b> ' + esc(r.large_luggage + ' large'));
    if (r.notes) rq.push('<b>Note:</b> <span style="white-space:pre-wrap">' + esc(r.notes) + '</span>');
    var reqHtml = rq.length ? '<div style="margin-top:14px;' + LAB + '">Requests</div><div style="margin-top:5px;padding:9px 14px;border-radius:8px;background:#FFF8E0;color:#5E4300;font-size:13.5px;line-height:1.6">' + rq.join('<br>') + '</div>' : '';

    var side = '', bl = v.billing || {};
    if (!guest) {
      side = '<div style="padding:14px 16px 16px;border-radius:12px;background:#EEF2F8">'
        + '<div style="display:flex;align-items:center;gap:8px"><span style="font-size:13px;font-weight:800;letter-spacing:.1em">BILLING</span>'
        + (bl.pay ? '<span style="margin-left:auto;padding:2px 9px;border-radius:10px;background:' + NAVY + ';color:#fff;' + MONO + 'font-size:10.5px;letter-spacing:.06em">' + esc(bl.pay) + '</span>' : '') + '</div>'
        + ((bl.lines || []).length ? '<div style="margin-top:4px">' + bl.lines.map(function (l) {
          var neg = l.amount < 0;
          return '<div style="display:flex;justify-content:space-between;padding:5px 0;font-size:13.5px;color:' + (neg ? '#0B7A4B' : NAVY) + '"><span>' + esc(l.label) + '</span><span style="' + MONO + '">' + (neg ? '−' : '') + money(Math.abs(l.amount)) + '</span></div>';
        }).join('') + '</div>' : '')
        + '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:6px;padding:10px 0 6px;border-top:2px solid ' + CY + ';font-size:16px;font-weight:800"><span>Net to invoice</span><span style="' + MONO + 'font-weight:500">' + money(bl.total) + '</span></div>'
        + '<div style="font-size:12px;color:' + SUB + ';line-height:1.5">Billed to ' + esc(agName) + '.</div>'
        + (cot ? '<div style="display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px dashed #C9D2E0;font-size:13px;color:#7A4300;font-weight:600"><span>Guest pays at pier</span><span style="' + MONO + '">' + cotTxt + '</span></div>' : '')
        + '</div>';
    } else if (cot) {
      side = '<div style="padding:14px 16px 16px;border-radius:12px;background:#EEF2F8"><div style="font-size:13px;font-weight:800;letter-spacing:.1em">ON THE DAY</div>'
        + '<div style="display:flex;justify-content:space-between;margin-top:8px;padding:8px 0;border-top:2px solid ' + CY + ';font-size:14px;font-weight:700;color:#7A4300"><span>Pay at the pier</span><span style="' + MONO + 'font-weight:500">' + cotTxt + '</span></div>'
        + '<div style="font-size:12.5px;color:' + SUB + ';line-height:1.5">Cash on tour. Everything else is arranged through ' + esc(agName) + '.</div></div>';
    }

    var when = v.confirmed_at, whenT = vTime(when);
    var langs = v.guides || [];
    return '<div class="vc-doc" style="width:900px;box-sizing:border-box;background:#fff;color:' + NAVY + ';font-family:\'DM Sans\',\'Noto Sans Thai\',sans-serif;border-radius:14px;overflow:hidden;text-align:left;line-height:1.35">'
      + '<div style="display:flex;align-items:center;gap:14px;padding:16px 28px;background:' + NAVY + ';color:#fff;border-bottom:5px solid ' + CY + '">'
      + '<div><div style="font-size:21px;font-weight:800;letter-spacing:.1em;line-height:1.1">LOVE ANDAMAN</div><div style="font-size:12px;font-style:italic;color:#B9C6E8">Your experience, Our Passion</div></div>'
      + '<div style="margin-left:auto;text-align:right"><div style="font-size:13px;font-weight:700;letter-spacing:.14em">BOOKING CONFIRMATION</div>'
      + '<div style="margin-top:3px;display:inline-block;padding:2px 10px;border-radius:10px;background:' + CY + ';font-size:11px;font-weight:700;letter-spacing:.1em">' + (guest ? 'GUEST COPY' : 'AGENT COPY') + '</div></div></div>'
      + '<div style="display:grid;grid-template-columns:' + (vref ? '1.25fr 1fr 1fr' : '1.25fr 1fr') + ';border-bottom:1px solid ' + LINE + '">'
      + '<div style="padding:14px 28px;min-width:0"><div style="' + LAB + '">' + (vref ? 'Agent voucher no.' : 'Love Andaman booking no.') + '</div><div style="margin-top:2px;' + MONO + 'font-size:25px;font-weight:500;color:#C8102E;overflow-wrap:anywhere;line-height:1.15">' + esc(vref || code || '—') + '</div></div>'
      + (vref ? '<div style="padding:14px 18px;border-left:1px solid ' + LINE + ';min-width:0"><div style="' + LAB + '">Love Andaman booking no.</div><div style="margin-top:5px;' + MONO + 'font-size:18px;font-weight:500;overflow-wrap:anywhere">' + esc(code || '—') + '</div></div>' : '')
      + '<div style="padding:14px 18px;border-left:1px solid ' + LINE + ';min-width:0"><div style="' + LAB + '">Confirmed</div>'
      + '<div style="margin-top:5px;font-size:14px;font-weight:600">' + esc(vDate(when) || '—') + (whenT ? ' · ' + whenT : '') + '</div>' + (v.confirmed_by ? '<div style="font-size:12px;color:' + MUT + '">by ' + esc(v.confirmed_by) + '</div>' : '') + '</div></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;border-bottom:2px dashed ' + LINE + '">'
      + '<div style="padding:14px 28px 16px;min-width:0"><div style="' + LAB + '">Booked by (agent)</div><div style="margin-top:3px;font-size:18px;font-weight:700">' + esc(agName) + '</div></div>'
      + '<div style="padding:14px 18px 16px;border-left:1px solid ' + LINE + ';min-width:0"><div style="' + LAB + '">Lead guest</div><div style="margin-top:3px;font-size:18px;font-weight:700">' + (esc(lead.name) || '—') + '</div>'
      + ((leadBits.length || langs.length) ? '<div style="margin-top:4px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:13px;color:' + SUB + '">'
        + (leadBits.length ? '<span style="overflow-wrap:anywhere;min-width:0">' + leadBits.map(esc).join(' · ') + '</span>' : '')
        + (langs.length ? '<span style="display:inline-flex;align-items:center;gap:6px;padding:2px 9px;border-radius:6px;background:#E3F4EA;color:#0B6B3A"><span style="font-size:10px;font-weight:700;letter-spacing:.08em">GUIDE</span><span style="font-weight:600">' + esc(langs.join(', ')) + '</span></span>' : '')
        + '</div>' : '')
      + '</div></div>'
      + '<div style="padding:16px 28px 4px">'
      + '<div style="display:flex;align-items:center;gap:10px;height:36px;padding:0 16px;border-radius:8px;background:#E3F6FB"><span style="width:7px;height:7px;border-radius:4px;background:' + CY + '"></span><span style="font-size:13px;font-weight:800;letter-spacing:.1em">TRIPS</span>'
      + '<span style="margin-left:auto;font-size:12.5px;color:' + SUB + '">' + trips.length + ' trip' + (trips.length === 1 ? '' : 's') + (paxAll ? ' · ' + paxAll + ' guest' + (paxAll === 1 ? '' : 's') : '') + '</span></div>'
      + tripRows + altHtml + svcHtml + cotHtml + '</div>'
      + '<div style="display:grid;grid-template-columns:' + (side ? 'minmax(0,1fr) 290px' : 'minmax(0,1fr)') + ';gap:20px;padding:16px 28px 20px;align-items:start"><div>' + guestsHtml + reqHtml + '</div>' + side + '</div>'
      + '<div style="padding:10px 28px 12px;background:#F4F6FA;border-top:1px solid ' + LINE + ';font-size:11.5px;color:' + SUB + ';display:flex;gap:16px"><span>LOVE ISLAND CO.,LTD. · T.TALAD NUEA, A.MUENG, PHUKET 83000 · MOBILE +66 (0)887654678</span>'
      + '<span style="margin-left:auto;white-space:nowrap">' + (vref ? 'Please quote the voucher no. on the day of travel' : '') + '</span></div>'
      + '</div>';
  }

  window.laAgentVoucher = { doc: doc };
})();
