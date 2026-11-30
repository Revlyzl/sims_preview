/* ==========================================================================
   Supervisor verification report (ReportsController,
   App\Exports\SupervisorVerificationMonthSheet). One sheet per month, week
   blocks of Mon–Sat + INSPECTION + PJO, ✔ where a supervisor verified.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;

    var DAY_LABELS = ['S', 'S', 'R', 'K', 'J', 'S'];
    var MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var COLS_PER_WEEK = 8;

    function months(start, end) {
        var out = [];
        var cur = new Date(start.getFullYear(), start.getMonth(), 1);
        while (cur <= end) {
            var mStart = new Date(Math.max(cur, start));
            var mEndRaw = new Date(cur.getFullYear(), cur.getMonth() + 1, 0);
            var mEnd = new Date(Math.min(mEndRaw, end));
            out.push({ year: cur.getFullYear(), month: cur.getMonth() + 1, start: mStart, end: mEnd });
            cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
        }
        return out;
    }

    function weeks(m) {
        var res = [], idx = 1;
        var cursor = new Date(m.start);
        cursor.setDate(cursor.getDate() - ((cursor.getDay() + 6) % 7)); // Monday
        while (cursor <= m.end) {
            var days = [], has = false;
            for (var i = 0; i < 6; i++) {
                var d = new Date(cursor); d.setDate(cursor.getDate() + i);
                var inRange = d >= m.start && d <= m.end && d.getMonth() + 1 === m.month;
                days.push(inRange ? d : null);
                if (inRange) has = true;
            }
            if (has) res.push({ label: 'W' + (idx++), days: days });
            cursor.setDate(cursor.getDate() + 7);
        }
        return res;
    }

    function dataset(from, to) {
        var supervisors = DB.usersByRole('Supervisor');
        var map = {};
        DB.where('sessions', function (s) {
            return s.status === 'verified' && s.supervisor_id && s.inspection_date >= from && s.inspection_date <= to;
        }).forEach(function (s) {
            (map[s.supervisor_id] = map[s.supervisor_id] || {})[s.inspection_date] = true;
        });
        return { supervisors: supervisors, map: map };
    }

    /** Array-of-arrays + merges for one month sheet, mirroring the PHP layout. */
    function sheetData(m, ds) {
        var ws = weeks(m);
        var totalCols = 1 + ws.length * COLS_PER_WEEK;
        var blank = function () { var r = []; for (var i = 0; i < totalCols; i++) r.push(''); return r; };
        var rows = [blank(), blank(), blank(), blank(), blank()];
        var merges = [{ s: { r: 0, c: 0 }, e: { r: 0, c: totalCols - 1 } }, { s: { r: 2, c: 0 }, e: { r: 4, c: 0 } }];
        rows[0][0] = 'RECORD SAP SnM ' + MONTHS_EN[m.month - 1].toUpperCase() + ' ' + m.year;
        rows[2][0] = 'Nama (Peran)';
        ws.forEach(function (w, wi) {
            var c0 = 1 + wi * COLS_PER_WEEK;
            rows[2][c0] = w.label;
            merges.push({ s: { r: 2, c: c0 }, e: { r: 2, c: c0 + COLS_PER_WEEK - 1 } });
            for (var i = 0; i < 6; i++) {
                rows[3][c0 + i] = DAY_LABELS[i];
                rows[4][c0 + i] = w.days[i] ? String(w.days[i].getDate()) : '';
            }
            rows[3][c0 + 6] = 'INSPECTION';
            rows[3][c0 + 7] = 'PJO';
            merges.push({ s: { r: 3, c: c0 + 6 }, e: { r: 4, c: c0 + 6 } }, { s: { r: 3, c: c0 + 7 }, e: { r: 4, c: c0 + 7 } });
        });
        ds.supervisors.forEach(function (u) {
            var r = blank();
            r[0] = u.full_name + ' (Supervisor)';
            ws.forEach(function (w, wi) {
                for (var i = 0; i < 6; i++) {
                    var d = w.days[i];
                    if (d && ds.map[u.id] && ds.map[u.id][UI.ymd(d)]) r[1 + wi * COLS_PER_WEEK + i] = '✔';
                }
            });
            rows.push(r);
        });
        var cols = [{ wch: 32 }];
        for (var c = 1; c < totalCols; c++) {
            var off = (c - 1) % COLS_PER_WEEK;
            cols.push({ wch: off === 6 ? 13 : off === 7 ? 9 : 4.5 });
        }
        return { title: MONTHS_EN[m.month - 1] + ' ' + m.year, rows: rows, merges: merges, cols: cols, weeks: ws };
    }

    function previewTable(sd, ds) {
        var head1 = '<tr><th rowspan="3" style="min-width:200px">Nama (Peran)</th>' + sd.weeks.map(function (w) { return '<th colspan="8" class="text-center">' + w.label + '</th>'; }).join('') + '</tr>';
        var head2 = '<tr>' + sd.weeks.map(function () {
            return DAY_LABELS.map(function (d) { return '<th class="text-center" style="padding:6px 4px">' + d + '</th>'; }).join('') + '<th rowspan="2">Insp.</th><th rowspan="2">PJO</th>';
        }).join('') + '</tr>';
        var head3 = '<tr>' + sd.weeks.map(function (w) {
            return w.days.map(function (d) { return '<th class="text-center mono" style="padding:6px 4px;font-weight:400">' + (d ? d.getDate() : '') + '</th>'; }).join('');
        }).join('') + '</tr>';
        var body = sd.rows.slice(5).map(function (r) {
            return '<tr>' + r.map(function (c, i) {
                return '<td' + (i ? ' class="text-center" style="padding:6px 4px;color:var(--green-dark);font-weight:700"' : ' class="nowrap"') + '>' + esc(c) + '</td>';
            }).join('') + '</tr>';
        }).join('');
        return '<div class="card mt-16"><div class="card-header"><div class="card-title">' + esc(sd.rows[0][0]) + '</div><span class="xs muted">' + ds.supervisors.length + ' pengawas</span></div>' +
            '<div class="table-wrap"><table class="table" style="font-size:12px">' + '<thead>' + head1 + head2 + head3 + '</thead><tbody>' + body + '</tbody></table></div></div>';
    }

    Router.add('/reports', function (ctx) {
        var t = new Date();
        var from = ctx.query.from || UI.ymd(new Date(t.getFullYear(), t.getMonth(), 1));
        var to = ctx.query.to || UI.today();
        var valid = from <= to;
        var ds = valid ? dataset(from, to) : null;
        var sheets = valid ? months(UI.parseYmd(from), UI.parseYmd(to)).map(function (m) { return sheetData(m, ds); }) : [];

        var html =
            '<div class="card"><div class="card-header"><div><div class="card-title">Laporan Verifikasi Pengawas</div>' +
            '<div class="card-sub">Rekap harian sesi yang diverifikasi oleh setiap Pengawas.</div></div>' + icon('fileText', 18) + '</div>' +
            '<div class="card-body stack"><p class="small muted" style="margin:0;line-height:1.6">File Excel berisi satu sheet per bulan. Setiap minggu ditampilkan sebagai blok kolom hari ' +
            '<b class="mono">S S R K J S</b> (Senin–Sabtu) ditambah kolom <b>INSPECTION</b> dan <b>PJO</b>. Tanda <b>✔</b> muncul pada hari ketika Pengawas memverifikasi minimal satu sesi.</p>' +
            '<form id="report-form" class="row wrap" style="align-items:flex-end">' +
            '<div class="field"><label>Tanggal Mulai</label><input class="input" type="date" name="from" value="' + esc(from) + '"></div>' +
            '<div class="field"><label>Tanggal Akhir</label><input class="input" type="date" name="to" value="' + esc(to) + '"></div>' +
            '<button class="btn" type="submit">' + icon('search', 13) + ' Pratinjau</button>' +
            '<button class="btn btn-primary" type="button" data-download' + (valid ? '' : ' disabled') + '>' + icon('download', 13) + ' Unduh .xlsx</button></form>' +
            (valid ? '' : '<div class="banner banner-red">Tanggal akhir harus sama atau setelah tanggal mulai.</div>') +
            '</div></div>' +
            sheets.map(function (sd) { return previewTable(sd, ds); }).join('');

        return {
            title: 'Laporan', subtitle: 'Verifikasi Pengawas', html: html,
            mount: function (root) {
                root.querySelector('#report-form').addEventListener('submit', function (e) {
                    e.preventDefault();
                    var d = UI.formData(e.target);
                    location.hash = '#/reports?from=' + d.from + '&to=' + d.to;
                });
                UI.on(root, 'click', '[data-download]', function () {
                    if (!window.XLSX) return UI.toast('Library Excel gagal dimuat (cek koneksi internet).', 'error');
                    var wb = window.XLSX.utils.book_new();
                    sheets.forEach(function (sd) {
                        var sh = window.XLSX.utils.aoa_to_sheet(sd.rows);
                        sh['!merges'] = sd.merges;
                        sh['!cols'] = sd.cols;
                        window.XLSX.utils.book_append_sheet(wb, sh, sd.title);
                    });
                    window.XLSX.writeFile(wb, 'laporan-verifikasi-pengawas_' + from + '_' + to + '.xlsx');
                    UI.toast('Laporan diunduh.');
                });
            }
        };
    }, { nav: 'reports' });
})();
