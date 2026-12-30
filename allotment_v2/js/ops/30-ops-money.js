/* ══════════════════════════════════════════════════════════════════════════
   §opsMoney · invoices, payments, deposits, refunds/credits ⇄ operation-backend
   ──────────────────────────────────────────────────────────────────────────
   operation-backend is authoritative in operations mode. The server computes
   VAT, totals, paid, balance, refunded, credited, overpaid, and booking
   payment/invoice state. No legacy blob writer (sbInvoicesPersist,
   sbPaymentsPersist, sbDepositsPersist, acctPersistBookings) is called in
   operations mode, and booking.invoiceId / booking.paymentStatus are never
   patched locally.

   GET    /v1/invoices
   GET    /v1/invoices/:id
   POST   /v1/invoices
   PATCH  /v1/invoices/:id
   PUT    /v1/invoices/:id/discounts
   POST   /v1/invoices/:id/void
   POST   /v1/invoices/:id/payments
   POST   /v1/invoices/:id/payment-corrections
   GET    /v1/payments
   GET    /v1/deposits
   GET    /v1/deposits/:id
   POST   /v1/deposits
   POST   /v1/deposits/:id/void
   GET    /v1/refunds
   POST   /v1/refunds/:id/payout
   DELETE /v1/refunds/:id/payout
   ══════════════════════════════════════════════════════════════════════════ */
