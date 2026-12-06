/* Agent booking edits and passport documents. No document bytes or guest drafts go into browser storage. */
(function () {
  'use strict';
  window.laAgentBookingTools = function (C) {
    var api = C.api, esc = C.esc, t = C.t, createDocs = null, activeEdit = null;
    var MIME = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
    function docsWidget(mount, existing, bookingId) {
      var entries = (existing || []).map(function (meta) { return { meta: meta, saved: true }; }), busy = false;
      function draw() {
        mount.innerHTML = '<h3>' + esc(t('passports')) + '</h3><p class="muted sm">' + esc(t('passport_help')) + '</p>'
          + '<label>' + esc(t('passport_add')) + '<input type="file" multiple accept="image/jpeg,image/png,application/pdf,.jpg,.jpeg,.png,.pdf"' + (busy ? ' disabled' : '') + '></label>'
          + '<ul class="passport-list">' + entries.map(function (entry, i) {
            var name = entry.meta ? entry.meta.name : entry.file.name;
            return '<li><span>' + esc(name) + '</span> '
              + (entry.saved ? '<button type="button" class="btn ghost sm" data-download="' + i + '">' + esc(t('download')) + '</button> ' : '')
              + '<button type="button" class="btn ghost sm" data-remove="' + i + '"' + (busy ? ' disabled' : '') + '>' + esc(t('remove')) + '</button></li>';
          }).join('') + '</ul><p class="bad" role="alert"></p>';
        mount.querySelector('input').onchange = function () {
          var files = Array.from(this.files || []);
          if (entries.length + files.length > 20) { error(t('passport_limit')); this.value = ''; return; }
          for (var i = 0; i < files.length; i++) {
            if (!MIME[files[i].name.split('.').pop().toLowerCase()] || !files[i].size || files[i].size > 6 * 1024 * 1024) {
              error(t('passport_invalid')); this.value = ''; return;
            }
          }
          files.forEach(function (file) { entries.push({ file: file }); }); draw();
        };
        mount.querySelectorAll('[data-remove]').forEach(function (button) {
          button.onclick = function () {
            var index = +button.dataset.remove, entry = entries[index];
            if (entry.meta && !entry.saved) {
              busy = true; draw();
              api('/v1/portal/passports/' + encodeURIComponent(entry.meta.id), { method: 'DELETE' })
                .then(function () { entries.splice(index, 1); busy = false; draw(); })
                .catch(function (e) { busy = false; draw(); error(e.message); });
            } else { entries.splice(index, 1); draw(); }
          };
        });
        mount.querySelectorAll('[data-download]').forEach(function (button) {
          button.onclick = function () { C.download(bookingId, entries[+button.dataset.download].meta).catch(function (e) { error(e.message); }); };
        });
      }
      function error(message) { mount.querySelector('[role=alert]').textContent = message; }
      function read(file) {
        return new Promise(function (resolve, reject) {
          var reader = new FileReader();
          reader.onload = function () { resolve(String(reader.result).split(',')[1]); };
          reader.onerror = function () { reject(new Error(t('passport_read_error'))); };
          reader.readAsDataURL(file);
        });
      }
      draw();
      return {
        upload: function () {
          if (busy) return Promise.reject(new Error(t('sending')));
          busy = true; draw();
          return entries.reduce(function (chain, entry) {
            return chain.then(function () {
              if (entry.meta) return;
              return read(entry.file).then(function (data) {
                return api('/v1/portal/passports', { method: 'POST', body: {
                  filename: entry.file.name, mime: MIME[entry.file.name.split('.').pop().toLowerCase()], data_b64: data,
                } });
              }).then(function (meta) { entry.meta = meta; });
            });
          }, Promise.resolve()).then(function () { busy = false; draw(); return entries.map(function (e) { return e.meta.id; }); },
            function (e) { busy = false; draw(); error(e.message); throw e; });
        },
        committed: function () { entries.forEach(function (e) { e.saved = true; }); },
        refresh: draw,
        dispose: function () {
          entries.filter(function (e) { return e.meta && !e.saved; }).forEach(function (e) {
            api('/v1/portal/passports/' + encodeURIComponent(e.meta.id), { method: 'DELETE' }).catch(function (err) {
              if (err.code !== 'attachment_in_use') C.error(err.message);
            });
          });
        },
        reset: function () { entries = []; draw(); },
      };
    }
    function input(key, value, type, required) {
      return '<label><span>' + esc(t(key)) + '</span><input name="' + esc(key) + '" type="' + (type || 'text') + '" value="' + esc(value == null ? '' : value) + '"' + (required ? ' required' : '') + ' maxlength="' + (key === 'f_notes' ? '1000' : key === 'f_phone' || key === 'f_nat' ? '60' : '200') + '"></label>';
    }
    var fields = {
      lead_pax: 'f_lead', lead_nationality: 'f_nat', lead_phone: 'f_phone', lead_email: 'f_email',
      hotel_name: 'f_hotel', room_number: 'f_room', voucher_ref: 'f_voucher', notes: 'f_notes',
    };
    // Render an independent modal editor, so editing can never accidentally create a second booking.
    function edit(b, mount, saved, cancel) {
      var html = '<form id="agent-edit"><h2>' + esc(t('edit_booking')) + ' · ' + esc(b.code) + '</h2><p class="muted">' + esc(t('edit_help')) + '</p><div class="grid2">';
      Object.keys(fields).forEach(function (key) { html += input(fields[key], b[key], key === 'lead_email' ? 'email' : 'text', key === 'lead_pax' || key === 'lead_nationality'); });
      html += '</div><label>' + esc(t('f_area')) + '<select name="pickup_area_id"><option value="">' + esc(t('no_transfer')) + '</option></select></label>'
        + '<div class="field"><span class="lbl">' + esc(t('f_guide')) + '</span><div class="checks">';
      [['guide_english', 'g_en'], ['guide_russian', 'g_ru'], ['guide_chinese', 'g_zh'], ['other', 'ph_other']].forEach(function (option) {
        var checked = option[0] === 'other' ? !!b.guide_other_lang : b[option[0]];
        html += '<label class="chk"><input type="radio" name="edit-guide" value="' + option[0] + '"' + (checked ? ' checked' : '') + ' required><span>' + esc(t(option[1])) + '</span></label>';
      });
      html += '</div><input name="guide_other_lang" maxlength="60" aria-label="' + esc(t('ph_other')) + '" value="' + esc(b.guide_other_lang || '') + '"></div>'
        + '<div class="grid2">' + input('cot_amt', b.cash_on_tour ? b.cash_on_tour.amount : 0, 'number') + input('cot_note', b.cash_on_tour && b.cash_on_tour.note) + '</div>'
        + '<div id="edit-trips">';
      var keys = ['ad_fr', 'chd_fr', 'inf_fr', 'ad_th', 'chd_th', 'inf_th', 'ad', 'chd', 'inf'];
      (b.can_edit_trips === false ? [] : b.trips || []).forEach(function (trip, i) {
        html += '<fieldset data-trip="' + i + '"><legend>' + esc(t('trip')) + ' ' + (i + 1) + '</legend><div class="grid2">'
          + '<label>' + esc(t('trip')) + '<select name="route_id">';
        var routes = C.routes().slice();
        if (!routes.some(function (r) { return r.id === trip.route_id; })) routes.push({ id: trip.route_id, name: trip.route_id });
        routes.forEach(function (r) { html += '<option value="' + esc(r.id) + '"' + (r.id === trip.route_id ? ' selected' : '') + '>' + esc(r.name) + '</option>'; });
        html += '</select></label><label>' + esc(t('date')) + '<input name="service_date" type="date" value="' + esc(trip.service_date) + '" required></label>'
          + '<label>' + esc(t('pickup')) + '<select name="zone"><option value="">' + esc(t('select')) + '</option>';
        ['PK', 'KL', 'RN', 'NoTransfer'].forEach(function (zone) { html += '<option value="' + zone + '"' + (zone === trip.zone ? ' selected' : '') + '>' + esc(zone === 'NoTransfer' ? t('no_transfer') : zone) + '</option>'; });
        html += '</select></label></div><p class="edit-availability muted" role="status" aria-live="polite">…</p><small class="muted">' + esc(t('edit_availability_note')) + '</small><div class="grid2">';
        keys.filter(function (key) { return key.indexOf('_') > -1 || trip.pax[key] !== undefined; }).forEach(function (key) {
          html += '<label><span>' + esc(t('p_' + key)) + ' <small class="edit-unit-price" data-unit-key="' + key + '" aria-live="polite">…</small></span><input name="' + key + '" type="number" min="0" max="99" step="1" value="' + (trip.pax[key] || 0) + '"></label>';
        });
        html += '</div></fieldset>';
      });
      html += '</div><div id="edit-passports"></div><p id="edit-error" class="bad" role="alert"></p>'
        + '<button type="submit" class="btn primary">' + esc(t('save_changes')) + '</button> <button type="button" class="btn ghost" id="edit-cancel">' + esc(t('cancel_edit')) + '</button></form>';
      mount.innerHTML = '<div class="m-bd">' + html + '</div>';
      var form = mount.querySelector('form'), docs = docsWidget(mount.querySelector('#edit-passports'), b.passport_documents, b.id), pending = false;
      form.querySelectorAll('[data-trip]').forEach(function (row) {
        var seq = 0, availabilitySeq = 0, availabilityKey = '';
        function availability(route, date) {
          var key = route + '|' + date;
          if (key === availabilityKey) return;
          availabilityKey = key;
          var current = ++availabilitySeq, label = row.querySelector('.edit-availability');
          label.textContent = date ? t('loading') : '–';
          if (!date) return;
          api('/v1/portal/availability?' + new URLSearchParams({ route_id: route, from: date, to: date })).then(function (result) {
            if (current !== availabilitySeq || !row.isConnected) return;
            var day = (result.days || []).find(function (d) { return d.service_date === date; });
            label.textContent = !day ? t('chip_off') : !day.bookable ? (day.seats === 0 ? t('chip_full') : t('chip_off'))
              : day.seats === null ? t('lg_open') : t('seats_n', day.seats + (day.more ? '+' : ''));
          }).catch(function (error) {
            if (current !== availabilitySeq || !row.isConnected) return;
            availabilityKey = '';
            label.textContent = error.message;
          });
        }
        function prices() {
          var current = ++seq, route = row.querySelector('[name=route_id]').value,
            date = row.querySelector('[name=service_date]').value, zone = row.querySelector('[name=zone]').value;
          availability(route, date);
          row.querySelectorAll('[data-unit-key]').forEach(function (label) {
            label.textContent = date ? '…' : '–';
            if (!date) return;
            C.unitPrice(route, date, zone, label.dataset.unitKey).then(function (price) {
              if (seq !== current || !row.isConnected) return;
              label.textContent = price === 0 ? t('p_free') : typeof price === 'number' ? t('per_guest', C.baht(price)) : '–';
            });
          });
        }
        ['route_id', 'service_date', 'zone'].forEach(function (name) { row.querySelector('[name="' + name + '"]').addEventListener('change', prices); });
        prices();
      });
      activeEdit = { close: function () { if (pending) return false; docs.dispose(); activeEdit = null; return true; } };
      var area = form.elements.pickup_area_id;
      if (b.pickup_area_id) area.add(new Option(b.pickup_area || b.pickup_area_id, b.pickup_area_id, true, true));
      api('/v1/portal/pickup-areas').then(function (res) {
        (res.areas || []).forEach(function (a) { if (a.id !== b.pickup_area_id) area.add(new Option(a.name, a.id)); });
      }).catch(function (e) { mount.querySelector('#edit-error').textContent = e.message; });
      var other = form.elements.guide_other_lang;
      function guideState() { other.disabled = form.elements['edit-guide'].value !== 'other'; other.required = !other.disabled; }
      form.querySelectorAll('[name="edit-guide"]').forEach(function (r) { r.onchange = guideState; }); guideState();
      form.elements.cot_amt.min = '0'; form.elements.cot_amt.max = '1000000'; form.elements.cot_amt.step = '1';
      mount.querySelector('#edit-cancel').onclick = function () { if (!pending && activeEdit.close()) cancel(); };
      form.onsubmit = function (event) {
        event.preventDefault(); if (pending || !form.reportValidity()) return;
        var body = { version: b.version };
        Object.keys(fields).forEach(function (key) {
          var value = form.elements[fields[key]].value.trim();
          if (value !== (b[key] || '')) body[key] = value || null;
        });
        if (area.value !== (b.pickup_area_id || '')) body.pickup_area_id = area.value || null;
        var choice = form.elements['edit-guide'].value;
        ['guide_english', 'guide_russian', 'guide_chinese'].forEach(function (key) { body[key] = choice === key; });
        body.guide_other_lang = choice === 'other' ? other.value.trim() : null;
        var cot = { amount: Number(form.elements.cot_amt.value), note: form.elements.cot_note.value.trim() };
        if (cot.amount !== (b.cash_on_tour ? b.cash_on_tour.amount : 0) || cot.note !== (b.cash_on_tour && b.cash_on_tour.note || '')) body.cash_on_tour = cot;
        var trips = [];
        form.querySelectorAll('[data-trip]').forEach(function (row, i) {
          var trip = b.trips[i], next = { id: trip.id, route_id: row.querySelector('[name=route_id]').value, service_date: row.querySelector('[name=service_date]').value, zone: row.querySelector('[name=zone]').value, pax: {} };
          keys.forEach(function (key) { var el = row.querySelector('[name="' + key + '"]'); if (el && Number(el.value)) next.pax[key] = Number(el.value); });
          trips.push(next);
        });
        function sameTrip(trip, next) {
          return trip.route_id === next.route_id && trip.service_date === next.service_date && (trip.zone || '') === (next.zone || '')
            && keys.every(function (key) { return (trip.pax[key] || 0) === (next.pax[key] || 0); });
        }
        if (trips.length && !trips.every(function (trip, i) { return sameTrip(b.trips[i], trip); })) body.trips = trips;
        pending = true; form.querySelector('[type=submit]').disabled = true; mount.querySelector('#edit-error').textContent = '';
        docs.upload().then(function (ids) { body.passport_documents = ids; return api('/v1/portal/bookings/' + encodeURIComponent(b.id), { method: 'PATCH', body: body }); })
          .then(function (updated) { docs.committed(); activeEdit = null; saved(updated); })
          .catch(function (e) { mount.querySelector('#edit-error').textContent = e.code === 'stale_version' ? t('edit_stale') : e.message; })
          .finally(function () { pending = false; var button = form.querySelector('[type=submit]'); if (button) button.disabled = false; });
      };
    }
    return {
      init: function (mount) { createDocs = docsWidget(mount); },
      upload: function () { return createDocs.upload(); },
      reset: function () { if (createDocs) createDocs.reset(); },
      refresh: function () { if (createDocs) createDocs.refresh(); },
      closeEdit: function () { return !activeEdit || activeEdit.close(); },
      committed: function () { createDocs.committed(); },
      edit: edit,
      docs: function (mount, b) { return docsWidget(mount, b.passport_documents, b.id); },
    };
  };
})();
