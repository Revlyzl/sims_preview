/* ==========================================================================
   Kelola Karyawan (PeopleController, people/index + people/create).
   Supervisor & Admin only.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Auth = window.Auth, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;
    var ROLES = ['Admin', 'Supervisor'];

    function toQuery(obj) {
        var parts = [];
        Object.keys(obj).forEach(function (k) { if (obj[k]) parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(obj[k])); });
        return parts.length ? '?' + parts.join('&') : '';
    }

    function assignmentChecklists(user) {
        var deptIds = (user && user.department_ids) || [], crewIds = (user && user.crew_ids) || [];
        var depts = DB.all('departments').map(function (d) {
            return '<label class="check"><input type="checkbox" name="department_ids[]" value="' + d.id + '"' + (deptIds.indexOf(d.id) !== -1 ? ' checked' : '') + '> ' + esc(d.department_name) + '</label>';
        }).join('');
        var crews = DB.all('departments').map(function (d) {
            var cs = DB.where('crews', function (c) { return c.department_id === d.id; });
            return '<div class="xs muted bold mt-8" style="text-transform:uppercase">' + esc(d.department_name) + '</div>' + cs.map(function (c) {
                return '<label class="check"><input type="checkbox" name="crew_ids[]" value="' + c.id + '"' + (crewIds.indexOf(c.id) !== -1 ? ' checked' : '') + '> ' + esc(c.crew_name) + '</label>';
            }).join('');
        }).join('');
        return '<div class="grid grid-2"><div class="field"><label>Departemen</label><div class="stack" style="gap:6px">' + depts + '</div></div>' +
            '<div class="field"><label>Kru</label><div class="stack" style="gap:4px">' + crews + '</div></div></div>';
    }

    function roleOptions(selected) {
        return UI.options(DB.all('roles'), 'id', function (r) { return Auth.roleLabel(r.role_name); }, selected);
    }

    /* ---------- Index ---------- */

    Router.add('/people', function (ctx) {
        var q = ctx.query;
        var search = (q.q || '').toLowerCase();
        var users = DB.all('users').filter(function (u) {
            if (search && (u.full_name + ' ' + u.employee_id).toLowerCase().indexOf(search) === -1) return false;
            if (q.role && u.role_id !== q.role) return false;
            if (q.dept && (u.department_ids || []).indexOf(q.dept) === -1) return false;
            if (q.status === 'active' && !u.active) return false;
            if (q.status === 'inactive' && u.active) return false;
            return true;
        }).sort(function (a, b) { return a.full_name.localeCompare(b.full_name); });

        var rows = users.map(function (u) {
            return '<tr><td>' + UI.person(u, { gray: !u.active }) + '</td>' +
                '<td><span class="chip">' + esc(Auth.roleLabel(DB.roleName(u))) + '</span></td>' +
                '<td>' + esc((u.department_ids || []).map(DB.deptName).join(', ') || '—') + '<div class="xs muted">' + esc((u.crew_ids || []).map(DB.crewName).join(', ')) + '</div></td>' +
                '<td>' + (u.active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-gray">Nonaktif</span>') + '</td>' +
                '<td><div class="menu-wrap"><button class="btn btn-sm" data-menu>Kelola ▾</button><div class="dropdown" hidden>' +
                '<button data-act="role" data-id="' + u.id + '">' + icon('shield', 13) + ' Ubah Jabatan</button>' +
                '<button data-act="dept" data-id="' + u.id + '">' + icon('building', 13) + ' Pindah Departemen</button>' +
                '<button data-act="reset" data-id="' + u.id + '">' + icon('lock', 13) + ' Reset Password</button>' +
                '<hr><button class="' + (u.active ? 'danger' : '') + '" data-act="toggle" data-id="' + u.id + '">' + icon(u.active ? 'x' : 'check', 13) + ' ' + (u.active ? 'Nonaktifkan' : 'Aktifkan') + '</button>' +
                '</div></div></td></tr>';
        }).join('');

        var html =
            '<div class="row between wrap mb-16"><div><div class="bold">Direktori Karyawan</div><div class="small muted">' + users.length + ' karyawan ditemukan</div></div>' +
            '<a class="btn btn-primary" href="#/people/tambah">' + icon('plus', 14) + ' Tambah Karyawan</a></div>' +
            '<div class="card"><form class="filter-bar" id="people-filter" style="grid-template-columns:2fr 1fr 1fr 1fr auto">' +
            '<div class="field"><label>Cari</label><input class="input" name="q" value="' + esc(q.q || '') + '" placeholder="Cari nama / badge..."></div>' +
            '<div class="field"><label>Jabatan</label><select class="select" name="role">' + UI.options(DB.all('roles'), 'id', function (r) { return Auth.roleLabel(r.role_name); }, q.role, 'Semua') + '</select></div>' +
            '<div class="field"><label>Departemen</label><select class="select" name="dept">' + UI.options(DB.all('departments'), 'id', 'department_name', q.dept, 'Semua') + '</select></div>' +
            '<div class="field"><label>Status</label><select class="select" name="status">' + UI.options([{ v: 'active', l: 'Aktif' }, { v: 'inactive', l: 'Nonaktif' }], 'v', 'l', q.status, 'Semua') + '</select></div>' +
            '<div class="row"><button class="btn btn-dark" type="submit">Filter</button><a class="btn" href="#/people">Reset</a></div></form>' +
            '<div class="table-wrap" style="border-top:1px solid var(--gray-200)">' +
            (rows ? '<table class="table"><thead><tr><th>Karyawan</th><th>Jabatan</th><th>Departemen</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="empty">Tidak ada karyawan yang cocok.</div>') +
            '</div></div>';

        return {
            title: 'Kelola Karyawan', subtitle: 'Manajemen akun & penugasan', html: html,
            mount: function (root) {
                root.querySelector('#people-filter').addEventListener('submit', function (e) {
                    e.preventDefault();
                    location.hash = '#/people' + toQuery(UI.formData(e.target));
                });
                UI.on(root, 'click', '[data-menu]', function (e, b) {
                    e.stopPropagation();
                    var dd = b.nextElementSibling, wasHidden = dd.hidden;
                    root.querySelectorAll('.menu-wrap .dropdown').forEach(function (d) { d.hidden = true; });
                    dd.hidden = !wasHidden;
                });
                UI.on(root, 'click', '[data-act]', function (e, b) {
                    b.closest('.dropdown').hidden = true;
                    var u = DB.find('users', b.getAttribute('data-id'));
                    var act = b.getAttribute('data-act');
                    if (act === 'role') roleModal(u);
                    else if (act === 'dept') deptModal(u);
                    else if (act === 'reset') resetModal(u);
                    else toggleUser(u, ctx.user);
                });
            }
        };
    }, { nav: 'people', roles: ROLES });

    function roleModal(u) {
        UI.modal({
            title: 'Ubah Jabatan',
            body: '<div class="readonly-box">' + UI.person(u) + '</div><div class="field"><label>Jabatan</label><select class="select" id="m-role">' + roleOptions(u.role_id) + '</select></div>',
            footer: '<button class="btn" data-close>Batal</button><button class="btn btn-primary" data-ok>Simpan</button>',
            onMount: function (el, api) {
                el.querySelector('[data-ok]').addEventListener('click', function () {
                    DB.update('users', u.id, { role_id: el.querySelector('#m-role').value });
                    api.close();
                    UI.toast('Jabatan ' + u.full_name + ' diperbarui.');
                    if (u.id === Auth.user().id) Router.reload(); else Router.refresh();
                });
            }
        });
    }

    function deptModal(u) {
        UI.modal({
            title: 'Pindah Departemen', wide: true,
            body: '<div class="readonly-box">' + UI.person(u) + '</div><form id="m-dept">' + assignmentChecklists(u) + '</form>',
            footer: '<button class="btn" data-close>Batal</button><button class="btn btn-primary" data-ok>Simpan</button>',
            onMount: function (el, api) {
                el.querySelector('[data-ok]').addEventListener('click', function () {
                    var d = UI.formData(el.querySelector('#m-dept'));
                    DB.update('users', u.id, { department_ids: d.department_ids || [], crew_ids: d.crew_ids || [] });
                    api.close();
                    UI.toast('Penugasan ' + u.full_name + ' diperbarui.');
                    Router.refresh();
                });
            }
        });
    }

    function resetModal(u) {
        UI.modal({
            title: 'Reset Password',
            body: '<div class="readonly-box">' + UI.person(u) + '</div>' +
                '<div class="field"><label>Kata Sandi Baru</label><input class="input" id="m-pw" type="text" placeholder="Kosongkan untuk reset ke &quot;password&quot;"><span class="hint">Minimal 4 karakter.</span></div>' +
                '<div class="banner banner-red" id="m-err" hidden></div>',
            footer: '<button class="btn" data-close>Batal</button><button class="btn btn-warning" data-ok>Reset Password</button>',
            onMount: function (el, api) {
                el.querySelector('[data-ok]').addEventListener('click', function () {
                    var pw = el.querySelector('#m-pw').value.trim() || 'password';
                    if (pw.length < 4) {
                        var err = el.querySelector('#m-err');
                        err.textContent = 'Kata sandi minimal 4 karakter.';
                        err.hidden = false;
                        return;
                    }
                    DB.update('users', u.id, { password: pw });
                    api.close();
                    UI.toast('Password ' + u.full_name + ' direset.');
                });
            }
        });
    }

    function toggleUser(u, me) {
        if (u.id === me.id) return UI.toast('Anda tidak dapat menonaktifkan akun sendiri.', 'error');
        UI.confirm({
            title: u.active ? 'Nonaktifkan karyawan?' : 'Aktifkan karyawan?',
            message: u.active ? '<b>' + esc(u.full_name) + '</b> tidak akan dapat masuk ke aplikasi.' : '<b>' + esc(u.full_name) + '</b> akan dapat masuk kembali.',
            okText: u.active ? 'Nonaktifkan' : 'Aktifkan',
            okClass: u.active ? 'btn-primary' : 'btn-success'
        }).then(function (ok) {
            if (!ok) return;
            DB.update('users', u.id, { active: !u.active });
            UI.toast(u.full_name + (u.active ? ' diaktifkan.' : ' dinonaktifkan.'));
            Router.refresh();
        });
    }

    /* ---------- Create ---------- */

    Router.add('/people/tambah', function () {
        var inspectorRole = DB.first('roles', function (r) { return r.role_name === 'Inspector'; });
        var html =
            '<a class="link small" href="#/people">' + icon('arrowLeft', 12) + ' Kembali ke direktori</a>' +
            '<form id="new-emp" class="stack mt-8" style="max-width:820px">' +
            '<div class="card"><div class="card-header"><div class="card-title">Informasi Dasar</div></div><div class="card-body form-grid">' +
            '<div class="field full"><label>Nama Lengkap <span class="req">*</span></label><input class="input" name="full_name" required></div>' +
            '<div class="field"><label>Nomor Badge <span class="req">*</span></label><input class="input mono" name="employee_id" required></div>' +
            '<div class="field"><label>Username Login</label><input class="input mono" name="username" placeholder="Default: nomor badge"></div>' +
            '<div class="field"><label>Jabatan <span class="req">*</span></label><select class="select" name="role_id">' + roleOptions(inspectorRole && inspectorRole.id) + '</select></div>' +
            '<div class="field"><label>Perusahaan <span class="req">*</span></label><select class="select" name="company_id">' +
            UI.options(DB.all('companies'), 'id', function (c) { return c.company_code + ' – ' + c.company_name; }) + '</select></div>' +
            '</div></div>' +
            '<div class="card"><div class="card-header"><div class="card-title">Penugasan</div></div><div class="card-body">' + assignmentChecklists(null) + '</div></div>' +
            '<div class="banner banner-blue">' + icon('lock', 16) + '<div>Kata sandi awal adalah <b class="mono">password</b>. Minta karyawan mengubahnya setelah login pertama.</div></div>' +
            '<div class="banner banner-red" id="emp-error" hidden></div>' +
            '<div class="row end"><a class="btn" href="#/people">Batal</a><button class="btn btn-primary" type="submit">Simpan Karyawan</button></div>' +
            '</form>';

        return {
            title: 'Tambah Karyawan', subtitle: 'Kelola Karyawan', html: html,
            mount: function (root) {
                var form = root.querySelector('#new-emp');
                form.addEventListener('submit', function (e) {
                    e.preventDefault();
                    var d = UI.formData(form), err = root.querySelector('#emp-error');
                    var username = (d.username || d.employee_id).toLowerCase();
                    var msg = !d.full_name || !d.employee_id ? 'Nama dan nomor badge wajib diisi.'
                        : DB.first('users', function (u) { return u.employee_id === d.employee_id; }) ? 'Nomor badge sudah terdaftar.'
                            : DB.first('users', function (u) { return u.username === username; }) ? 'Username sudah digunakan.' : null;
                    if (msg) { err.textContent = msg; err.hidden = false; return; }
                    var u = DB.insert('users', {
                        full_name: d.full_name, employee_id: d.employee_id, username: username, email: null,
                        password: 'password', company_id: d.company_id, role_id: d.role_id, active: true,
                        department_ids: d.department_ids || [], crew_ids: d.crew_ids || []
                    });
                    UI.toast('Karyawan ' + u.full_name + ' ditambahkan.');
                    Router.go('/people');
                });
            }
        };
    }, { nav: 'people', roles: ROLES });
})();
