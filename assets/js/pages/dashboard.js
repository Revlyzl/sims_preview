/* ==========================================================================
   Dashboard — DashboardController@index.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Insp = window.Insp;
    var esc = UI.esc;

    function sessionsOn(date) {
        return DB.where('sessions', function (s) { return s.inspection_date === date; });
    }

    function responsesIn(sessionIds) {
        var set = {};
        sessionIds.forEach(function (id) { set[id] = true; });
        return DB.where('checklist_responses', function (r) { return set[r.session_id]; });
    }

    function compliance(rows) {
        var ok = 0, tdk = 0;
        rows.forEach(function (r) { if (r.result === 'OK') ok++; else if (r.result === 'TDK') tdk++; });
        return ok + tdk ? Math.round(ok / (ok + tdk) * 100) : null;
    }

    function lastWeekIds() {
        // Monday–Sunday of the previous week.
        var d = new Date(); d.setHours(0, 0, 0, 0);
        var dow = (d.getDay() + 6) % 7; // Monday = 0
        var start = new Date(d); start.setDate(d.getDate() - dow - 7);
        var end = new Date(start); end.setDate(start.getDate() + 6);
        var a = UI.ymd(start), b = UI.ymd(end);
        return DB.where('sessions', function (s) { return s.inspection_date >= a && s.inspection_date <= b; })
            .map(function (s) { return s.id; });
    }

    function sessionCard(s) {
        var areas = DB.areasOf(s.id);
        var rows = '';
        if (areas.length) {
            var map = Insp.checklistOf(areas[0].id);
            var items = DB.activeChecklistItems().filter(function (i) { return map[i.id]; }).slice(0, 4);
            rows = items.map(function (i) {
                var r = map[i.id];
                return '<div class="sc-row"><span class="dot dot-' + r.result + '"></span><span class="truncate">' + esc(i.item_label) + '</span>' +
                    '<span class="code" style="color:' + (r.result === 'OK' ? 'var(--green-dark)' : r.result === 'TDK' ? 'var(--brand)' : 'var(--gray-600)') + '">' + r.result + '</span></div>';
            }).join('');
        }
        if (!rows) rows = '<div class="muted small" style="padding:8px 0">Belum ada item checklist yang diisi.</div>';
        return '<a class="card session-card" href="#/inspections/' + s.id + '" style="display:block">' +
            '<div class="card-header"><div style="min-width:0"><div class="card-title truncate">' + esc(Insp.title(s)) + '</div>' +
            '<div class="card-sub">' + UI.fmtDate(s.inspection_date) + ' · ' + esc(DB.userName(s.inspector_id)) + '</div></div>' + UI.statusBadge(s.status) + '</div>' +
            '<div class="card-body" style="padding:8px 18px">' + rows + '</div></a>';
    }

    window.Router.add('/dashboard', function () {
        var today = UI.today();
        var y = new Date(); y.setDate(y.getDate() - 1);
        var todays = sessionsOn(today), yest = sessionsOn(UI.ymd(y));

        var diff = todays.length - yest.length;
        var sessMeta = diff === 0 ? 'sama dengan kemarin' : (diff > 0 ? '+' : '') + diff + ' dari kemarin';

        var todayIds = todays.map(function (s) { return s.id; });
        var todayResp = responsesIn(todayIds);
        var tdk = todayResp.filter(function (r) { return r.result === 'TDK'; });
        var unresolved = tdk.filter(function (r) { return !r.note; }).length;

        var comp = compliance(todayResp);
        var compLast = compliance(responsesIn(lastWeekIds()));
        var compMeta = comp === null ? 'belum ada data hari ini'
            : compLast === null ? 'tidak ada data minggu lalu'
                : (comp >= compLast ? '↑ ' : '↓ ') + Math.abs(comp - compLast) + '% dari minggu lalu';

        var areasToday = DB.where('work_areas', function (a) { return todayIds.indexOf(a.session_id) !== -1; });
        var st = areasToday.filter(function (a) { return a.risk_level === 'ST'; }).length;
        var t = areasToday.filter(function (a) { return a.risk_level === 'T'; }).length;

        var latest = DB.all('sessions').slice().sort(function (a, b) {
            return (b.inspection_date + b.created_at).localeCompare(a.inspection_date + a.created_at);
        }).slice(0, 2);

        var stale = DB.where('sessions', function (s) {
            return s.status !== 'verified' && UI.daysBetween(s.inspection_date, today) >= 3;
        }).sort(function (a, b) { return a.inspection_date.localeCompare(b.inspection_date); }).slice(0, 20);

        var staleRows = stale.map(function (s) {
            var days = UI.daysBetween(s.inspection_date, today);
            var color = days >= 7 ? 'var(--brand)' : days >= 5 ? '#D35400' : 'var(--gray-800)';
            var pj = s.status === 'draft' ? ['Inspector', s.inspector_id] : ['Pengawas', s.supervisor_id];
            return '<tr><td><a class="link" href="#/inspections/' + s.id + '">' + UI.fmtDate(s.inspection_date, true) + '</a><div class="xs muted">' + UI.SHIFTS[s.shift].label + '</div></td>' +
                '<td>' + esc(DB.deptName(s.department_id)) + '<div class="xs muted">' + esc(DB.crewName(s.crew_id)) + '</div></td>' +
                '<td>' + esc(DB.userName(s.inspector_id)) + '</td><td>' + esc(DB.userName(s.supervisor_id)) + '</td>' +
                '<td>' + UI.statusBadge(s.status) + '</td>' +
                '<td class="bold nowrap" style="color:' + color + '">' + days + ' hari</td>' +
                '<td><span class="xs muted">' + pj[0] + '</span><div>' + esc(DB.userName(pj[1])) + '</div></td></tr>';
        }).join('');

        var html =
            '<div class="grid grid-4">' +
            UI.infoCard({ label: 'Sesi Hari Ini', value: todays.length, unit: 'sesi', meta: esc(sessMeta), accent: 'var(--brand)' }) +
            UI.infoCard({ label: 'Temuan TDK', value: tdk.length, unit: 'item', meta: unresolved + ' belum ditindaklanjuti', accent: 'var(--yellow)' }) +
            UI.infoCard({ label: 'Tingkat Kepatuhan', value: comp === null ? '—' : comp, unit: comp === null ? '' : '%', meta: esc(compMeta), accent: 'var(--green)' }) +
            UI.infoCard({ label: 'Risiko Tinggi', value: st + t, unit: 'area', meta: 'ST: ' + st + ' area, T: ' + t + ' area', accent: 'var(--blue)' }) +
            '</div>' +
            '<div class="section-title">Sesi Terbaru <a class="link small" href="#/inspections">Lihat semua →</a></div>' +
            '<div class="grid grid-2">' + (latest.length ? latest.map(sessionCard).join('') : '<div class="card empty">Belum ada sesi.</div>') + '</div>' +
            '<div class="section-title">Sesi Tertunda Verifikasi <span class="xs muted" style="font-weight:400">≥ 3 hari belum terverifikasi</span></div>' +
            '<div class="card"><div class="table-wrap">' +
            (stale.length
                ? '<table class="table"><thead><tr><th>Tanggal · Shift</th><th>Departemen / Crew</th><th>Inspector</th><th>Pengawas</th><th>Status</th><th>Tertahan</th><th>Penanggung Jawab</th></tr></thead><tbody>' + staleRows + '</tbody></table>'
                : '<div class="empty">Tidak ada sesi tertunda. Bagus!</div>') +
            '</div></div>';

        return { title: 'Dashboard', subtitle: UI.DAYS[new Date().getDay()] + ', ' + UI.fmtDate(today), html: html };
    }, { nav: 'dashboard' });
})();
