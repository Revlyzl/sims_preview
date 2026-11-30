/* ==========================================================================
   Daily checklist + work areas (inspections/checklist.blade.php).
   Pengawas fills OK / TDK / NA per area; areas are added while draft.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Insp = window.Insp, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;

    var SECTION_TITLES = {
        A: 'A. Inspeksi Lokasi Kerja',
        B: 'B. Inspeksi Peralatan Kerja',
        C: 'C. Inspeksi Tindakan Kerja'
    };

    function addAreaForm() {
        var forms = DB.where('hazard_forms', function (f) { return f.is_active; });
        var cards = forms.map(function (f) {
            var qn = DB.formQuestions(f.id, true).length;
            return '<label class="select-card" data-form-card>' +
                '<input type="checkbox" name="hazard_form_ids[]" value="' + f.id + '" style="accent-color:var(--brand);margin-top:2px">' +
                UI.formIcon(f) +
                '<div style="min-width:0"><div class="row wrap"><span class="bold">' + esc(f.form_name) + '</span><span class="chip chip-gray">' + qn + ' pertanyaan</span></div>' +
                '<div class="small muted mt-8" style="margin-top:2px">' + esc(f.description) + '</div></div></label>';
        }).join('');

        return '<form id="area-form" class="card-body stack" style="border-top:1px solid var(--gray-200);background:var(--gray-50)">' +
            '<div class="bold">Tambah Area Kerja</div>' +
            '<div class="form-grid">' +
            '<div class="field full"><label>Nama Area <span class="req">*</span></label><input class="input" name="area_name" placeholder="Workshop Tyre Bay 1" required></div>' +
            '<div class="field full"><label>Topik Toolbox Talk</label><input class="input" name="toolbox_talk_topic" placeholder="Opsional"></div>' +
            '<div class="field"><label>Jumlah Pekerja <span class="req">*</span></label><input class="input" type="number" min="1" name="worker_count" value="5"></div>' +
            '<div class="field"><label>Jam Inspeksi <span class="req">*</span></label><input class="input" type="time" name="inspection_time" value="07:00"></div>' +
            '<div class="field full"><label>Tingkat Risiko <span class="req">*</span></label><div class="toggle-group" data-risk-group>' +
            ['ST', 'T', 'S', 'R'].map(function (r) {
                return '<button type="button" class="toggle" data-risk="' + r + '" title="' + UI.RISK[r] + '">' + r + ' <span class="xs" style="font-weight:400">' + UI.RISK[r] + '</span></button>';
            }).join('') + '</div><input type="hidden" name="risk_level"></div>' +
            '</div>' +
            '<div class="field"><label>Formulir Hazard untuk Area Ini <span class="req">*</span></label><div class="grid grid-2">' + cards + '</div></div>' +
            '<div class="banner banner-red" id="area-error" hidden></div>' +
            '<div class="row end"><button type="button" class="btn" data-cancel-area>Batal</button>' +
            '<button type="submit" class="btn btn-primary" data-save-area disabled>Simpan Area</button></div>' +
            '</form>';
    }

    Router.add('/inspections/:id/checklist', function (ctx) {
        var s = DB.find('sessions', ctx.params.id);
        if (!s) return 404;
        var role = ctx.role;
        var areas = DB.areasOf(s.id);
        var area = areas.filter(function (a) { return a.id === ctx.query.area; })[0] || areas[0];
        var canEdit = Insp.canEditChecklist(s, role);
        var canAddArea = s.status === 'draft' && areas.length < Insp.MAX_AREAS && Insp.canCreate(role);

        var tabs = areas.map(function (a) {
            return '<a class="tab' + (area && a.id === area.id ? ' active' : '') + '" href="#/inspections/' + s.id + '/checklist?area=' + a.id + '">Area #' + a.area_number + ' — ' + esc(a.area_name) + ' ' + UI.risk(a.risk_level) + '</a>';
        }).join('');

        var banner = '';
        if (s.status === 'verified') {
            banner = '<div class="banner banner-gray">' + icon('lock', 16) + '<div><div class="b-title">Sesi terverifikasi</div>Checklist sudah final dan tidak dapat diubah.</div></div>';
        } else if (role === 'Inspector') {
            var firstVhs = area ? DB.vhsOfArea(area.id)[0] : null;
            banner = '<div class="banner banner-blue">' + icon('alert', 16) + '<div style="flex:1"><div class="b-title">Item checklist diisi oleh Pengawas</div>' +
                'Sebagai Inspector, Anda mengisi kolom CCC pada formulir hazard.</div>' +
                (firstVhs ? '<a class="btn btn-sm" href="#/inspections/' + s.id + '/hazard-forms/' + firstVhs.id + '">Buka formulir hazard (CCC)</a>' : '') + '</div>';
        } else if (!canEdit) {
            banner = '<div class="banner banner-amber">' + icon('lock', 16) + '<div><div class="b-title">Akses terbatas</div>Peran Anda hanya dapat melihat checklist.</div></div>';
        }

        var sections = '';
        if (area) {
            var map = Insp.checklistOf(area.id);
            var items = DB.activeChecklistItems();
            var bySec = {};
            items.forEach(function (i) { (bySec[i.section_code] = bySec[i.section_code] || []).push(i); });
            sections = Object.keys(bySec).sort().map(function (code) {
                var rows = bySec[code].map(function (i) {
                    var r = map[i.id] || {};
                    var btn = function (val, onCls) {
                        return '<button type="button" class="toggle' + (r.result === val ? ' ' + onCls : '') + '" data-item="' + i.id + '" data-val="' + val + '" data-on="' + onCls + '"' + (canEdit ? '' : ' disabled') + '>' + val + '</button>';
                    };
                    return '<div class="check-row" data-row="' + i.id + '"><div style="flex:1;min-width:0"><span class="num">' + code + i.item_number + '.</span>' + esc(i.item_label) +
                        '<div class="note"' + (r.result === 'TDK' ? '' : ' hidden') + '><input class="input" data-note="' + i.id + '" value="' + esc(r.note || '') + '" placeholder="Catatan untuk temuan TDK..."' + (canEdit ? '' : ' disabled') + '></div></div>' +
                        '<div class="toggle-group">' + btn('OK', 'on-green') + btn('TDK', 'on-red') + btn('NA', 'on-gray') + '</div></div>';
                }).join('');
                return '<div class="card"><div class="card-header"><div class="card-title">' + esc(SECTION_TITLES[code] || code + '. ' + bySec[code][0].section_name) + '</div>' +
                    '<span class="small muted" data-sec-count="' + code + '"></span></div>' + rows + '</div>';
            }).join('');

            var vhsList = DB.vhsOfArea(area.id).map(function (v) {
                var f = DB.find('hazard_forms', v.hazard_form_id), p = Insp.vhProgress(v);
                return '<a class="select-card" href="#/inspections/' + s.id + '/hazard-forms/' + v.id + '">' + UI.formIcon(f) +
                    '<div style="flex:1;min-width:0"><div class="bold">' + esc(f.form_name) + '</div><div class="small muted">CCC ' + p.ccc + '/' + p.total + ' · CCFV ' + p.ccfv + '/' + p.total + '</div></div>' + icon('arrowRight', 14) + '</a>';
            }).join('');

            sections += '<div class="row end mt-16"><a class="btn" href="#/inspections/' + s.id + '">Tutup</a>' +
                (canEdit ? '<button class="btn btn-primary" data-save-checklist>Simpan Area #' + area.area_number + '</button>'
                    : '<button class="btn" disabled>' + icon('lock', 13) + ' Terkunci</button>') + '</div>' +
                '<div class="card"><div class="card-header"><div class="card-title">Formulir Hazard Kendaraan (per Area)</div>' +
                '<a class="link small" href="#/inspections/' + s.id + '/hazard-forms">Lihat Semua →</a></div>' +
                '<div class="card-body grid grid-2">' + (vhsList || '<div class="muted small">Tidak ada formulir.</div>') + '</div></div>';
        }

        var html = window.InspUI.sessionHeader(s, { back: '#/inspections/' + s.id, backLabel: 'Kembali ke detail sesi' }) +
            '<div class="card"><div class="card-header"><div><div class="card-title">Area Kerja</div><div class="card-sub">' + areas.length + ' dari maksimum ' + Insp.MAX_AREAS + ' area</div></div>' +
            (canAddArea ? '<button class="btn btn-sm btn-primary" data-add-area>' + icon('plus', 13) + ' Tambah Area</button>' : '') + '</div>' +
            (tabs ? '<div class="tabs" style="padding:0 12px">' + tabs + '</div>' : '<div class="empty">Belum ada area kerja. Tambahkan area untuk mulai mengisi checklist.</div>') +
            '<div id="area-form-slot"></div></div>' +
            (banner ? '<div class="mt-16">' + banner + '</div>' : '') +
            (area ? '<div class="stack mt-16" id="checklist">' + sections + '</div>' : '');

        return {
            title: 'Checklist K3 Harian', subtitle: s.id + ' · ' + Insp.title(s), html: html,
            mount: function (root) {
                var slot = root.querySelector('#area-form-slot');

                function openAreaForm() {
                    slot.innerHTML = addAreaForm();
                    var form = slot.querySelector('#area-form');
                    var saveBtn = form.querySelector('[data-save-area]');
                    function sync() {
                        var picked = form.querySelectorAll('input[name="hazard_form_ids[]"]:checked').length;
                        saveBtn.disabled = picked === 0;
                        form.querySelectorAll('[data-form-card]').forEach(function (c) {
                            c.classList.toggle('selected', c.querySelector('input').checked);
                        });
                    }
                    form.addEventListener('change', sync);
                    UI.on(form, 'click', '[data-risk]', function (e, b) {
                        form.elements.risk_level.value = b.getAttribute('data-risk');
                        form.querySelectorAll('[data-risk]').forEach(function (x) { x.classList.toggle('on-red', x === b); });
                    });
                    UI.on(form, 'click', '[data-cancel-area]', function () { slot.innerHTML = ''; });
                    form.addEventListener('submit', function (e) {
                        e.preventDefault();
                        var res = Insp.addArea(s, UI.formData(form));
                        if (res.error) {
                            var err = form.querySelector('#area-error');
                            err.textContent = res.error;
                            err.hidden = false;
                            return;
                        }
                        UI.toast('Area #' + res.area_number + ' ditambahkan.');
                        Router.go('/inspections/' + s.id + '/checklist?area=' + res.id);
                    });
                    form.elements.area_name.focus();
                }

                UI.on(root, 'click', '[data-add-area]', openAreaForm);
                if (!areas.length && canAddArea) openAreaForm();

                var list = root.querySelector('#checklist');
                if (!list || !area) return;

                function counts() {
                    list.querySelectorAll('[data-sec-count]').forEach(function (el) {
                        var card = el.closest('.card');
                        var total = card.querySelectorAll('[data-row]').length;
                        var done = card.querySelectorAll('[data-row] .toggle[class*="on-"]').length;
                        el.textContent = done + ' / ' + total + ' terisi';
                    });
                }
                counts();

                UI.on(list, 'click', '.toggle[data-item]', function (e, b) {
                    var row = b.closest('[data-row]');
                    var wasOn = b.className.indexOf('on-') !== -1;
                    row.querySelectorAll('.toggle').forEach(function (x) { x.classList.remove('on-green', 'on-red', 'on-gray'); });
                    if (!wasOn) b.classList.add(b.getAttribute('data-on'));
                    row.querySelector('.note').hidden = !(b.getAttribute('data-val') === 'TDK' && !wasOn);
                    counts();
                });

                UI.on(list, 'click', '[data-save-checklist]', function () {
                    var entries = [];
                    list.querySelectorAll('[data-row]').forEach(function (row) {
                        var on = row.querySelector('.toggle[class*="on-"]');
                        entries.push({
                            item_id: row.getAttribute('data-row'),
                            result: on ? on.getAttribute('data-val') : null,
                            note: row.querySelector('[data-note]').value.trim()
                        });
                    });
                    var res = Insp.saveChecklist(s, role, area.id, entries);
                    if (res.error) return UI.toast(res.error, 'error');
                    UI.toast('Checklist Area #' + area.area_number + ' disimpan.');
                    Router.refresh();
                });
            }
        };
    }, { nav: 'inspections' });
})();