(function(){
  'use strict';
  var O = window.laOps; if(!O) return;

  var state = {
    loaded: false,
    failed: false,
    loading: null,
    refunds: [],
    creditBalances: {}
  };
  var originals = {};

  function enabled(){ return !!(O.enabled && O.enabled()); }
  function enc(v){ return encodeURIComponent(v == null ? '' : String(v)); }
  function text(v){ return v == null ? '' : String(v).trim(); }
  function nullable(v){ var s = text(v); return s ? s : null; }
  function num(v){ var n = Number(v); return Number.isFinite(n) ? n : 0; }
  function clone(v){ return O.clone ? O.clone(v) : (v == null ? v : JSON.parse(JSON.stringify(v))); }

  function listInvoices(){ return typeof SB_INVOICES !== 'undefined' && Array.isArray(SB_INVOICES) ? SB_INVOICES : []; }
  function listPayments(){ return typeof SB_PAYMENTS !== 'undefined' && Array.isArray(SB_PAYMENTS) ? SB_PAYMENTS : []; }
  function listDeposits(){ return typeof SB_DEPOSITS !== 'undefined' && Array.isArray(SB_DEPOSITS) ? SB_DEPOSITS : []; }
  function listBookings(){ return typeof SB_BOOKINGS !== 'undefined' && Array.isArray(SB_BOOKINGS) ? SB_BOOKINGS : []; }

  function toServerBookingId(id){
    var s = text(id);
    if(!s) return '';
    var bk = listBookings().find(function(b){ return b && (b.id === s || b.opsId === s); });
    return (bk && bk.opsId) ? bk.opsId : s;
  }
  function toClientBookingId(id){
    var s = text(id);
    if(!s) return '';
    var bk = listBookings().find(function(b){ return b && (b.opsId === s || b.id === s); });
    return (bk && bk.id) ? bk.id : s;
  }

  function fromServerPayment(p, agentId){
    p = p || {};
    var method = p.method || 'transfer';
    return {
      id: p.id,
      invoiceId: p.invoice_id,
      agentId: agentId || p.agent_id || null,
      amount: num(p.amount),
      method: method,
      paidOn: p.paid_on || (p.date ? String(p.date).slice(0, 10) : ''),
      date: p.paid_on || p.recorded_at || p.date || '',
      ref: p.ref || null,
      type: method === 'credit' ? 'deposit' : 'payment',
      slips: Array.isArray(p.slips) ? clone(p.slips) : [],
      deletedAt: p.deleted_at || null,
      deletedBy: p.deleted_by || null,
      deleteReason: p.delete_reason || null,
      recordedBy: p.recorded_by || null,
      recordedAt: p.recorded_at || null
    };
  }

  function fromServerRefundPayment(r, agentId){
    r = r || {};
    return {
      id: r.id,
      invoiceId: r.invoice_id,
      agentId: r.agent_id || agentId || null,
      bookingId: r.booking_id ? toClientBookingId(r.booking_id) : null,
      amount: num(r.amount),
      method: r.kind || 'refund',
      date: r.created_at || '',
      type: 'refund',
      kind: r.kind || 'refund',
      reason: r.reason || ''
    };
  }

  function fromServerInvoice(v){
    v = v || {};
    var lines = Array.isArray(v.lines) ? v.lines : [];
    var liveLines = lines.filter(function(l){ return l && !l.removed_at; });
    var discounts = {};
    var gross0 = 0;
    liveLines.forEach(function(l, idx){
      var seq = l.seq != null ? l.seq : idx;
      var code = l.booking_id ? toClientBookingId(l.booking_id) : ('#' + idx);
      var key = String(code) + '|' + idx;
      gross0 += num(l.amount);
      if(num(l.discount) > 0){
        discounts[key] = num(l.discount);
        discounts['seq:' + seq] = num(l.discount);
      }
    });
    /* §pfmGroup (2026-12-26) · a booking cancelled off a shared invoice keeps its (removed) line there; it is no longer billed on it */
    var gone = {}, still = {};
    lines.forEach(function(l){ if(l && l.booking_id) (l.removed_at ? gone : still)[l.booking_id] = 1; });
    var serverIds = (Array.isArray(v.booking_ids) ? v.booking_ids : []).filter(function(id){ return !gone[id] || still[id]; });
    var bookingIds = serverIds.map(toClientBookingId);
    return {
      id: v.id,
      number: v.number || '',
      agentId: v.agent_id || null,
      kind: v.kind || 'booking',
      feeType: v.fee_type || null,
      bookingIds: bookingIds,
      serverBookingIds: serverIds,
      lines: clone(lines),
      lineItems: liveLines.map(function(l, idx){
        return {
          seq: l.seq != null ? l.seq : idx,
          bookingId: l.booking_id ? toClientBookingId(l.booking_id) : null,
          serverBookingId: l.booking_id || null,
          label: l.label || '',
          amount: num(l.amount),
          discount: l.discount != null ? num(l.discount) : null,
          cotDate: l.cot_date || null,
          vatMode: l.vat_mode || null   // §progVat · set on a mixed invoice only
        };
      }),
      discounts: discounts,
      gross0: gross0,
      subtotal: num(v.subtotal),
      netAmount: v.net_amount != null ? num(v.net_amount) : num(v.subtotal),
      vatMode: v.vat_mode || 'none',
      vatRate: v.vat_rate != null ? num(v.vat_rate) : 0,
      vatAmount: num(v.vat_amount),
      whtAmount: v.wht_amount != null ? num(v.wht_amount) : null,
      total: num(v.total),
      paymentAmount: v.payment_amount != null ? num(v.payment_amount) : (num(v.total) - num(v.wht_amount)),
      paid: num(v.paid),
      balance: num(v.balance),
      refunded: num(v.refunded),
      credited: num(v.credited),
      overpaid: num(v.overpaid),
      status: v.status || (v.voided ? 'void' : 'issued'),
      voided: !!v.voided,
      voidedAt: v.voided_at || null,
      voidedBy: v.voided_by || null,
      voidReason: v.void_reason || null,
      issuedAt: v.issued_at || '',
      dueAt: v.due_at || '',
      createdBy: v.created_by || null,
      kind: v.kind || null,
      note: v.note != null ? v.note : (v.kind === 'prepay' ? 'prepay' : null),
      ref: v.ref || null,
      dear: v.dear || null,
      acceptAt: v.accept_at || null,
      remark: v.remark || null,
      payments: (Array.isArray(v.payments) ? v.payments : []).map(function(p){ return fromServerPayment(p, v.agent_id); }),
      refunds: Array.isArray(v.refunds) ? clone(v.refunds) : [],
      _fromOpsBackend: true
    };
  }

  function fromServerDeposit(d){
    d = d || {};
    if(d.credit_balance && d.agent_id && typeof d.credit_balance.available === 'number'){
      state.creditBalances[d.agent_id] = clone(d.credit_balance);
    }
    return {
      id: d.id,
      agentId: d.agent_id,
      amount: num(d.amount),
      method: d.method || 'transfer',
      receivedOn: d.received_on || '',
      date: d.received_on || d.recorded_at || '',
      ref: d.ref || null,
      note: d.note || '',
      status: d.status || (d.voided_at ? 'void' : 'live'),
      voidedAt: d.voided_at || null,
      voidedBy: d.voided_by || null,
      voidReason: d.void_reason || null,
      slips: Array.isArray(d.slips) ? clone(d.slips) : [],
      _fromOpsBackend: true
    };
  }

  function fromServerRefund(r){
    r = r || {};
    return {
      id: r.id,
      kind: r.kind || 'refund',
      invoiceId: r.invoice_id,
      invoiceNumber: r.invoice_number || r.invoice_id || '',
      bookingId: r.booking_id ? toClientBookingId(r.booking_id) : null,
      serverBookingId: r.booking_id || null,
      agentId: r.agent_id || null,
      amount: num(r.amount),
      reason: r.reason || '',
      createdBy: r.created_by || null,
      createdAt: r.created_at || '',
      payout: r.payout ? clone(r.payout) : null,
      /* §cxRefund · request number (RF-YYMM-NNNN), where the money goes, and its documents */
      number: r.number || null,
      details: r.details ? clone(r.details) : null,
      docs: Array.isArray(r.docs) ? clone(r.docs) : []
    };
  }

  function rebuildPaymentsFromInvoices(){
    var out = [];
    listInvoices().forEach(function(inv){
      if(!inv) return;
      (inv.payments || []).forEach(function(p){
        if(p && !p.deletedAt) out.push(p);
      });
      (inv.refunds || []).forEach(function(r){
        if(r) out.push(fromServerRefundPayment(r, inv.agentId));
      });
    });
    var target = listPayments();
    target.length = 0;
    Array.prototype.push.apply(target, out);
    return out;
  }

  function replaceInvoices(rows){
    var mapped = (rows || []).map(fromServerInvoice);
    var target = listInvoices();
    target.length = 0;
    Array.prototype.push.apply(target, mapped);
    rebuildPaymentsFromInvoices();
    return mapped;
  }

  function upsertInvoice(row){
    var mapped = fromServerInvoice(row);
    var target = listInvoices();
    var idx = target.findIndex(function(x){ return x && x.id === mapped.id; });
    if(idx < 0) target.unshift(mapped);
    else target[idx] = mapped;
    rebuildPaymentsFromInvoices();
    return mapped;
  }

  function replaceDeposits(rows){
    var mapped = (rows || []).map(fromServerDeposit).filter(function(d){ return !d.voidedAt && d.status !== 'void'; });
    var target = listDeposits();
    target.length = 0;
    Array.prototype.push.apply(target, mapped);
    return mapped;
  }

  function upsertDeposit(row){
    var mapped = fromServerDeposit(row);
    var target = listDeposits();
    var idx = target.findIndex(function(x){ return x && x.id === mapped.id; });
    if(mapped.voidedAt || mapped.status === 'void'){
      if(idx >= 0) target.splice(idx, 1);
    } else if(idx < 0){
      target.unshift(mapped);
    } else {
      target[idx] = mapped;
    }
    return mapped;
  }

  function replaceRefunds(rows){
    state.refunds = (rows || []).map(fromServerRefund);
    return state.refunds;
  }

  function upsertRefund(row){
    var mapped = fromServerRefund(row);
    var idx = state.refunds.findIndex(function(x){ return x && x.id === mapped.id; });
    if(idx < 0) state.refunds.push(mapped);
    else state.refunds[idx] = mapped;
    return mapped;
  }

  function redrawAccounting(){
    try{
      if(O.moneyReports && typeof O.moneyReports.clear === 'function') O.moneyReports.clear();
    }catch(_){}
    try{
      if(typeof window.renderAccounting === 'function' && document.getElementById('acct-body')) window.renderAccounting();
    }catch(_){}
    try{
      if(typeof window.renderDailyPFM === 'function' && document.getElementById('dailypfm-host') && O.activeView && O.activeView() === 'dailypfm') window.renderDailyPFM();
    }catch(_){}
    try{
      if(typeof window.bookingV2Render === 'function' && O.activeView && O.activeView() === 'booking') window.bookingV2Render();
    }catch(_){}
  }

  function loadAll(force){
    if(window.__laEmbedToken) return Promise.resolve(false);   // CS's embed token reads the calendar and By-trip pages only: this load is 403 and only paints an error toast
    if(!enabled()) return Promise.resolve(false);
    if(state.loaded && !force) return Promise.resolve(true);
    if(state.loading) return state.loading;
    state.loading = Promise.all([
      O.get('/v1/invoices'),
      O.get('/v1/deposits'),
      O.get('/v1/refunds')
    ]).then(function(res){
      replaceInvoices((res[0] && res[0].invoices) || []);
      replaceDeposits((res[1] && res[1].deposits) || []);
      replaceRefunds((res[2] && res[2].refunds) || []);
      state.loaded = true;
      state.failed = false;
      return true;
    }).catch(function(e){
      state.failed = true;
      O.fail('Could not load finance data from operation-backend', e);
      throw e;
    }).finally(function(){
      state.loading = null;
    });
    return state.loading;
  }

  function toCreateInvoiceBody(agentId, bookingIds, opt){
    opt = opt || {};
    var ids = (Array.isArray(bookingIds) ? bookingIds : []).map(toServerBookingId).filter(Boolean);
    var body = {
      agent_id: text(agentId),
      booking_ids: ids
    };
    if(opt.kind === 'prepay' || opt.prepay === true || opt.note === 'prepay') body.kind = 'prepay';
    else if(opt.kind === 'booking') body.kind = 'booking';
    ['note', 'ref', 'dear', 'accept_at', 'remark'].forEach(function(k){
      var v = opt[k] !== undefined ? opt[k] : (k === 'accept_at' ? opt.acceptAt : undefined);
      if(v !== undefined) body[k] = nullable(v);
    });
    return body;
  }

  function toHeaderPatchBody(field, val){
    var body = {};
    if(field === 'whtAmount' || field === 'wht_amount'){
      var n = parseFloat(String(val == null ? '' : val).replace(/[^0-9.]/g, ''));
      body.wht_amount = Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
      return body;
    }
    var key = field === 'acceptAt' ? 'accept_at' : field;
    if(['note', 'ref', 'dear', 'accept_at', 'remark'].indexOf(key) < 0){
      throw new Error(field + ' cannot be patched directly on an invoice');
    }
    body[key] = nullable(val);
    return body;
  }

  function resolveDiscountSeq(inv, key){
    if(!inv) return null;
    var k = String(key == null ? '' : key);
    if(/^seq:\d+$/.test(k)) return parseInt(k.slice(4), 10);
    var parts = k.split('|');
    var idx = parts.length > 1 ? parseInt(parts[parts.length - 1], 10) : parseInt(k, 10);
    var live = (inv.lines || []).filter(function(l){ return l && !l.removed_at; });
    if(Number.isFinite(idx) && live[idx] && live[idx].seq != null) return live[idx].seq;
    if(Number.isFinite(idx)) return idx;
    return null;
  }

  function toDiscountsBody(inv, key, val){
    var seq = resolveDiscountSeq(inv, key);
    if(seq == null || !Number.isFinite(seq)) throw new Error('Invalid invoice line for discount');
    var d = parseFloat(String(val == null ? '' : val).replace(/[^0-9.]/g, ''));
    var discount = Number.isFinite(d) && d > 0 ? Math.round(d * 100) / 100 : null;
    return { lines: [{ seq: seq, discount: discount }] };
  }

  function normalizePaymentMethod(method){
    var m = text(method).toLowerCase() || 'transfer';
    if(m === 'deposit') return 'credit';
    return m;
  }

  function toPaymentBody(amount, method, opt){
    opt = opt || {};
    var body = {
      amount: Math.round(num(amount) * 100) / 100,
      method: normalizePaymentMethod(method)
    };
    if(opt.paid_on || opt.paidOn || opt.date) body.paid_on = String(opt.paid_on || opt.paidOn || opt.date).slice(0, 10);
    if(opt.ref !== undefined && nullable(opt.ref)) body.ref = nullable(opt.ref);
    var slips = opt.slip_ids || opt.slips;
    if(Array.isArray(slips) && slips.length){
      body.slip_ids = slips.map(function(s){ return typeof s === 'string' ? s : (s && s.id); }).filter(Boolean);
    }
    if(opt.overpay_anyway || opt.overpayAnyway) body.overpay_anyway = true;
    return body;
  }

  function toCorrectionsBody(rows, reason, overpayAnyway){
    var payments = [];
    (rows || []).forEach(function(r){
      if(!r || !r.id) return;
      if(r.del || r.deleted || r.delete){
        payments.push({ id: r.id, deleted: true });
        return;
      }
      var amt = Math.round(num(r.amount) * 100) / 100;
      var method = normalizePaymentMethod(r.method);
      var ymd = String(r.paid_on || r.paidOn || r.ymd || r.date || '').slice(0, 10);
      var orig = r.orig || {};
      if(orig.amount !== undefined && amt === num(orig.amount) && method === (orig.method || method) && (!ymd || ymd === orig.ymd)){
        return;
      }
      var item = { id: r.id, amount: amt, method: method };
      if(ymd) item.paid_on = ymd;
      payments.push(item);
    });
    var out = { payments: payments };
    if(nullable(reason)) out.reason = nullable(reason);
    if(overpayAnyway) out.overpay_anyway = true;
    return out;
  }

  function toDepositBody(agentId, amount, method, opt){
    opt = typeof opt === 'string' ? { note: opt } : (opt || {});
    var body = {
      agent_id: text(agentId),
      amount: Math.round(num(amount) * 100) / 100,
      method: text(method) || 'transfer'
    };
    if(opt.received_on || opt.receivedOn || opt.date) body.received_on = String(opt.received_on || opt.receivedOn || opt.date).slice(0, 10);
    if(opt.ref !== undefined && nullable(opt.ref)) body.ref = nullable(opt.ref);
    if(opt.note !== undefined && nullable(opt.note)) body.note = nullable(opt.note);
    var slips = opt.slip_ids || opt.slips;
    if(Array.isArray(slips) && slips.length){
      body.slip_ids = slips.map(function(s){ return typeof s === 'string' ? s : (s && s.id); }).filter(Boolean);
    }
    return body;
  }

  function toRefundPayoutBody(opt){
    opt = opt || {};
    var body = {
      method: text(opt.method) || 'transfer'
    };
    if(opt.paid_on || opt.paidOn || opt.date) body.paid_on = String(opt.paid_on || opt.paidOn || opt.date).slice(0, 10);
    if(opt.ref !== undefined && nullable(opt.ref)) body.ref = nullable(opt.ref);
    var slips = opt.slip_ids || opt.slips;
    if(Array.isArray(slips) && slips.length){
      body.slip_ids = slips.map(function(s){ return typeof s === 'string' ? s : (s && s.id); }).filter(Boolean);
    }
    return body;
  }

  function createInvoiceServer(agentId, bookingIds, opt){
    var body = toCreateInvoiceBody(agentId, bookingIds, opt);
    return O.queue(function(){
      return O.post('/v1/invoices', body);
    }).then(function(res){
      var mapped = upsertInvoice(res);
      O.wrote('invoice-create');
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Could not issue invoice', e);
      throw e;
    });
  }

  function recordPaymentServer(invoiceId, amount, method, opt){
    opt = opt || {};
    var body = toPaymentBody(amount, method, opt);
    return O.queue(function(){
      /* 409 overpayment = legacy's "save anyway?" confirm; OK resends with overpay_anyway, Cancel leaves everything as it was */
      return O.anyway(function(extra){ return O.post('/v1/invoices/' + enc(invoiceId) + '/payments', Object.assign({}, body, extra)); },
        { overpayment: { flag: 'overpay_anyway' } });
    }).then(function(res){
      var mapped = upsertInvoice(res);
      if(body.method === 'credit' && mapped.agentId && state.creditBalances[mapped.agentId]){
        state.creditBalances[mapped.agentId].available = Math.max(0, num(state.creditBalances[mapped.agentId].available) - body.amount);
      }
      O.wrote('invoice-payment');
      redrawAccounting();
      return mapped;
    }, function(e){
      if(!e.declined) O.fail('Could not record payment', e);
      throw e;
    });
  }

  /* A slip added to, or taken off, an already-recorded payment. Answers the invoice. */
  function addPaymentSlipsServer(invoiceId, paymentId, slipIds){
    var ids = (slipIds || []).map(function(s){ return typeof s === 'string' ? s : (s && s.id); }).filter(Boolean);
    return O.queue(function(){
      return O.post('/v1/invoices/' + enc(invoiceId) + '/payments/' + enc(paymentId) + '/slips', { slip_ids: ids });
    }).then(function(res){
      var mapped = upsertInvoice(res);
      O.wrote('invoice-payment');
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Payment slip was not added', e);
      throw e;
    });
  }

  function removePaymentSlipServer(invoiceId, paymentId, attachmentId){
    return O.queue(function(){
      return O.del('/v1/invoices/' + enc(invoiceId) + '/payments/' + enc(paymentId) + '/slips/' + enc(attachmentId));
    }).then(function(res){
      var mapped = upsertInvoice(res);
      O.wrote('invoice-payment');
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Payment slip was not removed', e);
      throw e;
    });
  }

  function voidInvoiceServer(invoiceId, reason){
    var body = nullable(reason) ? { reason: nullable(reason) } : {};
    return O.queue(function(){
      return O.post('/v1/invoices/' + enc(invoiceId) + '/void', body);
    }).then(function(res){
      var mapped = upsertInvoice(res);
      O.wrote('invoice-void');
      redrawAccounting();
      return mapped;
    }, function(e){
      /* Q53 · 409 invoice_has_payments: the server's message is the screen's refusal (legacy's PFM void refuses with an alert too);
         nothing changed on the server, so there is no failure toast */
      if(e && e.code === 'invoice_has_payments') alert(e.message);
      else O.fail('Could not void invoice', e);
      throw e;
    });
  }

  function patchInvoiceHeaderServer(invoiceId, field, val){
    var body;
    try{ body = toHeaderPatchBody(field, val); }
    catch(err){ O.fail('Invalid invoice edit', err); return Promise.reject(err); }
    return O.queue(function(){
      return O.patch('/v1/invoices/' + enc(invoiceId), body);
    }).then(function(res){
      var mapped = upsertInvoice(res);
      O.wrote('invoice-patch');
      if(typeof window.acctOpenDoc === 'function' && typeof _acctDocId !== 'undefined' && _acctDocId === invoiceId){
        window.acctOpenDoc(invoiceId, 'invoice');
      }
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Could not update invoice', e);
      if(typeof window.acctOpenDoc === 'function' && typeof _acctDocId !== 'undefined' && _acctDocId === invoiceId){
        window.acctOpenDoc(invoiceId, 'invoice');
      }
      throw e;
    });
  }

  function setInvoiceDiscountServer(invoiceId, key, val){
    var inv = listInvoices().find(function(i){ return i && i.id === invoiceId; });
    if(!inv) return Promise.resolve(null);
    var body;
    try{ body = toDiscountsBody(inv, key, val); }
    catch(err){ O.fail('Invalid discount', err); return Promise.reject(err); }
    return O.queue(function(){
      return O.call('PUT', '/v1/invoices/' + enc(invoiceId) + '/discounts', body);
    }).then(function(res){
      var mapped = upsertInvoice(res);
      O.wrote('invoice-discount');
      if(typeof window.acctOpenDoc === 'function' && typeof _acctDocId !== 'undefined' && _acctDocId === invoiceId){
        window.acctOpenDoc(invoiceId, 'invoice');
      }
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Could not update invoice discount', e);
      if(typeof window.acctOpenDoc === 'function' && typeof _acctDocId !== 'undefined' && _acctDocId === invoiceId){
        window.acctOpenDoc(invoiceId, 'invoice');
      }
      throw e;
    });
  }

  function correctPaymentsServer(invoiceId, rows, reason, overpayAnyway){
    var body = toCorrectionsBody(rows, reason, overpayAnyway);
    if(!body.payments.length) return Promise.resolve(listInvoices().find(function(i){ return i && i.id === invoiceId; }) || null);
    return O.queue(function(){
      return O.anyway(function(extra){ return O.post('/v1/invoices/' + enc(invoiceId) + '/payment-corrections', Object.assign({}, body, extra)); },
        { overpayment: { flag: 'overpay_anyway' } });
    }).then(function(res){
      var mapped = upsertInvoice(res);
      O.wrote('invoice-payment-correction');
      redrawAccounting();
      return mapped;
    }, function(e){
      if(!e.declined) O.fail('Could not correct invoice payments', e);
      throw e;
    });
  }

  function createDepositServer(agentId, amount, method, opt){
    var body = toDepositBody(agentId, amount, method, opt);
    return O.queue(function(){
      return O.post('/v1/deposits', body);
    }).then(function(res){
      var mapped = upsertDeposit(res);
      O.wrote('deposit-create');
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Could not record deposit', e);
      throw e;
    });
  }

  function voidDepositServer(depositId, reason){
    var body = { reason: nullable(reason) || 'voided' };
    return O.queue(function(){
      return O.post('/v1/deposits/' + enc(depositId) + '/void', body);
    }).then(function(res){
      var mapped = upsertDeposit(res);
      O.wrote('deposit-void');
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Could not void deposit', e);
      throw e;
    });
  }

  function payoutRefundServer(refundId, opt){
    var body = toRefundPayoutBody(opt);
    return O.queue(function(){
      return O.post('/v1/refunds/' + enc(refundId) + '/payout', body);
    }).then(function(res){
      var mapped = upsertRefund(res);
      O.wrote('refund-payout');
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Could not record refund payout', e);
      throw e;
    });
  }

  function undoRefundPayoutServer(refundId){
    return O.queue(function(){
      return O.del('/v1/refunds/' + enc(refundId) + '/payout');
    }).then(function(res){
      var mapped = upsertRefund(res);
      O.wrote('refund-payout-undo');
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Could not undo refund payout', e);
      throw e;
    });
  }

  function wrap(name, fn){
    var orig = window[name];
    originals[name] = orig;
    var w = function(){
      if(!enabled()) return typeof orig === 'function' ? orig.apply(this, arguments) : undefined;
      return fn.apply(this, [orig].concat([].slice.call(arguments)));
    };
    w.__opsMoney = true;
    window[name] = w;
  }

  ['sbInvoicesPersist', 'sbPaymentsPersist', 'sbDepositsPersist', 'acctPersistBookings'].forEach(function(name){
    wrap(name, function(){ return; });
  });

  wrap('acctInvoicePaid', function(orig, inv){
    if(inv && inv._fromOpsBackend && typeof inv.paid === 'number'){
      var ret = num(inv.refunded) + num(inv.credited);
      return Math.max(0, Math.round((num(inv.paid) - ret) * 100) / 100);
    }
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  wrap('acctInvoiceBalance', function(orig, inv){
    if(inv && inv._fromOpsBackend && typeof inv.balance === 'number') return num(inv.balance);
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  wrap('acctInvoiceState', function(orig, inv){
    if(inv && inv._fromOpsBackend && inv.status) return inv.status;
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  wrap('acctBookingInvoice', function(orig, bkId){
    var cid = toClientBookingId(bkId);
    var sid = toServerBookingId(bkId);
    var live = listInvoices().filter(function(iv){
      if(!iv || iv.status === 'void' || iv.voided) return false;
      var bids = iv.bookingIds || [];
      var sids = iv.serverBookingIds || [];
      return bids.indexOf(cid) >= 0 || bids.indexOf(bkId) >= 0 || sids.indexOf(sid) >= 0;
    });
    if(!live.length) return null;
    live.sort(function(a, b){ return String(a.issuedAt || '').localeCompare(String(b.issuedAt || '')); });
    for(var i = live.length - 1; i >= 0; i--){
      if(live[i].kind !== 'fee' && !live[i].feeType) return live[i];
    }
    return live[live.length - 1];
  });

  var docBookings = {};   // §invPaxSplit · bookings read for the document only (withBookings below)
  wrap('acctDocLineItems', function(orig, inv){
    if(inv && inv._fromOpsBackend && Array.isArray(inv.lineItems) && inv.lineItems.length){
      var split = {};   // §invPaxSplit · the booking's own line is its first; a fee or cash-on-tour line after it is not split
      return inv.lineItems.map(function(li){
        var b = li.bookingId ? listBookings().find(function(x){ return x && (x.id === li.bookingId || (li.serverBookingId && x.opsId === li.serverBookingId)); }) || docBookings[li.serverBookingId] || null : null;
        var t = (b && b.trips && b.trips[0]) || {};
        var pax = (typeof window.bookingV2PaxAllTot === 'function' && t.pax) ? window.bookingV2PaxAllTot(t.pax) : '';
        var date = t.date || (b && b.travelDate) || li.cotDate || '';
        // Issued labels can start with the server ID when there was no voucher.
        // Keep the original tour/date snapshot and the code used for discounts.
        var id = li.serverBookingId || li.bookingId;
        var desc = li.label || '';
        // §invLgRef (2026-12-19) · bookings moved over from the old system have ids "lg_BK-…": strip those too,
        // and when the booking isn't loaded show its BK code (the part after "lg_") as the VC line.
        if(/^(booking_|lg_)/.test(id) && (desc === id || desc.startsWith(id + ' · '))){
          desc = desc.slice(id.length).replace(/^ · /, '');
        }
        var code = (b && (b.voucherRef || b.code || b.id)) || li.bookingId || (inv.feeType ? 'FEE' : '');
        if(/^lg_/.test(code)) code = code.slice(3);
        var own = b && !inv.feeType && !li.cotDate && !split[li.bookingId];
        if(own) split[li.bookingId] = 1;
        return {
          parts: own && typeof window.acctPaxSplit === 'function' ? window.acctPaxSplit(b, num(li.amount)) : null,
          seq: li.seq,
          code: code,
          hideCode: code === id && /^booking_/.test(id),
          desc: desc || (b ? (t.routeId || 'Booking') : 'Item'),
          date: date,
          pax: pax,
          lead: (b && (b.leadPax || b.customerName)) || '',
          vm: li.vatMode || null,
          amount: num(li.amount)
        };
      });
    }
    return orig.apply(this, [].slice.call(arguments, 1));
  });

  wrap('acctAgentDepositAvail', function(orig, agentId){
    if(agentId && state.creditBalances[agentId] && typeof state.creditBalances[agentId].available === 'number'){
      return num(state.creditBalances[agentId].available);
    }
    var a = typeof window.sbGetAgent === 'function' ? window.sbGetAgent(agentId) : null;
    if(a && typeof a.creditBalance === 'number') return num(a.creditBalance);
    var depTotal = listDeposits().filter(function(d){ return d && d.agentId === agentId && !d.voidedAt; }).reduce(function(s, d){ return s + num(d.amount); }, 0);
    var credTotal = state.refunds.filter(function(r){ return r && r.agentId === agentId && r.kind === 'credit'; }).reduce(function(s, r){ return s + num(r.amount); }, 0);
    var used = listPayments().filter(function(p){ return p && p.agentId === agentId && (p.method === 'credit' || p.type === 'deposit') && !p.deletedAt; }).reduce(function(s, p){ return s + num(p.amount); }, 0);
    return Math.max(0, Math.round((depTotal + credTotal - used) * 100) / 100);
  });

  wrap('acctDepositHeldTotal', function(){
    var depTotal = listDeposits().filter(function(d){ return d && !d.voidedAt; }).reduce(function(s, d){ return s + num(d.amount); }, 0);
    var credTotal = state.refunds.filter(function(r){ return r && r.kind === 'credit'; }).reduce(function(s, r){ return s + num(r.amount); }, 0);
    var used = listPayments().filter(function(p){ return p && (p.method === 'credit' || p.type === 'deposit') && !p.deletedAt; }).reduce(function(s, p){ return s + num(p.amount); }, 0);
    return Math.max(0, Math.round((depTotal + credTotal - used) * 100) / 100);
  });

  wrap('renderAccounting', function(orig){
    var self = this, args = [].slice.call(arguments, 1);
    if(!state.loaded){
      var host = document.getElementById('acct-body');
      if(host && !state.loading) host.innerHTML = O.skeletonHtml({ kpis: 6, panels: 3, rows: 8, cols: 8, label: 'Loading invoices…' });
      return loadAll(false).then(function(){
        return orig.apply(self, args);
      }, function(){
        if(host) host.innerHTML = '<div style="padding:32px;text-align:center;color:#A32D2D">Invoices did not load from operation-backend.</div>';
      });
    }
    return orig.apply(self, args);
  });

  wrap('acctCreateInvoice', function(orig, agentId, bookingIds, dueDays, opt){
    var ids = (Array.isArray(bookingIds) ? bookingIds : []).filter(Boolean);
    if(!ids.length) return null;
    if(state.failed){ O.fail('Invoices not loaded', new Error('Reload before creating an invoice')); return null; }
    var options = Object.assign({}, opt || {});
    return createInvoiceServer(agentId, ids, options).catch(function(){ return null; });
  });

  wrap('acctCreateFeeInvoice', function(orig, agentId, bookingId){
    // Fee invoices are issued by the server on POST /v1/bookings/:id/cancel.
    // Refresh the booking's invoices from the server rather than creating a local fee invoice.
    var sid = toServerBookingId(bookingId);
    if(!sid) return null;
    return O.get('/v1/invoices', { booking_id: sid }).then(function(res){
      ((res && res.invoices) || []).forEach(upsertInvoice);
      redrawAccounting();
      return listInvoices().find(function(i){ return i && i.kind === 'fee' && (i.bookingIds || []).indexOf(toClientBookingId(bookingId)) >= 0; }) || null;
    }).catch(function(e){ O.fail('Could not load fee invoice', e); return null; });
  });

  /* §pfmViewOpen (2026-12-04) · Daily PFM "View" did nothing on an invoice issued after this window read /v1/invoices (another desk,
     or a tab left open): the row knows the invoice from the booking (ops/83 stand-in) but acctOpenDoc looks only in SB_INVOICES and
     returned silently. Not in the list = read that one invoice from the server, add it, then open it. */
  /* §invAgentFull (2026-12-19) · the agents list (GET /v1/agents) carries no company block, so a Pro Forma opened before anyone
     opened that agent printed Customer Address / Tax No. as "-" (INV-2612-0517, ORIENTAL TOURS). Read the agent's full record once
     per page load, then draw the document again. */
  var agentFull = {};
  function withFullAgent(invId){
    var inv = listInvoices().find(function(i){ return i && i.id === invId; });
    var aid = inv && inv.agentId;
    if(!aid || agentFull[aid] || typeof window.laOpsAgentFetch !== 'function') return null;
    agentFull[aid] = 1;
    return window.laOpsAgentFetch(aid).then(function(){ return true; }, function(){ agentFull[aid] = 0; return false; });
  }
  /* §invPaxSplit (2026-12-30) · the adult / child lines need the booking itself, and this page holds only a window of them: an invoice for a
     booking outside it printed quantity 1. Read the ones it misses (and the rate types, if still loading), then draw the document again.
     They are kept beside SB_BOOKINGS, not in it: the Daily PFM reads its rows differently for a loaded booking (t_pfmgroup_ops, void). */
  function withBookings(invId){
    var inv = listInvoices().find(function(i){ return i && i.id === invId; });
    if(!inv || inv.feeType || !O.bookings) return null;
    var ids = (inv.serverBookingIds || []).filter(function(id){ return !listBookings().some(function(b){ return b && (b.opsId === id || b.id === id); }); });
    var rates = O.rateTypes && !O.rateTypes.state.loaded ? O.rateTypes.ready() : null;
    if(!ids.length && !rates) return null;
    return Promise.all(ids.map(function(id){ return O.get('/v1/bookings/' + enc(id)).then(function(ob){ docBookings[id] = O.bookings.fromServer(ob); return true; }).catch(function(){ return null; }); }).concat(rates || [])).then(function(got){ return got.some(Boolean); });
  }
  wrap('acctOpenDoc', function(orig, invId, mode){
    function openFull(){
      var r = orig.call(null, invId, mode);
      var q = mode === 'receipt' ? null : withBookings(invId);
      if(q) q.then(function(ok){ if(ok && document.getElementById('acct-doc-modal') && window._acctDocId === invId && !window._acctInvEdit) orig.call(null, invId, mode); });
      var p = withFullAgent(invId);
      if(p) p.then(function(ok){ if(ok && document.getElementById('acct-doc-modal') && window._acctDocId === invId) orig.call(null, invId, mode); });
      return r;
    }
    if(invId && listInvoices().some(function(i){ return i && i.id === invId; })) return openFull();
    if(!invId) return orig.call(this, invId, mode);
    return O.get('/v1/invoices/' + enc(invId)).then(function(row){
      upsertInvoice(row);
      return openFull();
    }).catch(function(e){ O.fail('Could not open invoice', e); return null; });
  });

  /* New invoice dialog (acctNewInvoiceRender): legacy lists the chosen agent's un-invoiced bookings from the pages
     this browser has opened, so unloaded ones were missing. The list is the server's (GET /v1/invoices/candidates):
     it replaces the legacy list once it answers. The agent drop-down stays legacy's (no server list of agents
     with something to invoice). Each row carries the total the invoice would carry (invoice_total). */
  var candSeq = 0;
  function escHtml(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return '&#' + c.charCodeAt(0) + ';'; }); }
  function candRow(c){
    var amt = num(c.invoice_total != null ? c.invoice_total : c.total);
    var fmt = typeof window.acctFmt === 'function' ? window.acctFmt(amt) : String(amt);
    return '<label style="display:flex;align-items:center;gap:9px;padding:8px 10px;border:0.5px solid var(--fd-line-soft);border-radius:9px;margin-bottom:6px;cursor:pointer">'
      + '<input type="checkbox" class="acct-bk-cb" value="' + escHtml(c.booking_id) + '" data-amt="' + amt + '" checked onchange="acctNewInvoiceSum()" style="width:16px;height:16px;margin:0">'
      + '<div style="flex:1"><div style="font-size:12px;font-weight:500">' + escHtml(c.code || c.voucher_ref || c.booking_id) + ' · ' + escHtml(c.lead_pax || '—') + '</div>'
      + '<div style="font-size:10px;color:var(--fd-ink-soft)">' + escHtml(c.service_date || '') + ' · ' + escHtml(c.status || '') + '</div></div>'
      + '<div style="font-size:12px;font-variant-numeric:tabular-nums;font-weight:600">' + escHtml(fmt) + '</div></label>';
  }
  wrap('acctNewInvoiceRender', function(orig){
    var r = orig.apply(this, [].slice.call(arguments, 1));
    var agentId = typeof _acctNewInvAgent !== 'undefined' ? _acctNewInvAgent : '';
    if(!agentId) return r;
    var mine = ++candSeq;
    O.get('/v1/invoices/candidates', { agent_id: agentId, kind: 'booking' }).then(function(res){
      var sum = document.getElementById('acct-inv-sum');
      if(mine !== candSeq || !sum || (typeof _acctNewInvAgent !== 'undefined' && _acctNewInvAgent !== agentId)) return;
      var row = sum.parentNode && sum.parentNode.parentNode;          // the "total + issue" row
      var box = row && row.parentNode; if(!box) return;
      while(row.previousElementSibling && !/Booking/.test(row.previousElementSibling.textContent.slice(0, 20)) ){
        box.removeChild(row.previousElementSibling);
      }
      var list = (res && res.candidates) || [];
      row.insertAdjacentHTML('beforebegin', list.length ? list.map(candRow).join('')
        : '<div style="font-size:11.5px;color:var(--fd-ink-soft);font-style:italic;padding:8px">ไม่มี booking ค้างออกใบแจ้งหนี้สำหรับ agent นี้</div>');
      if(typeof window.acctNewInvoiceSum === 'function') window.acctNewInvoiceSum();
    }, function(e){ O.fail('Bookings to invoice not loaded', e); });
    return r;
  });

  wrap('acctNewInvoiceCreate', function(){
    var ids = [].slice.call(document.querySelectorAll('.acct-bk-cb:checked')).map(function(cb){ return cb.value; });
    if(!ids.length){ alert('Select at least one booking'); return; }
    var agentId = typeof _acctNewInvAgent !== 'undefined' ? _acctNewInvAgent : '';
    return createInvoiceServer(agentId, ids, { kind: 'booking' }).then(function(){
      if(typeof window.acctModalClose === 'function') window.acctModalClose();
    }).catch(function(){});
  });

  wrap('acctRecordPayment', function(orig, invoiceId, amount, method, opt){
    if(!invoiceId || !(num(amount) > 0)) return null;
    if(state.failed){ O.fail('Invoices not loaded', new Error('Reload before recording a payment')); return null; }
    return recordPaymentServer(invoiceId, amount, method, opt).catch(function(){ return null; });
  });

  wrap('acctPaySubmit', function(orig, invId){
    var amtEl = document.getElementById('acct-pay-amt');
    var methodEl = document.getElementById('acct-pay-method');
    var amt = num(amtEl && amtEl.value);
    var method = (methodEl && methodEl.value) || 'transfer';
    if(amt <= 0){ alert('Enter amount'); return; }
    return recordPaymentServer(invId, amt, method, {}).then(function(){
      if(typeof window.acctModalClose === 'function') window.acctModalClose();
    }).catch(function(){});
  });

  wrap('acctApplyDeposit', function(orig, agentId, invoiceId, amount){
    var amt = num(amount);
    if(!invoiceId || amt <= 0) return Promise.resolve(0);
    return recordPaymentServer(invoiceId, amt, 'credit', {}).then(function(){ return amt; }).catch(function(){ return 0; });
  });

  wrap('acctPayUseDeposit', function(orig, invId){
    var inv = listInvoices().find(function(i){ return i && i.id === invId; });
    if(!inv) return;
    var avail = window.acctAgentDepositAvail(inv.agentId);
    var bal = window.acctInvoiceBalance(inv);
    var amt = Math.min(bal, avail);
    if(amt <= 0){ alert('No deposit available'); return; }
    return recordPaymentServer(invId, amt, 'credit', {}).then(function(){
      if(typeof window.acctModalClose === 'function') window.acctModalClose();
    }).catch(function(){});
  });

  wrap('acctVoidInvoice', function(orig, invoiceId, reason){
    if(!invoiceId) return null;
    /* §cxRefund · POST /v1/bookings/:id/cancel already voided the booking's invoices on the server; the legacy cancel step
       that follows would void again and, on a paid invoice, get 409 invoice_has_payments as an alert. Read it back instead. */
    if(window._laOpsCancelVoided){
      return O.get('/v1/invoices/' + enc(invoiceId)).then(function(row){ var m = upsertInvoice(row); redrawAccounting(); return m; }, function(){ return null; });
    }
    if(state.failed){ O.fail('Invoices not loaded', new Error('Reload before voiding an invoice')); return null; }
    return voidInvoiceServer(invoiceId, reason).catch(function(){ return null; });
  });

  wrap('acctVoidConfirm', function(orig, invId){
    if(!confirm('Void this invoice? Linked bookings return to unpaid (credit re-held).')) return;
    return voidInvoiceServer(invId, null).catch(function(){});
  });

  wrap('acctInvSet', function(orig, invId, field, val){
    if(typeof window.laGuardEdit === 'function' && !window.laGuardEdit('accounting')) return;
    return patchInvoiceHeaderServer(invId, field, val).catch(function(){});
  });

  wrap('acctInvDisc', function(orig, invId, key, val){
    if(typeof window.laGuardEdit === 'function' && !window.laGuardEdit('accounting')) return;
    return setInvoiceDiscountServer(invId, key, val).catch(function(){});
  });

  wrap('acctCreateDeposit', function(orig, agentId, amount, method, note){
    if(!agentId || !(num(amount) > 0)) return null;
    if(state.failed){ O.fail('Deposits not loaded', new Error('Reload before recording a deposit')); return null; }
    return createDepositServer(agentId, amount, method, { note: note }).catch(function(){ return null; });
  });

  wrap('acctDepositSubmit', function(){
    var agEl = document.getElementById('acct-dep-agent');
    var amtEl = document.getElementById('acct-dep-amt');
    var methodEl = document.getElementById('acct-dep-method');
    var noteEl = document.getElementById('acct-dep-note');
    var ag = text(agEl && agEl.value);
    var amt = num(amtEl && amtEl.value);
    var method = (methodEl && methodEl.value) || 'transfer';
    var note = (noteEl && noteEl.value) || '';
    if(!ag){ alert('เลือก agent'); return; }
    if(amt <= 0){ alert('ใส่จำนวนเงิน'); return; }
    return createDepositServer(ag, amt, method, { note: note }).then(function(){
      if(typeof window.acctModalClose === 'function') window.acctModalClose();
    }).catch(function(){});
  });

  wrap('bookingV2PayDoCreate', function(orig, bkId){
    var bk = listBookings().find(function(x){ return x && x.id === bkId; });
    if(!bk || !bk.agentId) return;
    return createInvoiceServer(bk.agentId, [bkId], { kind: 'booking' }).then(function(){
      if(typeof window.bookingV2Render === 'function') window.bookingV2Render();
      if(typeof window.bookingV2RowPayAction === 'function') window.bookingV2RowPayAction(bkId);
    }).catch(function(){});
  });

  wrap('bookingV2PayDoRecord', function(orig, invId, bkId){
    var amtEl = document.getElementById('bkv2-pay-amt');
    var methodEl = document.getElementById('bkv2-pay-method');
    var amt = num(amtEl && amtEl.value);
    var method = (methodEl && methodEl.value) || 'transfer';
    if(amt <= 0){ alert('ใส่จำนวนเงิน'); return; }
    /* §paySlip (sync 11-16) · slips attached in this window are tied to this payment (legacy: acctRecordPayment's {slips}).
       They went up as booking slips (ops/38); the payment takes them as slip_ids and the booking-level links come off. */
    var sl = (typeof _bkV2PaySlips !== 'undefined' && _bkV2PaySlips[bkId]) ? _bkV2PaySlips[bkId].slice() : [];
    return recordPaymentServer(invId, amt, method, sl.length ? { slip_ids: sl.map(function(s){ return s.id; }) } : {}).then(function(){
      if(typeof _bkV2PaySlips !== 'undefined') delete _bkV2PaySlips[bkId];
      var un = (O.paySlips && sl.length) ? Promise.all(sl.map(function(s){ return O.paySlips.unlink(bkId, s.slipId).catch(function(e){ console.warn('[ops] booking slip link not removed · ' + (e && e.message)); }); })) : null;
      return un;
    }).then(function(){
      if(typeof window.bookingV2Render === 'function') window.bookingV2Render();
      if(typeof window.bookingV2RowPayAction === 'function') window.bookingV2RowPayAction(bkId);
    }).catch(function(){});
  });

  wrap('pfmEditOpen', function(orig, bkId){
    if(typeof window.pfmEditCan === 'function' && !window.pfmEditCan()){ alert('No permission to edit accounting'); return; }
    var inv = window.acctBookingInvoice(bkId);
    if(!inv) return;
    var rows = listPayments().filter(function(p){ return p && p.invoiceId === inv.id && !p.deletedAt && p.type !== 'refund' && p.method !== 'credit'; }).map(function(p){
      var ymd = p.paidOn || (p.date ? String(p.date).slice(0, 10) : '');
      var o = { amount: Math.round(num(p.amount)), method: p.method || 'transfer', ymd: ymd };
      return { id: p.id, amount: o.amount, method: o.method, ymd: o.ymd, del: false, orig: o };
    });
    if(typeof _pfmEdit !== 'undefined'){
      _pfmEdit = { bkId: bkId, invId: inv.id, rows: rows, reason: '' };
    }
    if(typeof window.renderDailyPFM === 'function') window.renderDailyPFM();
  });

  wrap('pfmEditSubmit', function(){
    var e = typeof _pfmEdit !== 'undefined' ? _pfmEdit : null;
    if(!e || !e.invId) return;
    return correctPaymentsServer(e.invId, e.rows, e.reason, false).then(function(){
      _pfmEdit = null;
      if(typeof window.renderDailyPFM === 'function') window.renderDailyPFM();
    }).catch(function(){});
  });

  wrap('pfmEditVoidInvoice', function(){
    var e = typeof _pfmEdit !== 'undefined' ? _pfmEdit : null;
    if(!e || !e.invId) return;
    /* §pfmGroup · voiding a combined invoice frees every booking on it: say so first */
    var gi = listInvoices().find(function(i){ return i && i.id === e.invId; }), gn = gi ? (gi.bookingIds || []).length : 0;
    if(gn > 1 && !confirm('ใบรวม ' + (gi.number || '') + ' มี ' + gn + ' รายการ\n\nยกเลิกใบนี้ = ทั้ง ' + gn + ' รายการกลับเป็นยังไม่ออกใบ')) return;
    return voidInvoiceServer(e.invId, e.reason || null).then(function(){
      _pfmEdit = null;
      if(typeof window.renderDailyPFM === 'function') window.renderDailyPFM();
    }).catch(function(){});
  });

  window.acctVoidDeposit = function(depositId, reason){
    if(!enabled()) return null;
    return voidDepositServer(depositId, reason);
  };
  window.acctRefundPayout = function(refundId, opt){
    if(!enabled()) return null;
    return payoutRefundServer(refundId, opt);
  };
  /* §cxRefund · where a refund goes (PATCH /v1/refunds/:id) · answers the refund as the list shows it */
  function patchRefundServer(refundId, body){
    return O.queue(function(){
      return O.patch('/v1/refunds/' + enc(refundId), body || {});
    }).then(function(res){
      var mapped = upsertRefund(res);
      O.wrote('refund');
      redrawAccounting();
      return mapped;
    }, function(e){
      O.fail('Could not save the refund details', e);
      throw e;
    });
  }
  window.acctRefundPatch = function(refundId, body){
    if(!enabled()) return null;
    return patchRefundServer(refundId, body);
  };
  window.acctUndoRefundPayout = function(refundId){
    if(!enabled()) return null;
    return undoRefundPayoutServer(refundId);
  };

  O.onChange(function(change){
    if(!change) return;
    if(['invoice', 'payment', 'deposit', 'refund', 'booking'].indexOf(change.entity_type) >= 0){
      state.loaded = false;
    }
  });

  var api = {
    load: function(){ return loadAll(true); },
    ensureLoaded: function(){ return loadAll(false); },
    loaded: function(){ return !!state.loaded; },
    createInvoice: createInvoiceServer,
    recordPayment: recordPaymentServer,
    voidInvoice: voidInvoiceServer,
    patchHeader: patchInvoiceHeaderServer,
    setDiscount: setInvoiceDiscountServer,
    correctPayments: correctPaymentsServer,
    addPaymentSlips: addPaymentSlipsServer,
    removePaymentSlip: removePaymentSlipServer,
    createDeposit: createDepositServer,
    voidDeposit: voidDepositServer,
    payoutRefund: payoutRefundServer,
    undoRefundPayout: undoRefundPayoutServer,
    patchRefund: patchRefundServer,
    refunds: function(){ return state.refunds.slice(); }
  };

  O.money = api;
  window.laOpsMoney = api;
  window.__laOpsMoneyCompat = {
    fromServerInvoice: fromServerInvoice,
    fromServerPayment: fromServerPayment,
    fromServerDeposit: fromServerDeposit,
    fromServerRefund: fromServerRefund,
    toCreateInvoiceBody: toCreateInvoiceBody,
    toHeaderPatchBody: toHeaderPatchBody,
    toDiscountsBody: toDiscountsBody,
    toPaymentBody: toPaymentBody,
    toCorrectionsBody: toCorrectionsBody,
    toDepositBody: toDepositBody,
    toRefundPayoutBody: toRefundPayoutBody
  };

  /* §bootLater · after the first draw, before the fleet: booking screens read invoices and payments (pay chip, restore) */
  if(enabled()){
    if(O.later) O.later('money', function(){ return loadAll(false); }, 1);
    else loadAll(false).catch(function(){});   // a laOps without the queue (unit-test stubs): load now, as before
  }
})();
