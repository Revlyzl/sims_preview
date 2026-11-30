/* ==========================================================================
   Store — in-browser replacement for the Laravel/MySQL backend.
   All tables live in one object persisted to localStorage.
   ========================================================================== */
(function () {
    'use strict';

    var STORAGE_KEY = 'k3inspect.demo.v1';

    // Same prefixed-ID scheme as App\Traits\HasPrefixedCode.
    var PREFIX = {
        companies: ['COMP-', 2],
        roles: ['ROLE-', 2],
        departments: ['DEPT-', 2],
        crews: ['CREW-', 2],
        users: ['EMP-', 3],
        sessions: ['SESS-', 3],
        work_areas: ['AREA-', 4],
        checklist_items: ['CHK-', 3],
        checklist_responses: ['CHKR-', 6],
        hazard_forms: ['FORM-', 2],
        vh_categories: ['VHCAT-', 3],
        vh_questions: ['VHQ-', 3],
        vh_sessions: ['VHS-', 4],
        vh_responses: ['VHR-', 6],
        signatures: ['SIGN-', 5],
        weekly_sessions: ['WSESS-', 4],
        weekly_categories: ['WCAT-', 3],
        weekly_items: ['WITEM-', 4],
        weekly_responses: ['WRSP-', 6]
    };

    var TABLES = Object.keys(PREFIX).concat(['icons']);

    function emptyData() {
        var d = { __seq: {}, __version: 1 };
        TABLES.forEach(function (t) { d[t] = []; });
        return d;
    }

    function pad(n, len) {
        var s = String(n);
        while (s.length < len) s = '0' + s;
        return s;
    }

    /** Generate the next ID for a table inside a data object. */
    function makeId(data, table) {
        var cfg = PREFIX[table];
        if (!cfg) throw new Error('Unknown table ' + table);
        var next = (data.__seq[table] || 0) + 1;
        data.__seq[table] = next;
        return cfg[0] + pad(next, cfg[1]);
    }

    var DB = {
        data: null,
        PREFIX: PREFIX,
        makeId: makeId,
        emptyData: emptyData,

        init: function () {
            var raw = null;
            try { raw = window.localStorage.getItem(STORAGE_KEY); } catch (e) { /* storage blocked */ }
            if (raw) {
                try { this.data = JSON.parse(raw); } catch (e) { this.data = null; }
            }
            if (!this.data || this.data.__version !== 1) {
                this.data = window.Seed.build();
                this.save();
            }
        },

        save: function () {
            try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data)); } catch (e) { /* ignore */ }
        },

        reset: function () {
            this.data = window.Seed.build();
            this.save();
        },

        all: function (table) { return this.data[table]; },

        find: function (table, id) {
            var rows = this.data[table];
            for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return rows[i];
            return null;
        },

        where: function (table, fn) { return this.data[table].filter(fn); },

        first: function (table, fn) {
            var rows = this.data[table];
            for (var i = 0; i < rows.length; i++) if (fn(rows[i])) return rows[i];
            return null;
        },

        insert: function (table, row) {
            row.id = makeId(this.data, table);
            var now = new Date().toISOString();
            if (!row.created_at) row.created_at = now;
            row.updated_at = now;
            this.data[table].push(row);
            this.save();
            return row;
        },

        update: function (table, id, patch) {
            var row = this.find(table, id);
            if (!row) return null;
            Object.keys(patch).forEach(function (k) { row[k] = patch[k]; });
            row.updated_at = new Date().toISOString();
            this.save();
            return row;
        },

        remove: function (table, id) {
            this.data[table] = this.data[table].filter(function (r) { return r.id !== id; });
            this.save();
        },

        removeWhere: function (table, fn) {
            this.data[table] = this.data[table].filter(function (r) { return !fn(r); });
            this.save();
        },

        /* ---------- Common lookups ---------- */
        roleName: function (user) {
            var r = user && this.find('roles', user.role_id);
            return r ? r.role_name : '';
        },
        userName: function (id) {
            var u = id && this.find('users', id);
            return u ? u.full_name : '—';
        },
        deptName: function (id) {
            var d = id && this.find('departments', id);
            return d ? d.department_name : '—';
        },
        crewName: function (id) {
            var c = id && this.find('crews', id);
            return c ? c.crew_name : '—';
        },
        usersByRole: function (roleName) {
            var self = this;
            return this.data.users.filter(function (u) { return u.active && self.roleName(u) === roleName; })
                .sort(function (a, b) { return a.full_name.localeCompare(b.full_name); });
        },

        /* ---------- Inspection helpers ---------- */
        areasOf: function (sessionId) {
            return this.where('work_areas', function (a) { return a.session_id === sessionId; })
                .sort(function (a, b) { return a.area_number - b.area_number; });
        },
        vhsOfArea: function (areaId) {
            return this.where('vh_sessions', function (v) { return v.work_area_id === areaId; });
        },
        vhsOfSession: function (sessionId) {
            var self = this;
            var out = [];
            this.areasOf(sessionId).forEach(function (a) { out = out.concat(self.vhsOfArea(a.id)); });
            return out;
        },
        activeChecklistItems: function () {
            return this.where('checklist_items', function (i) { return i.is_active; })
                .sort(function (a, b) {
                    return a.section_code === b.section_code ? a.item_number - b.item_number : a.section_code.localeCompare(b.section_code);
                });
        },
        formQuestions: function (formId, activeOnly) {
            return this.where('vh_questions', function (q) {
                return q.hazard_form_id === formId && (!activeOnly || q.is_active);
            }).sort(function (a, b) { return a.question_order - b.question_order; });
        },
        formCategories: function (formId) {
            return this.where('vh_categories', function (c) { return c.hazard_form_id === formId; })
                .sort(function (a, b) { return a.display_order - b.display_order; });
        },
        highestRisk: function (sessionId) {
            var order = { ST: 4, T: 3, S: 2, R: 1 };
            var best = null;
            this.areasOf(sessionId).forEach(function (a) {
                if (!best || order[a.risk_level] > order[best]) best = a.risk_level;
            });
            return best;
        },
        signature: function (sessionId, role) {
            return this.first('signatures', function (s) { return s.session_id === sessionId && s.signer_role === role; });
        }
    };

    // Bind methods so lookups can be passed around directly, e.g. ids.map(DB.deptName).
    Object.keys(DB).forEach(function (k) {
        if (typeof DB[k] === 'function') DB[k] = DB[k].bind(DB);
    });

    window.DB = DB;
})();
