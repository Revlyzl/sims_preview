/* ==========================================================================
   Login page — auth/login.blade.php, plus one-click demo accounts.
   ========================================================================== */
(function () {
    'use strict';

    var UI = window.UI, Auth = window.Auth, esc = UI.esc;

    window.Pages.login = function () {
        document.title = 'K3 Inspect – Masuk';
        var root = document.getElementById('root');

        var demo = Auth.DEMO_ACCOUNTS.map(function (a) {
            return '<button type="button" class="btn" data-demo="' + esc(a.login) + '">' +
                '<span><b>' + esc(a.label) + '</b><small>' + esc(a.login) + ' / ' + esc(a.password) + '</small></span></button>';
        }).join('');

        root.innerHTML =
            '<div class="login-page"><div class="login-card">' +
            '<div class="logo"><img src="assets/img/logo_ccn.png" alt="K3 Inspect">' +
            '<div class="text-center"><div class="bold">K3 Inspect</div><div class="xs muted" style="text-transform:uppercase;letter-spacing:.05em">CCN Inspection System</div></div></div>' +
            '<div class="card"><div class="card-body" style="padding:28px">' +
            '<h1>Masuk</h1><p class="muted small" style="margin:0 0 20px">Masukkan ID Karyawan atau username dan kata sandi.</p>' +
            '<div class="banner banner-red mb-16" id="login-error" hidden></div>' +
            '<form id="login-form" class="stack" autocomplete="off">' +
            '<div class="field"><label for="login">ID Karyawan / Username</label>' +
            '<input class="input mono" id="login" name="login" placeholder="e.g. 201187 atau muhamad" required></div>' +
            '<div class="field"><label for="password">Kata Sandi</label>' +
            '<input class="input" type="password" id="password" name="password" required></div>' +
            '<label class="check"><input type="checkbox" name="remember" checked> Ingat saya</label>' +
            '<button class="btn btn-primary btn-block" type="submit" style="padding:10px">Masuk</button>' +
            '</form>' +
            '<div class="divider mt-24 mb-16">Akun demo</div>' +
            '<div class="demo-roles">' + demo + '</div>' +
            '</div></div>' +
            '<p class="text-center xs muted mt-16">© Stamford Tyres / CCN – PTFI Site · Demo statis, data tersimpan di browser Anda.</p>' +
            '</div></div>';

        function fail() {
            var err = document.getElementById('login-error');
            err.textContent = 'ID Karyawan, username, atau kata sandi salah.';
            err.hidden = false;
        }

        document.getElementById('login-form').addEventListener('submit', function (e) {
            e.preventDefault();
            var d = UI.formData(e.target);
            if (Auth.attempt(d.login, d.password)) location.hash = '#/dashboard';
            else fail();
        });

        UI.on(root, 'click', '[data-demo]', function (e, el) {
            var acc = Auth.DEMO_ACCOUNTS.filter(function (a) { return a.login === el.getAttribute('data-demo'); })[0];
            document.getElementById('login').value = acc.login;
            document.getElementById('password').value = acc.password;
            if (Auth.attempt(acc.login, acc.password)) location.hash = '#/dashboard';
            else fail();
        });
    };
})();
