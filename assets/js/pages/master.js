/* ==========================================================================
   Master Data & Transaction Data (app/Http/Controllers/MasterData/*).
   One generic CRUD screen driven by a per-table config. Admin only.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Router = window.Router, Auth = window.Auth;
    var esc = UI.esc, icon = UI.icon;
    var PER_PAGE = 20;

    /* ---------- Field option sources ---------- */
    function opt(table, labelFn) {
        return function () { return DB.all(table).map(function (r) { return { v: r.id, l: labelFn(r) }; }); };
    }
    var O = {
        companies: opt('companies', function (r) { return r.company_code + ' – ' + r.company_name; }),
        roles: opt('roles', function (r) { return r.role_name; }),
        departments: opt('departments', function (r) { return r.department_name; }),
        crews: opt('crews', function (r) { return r.crew_name + ' — ' + DB.deptName(r.department_id); }),
        users: opt('users', function (r) { return r.full_name + ' (' + r.employee_id + ')'; }),
        forms: opt('hazard_forms', function (r) { return r.form_name; }),
        vhCats: opt('vh_categories', function (r) { var f = DB.find('hazard_forms', r.hazard_form_id); return (f ? f.form_name + ' › ' : '') + r.category_name; }),
        sessions: opt('sessions', function (r) { return r.id + ' · ' + r.inspection_date; }),
        areas: opt('work_areas', function (r) { return r.id + ' · ' + r.area_name; }),
        items: opt('checklist_items', function (r) { return r.section_code + r.item_number + '. ' + r.item_label; }),
        vhs: opt('vh_sessions', function (r) { var f = DB.find('hazard_forms', r.hazard_form_id); return r.id + ' · ' + (f ? f.form_name : ''); }),
        questions: opt('vh_questions', function (r) { return r.id + ' · ' + r.question_text.slice(0, 60); }),
        list: function (arr) { return function () { return arr.map(function (x) { return typeof x === 'object' ? x : { v: x, l: x }; }); }; }
    };

    var active = function (v) { return v ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-gray">Nonaktif</span>'; };
    var mono = function (v) { return '<span class="mono small">' + esc(v) + '</span>'; };
    var formName = function (id) { var f = DB.find('hazard_forms', id); return f ? f.form_name : '—'; };
    var answer = function (v) {
        if (!v) return '<span class="muted">—</span>';
        var cls = v === 'Ya' || v === 'OK' ? 'badge-green' : v === 'Tidak' || v === 'TDK' ? 'badge-red' : 'badge-gray';
        return '<span class="badge nodot ' + cls + '">' + esc(v) + '</span>';
    };

    /* ---------- Resource configs ---------- */

    var R = {
        companies: {
            table: 'companies', title: 'Perusahaan', noImport: true,
            columns: [['Kode', function (r) { return mono(r.company_code); }], ['Nama Perusahaan', 'company_name'],
                ['Departemen', function (r) { return DB.where('departments', function (d) { return d.company_id === r.id; }).length; }], ['Status', function (r) { return active(r.active); }]],
            fields: [{ name: 'company_code', label: 'Kode', required: true, max: 10 }, { name: 'company_name', label: 'Nama Perusahaan', required: true }, { name: 'active', label: 'Aktif', type: 'checkbox', def: true }],
            unique: ['company_code'],
            inUse: function (r) { return DB.first('departments', function (d) { return d.company_id === r.id; }) && 'Perusahaan masih memiliki departemen.'; }
        },
        roles: {
            table: 'roles', title: 'Peran',
            columns: [['Kode', function (r) { return mono(r.id); }], ['Nama Peran', 'role_name']],
            fields: [{ name: 'role_name', label: 'Nama Peran', required: true }],
            unique: ['role_name'],
            inUse: function (r) { return DB.first('users', function (u) { return u.role_id === r.id; }) && 'Peran masih digunakan oleh karyawan.'; }
        },
        departments: {
            table: 'departments', title: 'Departemen',
            columns: [['Kode', function (r) { return mono(r.id); }], ['Nama Departemen', 'department_name'], ['Perusahaan', function (r) { var c = DB.find('companies', r.company_id); return esc(c ? c.company_name : '—'); }]],
            fields: [{ name: 'department_name', label: 'Nama Departemen', required: true }, { name: 'company_id', label: 'Perusahaan', type: 'select', options: O.companies, required: true }],
            inUse: function (r) { return DB.first('crews', function (c) { return c.department_id === r.id; }) && 'Departemen masih memiliki kru.'; }
        },
        crews: {
            table: 'crews', title: 'Kru',
            columns: [['Nama Kru', 'crew_name'], ['Departemen', function (r) { return esc(DB.deptName(r.department_id)); }],
                ['Perusahaan', function (r) { var d = DB.find('departments', r.department_id); var c = d && DB.find('companies', d.company_id); return esc(c ? c.company_name : '—'); }], ['Status', function (r) { return active(r.active); }]],
            fields: [{ name: 'crew_name', label: 'Nama Kru', required: true }, { name: 'department_id', label: 'Departemen', type: 'select', options: O.departments, required: true }, { name: 'active', label: 'Aktif', type: 'checkbox', def: true }]
        },
        employees: {
            table: 'users', title: 'Karyawan',
            rowClass: function (r) { return DB.roleName(r) === 'Admin' ? 'highlight' : ''; },
            columns: [['Nama', 'full_name'], ['ID Karyawan', function (r) { return mono(r.employee_id); }], ['Peran', function (r) { return esc(DB.roleName(r)); }],
                ['Perusahaan', function (r) { var c = DB.find('companies', r.company_id); return esc(c ? c.company_code : '—'); }],
                ['Departemen', function (r) { return esc((r.department_ids || []).map(DB.deptName).join(', ') || '—'); }],
                ['Kru', function (r) { return esc((r.crew_ids || []).map(DB.crewName).join(', ') || '—'); }], ['Status', function (r) { return active(r.active); }]],
            fields: [{ name: 'full_name', label: 'Nama Lengkap', required: true }, { name: 'employee_id', label: 'ID Karyawan', required: true },
                { name: 'username', label: 'Username' }, { name: 'email', label: 'Email', type: 'email' },
                { name: 'role_id', label: 'Peran', type: 'select', options: O.roles, required: true }, { name: 'company_id', label: 'Perusahaan', type: 'select', options: O.companies, required: true },
                { name: 'department_ids', label: 'Departemen', type: 'multi', options: O.departments }, { name: 'crew_ids', label: 'Kru', type: 'multi', options: O.crews },
                { name: 'password', label: 'Kata Sandi', type: 'password', hint: 'Kosongkan untuk tidak mengubah (default baru: "password").' },
                { name: 'active', label: 'Aktif', type: 'checkbox', def: true }],
            unique: ['employee_id', 'username'],
            importCols: ['full_name', 'employee_id', 'role_name', 'company_code', 'department_name', 'crew_name', 'active'],
            beforeSave: function (d, row) {
                if (!d.username) d.username = d.employee_id.toLowerCase();
                if (!d.password) { if (row) delete d.password; else d.password = 'password'; }
                if (!d.email) d.email = null;
            },
            inUse: function (r) { return r.id === Auth.user().id && 'Tidak dapat menghapus akun yang sedang digunakan.'; }
        },
        'hazard-forms': {
            table: 'hazard_forms', title: 'Form Hazard',
            columns: [['Kode', function (r) { return mono(r.id); }], ['Nama Form', 'form_name'], ['Deskripsi', function (r) { return '<span class="small muted">' + esc(r.description || '') + '</span>'; }], ['Status', function (r) { return active(r.is_active); }]],
            fields: [{ name: 'form_name', label: 'Nama Form', required: true }, { name: 'description', label: 'Deskripsi', type: 'textarea' }, { name: 'is_active', label: 'Aktif', type: 'checkbox', def: true }],
            inUse: function (r) { return DB.first('vh_sessions', function (v) { return v.hazard_form_id === r.id; }) && 'Form sudah digunakan pada sesi inspeksi.'; }
        },
        'vh-categories': {
            table: 'vh_categories', title: 'Kategori VH',
            columns: [['Form', function (r) { return esc(formName(r.hazard_form_id)); }], ['Kategori', 'category_name'], ['Urutan', 'display_order']],
            fields: [{ name: 'hazard_form_id', label: 'Form Hazard', type: 'select', options: O.forms, required: true }, { name: 'category_name', label: 'Kategori', required: true }, { name: 'display_order', label: 'Urutan', type: 'number', def: 1 }],
            inUse: function (r) { return DB.first('vh_questions', function (q) { return q.category_id === r.id; }) && 'Kategori masih memiliki pertanyaan.'; }
        },
        'checklist-items': {
            table: 'checklist_items', title: 'Item Checklist',
            columns: [['Seksi', function (r) { return '<span class="chip chip-dark">' + esc(r.section_code) + '</span> <span class="small muted">' + esc(r.section_name) + '</span>'; }], ['No', 'item_number'], ['Label Item', 'item_label'], ['Status', function (r) { return active(r.is_active); }]],
            fields: [{ name: 'section_code', label: 'Seksi', type: 'select', options: O.list(['A', 'B', 'C', 'D']), required: true }, { name: 'section_name', label: 'Nama Seksi', required: true },
                { name: 'item_number', label: 'No', type: 'number', def: 1 }, { name: 'item_label', label: 'Label Item', required: true }, { name: 'is_active', label: 'Aktif', type: 'checkbox', def: true }],
            inUse: function (r) { return DB.first('checklist_responses', function (x) { return x.item_id === r.id; }) && 'Item sudah memiliki respon checklist.'; }
        },
        'vh-questions': {
            table: 'vh_questions', title: 'Pertanyaan VH',
            columns: [['Form Hazard', function (r) { return esc(formName(r.hazard_form_id)); }], ['Kategori', function (r) { var c = DB.find('vh_categories', r.category_id); return esc(c ? c.category_name : '—'); }],
                ['No', 'question_order'], ['Pertanyaan', function (r) { return '<span class="small">' + esc(r.question_text) + '</span>'; }], ['Status', function (r) { return active(r.is_active); }]],
            fields: [{ name: 'hazard_form_id', label: 'Form Hazard', type: 'select', options: O.forms, required: true }, { name: 'category_id', label: 'Kategori', type: 'select', options: O.vhCats, required: true },
                { name: 'question_order', label: 'No', type: 'number', def: 1 }, { name: 'question_text', label: 'Pertanyaan', type: 'textarea', required: true }, { name: 'is_active', label: 'Aktif', type: 'checkbox', def: true }],
            inUse: function (r) { return DB.first('vh_responses', function (x) { return x.question_id === r.id; }) && 'Pertanyaan sudah memiliki jawaban.'; }
        },

        /* ----- Transaction data ----- */
        'inspection-sessions': {
            table: 'sessions', title: 'Sesi Inspeksi', transaction: true, dateFilter: 'inspection_date',
            statuses: [['draft', 'Draft'], ['submitted', 'Pending'], ['verified', 'Verified']],
            columns: [['ID', function (r) { return '<a class="link mono small" href="#/inspections/' + r.id + '">' + r.id + '</a>'; }], ['Tanggal', function (r) { return UI.fmtDate(r.inspection_date, true); }],
                ['Shift', function (r) { return UI.SHIFTS[r.shift].label; }], ['Departemen', function (r) { return esc(DB.deptName(r.department_id)); }],
                ['Inspector', function (r) { return esc(DB.userName(r.inspector_id)); }], ['Status', function (r) { return UI.statusBadge(r.status); }]],
            fields: [{ name: 'inspection_date', label: 'Tanggal', type: 'date', required: true }, { name: 'shift', label: 'Shift', type: 'select', options: O.list([{ v: 'pagi', l: 'Pagi' }, { v: 'siang', l: 'Siang' }, { v: 'malam', l: 'Malam' }]), required: true },
                { name: 'start_time', label: 'Mulai', type: 'time', def: '07:00' }, { name: 'end_time', label: 'Selesai', type: 'time', def: '16:00' },
                { name: 'department_id', label: 'Departemen', type: 'select', options: O.departments, required: true }, { name: 'crew_id', label: 'Kru', type: 'select', options: O.crews },
                { name: 'inspector_id', label: 'Inspector', type: 'select', options: O.users }, { name: 'supervisor_id', label: 'Pengawas', type: 'select', options: O.users },
                { name: 'status', label: 'Status', type: 'select', options: O.list([{ v: 'draft', l: 'Draft' }, { v: 'submitted', l: 'Submitted' }, { v: 'verified', l: 'Verified' }]), def: 'draft', required: true }],
            onDelete: function (r) {
                var areaIds = DB.areasOf(r.id).map(function (a) { return a.id; });
                var vhsIds = DB.where('vh_sessions', function (v) { return areaIds.indexOf(v.work_area_id) !== -1; }).map(function (v) { return v.id; });
                DB.removeWhere('vh_responses', function (x) { return vhsIds.indexOf(x.vh_session_id) !== -1; });
                DB.removeWhere('vh_sessions', function (x) { return vhsIds.indexOf(x.id) !== -1; });
                DB.removeWhere('checklist_responses', function (x) { return x.session_id === r.id; });
                DB.removeWhere('signatures', function (x) { return x.session_id === r.id; });
                DB.removeWhere('work_areas', function (x) { return x.session_id === r.id; });
            }
        },
        'work-areas': {
            table: 'work_areas', title: 'Area Kerja', transaction: true,
            columns: [['Sesi', function (r) { return mono(r.session_id); }], ['No', 'area_number'], ['Nama Area', 'area_name'], ['Pekerja', 'worker_count'], ['Risiko', function (r) { return UI.risk(r.risk_level); }]],
            fields: [{ name: 'session_id', label: 'Sesi', type: 'select', options: O.sessions, required: true }, { name: 'area_number', label: 'No', type: 'number', def: 1 },
                { name: 'area_name', label: 'Nama Area', required: true }, { name: 'worker_count', label: 'Pekerja', type: 'number', def: 1 },
                { name: 'inspection_time', label: 'Jam Inspeksi', type: 'time', def: '07:00' },
                { name: 'risk_level', label: 'Risiko', type: 'select', options: O.list([{ v: 'ST', l: 'ST – Sangat Tinggi' }, { v: 'T', l: 'T – Tinggi' }, { v: 'S', l: 'S – Sedang' }, { v: 'R', l: 'R – Rendah' }]), required: true },
                { name: 'toolbox_talk_topic', label: 'Topik Toolbox Talk' }],
            inUse: function (r) { return DB.first('vh_sessions', function (v) { return v.work_area_id === r.id; }) && 'Area masih memiliki formulir hazard.'; }
        },
        'vehicle-hazard-sessions': {
            table: 'vh_sessions', title: 'Formulir Hazard', transaction: true,
            columns: [['ID', function (r) { return mono(r.id); }], ['Work Area', function (r) { var a = DB.find('work_areas', r.work_area_id); return esc(a ? a.area_name : '—') + '<div class="xs muted mono">' + r.work_area_id + '</div>'; }],
                ['Formulir Hazard', function (r) { return esc(formName(r.hazard_form_id)); }], ['Seksi', function (r) { return esc(r.section || '—'); }], ['Tanggal', function (r) { return UI.fmtDate(r.inspection_date, true); }]],
            fields: [{ name: 'work_area_id', label: 'Work Area', type: 'select', options: O.areas, required: true }, { name: 'hazard_form_id', label: 'Formulir Hazard', type: 'select', options: O.forms, required: true },
                { name: 'section', label: 'Seksi' }, { name: 'inspection_date', label: 'Tanggal', type: 'date', required: true }, { name: 'verifier_notes', label: 'Catatan Verifikasi', type: 'textarea' }],
            onDelete: function (r) { DB.removeWhere('vh_responses', function (x) { return x.vh_session_id === r.id; }); }
        },
        'checklist-responses': {
            table: 'checklist_responses', title: 'Respon Checklist', transaction: true,
            columns: [['Sesi', function (r) { return mono(r.session_id); }], ['Area', function (r) { return mono(r.area_id); }],
                ['Item', function (r) { var i = DB.find('checklist_items', r.item_id); return '<span class="small">' + esc(i ? i.section_code + i.item_number + '. ' + i.item_label : r.item_id) + '</span>'; }],
                ['Hasil', function (r) { return answer(r.result); }], ['Catatan', function (r) { return '<span class="small muted">' + esc(r.note || '') + '</span>'; }]],
            fields: [{ name: 'session_id', label: 'Sesi', type: 'select', options: O.sessions, required: true }, { name: 'area_id', label: 'Area', type: 'select', options: O.areas, required: true },
                { name: 'item_id', label: 'Item', type: 'select', options: O.items, required: true }, { name: 'result', label: 'Hasil', type: 'select', options: O.list(['OK', 'TDK', 'NA']), required: true }, { name: 'note', label: 'Catatan' }]
        },
        'vh-responses': {
            table: 'vh_responses', title: 'Respon VH', transaction: true,
            columns: [['Formulir Hazard', function (r) { return mono(r.vh_session_id); }], ['Pertanyaan', function (r) { var q = DB.find('vh_questions', r.question_id); return '<span class="small">' + esc(q ? q.question_text : r.question_id) + '</span>'; }],
                ['CCC', function (r) { return answer(r.ccc_answer); }], ['CCFV', function (r) { return answer(r.ccfv_answer); }]],
            fields: [{ name: 'vh_session_id', label: 'Formulir Hazard', type: 'select', options: O.vhs, required: true }, { name: 'question_id', label: 'Pertanyaan', type: 'select', options: O.questions, required: true },
                { name: 'ccc_answer', label: 'CCC', type: 'select', options: O.list(['Ya', 'Tidak', 'NA']) }, { name: 'ccc_note', label: 'Catatan CCC' },
                { name: 'ccfv_answer', label: 'CCFV', type: 'select', options: O.list(['Ya', 'Tidak', 'NA']) }, { name: 'ccfv_note', label: 'Catatan CCFV' }]
        },
        signatures: {
            table: 'signatures', title: 'Tanda Tangan', transaction: true, noCreate: true,
            columns: [['Sesi', function (r) { return mono(r.session_id); }], ['Karyawan', function (r) { return esc(DB.userName(r.user_id)); }],
                ['Peran TTD', function (r) { return '<span class="chip chip-gray mono">' + esc(r.signer_role) + '</span>'; }], ['Waktu Tanda Tangan', function (r) { return UI.fmtDateTime(r.signed_at); }],
                ['Data', function (r) { return '<img src="' + esc(r.signature_data) + '" alt="" style="height:32px;background:#fff;border:1px solid var(--gray-200);border-radius:4px">'; }]],
            fields: [{ name: 'user_id', label: 'Karyawan', type: 'select', options: O.users, required: true },
                { name: 'signer_role', label: 'Peran TTD', type: 'select', options: O.list(['inspector_current', 'supervisor_current', 'inspector_next', 'supervisor_next']), required: true }]
        }
    };

    function cellText(html) { return String(html).replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); }
    function cell(r, col) { return typeof col[1] === 'function' ? col[1](r) : esc(r[col[1]]); }

    function toQuery(obj) {
        var parts = [];
        Object.keys(obj).forEach(function (k) { if (obj[k]) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])); });
        return parts.length ? '?' + parts.join('&') : '';
    }

    function filtered(cfg, q) {
        var rows = DB.all(cfg.table).slice();
        if (cfg.dateFilter) {
            if (q.from) rows = rows.filter(function (r) { return r[cfg.dateFilter] >= q.from; });
            if (q.to) rows = rows.filter(function (r) { return r[cfg.dateFilter] <= q.to; });
        }
        if (q.status) rows = rows.filter(function (r) { return r.status === q.status; });
        if (q.q) {
            var s = q.q.toLowerCase();
            rows = rows.filter(function (r) {
                return (r.id + ' ' + cfg.columns.map(function (c) { return cellText(cell(r, c)); }).join(' ')).toLowerCase().indexOf(s) !== -1;
            });
        }
        if (cfg.transaction) rows.reverse(); // newest first
        return rows;
    }

    /* ---------- Export / import ---------- */

    function exportExcel(cfg, rows) {
        if (!window.XLSX) return UI.toast('Library Excel gagal dimuat (cek koneksi internet).', 'error');
        var header = ['ID'].concat(cfg.columns.map(function (c) { return c[0]; }));
        var aoa = [header].concat(rows.map(function (r) { return [r.id].concat(cfg.columns.map(function (c) { return cellText(cell(r, c)); })); }));
        var wb = window.XLSX.utils.book_new();
        window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet(aoa), cfg.title.slice(0, 31));
        window.XLSX.writeFile(wb, cfg.title.toLowerCase().replace(/\s+/g, '-') + '.xlsx');
        UI.toast('Data ' + cfg.title + ' diekspor.');
    }

    function importCols(cfg) {
        return cfg.importCols || cfg.fields.filter(function (f) { return f.type !== 'password' && f.type !== 'multi'; }).map(function (f) { return f.name; });
    }

    function openImport(cfg) {
        var cols = importCols(cfg);
        UI.modal({
            title: 'Import ' + cfg.title,
            body: '<p class="small" style="margin:0">File Excel harus memiliki kolom berikut pada baris pertama:</p>' +
                '<div class="row wrap" style="gap:6px">' + cols.map(function (c) { return '<span class="chip chip-gray mono">' + c + '</span>'; }).join('') + '</div>' +
                '<div class="field"><label>File Excel (.xlsx)</label><input class="input" type="file" accept=".xlsx,.xls"></div>' +
                '<div class="banner banner-blue">' + icon('alert', 16) + '<div>Import tidak tersedia pada versi demo statis ini. Unduh template untuk melihat formatnya.</div></div>',
            footer: '<button class="btn" data-close>Batal</button><button class="btn" data-template>' + icon('download', 13) + ' Unduh Template</button><button class="btn btn-primary" data-import>Import Excel</button>',
            onMount: function (el) {
                UI.on(el, 'click', '[data-template]', function () {
                    if (!window.XLSX) return UI.toast('Library Excel gagal dimuat (cek koneksi internet).', 'error');
                    var wb = window.XLSX.utils.book_new();
                    window.XLSX.utils.book_append_sheet(wb, window.XLSX.utils.aoa_to_sheet([cols]), 'Template');
                    window.XLSX.writeFile(wb, 'template-' + cfg.title.toLowerCase().replace(/\s+/g, '-') + '.xlsx');
                });
                UI.on(el, 'click', '[data-import]', function () { UI.toast('Import Excel adalah fitur demo dan tidak memproses file.', 'info'); });
            }
        });
    }

    /* ---------- Index ---------- */

    Router.add('/master/:res', function (ctx) {
        var key = ctx.params.res, cfg = R[key];
        if (!cfg) return 404;
        var q = ctx.query;
        var rows = filtered(cfg, q);
        var page = Math.max(1, parseInt(q.page || '1', 10));
        var slice = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);

        var tr = slice.map(function (r) {
            return '<tr class="' + (cfg.rowClass ? cfg.rowClass(r) : '') + '">' + cfg.columns.map(function (c) { return '<td>' + cell(r, c) + '</td>'; }).join('') +
                '<td class="nowrap"><a class="btn btn-xs" href="#/master/' + key + '/' + r.id + '/edit">Edit</a> <button class="btn btn-xs btn-danger-ghost" data-del="' + r.id + '">Hapus</button></td></tr>';
        }).join('');

        var tools = '<button class="btn btn-sm" data-export>' + icon('download', 13) + ' Export Excel</button>' +
            (cfg.transaction || cfg.noImport ? '' : '<button class="btn btn-sm" data-import>' + icon('upload', 13) + ' Import</button>') +
            (cfg.noCreate ? '' : '<a class="btn btn-sm btn-primary" href="#/master/' + key + '/create">' + icon('plus', 13) + ' Tambah ' + esc(cfg.title) + '</a>');

        var html =
            '<div class="row between wrap mb-16"><div><div class="bold">' + esc(cfg.title) + '</div><div class="small muted">' + rows.length + ' data · <span class="mono">' + cfg.table + '</span></div></div>' +
            '<div class="row wrap">' + tools + '</div></div>' +
            '<div class="card"><form class="filter-bar" id="m-filter" style="grid-template-columns:' + (cfg.dateFilter ? '2fr 1fr 1fr 1fr auto' : '1fr auto') + '">' +
            '<div class="field"><label>Cari</label><input class="input" name="q" value="' + esc(q.q || '') + '" placeholder="Cari..."></div>' +
            (cfg.dateFilter ? '<div class="field"><label>Dari</label><input class="input" type="date" name="from" value="' + esc(q.from || '') + '"></div>' +
                '<div class="field"><label>Sampai</label><input class="input" type="date" name="to" value="' + esc(q.to || '') + '"></div>' +
                '<div class="field"><label>Status</label><select class="select" name="status">' + UI.options(cfg.statuses.map(function (s) { return { v: s[0], l: s[1] }; }), 'v', 'l', q.status, 'Semua') + '</select></div>' : '') +
            '<div class="row"><button class="btn btn-dark" type="submit">Filter</button><a class="btn" href="#/master/' + key + '">Reset</a></div></form>' +
            '<div class="table-wrap" style="border-top:1px solid var(--gray-200)">' +
            (tr ? '<table class="table"><thead><tr>' + cfg.columns.map(function (c) { return '<th>' + esc(c[0]) + '</th>'; }).join('') + '<th>Aksi</th></tr></thead><tbody>' + tr + '</tbody></table>'
                : '<div class="empty">Belum ada data.</div>') +
            '</div>' + UI.pagination(rows.length, page, PER_PAGE) + '</div>';

        return {
            title: cfg.title, subtitle: cfg.transaction ? 'Transaction Data' : 'Master Data', html: html,
            mount: function (root) {
                root.querySelector('#m-filter').addEventListener('submit', function (e) {
                    e.preventDefault();
                    location.hash = '#/master/' + key + toQuery(UI.formData(e.target));
                });
                UI.on(root, 'click', '[data-page]', function (e, el) {
                    location.hash = '#/master/' + key + toQuery(Object.assign({}, q, { page: el.getAttribute('data-page') }));
                });
                UI.on(root, 'click', '[data-export]', function () { exportExcel(cfg, rows); });
                UI.on(root, 'click', '[data-import]', function () { openImport(cfg); });
                UI.on(root, 'click', '[data-del]', function (e, b) {
                    var r = DB.find(cfg.table, b.getAttribute('data-del'));
                    var blocked = cfg.inUse && cfg.inUse(r);
                    if (blocked) return UI.toast(blocked, 'error');
                    UI.confirm({ title: 'Hapus data?', message: 'Data <b class="mono">' + esc(r.id) + '</b> akan dihapus permanen.', okText: 'Hapus' }).then(function (ok) {
                        if (!ok) return;
                        if (cfg.onDelete) cfg.onDelete(r);
                        DB.remove(cfg.table, r.id);
                        UI.toast('Data dihapus.');
                        Router.refresh();
                    });
                });
            }
        };
    }, { nav: null, roles: ['Admin'], navFromParam: 'res' });

    /* ---------- Create / edit form ---------- */

    function fieldHtml(f, row) {
        var v = row ? row[f.name] : f.def;
        var req = f.required ? ' <span class="req">*</span>' : '';
        var hint = f.hint ? '<span class="hint">' + esc(f.hint) + '</span>' : '';
        if (f.type === 'checkbox') return '<label class="check"><input type="checkbox" name="' + f.name + '"' + (v ? ' checked' : '') + '> ' + esc(f.label) + '</label>';
        if (f.type === 'select') return '<div class="field"><label>' + esc(f.label) + req + '</label><select class="select" name="' + f.name + '">' + UI.options(f.options(), 'v', 'l', v, '— Pilih —') + '</select>' + hint + '</div>';
        if (f.type === 'multi') {
            var sel = v || [];
            return '<div class="field"><label>' + esc(f.label) + '</label><div class="stack" style="gap:4px;max-height:160px;overflow:auto;border:1px solid var(--gray-200);border-radius:6px;padding:8px">' +
                f.options().map(function (o) { return '<label class="check"><input type="checkbox" name="' + f.name + '[]" value="' + esc(o.v) + '"' + (sel.indexOf(o.v) !== -1 ? ' checked' : '') + '> ' + esc(o.l) + '</label>'; }).join('') + '</div></div>';
        }
        if (f.type === 'textarea') return '<div class="field"><label>' + esc(f.label) + req + '</label><textarea class="textarea" name="' + f.name + '">' + esc(v || '') + '</textarea>' + hint + '</div>';
        return '<div class="field"><label>' + esc(f.label) + req + '</label><input class="input" type="' + (f.type || 'text') + '" name="' + f.name + '"' +
            (f.max ? ' maxlength="' + f.max + '"' : '') + ' value="' + (f.type === 'password' ? '' : esc(v === undefined || v === null ? '' : v)) + '">' + hint + '</div>';
    }

    function formPage(ctx, isEdit) {
        var key = ctx.params.res, cfg = R[key];
        if (!cfg) return 404;
        var row = isEdit ? DB.find(cfg.table, ctx.params.id) : null;
        if (isEdit && !row) return 404;
        if (!isEdit && cfg.noCreate) return 404;

        var html =
            '<a class="link small" href="#/master/' + key + '">' + icon('arrowLeft', 12) + ' ' + esc(cfg.title) + '</a>' +
            '<form id="m-form" class="card mt-8" style="max-width:576px"><div class="card-header"><div class="card-title">' + (isEdit ? 'Edit ' : 'Tambah ') + esc(cfg.title) + '</div>' +
            (row ? '<span class="mono small muted">' + row.id + '</span>' : '') + '</div>' +
            '<div class="card-body stack">' + cfg.fields.map(function (f) { return fieldHtml(f, row); }).join('') +
            '<div class="banner banner-red" id="m-error" hidden></div></div>' +
            '<div class="modal-footer"><a class="btn" href="#/master/' + key + '">Batal</a><button class="btn btn-primary" type="submit">Simpan</button></div></form>';

        return {
            title: (isEdit ? 'Edit ' : 'Tambah ') + cfg.title, subtitle: cfg.transaction ? 'Transaction Data' : 'Master Data', html: html,
            mount: function (root) {
                var form = root.querySelector('#m-form');
                form.addEventListener('submit', function (e) {
                    e.preventDefault();
                    var d = UI.formData(form), errBox = root.querySelector('#m-error');
                    var fail = function (m) { errBox.textContent = m; errBox.hidden = false; };
                    var missing = cfg.fields.filter(function (f) { return f.required && !d[f.name]; })[0];
                    if (missing) return fail(missing.label + ' wajib diisi.');
                    cfg.fields.forEach(function (f) {
                        if (f.type === 'number') d[f.name] = d[f.name] === '' ? null : +d[f.name];
                        if (f.type === 'multi' && !d[f.name]) d[f.name] = [];
                        if (f.type === 'select' && d[f.name] === '') d[f.name] = null;
                    });
                    if (cfg.beforeSave) cfg.beforeSave(d, row);
                    var dup = (cfg.unique || []).filter(function (u) {
                        return d[u] && DB.first(cfg.table, function (x) { return x[u] === d[u] && (!row || x.id !== row.id); });
                    })[0];
                    if (dup) return fail(cfg.fields.filter(function (f) { return f.name === dup; })[0].label + ' sudah digunakan.');
                    if (row) DB.update(cfg.table, row.id, d); else DB.insert(cfg.table, d);
                    UI.toast('Data ' + cfg.title + ' disimpan.');
                    Router.go('/master/' + key);
                });
            }
        };
    }

    Router.add('/master/:res/create', function (ctx) { return formPage(ctx, false); }, { roles: ['Admin'], navFromParam: 'res' });
    Router.add('/master/:res/:id/edit', function (ctx) { return formPage(ctx, true); }, { roles: ['Admin'], navFromParam: 'res' });
})();
