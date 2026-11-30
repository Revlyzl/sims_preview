/* ==========================================================================
   History (HistoryController, history/index.blade.php).
   Admin & Supervisor see everything; others only their own sessions.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;
    var PER_PAGE = 20;

    function toQuery(obj) {
        var parts = [];
        Object.keys(obj).forEach(function (k) { if (obj[k]) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])); });
        return parts.length ? '?' + parts.join('&') : '';
    }

    function dailyRows(q, user, full) {
        var search = (q.q || '').toLowerCase();
        return DB.all('sessions').filter(function (s) {
            if (!full && s.inspector_id !== user.id && s.supervisor_id !== user.id) return false;
            if (q.from && s.inspection_date < q.from) return false;
            if (q.to && s.inspection_date > q.to) return false;
            if (q.status && s.status !== q.status) return false;
            if (q.shift && s.shift !== q.shift) return false;
            if (q.dept && s.department_id !== q.dept) return false;
            if (q.crew && s.crew_id !== q.crew) return false;
            if (q.inspector && s.inspector_id !== q.inspector) return false;
            if (search && (s.id + ' ' + DB.userName(s.inspector_id) + ' ' + DB.userName(s.supervisor_id) + ' ' + DB.deptName(s.department_id)).toLowerCase().indexOf(search) === -1) return false;
            return true;
        }).sort(function (a, b) { return (b.inspection_date + b.created_at).localeCompare(a.inspection_date + a.created_at); });
    }

    function weeklyRows(q, user, full) {
        var search = (q.q || '').toLowerCase();
        return DB.all('weekly_sessions').filter(function (w) {
            var ids = window.Weekly.inspectorIds(w);
            if (!full && w.area_owner_user_id !== user.id && ids.indexOf(user.id) === -1) return false;
            var first = w.year + '-' + (w.month < 10 ? '0' : '') + w.month + '-01';
            if (q.from && first < q.from.slice(0, 7) + '-01') return false;
            if (q.to && first > q.to) return false;
            if (q.status && w.status !== q.status) return false;
            if (q.inspector && ids.indexOf(q.inspector) === -1) return false;
            if (search && (w.id + ' ' + w.area_inspeksi + ' ' + DB.userName(w.area_owner_user_id)).toLowerCase().indexOf(search) === -1) return false;
            return true;
        }).sort(function (a, b) { return (b.year * 100 + b.month) - (a.year * 100 + a.month); });
    }

    Router.add('/history', function (ctx) {
        var q = ctx.query;
        var type = q.type === 'weekly' ? 'weekly' : 'daily';
        var full = ctx.role === 'Admin' || ctx.role === 'Supervisor';
        var rows = type === 'daily' ? dailyRows(q, ctx.user, full) : weeklyRows(q, ctx.user, full);
        var page = Math.max(1, parseInt(q.page || '1', 10));
        var slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);

        var activeFilters = ['q', 'from', 'to', 'status', 'shift', 'dept', 'crew', 'inspector'].filter(function (k) { return q[k]; }).length;
        var statuses = type === 'daily'
            ? [{ v: 'draft', l: 'Draft' }, { v: 'submitted', l: 'Pending' }, { v: 'verified', l: 'Verified' }]
            : [{ v: 'draft', l: 'Draft' }, { v: 'submitted', l: 'Pending' }, { v: 'closed', l: 'Closed' }];

        var filterPanel =
            '<form id="hist-filter" class="card-body" style="border-bottom:1px solid var(--gray-200);background:var(--gray-50)"' + (q.open || activeFilters ? '' : ' hidden') + '>' +
            '<input type="hidden" name="type" value="' + type + '">' +
            '<div class="grid grid-4">' +
            '<div class="field"><label>Cari</label><input class="input" name="q" value="' + esc(q.q || '') + '" placeholder="ID, nama, area..."></div>' +
            '<div class="field"><label>Tanggal mulai</label><input class="input" type="date" name="from" value="' + esc(q.from || '') + '"></div>' +
            '<div class="field"><label>Tanggal akhir</label><input class="input" type="date" name="to" value="' + esc(q.to || '') + '"></div>' +
            '<div class="field"><label>Status</label><select class="select" name="status">' + UI.options(statuses, 'v', 'l', q.status, 'Semua') + '</select></div>' +
            (type === 'daily'
                ? '<div class="field"><label>Shift</label><select class="select" name="shift">' + UI.options(Object.keys(UI.SHIFTS).map(function (k) { return { v: k, l: UI.SHIFTS[k].label }; }), 'v', 'l', q.shift, 'Semua') + '</select></div>' +
                '<div class="field"><label>Departemen</label><select class="select" name="dept">' + UI.options(DB.all('departments'), 'id', 'department_name', q.dept, 'Semua') + '</select></div>' +
                '<div class="field"><label>Kru</label><select class="select" name="crew">' + UI.options(DB.all('crews'), 'id', function (c) { return c.crew_name + ' — ' + DB.deptName(c.department_id); }, q.crew, 'Semua') + '</select></div>'
                : '') +
            '<div class="field"><label>Inspector</label><select class="select" name="inspector">' + UI.options(DB.usersByRole('Inspector'), 'id', 'full_name', q.inspector, 'Semua') + '</select></div>' +
            '</div><div class="row end mt-16"><a class="btn" href="#/history?type=' + type + '&open=1">Reset</a><button class="btn btn-dark" type="submit">Terapkan Filter</button></div></form>';

        var table;
        if (type === 'daily') {
            table = slice.length ? '<table class="table"><thead><tr><th>ID</th><th>Tanggal &amp; Shift</th><th>Departemen</th><th>Inspector</th><th>Pengawas</th><th>Area</th><th>Risiko</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' +
                slice.map(function (s) {
                    return '<tr><td class="mono small">' + s.id + '</td><td>' + UI.fmtDate(s.inspection_date, true) + '<div class="xs muted">Shift ' + UI.SHIFTS[s.shift].label + '</div></td>' +
                        '<td>' + esc(DB.deptName(s.department_id)) + '<div class="xs muted">' + esc(DB.crewName(s.crew_id)) + '</div></td>' +
                        '<td>' + esc(DB.userName(s.inspector_id)) + '</td><td>' + esc(DB.userName(s.supervisor_id)) + '</td>' +
                        '<td>' + DB.areasOf(s.id).length + '</td><td>' + UI.risk(DB.highestRisk(s.id)) + '</td><td>' + UI.statusBadge(s.status) + '</td>' +
                        '<td><div class="row"><a class="btn btn-sm" href="#/inspections/' + s.id + '">Lihat</a><a class="btn btn-sm btn-ghost" href="#/inspections/' + s.id + '/verification">Detail</a></div></td></tr>';
                }).join('') + '</tbody></table>' : '<div class="empty">Tidak ada riwayat yang cocok.</div>';
        } else {
            table = slice.length ? '<table class="table"><thead><tr><th>ID</th><th>Periode</th><th>Area Inspeksi</th><th>Owner</th><th>Inspector W1–W4</th><th>Status</th><th></th></tr></thead><tbody>' +
                slice.map(function (w) {
                    return '<tr><td class="mono small">' + w.id + '</td><td class="nowrap">' + UI.MONTHS[w.month - 1] + ' ' + w.year + '</td><td class="bold">' + esc(w.area_inspeksi) + '</td>' +
                        '<td>' + esc(DB.userName(w.area_owner_user_id)) + '</td>' +
                        '<td class="xs">' + window.Weekly.inspectorIds(w).map(function (id, i) { return '<div><span class="muted">W' + (i + 1) + '</span> ' + esc(id ? DB.userName(id) : '—') + '</div>'; }).join('') + '</td>' +
                        '<td>' + UI.statusBadge(w.status) + '</td><td><a class="btn btn-sm" href="#/weekly-inspections/' + w.id + '">Lihat</a></td></tr>';
                }).join('') + '</tbody></table>' : '<div class="empty">Tidak ada riwayat yang cocok.</div>';
        }

        var html =
            (full ? '' : '<div class="banner banner-blue mb-16">' + icon('alert', 16) + '<div>Menampilkan riwayat sesi milik Anda saja. Hubungi Supervisor untuk akses penuh.</div></div>') +
            '<div class="card"><div class="card-header" style="padding-bottom:0;border-bottom:0">' +
            '<div class="tabs" style="border-bottom:0"><a class="tab' + (type === 'daily' ? ' active' : '') + '" href="#/history?type=daily">Daily K3</a>' +
            '<a class="tab' + (type === 'weekly' ? ' active' : '') + '" href="#/history?type=weekly">Weekly Inspection</a></div>' +
            '<button class="btn btn-sm" data-toggle-filter>' + icon('filter', 13) + ' Filter' + (activeFilters ? ' <span class="badge badge-red nodot">' + activeFilters + '</span>' : '') + '</button></div>' +
            '<div style="border-top:1px solid var(--gray-200)">' + filterPanel + '</div>' +
            '<div class="table-wrap">' + table + '</div>' +
            UI.pagination(rows.length, page, PER_PAGE) + '</div>';

        return {
            title: 'History', subtitle: rows.length + ' sesi ' + (type === 'daily' ? 'Daily K3' : 'Weekly Inspection'), html: html,
            mount: function (root) {
                var form = root.querySelector('#hist-filter');
                UI.on(root, 'click', '[data-toggle-filter]', function () { form.hidden = !form.hidden; });
                form.addEventListener('submit', function (e) {
                    e.preventDefault();
                    location.hash = '#/history' + toQuery(UI.formData(form));
                });
                UI.on(root, 'click', '[data-page]', function (e, el) {
                    location.hash = '#/history' + toQuery(Object.assign({}, q, { page: el.getAttribute('data-page') }));
                });
            }
        };
    }, { nav: 'history' });
})();
