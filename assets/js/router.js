/* ==========================================================================
   Router + app shell. Hash routes (#/inspections/SESS-001/checklist) map to
   page handlers; the shell (sidebar, topbar) mirrors layouts/app.blade.php.
   ========================================================================== */
(function () {
    'use strict';

    var UI = window.UI, DB = window.DB, Auth = window.Auth;
    var esc = UI.esc, icon = UI.icon;
    var routes = [];

    /* ---------- Navigation (sidebar) ---------- */

    var NAV = [
        { key: 'dashboard', label: 'Dashboard', icon: 'grid', href: '#/dashboard' },
        { group: 'Inspeksi' },
        { key: 'inspections', label: 'Daily K3', icon: 'checkSquare', href: '#/inspections' },
        { key: 'weekly', label: 'Weekly Inspection', icon: 'calendar', href: '#/weekly-inspections', tag: 'DEV', title: 'Dalam Pengembangan' },
        { group: 'Reports' },
        { key: 'reports', label: 'Verifikasi Pengawas', icon: 'fileText', href: '#/reports' },
        { key: 'history', label: 'History', icon: 'clock', href: '#/history' },
        { group: 'Manajemen', roles: ['Admin', 'Supervisor'] },
        { key: 'people', label: 'Kelola Karyawan', icon: 'users', href: '#/people', roles: ['Admin', 'Supervisor'] },
        { group: 'Pengaturan Formulir', roles: ['Admin', 'Supervisor'] },
        { key: 'form-builder', label: 'Formulir Bahaya', icon: 'filePlus', href: '#/form-builder', roles: ['Admin', 'Supervisor'] },
        { key: 'checklist-builder', label: 'Item Checklist Harian', icon: 'checkSquare', href: '#/form-builder/checklist', roles: ['Admin', 'Supervisor'] },
        { group: 'Master Data', roles: ['Admin'] },
        { key: 'master/companies', label: 'Perusahaan', icon: 'home', roles: ['Admin'] },
        { key: 'master/roles', label: 'Peran', icon: 'shield', roles: ['Admin'] },
        { key: 'master/departments', label: 'Departemen', icon: 'building', roles: ['Admin'] },
        { key: 'master/employees', label: 'Karyawan', icon: 'user', roles: ['Admin'] },
        { key: 'master/crews', label: 'Kru', icon: 'users', roles: ['Admin'] },
        { key: 'master/hazard-forms', label: 'Form Hazard', icon: 'fileText', roles: ['Admin'] },
        { key: 'master/vh-categories', label: 'Kategori VH', icon: 'layers', roles: ['Admin'] },
        { key: 'master/checklist-items', label: 'Item Checklist', icon: 'list', roles: ['Admin'] },
        { key: 'master/vh-questions', label: 'Pertanyaan VH', icon: 'help', roles: ['Admin'] },
        { group: 'Transaction Data', roles: ['Admin'] },
        { key: 'master/inspection-sessions', label: 'Sesi Inspeksi', icon: 'fileText', roles: ['Admin'] },
        { key: 'master/work-areas', label: 'Area Kerja', icon: 'map', roles: ['Admin'] },
        { key: 'master/vehicle-hazard-sessions', label: 'Formulir Hazard', icon: 'file', roles: ['Admin'] },
        { key: 'master/checklist-responses', label: 'Respon Checklist', icon: 'checkSquare', roles: ['Admin'] },
        { key: 'master/vh-responses', label: 'Respon VH', icon: 'list', roles: ['Admin'] },
        { key: 'master/signatures', label: 'Tanda Tangan', icon: 'pen', roles: ['Admin'] }
    ];

    function navHtml(role, active) {
        return NAV.filter(function (n) { return !n.roles || n.roles.indexOf(role) !== -1; }).map(function (n) {
            if (n.group) return '<div class="nav-group">' + esc(n.group) + '</div>';
            var href = n.href || '#/' + n.key;
            return '<a class="nav-item' + (n.key === active ? ' active' : '') + '" href="' + href + '"' + (n.title ? ' title="' + esc(n.title) + '"' : '') + '>' +
                icon(n.icon) + '<span>' + esc(n.label) + '</span>' + (n.tag ? '<span class="nav-tag">' + n.tag + '</span>' : '') + '</a>';
        }).join('');
    }

    /* ---------- Shell ---------- */

    function shellHtml(user, role) {
        var switches = Auth.DEMO_ACCOUNTS.map(function (a) {
            return '<button data-switch="' + esc(a.login) + '">' + icon('swap', 13) + ' ' + esc(a.label) + (Auth.is(a.role) ? ' <span class="muted xs">(aktif)</span>' : '') + '</button>';
        }).join('');

        return '<div class="app" id="app">' +
            '<div class="backdrop" data-nav-close></div>' +
            '<aside class="sidebar">' +
            '<div class="sidebar-brand"><div class="brand"><img src="assets/img/logo_ccn.png" alt="K3 Inspect">' +
            '<div><div class="title">K3 Inspect</div><div class="subtitle">CCN Inspection System</div></div></div>' +
            '<button class="sidebar-close" data-nav-close aria-label="Tutup menu">' + icon('x', 14) + '</button></div>' +
            '<nav class="sidebar-nav" id="nav"></nav>' +
            '<div class="sidebar-footer"><button data-reset-demo>' + icon('refresh', 12) + ' Reset data demo</button></div>' +
            '</aside>' +
            '<div class="main">' +
            '<header class="topbar"><div class="topbar-left">' +
            '<button class="topbar-menu" data-nav-open aria-label="Buka menu">' + icon('menu', 16) + '</button>' +
            '<div style="min-width:0"><div class="page-title truncate" id="page-title"></div><div class="page-subtitle truncate" id="page-subtitle"></div></div></div>' +
            '<div class="topbar-right">' +
            '<div class="user-meta"><div class="name">' + esc(user.full_name) + '</div><div class="badge-no">' + esc(user.employee_id) + ' · ' + esc(Auth.roleLabel(role)) + '</div></div>' +
            '<button class="avatar" data-user-menu aria-label="Menu pengguna">' + esc(UI.initials(user.full_name)) + '</button>' +
            '<div class="dropdown" id="user-menu" hidden>' +
            '<a href="#/profile">' + icon('user', 14) + ' Profil Saya</a>' +
            '<hr><div class="dd-label">Ganti peran (demo)</div>' + switches +
            '<hr><button class="danger" data-logout>' + icon('logout', 14) + ' Keluar</button>' +
            '</div></div></header>' +
            '<main class="content" id="content"></main>' +
            '</div></div>';
    }

    function footerHtml() {
        return '<footer class="footer"><span>© ' + new Date().getFullYear() + ' Stamford Tyres (Indonesia) · PT Central Cintra Nusantara. All rights reserved.</span>' +
            '<span>Designed &amp; developed by Reagen Pinontoan · v1.0.0 · <b>Demo</b></span></footer>';
    }

    var shellUser = null;

    function mountShell(user, role) {
        var root = document.getElementById('root');
        root.innerHTML = shellHtml(user, role);
        shellUser = user.id + '|' + role;
        var app = document.getElementById('app');

        UI.on(app, 'click', '[data-nav-open]', function () { app.classList.add('nav-open'); });
        UI.on(app, 'click', '[data-nav-close]', function () { app.classList.remove('nav-open'); });
        UI.on(app, 'click', '.nav-item', function () { app.classList.remove('nav-open'); });
        UI.on(app, 'click', '[data-user-menu]', function (e) {
            e.stopPropagation();
            var m = document.getElementById('user-menu');
            m.hidden = !m.hidden;
        });
        UI.on(app, 'click', '[data-logout]', function () {
            Auth.logout();
            location.hash = '#/login';
        });
        UI.on(app, 'click', '[data-switch]', function (e, el) {
            var acc = Auth.DEMO_ACCOUNTS.filter(function (a) { return a.login === el.getAttribute('data-switch'); })[0];
            Auth.attempt(acc.login, acc.password);
            UI.toast('Masuk sebagai ' + Auth.user().full_name + ' (' + acc.label + ')', 'info');
            Router.render();
        });
        UI.on(app, 'click', '[data-reset-demo]', function () {
            UI.confirm({
                title: 'Reset data demo',
                message: 'Semua perubahan yang Anda buat di demo ini akan dihapus dan data contoh dipulihkan.',
                okText: 'Reset'
            }).then(function (ok) {
                if (!ok) return;
                DB.reset();
                if (!Auth.user()) Auth.logout();
                UI.toast('Data demo dipulihkan.');
                shellUser = null;
                Router.render();
            });
        });
    }

    document.addEventListener('click', function (e) {
        var m = document.getElementById('user-menu');
        if (m && !m.hidden && !e.target.closest('#user-menu')) m.hidden = true;
        // Close any open "Kelola" style popovers.
        document.querySelectorAll('.menu-wrap .dropdown:not([hidden])').forEach(function (d) {
            if (!d.parentNode.contains(e.target)) d.hidden = true;
        });
    });

    /* ---------- Routing ---------- */

    function compile(pattern) {
        var keys = [];
        var re = pattern.replace(/:([a-zA-Z_]+)/g, function (_, k) { keys.push(k); return '([^/]+)'; });
        return { re: new RegExp('^' + re + '$'), keys: keys };
    }

    function parseHash() {
        var h = location.hash.replace(/^#/, '') || '/dashboard';
        var qi = h.indexOf('?');
        var path = qi === -1 ? h : h.slice(0, qi);
        var query = {};
        if (qi !== -1) {
            h.slice(qi + 1).split('&').forEach(function (kv) {
                if (!kv) return;
                var p = kv.split('=');
                query[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
            });
        }
        return { path: path, query: query };
    }

    function forbidden() {
        return {
            title: 'Akses Ditolak',
            html: '<div class="card"><div class="card-body text-center" style="padding:48px 24px">' +
                '<div style="font-size:42px;font-weight:300;color:var(--brand)">403</div>' +
                '<p class="muted">Akses ditolak. Peran Anda tidak diizinkan mengakses halaman ini.</p>' +
                '<a class="btn" href="#/dashboard">Kembali ke Dashboard</a></div></div>'
        };
    }

    function notFound() {
        return {
            title: 'Tidak Ditemukan',
            html: '<div class="card"><div class="card-body text-center" style="padding:48px 24px">' +
                '<div style="font-size:42px;font-weight:300;color:var(--gray-500)">404</div>' +
                '<p class="muted">Halaman atau data tidak ditemukan.</p>' +
                '<a class="btn" href="#/dashboard">Kembali ke Dashboard</a></div></div>'
        };
    }

    var Router = {
        add: function (pattern, handler, opts) {
            var c = compile(pattern);
            routes.push({ re: c.re, keys: c.keys, handler: handler, opts: opts || {} });
        },

        go: function (path) {
            if (location.hash === '#' + path) Router.render();
            else location.hash = '#' + path;
        },

        /** Re-render the current route (after a data change). */
        refresh: function () { Router.render(true); },

        /** Rebuild sidebar/topbar too (e.g. after the user's own name changes). */
        reload: function () { shellUser = null; Router.render(true); },

        render: function (keepScroll) {
            var loc = parseHash();
            var user = Auth.user();

            if (!user) {
                shellUser = null;
                window.Pages.login();
                return;
            }
            if (loc.path === '/login' || loc.path === '/') { location.hash = '#/dashboard'; return; }

            var role = Auth.role();
            if (shellUser !== user.id + '|' + role || !document.getElementById('content')) mountShell(user, role);
            UI.closeAll();

            var match = null, params = {};
            for (var i = 0; i < routes.length; i++) {
                var m = routes[i].re.exec(loc.path);
                if (m) {
                    match = routes[i];
                    match.keys.forEach(function (k, idx) { params[k] = decodeURIComponent(m[idx + 1]); });
                    break;
                }
            }

            var page;
            if (!match) page = notFound();
            else if (match.opts.roles && match.opts.roles.indexOf(role) === -1) page = forbidden();
            else page = match.handler({ params: params, query: loc.query, user: user, role: role, path: loc.path });
            if (!page) return; // handler redirected
            if (page === 404) page = notFound();
            if (page === 403) page = forbidden();

            var navKey = match ? (match.opts.navFromParam ? 'master/' + params[match.opts.navFromParam] : match.opts.nav) : null;
            document.getElementById('nav').innerHTML = navHtml(role, navKey);
            document.getElementById('page-title').textContent = page.title || '';
            document.getElementById('page-subtitle').textContent = page.subtitle || '';
            document.title = 'K3 Inspect – ' + (page.title || 'Demo');

            var content = document.getElementById('content');
            var scroll = content.scrollTop;
            content.innerHTML = '<div class="content-inner">' + page.html + footerHtml() + '</div>';
            content.scrollTop = keepScroll === true ? scroll : 0;
            if (page.mount) page.mount(content.firstChild);
        },

        start: function () {
            window.addEventListener('hashchange', function () { Router.render(); });
            Router.render();
        }
    };

    window.Router = Router;
    window.Pages = window.Pages || {};
})();
