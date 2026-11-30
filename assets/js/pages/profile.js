/* ==========================================================================
   Profile (ProfileController, profile/show.blade.php).
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Auth = window.Auth, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;

    Router.add('/profile', function (ctx) {
        var u = ctx.user;
        var tab = ctx.query.tab === 'security' ? 'security' : 'info';
        var company = DB.find('companies', u.company_id);
        var depts = (u.department_ids || []).map(DB.deptName).join(', ') || '—';
        var crews = (u.crew_ids || []).map(DB.crewName).join(', ') || '—';

        var info =
            '<form id="info-form" class="card-body stack" style="max-width:560px">' +
            '<div class="field"><label>Nama Lengkap <span class="req">*</span></label><input class="input" name="full_name" value="' + esc(u.full_name) + '" required></div>' +
            '<div class="field"><label>ID Karyawan</label><input class="input mono" value="' + esc(u.employee_id) + '" disabled><span class="hint">Dikelola admin.</span></div>' +
            '<div class="field"><label>Email</label><input class="input" type="email" name="email" value="' + esc(u.email || '') + '" placeholder="nama@perusahaan.com"></div>' +
            '<div><button class="btn btn-primary" type="submit">Simpan Perubahan</button></div></form>';

        var security =
            '<form id="pw-form" class="card-body stack" style="max-width:560px">' +
            '<div class="banner banner-amber">' + icon('lock', 16) + '<div>Gunakan kata sandi yang kuat dan jangan bagikan kepada siapa pun. <span class="muted">(Demo: kata sandi tersimpan di browser.)</span></div></div>' +
            '<div class="field"><label>Kata Sandi Saat Ini</label><input class="input" type="password" name="current"></div>' +
            '<div class="field"><label>Kata Sandi Baru</label><input class="input" type="password" name="password" minlength="6"><span class="hint">Minimal 6 karakter.</span></div>' +
            '<div class="field"><label>Konfirmasi Kata Sandi Baru</label><input class="input" type="password" name="confirm"></div>' +
            '<label class="check"><input type="checkbox" id="show-pw"> Tampilkan kata sandi</label>' +
            '<div class="banner banner-red" id="pw-error" hidden></div>' +
            '<div><button class="btn btn-primary" type="submit">Ubah Kata Sandi</button></div></form>';

        var html =
            '<div class="card"><div class="card-body row wrap" style="gap:16px">' +
            '<span class="avatar lg">' + esc(UI.initials(u.full_name)) + '</span>' +
            '<div style="flex:1;min-width:200px"><div class="row wrap"><span style="font-size:18px;font-weight:600">' + esc(u.full_name) + '</span>' +
            (u.active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-gray">Nonaktif</span>') + '</div>' +
            '<div class="small muted"><span class="mono">' + esc(u.employee_id) + '</span> • ' + esc(Auth.roleLabel(ctx.role)) + (u.email ? ' • ' + esc(u.email) : '') + '</div></div>' +
            '<button class="btn btn-danger-ghost" data-logout-profile>' + icon('logout', 13) + ' Keluar</button></div>' +
            '<div class="meta-grid" style="padding:14px 18px;border-top:1px solid var(--gray-200);background:var(--gray-50);border-radius:0 0 10px 10px">' +
            [['Perusahaan', company ? company.company_name : '—'], ['Departemen', depts], ['Kru', crews], ['Peran', Auth.roleLabel(ctx.role)], ['Bergabung', UI.fmtDate(u.created_at)]]
                .map(function (m) { return '<div><div class="k">' + m[0] + '</div><div class="v">' + esc(m[1]) + '</div></div>'; }).join('') +
            '</div></div>' +
            '<div class="card mt-16"><div class="tabs" style="padding:0 12px">' +
            '<a class="tab' + (tab === 'info' ? ' active' : '') + '" href="#/profile">Informasi Pribadi</a>' +
            '<a class="tab' + (tab === 'security' ? ' active' : '') + '" href="#/profile?tab=security">Keamanan</a></div>' +
            (tab === 'info' ? info : security) + '</div>';

        return {
            title: 'Profil Saya', subtitle: u.full_name, html: html,
            mount: function (root) {
                UI.on(root, 'click', '[data-logout-profile]', function () { Auth.logout(); location.hash = '#/login'; });
                var info = root.querySelector('#info-form');
                if (info) info.addEventListener('submit', function (e) {
                    e.preventDefault();
                    var d = UI.formData(info);
                    if (!d.full_name) return UI.toast('Nama lengkap wajib diisi.', 'error');
                    DB.update('users', u.id, { full_name: d.full_name, email: d.email || null });
                    UI.toast('Profil diperbarui.');
                    Router.reload(); // topbar shows the name too
                });
                var pw = root.querySelector('#pw-form');
                if (pw) {
                    root.querySelector('#show-pw').addEventListener('change', function (e) {
                        pw.querySelectorAll('input[type=password], input[data-pw]').forEach(function (i) {
                            i.setAttribute('data-pw', '1');
                            i.type = e.target.checked ? 'text' : 'password';
                        });
                    });
                    pw.addEventListener('submit', function (e) {
                        e.preventDefault();
                        var d = UI.formData(pw), err = root.querySelector('#pw-error');
                        var msg = d.current !== u.password ? 'Kata sandi saat ini salah.'
                            : d.password.length < 6 ? 'Kata sandi baru minimal 6 karakter.'
                                : d.password !== d.confirm ? 'Konfirmasi kata sandi tidak cocok.' : null;
                        if (msg) { err.textContent = msg; err.hidden = false; return; }
                        DB.update('users', u.id, { password: d.password });
                        UI.toast('Kata sandi berhasil diubah.');
                        Router.refresh();
                    });
                }
            }
        };
    }, { nav: null });
})();
