/* ==========================================================================
   Daily K3 — list, "Mulai Sesi Inspeksi" drawer and session detail
   (inspections/index.blade.php, inspections/show.blade.php).
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Insp = window.Insp, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;
    var PER_PAGE = 20;

    /* ---------- Shared bits ---------- */

    function formChips(sessionId) {
        var seen = {}, chips = [];
        DB.vhsOfSession(sessionId).forEach(function (v) {
            if (seen[v.hazard_form_id]) return;
            seen[v.hazard_form_id] = true;
            var f = DB.find('hazard_forms', v.hazard_form_id);
            if (!f) return;
            var name = f.form_name.length > 18 ? f.form_name.slice(0, 18) + '…' : f.form_name;
            chips.push('<span class="chip" title="' + esc(f.form_name) + '">' + (f.icon_path ? '<img src="' + esc(f.icon_path) + '" alt="">' : '') + esc(name) + '</span>');
        });
        return chips.length ? '<div class="row wrap" style="gap:4px">' + chips.join('') + '</div>' : '<span class="muted">—</span>';
    }

    function actionButton(s, small) {
        var cls = small ? ' btn-sm' : '';
        var href = '#/inspections/' + s.id + '/verification';
        if (s.status === 'draft') return '<a class="btn btn-primary' + cls + '" href="' + href + '">Submit</a>';
        if (s.status === 'submitted') return '<a class="btn btn-success' + cls + '" href="' + href + '">Verifikasi</a>';
        return '<a class="btn' + cls + '" href="' + href + '">Tanda Tangan</a>';
    }

    /** Header card shared by session detail, checklist, hazard and verification pages. */
    function sessionHeader(s, opts) {
        opts = opts || {};
        var areas = DB.areasOf(s.id);
        var shift = UI.SHIFTS[s.shift];
        return '<a class="link small" href="' + (opts.back || '#/inspections') + '">' + icon('arrowLeft', 12) + ' ' + esc(opts.backLabel || 'Kembali ke daftar sesi') + '</a>' +
            '<div class="card mt-8"><div class="card-body">' +
            '<div class="row between wrap mb-16"><div>' +
            '<div class="row wrap"><span class="mono small muted">' + esc(s.id) + '</span>' + UI.statusBadge(s.status) + '</div>' +
            '<div style="font-size:18px;font-weight:600;margin-top:4px">' + esc(opts.heading || ('Inspeksi ' + UI.fmtDate(s.inspection_date) + ' — Shift ' + shift.label)) + '</div></div>' +
            (opts.action || '') + '</div>' +
            '<div class="meta-grid">' +
            (opts.meta || [
                ['Departemen', '[CCN] ' + DB.deptName(s.department_id)],
                ['Kru', DB.crewName(s.crew_id)],
                ['Jam', s.start_time + ' – ' + s.end_time],
                ['Area Kerja', areas.length + ' / ' + Insp.MAX_AREAS + ' area'],
                ['Inspector', DB.userName(s.inspector_id)],
                ['Pengawas', DB.userName(s.supervisor_id)]
            ]).map(function (m) { return '<div><div class="k">' + esc(m[0]) + '</div><div class="v">' + esc(m[1]) + '</div></div>'; }).join('') +
            '</div></div></div>';
    }

    window.InspUI = { sessionHeader: sessionHeader, formChips: formChips };

    /* ---------- List ---------- */

    function filterSessions(q) {
        var search = (q.q || '').toLowerCase();
        return DB.all('sessions').filter(function (s) {
            if (q.from && s.inspection_date < q.from) return false;
            if (q.to && s.inspection_date > q.to) return false;
            if (q.shift && s.shift !== q.shift) return false;
            if (q.status && s.status !== q.status) return false;
            if (search) {
                var hay = (s.id + ' ' + DB.userName(s.inspector_id) + ' ' + DB.deptName(s.department_id)).toLowerCase();
                if (hay.indexOf(search) === -1) return false;
            }
            return true;
        }).sort(function (a, b) {
            return (b.inspection_date + b.created_at).localeCompare(a.inspection_date + a.created_at);
        });
    }

    function toQuery(obj) {
        var parts = [];
        Object.keys(obj).forEach(function (k) { if (obj[k]) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])); });
        return parts.length ? '?' + parts.join('&') : '';
    }

    Router.add('/inspections', function (ctx) {
        var q = ctx.query;
        var rows = filterSessions(q);
        var page = Math.max(1, parseInt(q.page || '1', 10));
        var slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);

        var tr = slice.map(function (s) {
            var insp = DB.find('users', s.inspector_id);
            var areas = DB.areasOf(s.id).length;
            return '<tr><td class="mono small">' + esc(s.id) + '</td>' +
                '<td><div>' + UI.fmtDate(s.inspection_date, true) + '</div><div class="xs muted">Shift ' + UI.SHIFTS[s.shift].label + ' · ' + s.start_time + '–' + s.end_time + '</div></td>' +
                '<td>' + UI.person(insp, { badge: false }) + '</td>' +
                '<td class="nowrap">' + areas + ' area</td>' +
                '<td>' + UI.risk(DB.highestRisk(s.id)) + '</td>' +
                '<td style="max-width:260px">' + formChips(s.id) + '</td>' +
                '<td>' + UI.statusBadge(s.status) + '</td>' +
                '<td><div class="row"><a class="btn btn-sm" href="#/inspections/' + s.id + '">Lihat</a>' + actionButton(s, true) + '</div></td></tr>';
        }).join('');

        var cards = slice.map(function (s) {
            return '<div class="m-item"><div class="row between"><span class="mono small">' + esc(s.id) + '</span>' + UI.statusBadge(s.status) + '</div>' +
                '<div class="bold mt-8">' + UI.fmtDate(s.inspection_date, true) + ' · Shift ' + UI.SHIFTS[s.shift].label + '</div>' +
                '<div class="small muted">' + esc(DB.userName(s.inspector_id)) + ' · ' + DB.areasOf(s.id).length + ' area · ' + UI.risk(DB.highestRisk(s.id)) + '</div>' +
                '<div class="row mt-8"><a class="btn btn-sm" href="#/inspections/' + s.id + '">Lihat</a>' + actionButton(s, true) + '</div></div>';
        }).join('');

        var html =
            '<div class="row between wrap mb-16"><div><div class="bold">Daftar Sesi Inspeksi</div><div class="small muted">' + rows.length + ' sesi ditemukan</div></div>' +
            (Insp.canCreate(ctx.role) ? '<button class="btn btn-primary" data-new-session>' + icon('plus', 14) + ' Mulai Sesi Inspeksi</button>' : '') + '</div>' +
            '<div class="card">' +
            '<form class="filter-bar" id="filter">' +
            '<div class="field"><label>Cari</label><input class="input" name="q" value="' + esc(q.q || '') + '" placeholder="ID sesi, inspector, departemen..."></div>' +
            '<div class="field"><label>Dari Tanggal</label><input class="input" type="date" name="from" value="' + esc(q.from || '') + '"></div>' +
            '<div class="field"><label>Sampai Tanggal</label><input class="input" type="date" name="to" value="' + esc(q.to || '') + '"></div>' +
            '<div class="field"><label>Shift</label><select class="select" name="shift">' + UI.options(Object.keys(UI.SHIFTS).map(function (k) { return { v: k, l: UI.SHIFTS[k].label }; }), 'v', 'l', q.shift, 'Semua') + '</select></div>' +
            '<div class="field"><label>Status</label><select class="select" name="status">' + UI.options([{ v: 'draft', l: 'Draft' }, { v: 'submitted', l: 'Pending' }, { v: 'verified', l: 'Verified' }], 'v', 'l', q.status, 'Semua') + '</select></div>' +
            '<div class="row"><button class="btn btn-dark" type="submit">' + icon('filter', 13) + ' Filter</button><a class="btn" href="#/inspections">Reset</a></div>' +
            '</form>' +
            '<div class="table-wrap d-table" style="border-top:1px solid var(--gray-200)">' +
            (slice.length ? '<table class="table"><thead><tr><th>ID Sesi</th><th>Tanggal &amp; Shift</th><th>Inspector</th><th>Area</th><th>Risiko</th><th>Hazard Form</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + tr + '</tbody></table>'
                : '<div class="empty">Belum ada sesi inspeksi.</div>') +
            '</div>' +
            '<div class="m-list" style="border-top:1px solid var(--gray-200)">' + (cards || '<div class="empty">Belum ada sesi inspeksi.</div>') + '</div>' +
            UI.pagination(rows.length, page, PER_PAGE) +
            '</div>';

        return {
            title: 'Daily K3 Checklist', subtitle: 'Form Inspeksi K3 Harian', html: html,
            mount: function (root) {
                root.querySelector('#filter').addEventListener('submit', function (e) {
                    e.preventDefault();
                    location.hash = '#/inspections' + toQuery(UI.formData(e.target));
                });
                UI.on(root, 'click', '[data-page]', function (e, el) {
                    var nq = Object.assign({}, q, { page: el.getAttribute('data-page') });
                    location.hash = '#/inspections' + toQuery(nq);
                });
                UI.on(root, 'click', '[data-new-session]', function () { openCreateDrawer(ctx); });
                if (q.new === '1' && Insp.canCreate(ctx.role)) openCreateDrawer(ctx);
            }
        };
    }, { nav: 'inspections' });

    /* ---------- Create drawer ---------- */

    function openCreateDrawer(ctx) {
        var role = ctx.role, user = ctx.user;
        var depts = DB.all('departments');
        var defaultDept = (user.department_ids || [])[0] || depts[0].id;
        var inspectors = DB.usersByRole('Inspector');

        var selfBox = function (label) {
            return '<div class="field"><label>' + label + '</label><div class="readonly-box">' + UI.person(user) + '</div></div>';
        };
        var inspectorSelect = '<div class="field"><label>Inspector <span class="req">*</span></label><select class="select" name="inspector_id">' +
            UI.options(inspectors, 'id', function (u) { return u.full_name + ' (' + u.employee_id + ')'; }, '', '— Pilih Inspector —') + '</select></div>';

        var roleBlock;
        if (role === 'Inspector') roleBlock = selfBox('Inspector');
        else if (role === 'Supervisor') roleBlock = selfBox('Pengawas') + inspectorSelect;
        else roleBlock =
            '<div class="field"><label>Memulai sebagai</label><div class="seg">' +
            '<button type="button" class="active" data-as="inspector">Inspector</button><button type="button" data-as="supervisor">Pengawas</button></div>' +
            '<input type="hidden" name="initiate_as" value="inspector"></div>' +
            '<div data-as-block="inspector">' + selfBox('Inspector') + '</div>' +
            '<div data-as-block="supervisor" hidden>' + selfBox('Pengawas') + '<div class="mt-16">' + inspectorSelect + '</div></div>';

        var body =
            '<form id="create-form" class="stack">' +
            '<div class="form-grid">' +
            '<div class="field"><label>Tanggal <span class="req">*</span></label><input class="input" type="date" name="inspection_date" value="' + UI.today() + '" required></div>' +
            '<div class="field"><label>Shift <span class="req">*</span></label><select class="select" name="shift">' +
            UI.options(Object.keys(UI.SHIFTS).map(function (k) { return { v: k, l: UI.SHIFTS[k].label + ' (' + UI.SHIFTS[k].start + '–' + UI.SHIFTS[k].end + ')' }; }), 'v', 'l', 'pagi') + '</select></div>' +
            '<div class="field"><label>Mulai Jam <span class="req">*</span></label><input class="input" type="time" name="start_time" value="07:00"></div>' +
            '<div class="field"><label>Selesai Jam <span class="req">*</span></label><input class="input" type="time" name="end_time" value="16:00"></div>' +
            '<div class="field"><label>Departemen <span class="req">*</span></label><select class="select" name="department_id">' +
            UI.options(depts, 'id', function (d) { return '[CCN] ' + d.department_name; }, defaultDept) + '</select></div>' +
            '<div class="field"><label>Kru</label><select class="select" name="crew_id"></select></div>' +
            '</div>' + roleBlock +
            '<div class="banner banner-red" id="create-error" hidden></div>' +
            '</form>';

        UI.drawer({
            title: 'Mulai Sesi Inspeksi',
            body: body,
            footer: '<button class="btn" data-close>Batal</button><button class="btn btn-primary" data-submit>Mulai Isi Formulir ' + icon('arrowRight', 13) + '</button>',
            onMount: function (el, api) {
                var form = el.querySelector('#create-form');
                function fillCrews() {
                    var did = form.elements.department_id.value;
                    var crews = DB.where('crews', function (c) { return c.department_id === did && c.active; });
                    var myCrew = (user.crew_ids || [])[0];
                    form.elements.crew_id.innerHTML = UI.options(crews, 'id', 'crew_name', myCrew, '— Tanpa kru —');
                }
                fillCrews();
                form.elements.department_id.addEventListener('change', fillCrews);
                form.elements.shift.addEventListener('change', function () {
                    var s = UI.SHIFTS[form.elements.shift.value];
                    form.elements.start_time.value = s.start;
                    form.elements.end_time.value = s.end;
                });
                UI.on(el, 'click', '[data-as]', function (e, b) {
                    var as = b.getAttribute('data-as');
                    el.querySelectorAll('[data-as]').forEach(function (x) { x.classList.toggle('active', x === b); });
                    form.elements.initiate_as.value = as;
                    el.querySelectorAll('[data-as-block]').forEach(function (blk) {
                        var show = blk.getAttribute('data-as-block') === as;
                        blk.hidden = !show;
                        blk.querySelectorAll('select').forEach(function (s) { s.disabled = !show; });
                    });
                });
                el.querySelectorAll('[data-as-block="supervisor"] select').forEach(function (s) { s.disabled = true; });

                el.querySelector('[data-submit]').addEventListener('click', function () {
                    var res = Insp.create(user, role, UI.formData(form));
                    if (res.error) {
                        var err = el.querySelector('#create-error');
                        err.textContent = res.error;
                        err.hidden = false;
                        return;
                    }
                    api.close();
                    UI.toast('Sesi ' + res.id + ' dibuat. Tambahkan area kerja untuk mulai mengisi.');
                    Router.go('/inspections/' + res.id + '/checklist');
                });
            }
        });
    }

    /* ---------- Session detail ---------- */

    Router.add('/inspections/:id', function (ctx) {
        var s = DB.find('sessions', ctx.params.id);
        if (!s) return 404;
        var areas = DB.areasOf(s.id);
        var role = ctx.role;

        var action;
        if (s.status === 'draft') action = '<a class="btn btn-primary" href="#/inspections/' + s.id + '/verification">' + icon('pen', 13) + ' Submit &amp; Tanda Tangan</a>';
        else if (s.status === 'submitted') action = '<a class="btn btn-success" href="#/inspections/' + s.id + '/verification">' + icon('check', 13) + ' Verifikasi Sesi</a>';
        else action = '<a class="btn btn-success" href="#/inspections/' + s.id + '/verification">' + icon('check', 13) + ' Lihat Verifikasi</a>';

        var items = DB.activeChecklistItems();
        var filled = DB.where('checklist_responses', function (r) { return r.session_id === s.id; }).length;

        var areaBlocks = areas.map(function (a) {
            var forms = DB.vhsOfArea(a.id).map(function (v) {
                var f = DB.find('hazard_forms', v.hazard_form_id);
                var p = Insp.vhProgress(v);
                return '<div class="select-card" style="cursor:default">' + UI.formIcon(f) +
                    '<div style="flex:1;min-width:0"><div class="bold">' + esc(f.form_name) + '</div>' +
                    '<div class="small muted">' + esc(f.description) + '</div>' +
                    '<div class="row wrap mt-8"><span class="chip chip-gray">' + p.total + ' pertanyaan</span>' +
                    '<span class="chip" style="background:var(--brand-light);color:var(--brand)">CCC ' + p.ccc + '/' + p.total + '</span>' +
                    '<span class="chip" style="background:var(--green-light);color:var(--green-dark)">CCFV ' + p.ccfv + '/' + p.total + '</span></div></div>' +
                    '<div><a class="btn btn-sm" href="#/inspections/' + s.id + '/hazard-forms/' + v.id + '">Isi Formulir</a></div></div>';
            }).join('');
            return '<div class="card"><div class="card-header"><div><div class="card-title">Area #' + a.area_number + ' — ' + esc(a.area_name) + '</div>' +
                '<div class="card-sub">' + a.worker_count + ' pekerja · Jam ' + esc(a.inspection_time) + (a.toolbox_talk_topic ? ' · Toolbox: ' + esc(a.toolbox_talk_topic) : '') + '</div></div>' + UI.risk(a.risk_level) + '</div>' +
                '<div class="card-body stack">' + (forms || '<div class="muted small">Tidak ada formulir hazard.</div>') + '</div></div>';
        }).join('');

        var html = sessionHeader(s, { action: action }) +
            '<div class="card"><div class="card-body row between wrap">' +
            '<div class="row"><div class="form-icon placeholder">' + icon('checkSquare', 20) + '</div><div><div class="bold">Form Inspeksi K3 Harian</div>' +
            '<div class="small muted">' + items.length + ' item, seksi A/B/C · ' + filled + ' / ' + items.length * areas.length + ' respon terisi</div></div></div>' +
            '<a class="btn btn-primary" href="#/inspections/' + s.id + '/checklist">Isi Checklist</a></div></div>' +
            '<div class="section-title">Formulir Hazard per Area <a class="link small" href="#/inspections/' + s.id + '/hazard-forms">Lihat Semua →</a></div>' +
            (areaBlocks ? '<div class="stack">' + areaBlocks + '</div>' :
                '<div class="card empty">Belum ada area kerja. ' + (s.status === 'draft' ? '<a class="link" href="#/inspections/' + s.id + '/checklist">Tambah area</a>' : '') + '</div>');

        return { title: 'Detail Sesi ' + s.id, subtitle: Insp.title(s), html: html, role: role };
    }, { nav: 'inspections' });
})();
