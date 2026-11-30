/* ==========================================================================
   Weekly inspection (WeeklyInspectionsController, weekly/*.blade.php).
   One session per area per month; 4 weeks of Y/N answers.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;

    /* ---------- Rules ---------- */

    var Weekly = {
        inspectorIds: function (ws) {
            return [ws.inspector_minggu1_id, ws.inspector_minggu2_id, ws.inspector_minggu3_id, ws.inspector_minggu4_id];
        },
        activeItems: function () {
            var cats = {};
            DB.where('weekly_categories', function (c) { return c.is_active; }).forEach(function (c) { cats[c.id] = c; });
            return DB.where('weekly_items', function (i) { return i.is_active && cats[i.category_id]; });
        },
        responses: function (wsId, week) {
            var map = {};
            DB.where('weekly_responses', function (r) { return r.session_id === wsId && (!week || r.week_number === week); })
                .forEach(function (r) { map[r.item_id + '|' + r.week_number] = r; });
            return map;
        },
        answeredCount: function (ws, week) {
            var map = this.responses(ws.id, week);
            return this.activeItems().filter(function (i) { var r = map[i.id + '|' + week]; return r && r.answer; }).length;
        },
        validate: function (d, ignoreId) {
            if (!d.area_inspeksi) return 'Area inspeksi wajib diisi.';
            if (d.area_inspeksi.length > 120) return 'Area inspeksi maksimal 120 karakter.';
            if (!d.month || !d.year) return 'Bulan dan tahun wajib dipilih.';
            var dup = DB.first('weekly_sessions', function (w) {
                return w.id !== ignoreId && w.area_inspeksi.toLowerCase() === d.area_inspeksi.toLowerCase() && w.month === +d.month && w.year === +d.year;
            });
            if (dup) return 'Sesi mingguan untuk area & periode ini sudah ada.';
            return null;
        },
        payload: function (d) {
            return {
                area_inspeksi: d.area_inspeksi, month: +d.month, year: +d.year,
                area_owner_user_id: d.area_owner_user_id || null,
                inspector_minggu1_id: d.inspector_minggu1_id || null, inspector_minggu2_id: d.inspector_minggu2_id || null,
                inspector_minggu3_id: d.inspector_minggu3_id || null, inspector_minggu4_id: d.inspector_minggu4_id || null
            };
        },
        create: function (d) {
            var err = this.validate(d);
            if (err) return { error: err };
            var p = this.payload(d);
            p.pt_ccn = 'PT.CCN'; p.status = 'draft'; p.submitted_at = null; p.closed_at = null;
            return DB.insert('weekly_sessions', p);
        },
        update: function (ws, d) {
            if (ws.status === 'closed') return { error: 'Sesi yang sudah ditutup tidak dapat diubah.' };
            var err = this.validate(d, ws.id);
            if (err) return { error: err };
            return DB.update('weekly_sessions', ws.id, this.payload(d));
        },
        destroy: function (ws) {
            if (ws.status === 'closed') return { error: 'Sesi yang sudah ditutup tidak dapat dihapus.' };
            DB.removeWhere('weekly_responses', function (r) { return r.session_id === ws.id; });
            DB.remove('weekly_sessions', ws.id);
            return { ok: true };
        },
        saveWeek: function (ws, user, week, entries) {
            if (ws.status === 'closed') return { error: 'Sesi yang sudah ditutup tidak dapat diubah.' };
            var map = this.responses(ws.id, week);
            entries.forEach(function (e) {
                var row = map[e.item_id + '|' + week];
                var note = e.note || null;
                if (!e.answer && !note) { // empty rows are removed
                    if (row) DB.remove('weekly_responses', row.id);
                    return;
                }
                var patch = { answer: e.answer || null, note: note, answered_by: user.id, answered_at: new Date().toISOString() };
                if (row) DB.update('weekly_responses', row.id, patch);
                else DB.insert('weekly_responses', Object.assign({ session_id: ws.id, item_id: e.item_id, week_number: week }, patch));
            });
            return { ok: true };
        },
        submitIssues: function (ws) {
            var self = this, issues = [];
            var total = this.activeItems().length * 4, answered = 0;
            for (var w = 1; w <= 4; w++) answered += self.answeredCount(ws, w);
            if (answered < total) issues.push('Masih ada ' + (total - answered) + ' jawaban kosong dari ' + total + ' total (item × 4 minggu).');
            this.inspectorIds(ws).forEach(function (id, i) { if (!id) issues.push('Inspector Minggu ' + (i + 1) + ' belum dipilih.'); });
            return issues;
        },
        submit: function (ws) {
            if (ws.status !== 'draft') return { error: 'Hanya sesi draft yang dapat disubmit.' };
            var issues = this.submitIssues(ws);
            if (issues.length) return { error: issues[0] };
            DB.update('weekly_sessions', ws.id, { status: 'submitted', submitted_at: new Date().toISOString() });
            return { ok: true };
        },
        close: function (ws) {
            if (ws.status !== 'submitted') return { error: 'Hanya sesi yang sudah disubmit yang dapat ditutup.' };
            DB.update('weekly_sessions', ws.id, { status: 'closed', closed_at: new Date().toISOString() });
            return { ok: true };
        }
    };
    window.Weekly = Weekly;

    function period(ws) { return UI.MONTHS[ws.month - 1] + ' ' + ws.year; }

    /* ---------- Drawer (create / edit) ---------- */

    function openDrawer(ws) {
        var now = new Date();
        var users = DB.all('users').filter(function (u) { return u.active; }).sort(function (a, b) { return a.full_name.localeCompare(b.full_name); });
        var inspectors = DB.usersByRole('Inspector');
        var label = function (u) { return u.full_name + ' (' + u.employee_id + ')'; };
        var v = ws || { month: now.getMonth() + 1, year: now.getFullYear() };
        var years = [];
        for (var y = now.getFullYear() - 2; y <= now.getFullYear() + 1; y++) years.push(y);

        var weeks = [1, 2, 3, 4].map(function (n) {
            return '<div class="field"><label>Inspector Minggu ' + n + '</label><select class="select" name="inspector_minggu' + n + '_id">' +
                UI.options(inspectors, 'id', label, v['inspector_minggu' + n + '_id'], '— Belum ditugaskan —') + '</select></div>';
        }).join('');

        UI.drawer({
            title: ws ? 'Edit Sesi Mingguan' : 'Mulai Sesi Mingguan',
            body: '<form id="weekly-form" class="stack">' +
                '<div class="field"><label>Area Inspeksi <span class="req">*</span></label><input class="input" name="area_inspeksi" maxlength="120" value="' + esc(v.area_inspeksi || '') + '" placeholder="Workshop Maintenance Bay 1"></div>' +
                '<div class="form-grid"><div class="field"><label>Bulan <span class="req">*</span></label><select class="select" name="month">' +
                UI.options(UI.MONTHS.map(function (m, i) { return { v: i + 1, l: m }; }), 'v', 'l', v.month) + '</select></div>' +
                '<div class="field"><label>Tahun <span class="req">*</span></label><select class="select" name="year">' + UI.options(years, null, null, v.year) + '</select></div></div>' +
                '<div class="field"><label>Pemilik Area</label><select class="select" name="area_owner_user_id">' + UI.options(users, 'id', label, v.area_owner_user_id, '— Pilih —') + '</select></div>' +
                '<div class="form-grid">' + weeks + '</div>' +
                '<div class="banner banner-red" id="weekly-error" hidden></div></form>',
            footer: '<button class="btn" data-close>Batal</button><button class="btn btn-primary" data-save>' + (ws ? 'Simpan Perubahan' : 'Mulai Isi Form ' + icon('arrowRight', 13)) + '</button>',
            onMount: function (el, api) {
                el.querySelector('[data-save]').addEventListener('click', function () {
                    var d = UI.formData(el.querySelector('#weekly-form'));
                    var res = ws ? Weekly.update(ws, d) : Weekly.create(d);
                    if (res.error) {
                        var err = el.querySelector('#weekly-error');
                        err.textContent = res.error;
                        err.hidden = false;
                        return;
                    }
                    api.close();
                    UI.toast(ws ? 'Sesi mingguan diperbarui.' : 'Sesi mingguan ' + res.id + ' dibuat.');
                    if (ws) Router.refresh(); else Router.go('/weekly-inspections/' + res.id);
                });
            }
        });
    }

    /* ---------- List ---------- */

    Router.add('/weekly-inspections', function (ctx) {
        var now = new Date();
        var year = +(ctx.query.year || now.getFullYear());
        var month = ctx.query.month ? +ctx.query.month : '';
        var rows = DB.where('weekly_sessions', function (w) { return w.year === year && (!month || w.month === month); })
            .sort(function (a, b) { return b.month - a.month || a.area_inspeksi.localeCompare(b.area_inspeksi); });

        var years = [];
        for (var y = now.getFullYear() - 2; y <= now.getFullYear() + 1; y++) years.push(y);

        var tr = rows.map(function (w) {
            var ids = Weekly.inspectorIds(w);
            var assigned = ids.filter(Boolean).length;
            return '<tr><td class="mono small">' + w.id + '</td><td class="bold">' + esc(w.area_inspeksi) + '</td><td class="nowrap">' + period(w) + '</td>' +
                '<td>' + esc(DB.userName(w.area_owner_user_id)) + '</td>' +
                '<td><div class="xs" style="color:' + (assigned < 4 ? '#B9770E' : 'var(--green-dark)') + ';font-weight:600">' + assigned + '/4 ditugaskan</div>' +
                '<div class="xs muted">' + ids.map(function (id, i) { return 'M' + (i + 1) + ': ' + (id ? esc(DB.userName(id).split(' ')[0]) : '—'); }).join(' · ') + '</div></td>' +
                '<td>' + UI.statusBadge(w.status) + '</td><td><a class="btn btn-sm" href="#/weekly-inspections/' + w.id + '">Buka</a></td></tr>';
        }).join('');

        var html =
            '<div class="banner banner-amber mb-16">' + icon('alert', 16) + '<div><div class="b-title">Dalam Pengembangan</div>Modul Weekly Inspection masih dalam tahap pengembangan pada aplikasi asli.</div></div>' +
            '<div class="row between wrap mb-16"><div class="row">' +
            '<select class="select" id="f-year" style="width:auto">' + UI.options(years, null, null, year) + '</select>' +
            '<select class="select" id="f-month" style="width:auto">' + UI.options(UI.MONTHS.map(function (m, i) { return { v: i + 1, l: m }; }), 'v', 'l', month, 'Semua bulan') + '</select></div>' +
            '<button class="btn btn-primary" data-new>' + icon('plus', 14) + ' Mulai Sesi Mingguan</button></div>' +
            '<div class="card"><div class="table-wrap">' +
            (rows.length ? '<table class="table"><thead><tr><th>ID</th><th>Area Inspeksi</th><th>Periode</th><th>Pemilik Area</th><th>Inspector M1–M4</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + tr + '</tbody></table>'
                : '<div class="empty">Belum ada sesi mingguan untuk periode ini.</div>') + '</div></div>';

        return {
            title: 'Weekly Inspection', subtitle: 'Inspeksi mingguan per area', html: html,
            mount: function (root) {
                function apply() {
                    var m = root.querySelector('#f-month').value;
                    location.hash = '#/weekly-inspections?year=' + root.querySelector('#f-year').value + (m ? '&month=' + m : '');
                }
                root.querySelector('#f-year').addEventListener('change', apply);
                root.querySelector('#f-month').addEventListener('change', apply);
                UI.on(root, 'click', '[data-new]', function () { openDrawer(null); });
            }
        };
    }, { nav: 'weekly' });

    /* ---------- Detail ---------- */

    Router.add('/weekly-inspections/:id', function (ctx) {
        var ws = DB.find('weekly_sessions', ctx.params.id);
        if (!ws) return 404;
        var week = Math.min(4, Math.max(1, +(ctx.query.week || 1)));
        var editable = ws.status !== 'closed';
        var ids = Weekly.inspectorIds(ws);
        var items = Weekly.activeItems();
        var map = Weekly.responses(ws.id, week);

        var tabs = [1, 2, 3, 4].map(function (n) {
            var done = Weekly.answeredCount(ws, n);
            return '<a class="tab' + (n === week ? ' active' : '') + '" href="#/weekly-inspections/' + ws.id + '?week=' + n + '" style="flex-direction:column;align-items:flex-start;gap:0">' +
                '<span>Minggu ' + n + '</span><span class="sub">' + (ids[n - 1] ? esc(DB.userName(ids[n - 1])) : 'Belum ditugaskan') + ' · ' + done + '/' + items.length + '</span></a>';
        }).join('');

        var cats = DB.where('weekly_categories', function (c) { return c.is_active; }).sort(function (a, b) { return a.display_order - b.display_order; });
        var cards = cats.map(function (c) {
            var its = items.filter(function (i) { return i.category_id === c.id; }).sort(function (a, b) { return a.item_order - b.item_order; });
            if (!its.length) return '';
            return '<div class="card"><div class="card-header"><div class="card-title">' + esc(c.category_code) + '. ' + esc(c.category_name) + '</div><span class="xs muted">' + its.length + ' item</span></div>' +
                its.map(function (i) {
                    var r = map[i.id + '|' + week] || {};
                    var b = function (v, on) {
                        return '<button type="button" class="toggle' + (r.answer === v ? ' ' + on : '') + '" data-ans="' + v + '" data-on="' + on + '"' + (editable ? '' : ' disabled') + '>' + v + '</button>';
                    };
                    return '<div class="check-row" data-witem="' + i.id + '"><div style="flex:1;min-width:0"><span class="num">' + esc(i.ref) + '</span>' + esc(i.item_label) +
                        '<div class="note"' + (r.answer === 'N' || r.note ? '' : ' hidden') + '><input class="input" data-wnote value="' + esc(r.note || '') + '" placeholder="Catatan temuan / lokasi..."' + (editable ? '' : ' disabled') + '></div></div>' +
                        '<div class="toggle-group">' + b('Y', 'on-green') + b('N', 'on-red') +
                        '<button type="button" class="toggle" data-clear-ans title="Kosongkan"' + (editable ? '' : ' disabled') + '>×</button></div></div>';
                }).join('') + '</div>';
        }).join('');

        var actions = '';
        if (editable) actions += '<button class="btn btn-sm" data-edit>' + icon('pen', 12) + ' Edit</button><button class="btn btn-sm btn-danger-ghost" data-delete>Hapus</button>';
        if (ws.status === 'draft') actions += '<button class="btn btn-success" data-submit>' + icon('check', 13) + ' Submit Sesi</button>';
        if (ws.status === 'submitted') actions += '<button class="btn" style="background:#1E8449;border-color:#1E8449;color:#fff" data-close-session>' + icon('lock', 13) + ' Tutup Sesi</button>';

        var issues = ws.status === 'draft' ? Weekly.submitIssues(ws) : [];

        var html =
            '<a class="link small" href="#/weekly-inspections?year=' + ws.year + '">' + icon('arrowLeft', 12) + ' Kembali ke daftar</a>' +
            '<div class="card mt-8"><div class="card-body"><div class="row between wrap mb-16"><div>' +
            '<div class="row"><span class="mono small muted">' + ws.id + '</span>' + UI.statusBadge(ws.status) + '</div>' +
            '<div style="font-size:18px;font-weight:600;margin-top:4px">' + esc(ws.area_inspeksi) + ' — ' + period(ws) + '</div></div>' +
            '<div class="row wrap">' + actions + '</div></div>' +
            '<div class="meta-grid">' + [['Pemilik Area', DB.userName(ws.area_owner_user_id)], ['PT', ws.pt_ccn], ['Disubmit', UI.fmtDateTime(ws.submitted_at)], ['Ditutup', UI.fmtDateTime(ws.closed_at)]]
                .map(function (m) { return '<div><div class="k">' + m[0] + '</div><div class="v">' + esc(m[1]) + '</div></div>'; }).join('') +
            '</div></div></div>' +
            (issues.length ? '<div class="banner banner-amber mt-16">' + icon('alert', 16) + '<div><div class="b-title">Belum siap disubmit</div><ul>' + issues.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul></div></div>' : '') +
            (ws.status === 'closed' ? '<div class="banner banner-green mt-16">' + icon('lock', 16) + '<div><div class="b-title">Sesi ditutup</div>Sesi mingguan ini sudah final.</div></div>' : '') +
            '<div class="card mt-16"><div class="tabs" style="padding:0 12px">' + tabs + '</div></div>' +
            '<div class="stack mt-16" id="week">' + cards + '</div>' +
            (editable ? '<div class="row end mt-16"><button class="btn btn-primary" data-save-week>Simpan Minggu ' + week + '</button></div>' : '');

        return {
            title: 'Weekly Inspection', subtitle: ws.id + ' · ' + ws.area_inspeksi, html: html,
            mount: function (root) {
                var box = root.querySelector('#week');
                UI.on(box, 'click', '[data-ans]', function (e, b) {
                    var row = b.closest('[data-witem]');
                    row.querySelectorAll('[data-ans]').forEach(function (x) { x.classList.remove('on-green', 'on-red'); });
                    b.classList.add(b.getAttribute('data-on'));
                    if (b.getAttribute('data-ans') === 'N') row.querySelector('.note').hidden = false;
                });
                UI.on(box, 'click', '[data-clear-ans]', function (e, b) {
                    var row = b.closest('[data-witem]');
                    row.querySelectorAll('[data-ans]').forEach(function (x) { x.classList.remove('on-green', 'on-red'); });
                    row.querySelector('[data-wnote]').value = '';
                    row.querySelector('.note').hidden = true;
                });
                UI.on(root, 'click', '[data-save-week]', function () {
                    var entries = [];
                    box.querySelectorAll('[data-witem]').forEach(function (row) {
                        var on = row.querySelector('[data-ans][class*="on-"]');
                        entries.push({ item_id: row.getAttribute('data-witem'), answer: on ? on.getAttribute('data-ans') : null, note: row.querySelector('[data-wnote]').value.trim() });
                    });
                    var res = Weekly.saveWeek(ws, ctx.user, week, entries);
                    if (res.error) return UI.toast(res.error, 'error');
                    UI.toast('Minggu ' + week + ' disimpan.');
                    Router.refresh();
                });
                UI.on(root, 'click', '[data-submit]', function () {
                    var res = Weekly.submit(ws);
                    if (res.error) return UI.toast(res.error, 'error');
                    UI.toast('Sesi mingguan disubmit.');
                    Router.refresh();
                });
                UI.on(root, 'click', '[data-close-session]', function () {
                    UI.confirm({ title: 'Tutup sesi?', message: 'Sesi yang sudah ditutup tidak dapat diubah atau dihapus.', okText: 'Tutup Sesi', okClass: 'btn-success' })
                        .then(function (ok) {
                            if (!ok) return;
                            var res = Weekly.close(ws);
                            if (res.error) return UI.toast(res.error, 'error');
                            UI.toast('Sesi mingguan ditutup.');
                            Router.refresh();
                        });
                });
                UI.on(root, 'click', '[data-edit]', function () { openDrawer(ws); });
                UI.on(root, 'click', '[data-delete]', function () {
                    UI.confirm({ title: 'Hapus sesi?', message: 'Sesi ' + ws.id + ' beserta seluruh jawabannya akan dihapus.', okText: 'Hapus' })
                        .then(function (ok) {
                            if (!ok) return;
                            var res = Weekly.destroy(ws);
                            if (res.error) return UI.toast(res.error, 'error');
                            UI.toast('Sesi mingguan dihapus.');
                            Router.go('/weekly-inspections');
                        });
                });
            }
        };
    }, { nav: 'weekly' });
})();
