/* ==========================================================================
   UI helpers — formatting, shared components (badges, pills, cards),
   modal/drawer/toast primitives and the signature pad.
   ========================================================================== */
(function () {
    'use strict';

    var MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    var DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

    var SHIFTS = {
        pagi: { label: 'Pagi', start: '07:00', end: '16:00' },
        siang: { label: 'Siang', start: '14:00', end: '23:00' },
        malam: { label: 'Malam', start: '22:00', end: '07:00' }
    };

    var RISK = {
        ST: 'Sangat Tinggi',
        T: 'Tinggi',
        S: 'Sedang',
        R: 'Rendah'
    };

    function esc(v) {
        if (v === null || v === undefined) return '';
        return String(v)
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }

    function initials(name) {
        if (!name) return '?';
        var parts = name.replace(/[^A-Za-z ]/g, ' ').trim().split(/\s+/);
        return ((parts[0] || '')[0] + ((parts[1] || '')[0] || '')).toUpperCase();
    }

    function parseYmd(s) {
        if (!s) return null;
        var p = s.split('-');
        return new Date(+p[0], +p[1] - 1, +p[2]);
    }

    function ymd(date) {
        var m = date.getMonth() + 1, d = date.getDate();
        return date.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
    }

    function today() { return ymd(new Date()); }

    /** '2026-05-15' -> '15 Mei 2026' (short=true -> '15 Mei 2026' with short month). */
    function fmtDate(v, short) {
        if (!v) return '—';
        var d = v.length > 10 ? new Date(v) : parseYmd(v);
        return d.getDate() + ' ' + (short ? MONTHS_SHORT : MONTHS)[d.getMonth()] + ' ' + d.getFullYear();
    }

    function fmtDateTime(iso) {
        if (!iso) return '—';
        var d = new Date(iso);
        var hh = d.getHours(), mm = d.getMinutes();
        return fmtDate(iso, true) + ', ' + (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
    }

    function daysBetween(a, b) {
        return Math.round((parseYmd(b) - parseYmd(a)) / 86400000);
    }

    /* ---------- Components ---------- */

    function statusBadge(status) {
        var map = {
            verified: ['badge-green', 'Verified'],
            closed: ['badge-green', 'Closed'],
            submitted: ['badge-amber', 'Pending'],
            draft: ['badge-gray', 'Draft']
        };
        var m = map[status] || ['badge-gray', status];
        return '<span class="badge ' + m[0] + '">' + m[1] + '</span>';
    }

    function risk(level) {
        if (!level) return '<span class="muted">—</span>';
        return '<span class="risk risk-' + level + '" title="' + esc(RISK[level]) + '">' + level + '</span>';
    }

    function infoCard(o) {
        return '<div class="info-card" style="--accent:' + (o.accent || 'var(--brand)') + '">' +
            '<div class="label">' + esc(o.label) + '</div>' +
            '<div class="value">' + esc(o.value) + '<span class="unit">' + esc(o.unit || '') + '</span></div>' +
            '<div class="meta">' + (o.meta || '') + '</div></div>';
    }

    function person(user, opts) {
        if (!user) return '<span class="muted">—</span>';
        opts = opts || {};
        return '<div class="person"><span class="avatar sm' + (opts.gray ? ' gray' : '') + '">' + esc(initials(user.full_name)) + '</span>' +
            '<div><div class="n">' + esc(user.full_name) + '</div>' +
            (opts.badge === false ? '' : '<div class="b">' + esc(user.employee_id) + '</div>') + '</div></div>';
    }

    function formIcon(form, cls) {
        if (form && form.icon_path) return '<img class="form-icon ' + (cls || '') + '" src="' + esc(form.icon_path) + '" alt="">';
        return '<div class="form-icon placeholder ' + (cls || '') + '">' + icon('file', 18) + '</div>';
    }

    function options(list, valueKey, labelKey, selected, placeholder) {
        var html = placeholder !== undefined ? '<option value="">' + esc(placeholder) + '</option>' : '';
        list.forEach(function (it) {
            var v = typeof it === 'object' ? it[valueKey] : it;
            var l = typeof it === 'object' ? (typeof labelKey === 'function' ? labelKey(it) : it[labelKey]) : it;
            html += '<option value="' + esc(v) + '"' + (String(v) === String(selected) ? ' selected' : '') + '>' + esc(l) + '</option>';
        });
        return html;
    }

    function pagination(total, page, perPage) {
        var pages = Math.max(1, Math.ceil(total / perPage));
        if (total === 0) return '';
        var from = (page - 1) * perPage + 1, to = Math.min(total, page * perPage);
        return '<div class="pagination"><span>Menampilkan ' + from + '–' + to + ' dari ' + total + ' data</span>' +
            '<div class="row"><button class="btn btn-sm" data-page="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>‹ Sebelumnya</button>' +
            '<span class="small">' + page + ' / ' + pages + '</span>' +
            '<button class="btn btn-sm" data-page="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>Berikutnya ›</button></div></div>';
    }

    /* ---------- Icons (feather-style, same as the original Blade views) ---------- */
    var ICONS = {
        grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>',
        checkSquare: '<path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/>',
        calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
        fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
        file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/>',
        filePlus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M12 18v-6"/><path d="M9 15h6"/>',
        clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
        users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
        user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
        home: '<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>',
        shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
        building: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 21V9h6v12"/><path d="M9 3v3"/><path d="M15 3v3"/>',
        layers: '<path d="M3 6h18"/><path d="M3 12h18"/><path d="M3 18h18"/><path d="M7 6v12"/>',
        list: '<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',
        help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
        map: '<polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/><line x1="8" y1="2" x2="8" y2="18"/><line x1="16" y1="6" x2="16" y2="22"/>',
        pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
        alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
        check: '<polyline points="20 6 9 17 4 12"/>',
        x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
        plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
        menu: '<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>',
        logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
        lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
        download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
        upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
        filter: '<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>',
        arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
        arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
        refresh: '<polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>',
        image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>',
        settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
        swap: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
        search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>'
    };

    function icon(name, size) {
        size = size || 15;
        return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
    }

    /* ---------- Events ---------- */

    function on(root, type, selector, handler) {
        root.addEventListener(type, function (e) {
            var el = e.target.closest(selector);
            if (el && root.contains(el)) handler(e, el);
        });
    }

    function formData(form) {
        var out = {};
        Array.prototype.forEach.call(form.elements, function (el) {
            if (!el.name || el.disabled) return;
            if (el.type === 'checkbox') {
                if (el.name.slice(-2) === '[]') {
                    var k = el.name.slice(0, -2);
                    out[k] = out[k] || [];
                    if (el.checked) out[k].push(el.value);
                } else {
                    out[el.name] = el.checked;
                }
            } else if (el.type === 'radio') {
                if (el.checked) out[el.name] = el.value;
            } else {
                out[el.name] = el.value.trim();
            }
        });
        return out;
    }

    /* ---------- Toast ---------- */

    function toast(message, type) {
        var box = document.getElementById('toasts');
        var el = document.createElement('div');
        el.className = 'toast ' + (type || 'success');
        el.textContent = message;
        box.appendChild(el);
        setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; }, 3200);
        setTimeout(function () { el.remove(); }, 3600);
    }

    /* ---------- Modal & drawer ---------- */

    var openLayers = [];

    function layer(kind, o) {
        var overlay = document.createElement('div');
        overlay.className = 'overlay';
        var panel = document.createElement('div');
        panel.className = kind + (o.wide ? ' wide' : '');
        panel.setAttribute('role', 'dialog');
        panel.innerHTML =
            '<div class="' + kind + '-header"><h3>' + esc(o.title) + '</h3>' +
            '<button class="icon-btn" data-close aria-label="Tutup">' + icon('x', 14) + '</button></div>' +
            '<div class="' + kind + '-body">' + (o.body || '') + '</div>' +
            (o.footer ? '<div class="' + kind + '-footer">' + o.footer + '</div>' : '');
        document.body.appendChild(overlay);
        document.body.appendChild(panel);

        var api = {
            el: panel,
            close: function () {
                overlay.remove();
                panel.remove();
                openLayers = openLayers.filter(function (l) { return l !== api; });
            }
        };
        openLayers.push(api);
        overlay.addEventListener('click', api.close);
        on(panel, 'click', '[data-close]', function () { api.close(); });
        var first = panel.querySelector('input:not([type=hidden]):not([disabled]), select, textarea');
        if (first && o.autofocus !== false) setTimeout(function () { first.focus(); }, 50);
        if (o.onMount) o.onMount(panel, api);
        return api;
    }

    function modal(o) { return layer('modal', o); }
    function drawer(o) { return layer('drawer', o); }

    function closeAll() { openLayers.slice().forEach(function (l) { l.close(); }); }

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && openLayers.length) openLayers[openLayers.length - 1].close();
    });

    function confirmBox(o) {
        return new Promise(function (resolve) {
            var done = false;
            var m = modal({
                title: o.title || 'Konfirmasi',
                body: '<p style="margin:0;font-size:13px;line-height:1.5">' + (o.message || '') + '</p>',
                footer: '<button class="btn" data-close>Batal</button><button class="btn ' + (o.okClass || 'btn-primary') + '" data-ok>' + esc(o.okText || 'Ya, lanjutkan') + '</button>',
                autofocus: false
            });
            m.el.querySelector('[data-ok]').addEventListener('click', function () { done = true; m.close(); resolve(true); });
            var origClose = m.close;
            m.close = function () { origClose(); if (!done) resolve(false); };
        });
    }

    /* ---------- Signature pad ---------- */

    function signaturePad(canvas) {
        var ctx = canvas.getContext('2d');
        var drawing = false, empty = true, last = null;

        function resize() {
            var ratio = window.devicePixelRatio || 1;
            var rect = canvas.getBoundingClientRect();
            canvas.width = rect.width * ratio;
            canvas.height = rect.height * ratio;
            ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
            ctx.lineWidth = 2.2;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.strokeStyle = '#1a237e';
            empty = true;
        }
        function pos(e) {
            var rect = canvas.getBoundingClientRect();
            return { x: e.clientX - rect.left, y: e.clientY - rect.top };
        }
        canvas.addEventListener('pointerdown', function (e) {
            drawing = true;
            last = pos(e);
            canvas.setPointerCapture(e.pointerId);
        });
        canvas.addEventListener('pointermove', function (e) {
            if (!drawing) return;
            var p = pos(e);
            ctx.beginPath();
            ctx.moveTo(last.x, last.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();
            last = p;
            empty = false;
            if (api.onChange) api.onChange();
        });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) {
            canvas.addEventListener(t, function () { drawing = false; });
        });
        resize();

        var api = {
            clear: function () { ctx.clearRect(0, 0, canvas.width, canvas.height); empty = true; if (api.onChange) api.onChange(); },
            isEmpty: function () { return empty; },
            toDataURL: function () { return canvas.toDataURL('image/png'); },
            onChange: null
        };
        return api;
    }

    window.UI = {
        MONTHS: MONTHS, MONTHS_SHORT: MONTHS_SHORT, DAYS: DAYS, SHIFTS: SHIFTS, RISK: RISK,
        esc: esc, initials: initials, parseYmd: parseYmd, ymd: ymd, today: today,
        fmtDate: fmtDate, fmtDateTime: fmtDateTime, daysBetween: daysBetween,
        statusBadge: statusBadge, risk: risk, infoCard: infoCard, person: person, formIcon: formIcon,
        options: options, pagination: pagination, icon: icon,
        on: on, formData: formData, toast: toast,
        modal: modal, drawer: drawer, closeAll: closeAll, confirm: confirmBox,
        signaturePad: signaturePad
    };
})();
