/* ==========================================================================
   Auth — demo session kept in localStorage. Mirrors LoginController:
   login by employee_id (badge) or username, account must be active.
   ========================================================================== */
(function () {
    'use strict';

    var KEY = 'k3inspect.demo.auth';

    // Quick-login shortcuts shown on the login card.
    var DEMO_ACCOUNTS = [
        { role: 'Admin', label: 'Admin', login: 'ADMIN', password: 'admin123' },
        { role: 'Inspector', label: 'Inspector', login: '201187', password: 'password' },
        { role: 'Supervisor', label: 'Pengawas', login: '1632095', password: 'password' },
        { role: 'Foreman', label: 'Foreman', login: '3112601', password: 'password' }
    ];

    function read() {
        try { return window.localStorage.getItem(KEY); } catch (e) { return memory; }
    }
    function write(v) {
        memory = v;
        try {
            if (v) window.localStorage.setItem(KEY, v); else window.localStorage.removeItem(KEY);
        } catch (e) { /* ignore */ }
    }
    var memory = null;

    var Auth = {
        DEMO_ACCOUNTS: DEMO_ACCOUNTS,

        user: function () {
            var id = read();
            var u = id && window.DB.find('users', id);
            return u && u.active ? u : null;
        },

        role: function () {
            var u = this.user();
            return u ? window.DB.roleName(u) : null;
        },

        /** Role label used in the UI ("Supervisor" is shown as "Pengawas"). */
        roleLabel: function (name) {
            return name === 'Supervisor' ? 'Pengawas' : name;
        },

        is: function () {
            var r = this.role();
            for (var i = 0; i < arguments.length; i++) if (arguments[i] === r) return true;
            return false;
        },

        attempt: function (login, password) {
            login = (login || '').trim();
            var u = window.DB.first('users', function (x) {
                return x.employee_id === login || (x.username && x.username === login.toLowerCase());
            });
            if (!u || !u.active || u.password !== password) return false;
            write(u.id);
            return true;
        },

        loginAs: function (userId) { write(userId); },

        logout: function () { write(null); }
    };

    window.Auth = Auth;
})();
