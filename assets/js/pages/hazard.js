/* ==========================================================================
   Hazard forms per session (inspections/hazard/index + show).
   Two answer columns per question: CCC (Inspector) and CCFV (Pengawas).
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Insp = window.Insp, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;

    function completion(p) {
        if (p.ccc === p.total && p.ccfv === p.total) return '<span class="badge badge-green">Lengkap</span>';
        if (p.ccc || p.ccfv) return '<span class="badge badge-amber">Sebagian</span>';
        return '<span class="badge badge-gray">Belum Diisi</span>';
    }

    function bar(label, n, total, green) {
        var pct = total ? Math.round(n / total * 100) : 0;
        return '<div class="mt-8"><div class="row between xs"><span class="muted">' + label + '</span><span class="mono">' + n + '/' + total + '</span></div>' +
            '<div class="progress' + (green ? ' green' : '') + '"><span style="width:' + pct + '%"></span></div></div>';
    }

    /* ---------- List ---------- */

    Router.add('/inspections/:id/hazard-forms', function (ctx) {
        var s = DB.find('sessions', ctx.params.id);
        if (!s) return 404;
        var areas = DB.areasOf(s.id);

        var blocks = areas.map(function (a) {
            var vhs = DB.vhsOfArea(a.id);
            var cards = vhs.map(function (v) {
                var f = DB.find('hazard_forms', v.hazard_form_id), p = Insp.vhProgress(v);
                return '<a class="card" style="display:block" href="#/inspections/' + s.id + '/hazard-forms/' + v.id + '"><div class="card-body">' +
                    '<div class="row" style="align-items:flex-start">' + UI.formIcon(f) + '<div style="flex:1;min-width:0">' +
                    '<div class="row between"><span class="bold">' + esc(f.form_name) + '</span>' + completion(p) + '</div>' +
                    '<div class="small muted">' + esc(f.description) + '</div><div class="mono xs muted mt-8">' + v.id + '</div></div></div>' +
                    bar('CCC (Inspector)', p.ccc, p.total) + bar('CCFV (Pengawas)', p.ccfv, p.total, true) +
                    '</div></a>';
            }).join('');
            return '<div class="section-title"><span>Area #' + a.area_number + ' — ' + esc(a.area_name) + ' ' + UI.risk(a.risk_level) + '</span><span class="xs muted">' + vhs.length + ' formulir</span></div>' +
                '<div class="grid grid-2">' + cards + '</div>';
        }).join('');

        var html = window.InspUI.sessionHeader(s, { back: '#/inspections/' + s.id, backLabel: 'Kembali ke detail sesi' }) +
            (blocks || '<div class="card empty mt-16">Belum ada area kerja dengan formulir hazard.</div>');
        return { title: 'Formulir Hazard', subtitle: s.id + ' · ' + Insp.title(s), html: html };
    }, { nav: 'inspections' });

    /* ---------- Fill ---------- */

    function answerBox(kind, q, r, editable, lockLabel) {
        var isCcc = kind === 'ccc';
        var val = r ? r[kind + '_answer'] : null;
        var note = r ? r[kind + '_note'] : '';
        var btn = function (v, onCls) {
            return '<button type="button" class="toggle' + (val === v ? ' ' + onCls : '') + '" data-q="' + q.id + '" data-kind="' + kind + '" data-val="' + v + '" data-on="' + onCls + '"' + (editable ? '' : ' disabled') + '>' + v + '</button>';
        };
        return '<div class="answer-box ' + kind + (editable ? '' : ' locked') + '" data-box="' + kind + '">' +
            '<div class="ab-title"><span>' + (isCcc ? 'CCC — Inspector' : 'CCFV — Pengawas') + '</span>' +
            (editable ? '' : '<span class="muted" style="text-transform:none;font-weight:500">' + icon('lock', 11) + ' ' + lockLabel + '</span>') + '</div>' +
            '<div class="toggle-group">' + btn('Ya', 'on-green') + btn('Tidak', 'on-red') + btn('NA', 'on-gray') + '</div>' +
            '<div class="mt-8" data-note-wrap' + (val && val !== 'Ya' ? '' : ' hidden') + '><input class="input" data-note-q="' + q.id + '" data-note-kind="' + kind + '" value="' + esc(note || '') + '" placeholder="Catatan..."' + (editable ? '' : ' disabled') + '></div>' +
            '</div>';
    }

    Router.add('/inspections/:id/hazard-forms/:vhs', function (ctx) {
        var s = DB.find('sessions', ctx.params.id);
        var v = DB.find('vh_sessions', ctx.params.vhs);
        if (!s || !v) return 404;
        var role = ctx.role;
        var area = DB.find('work_areas', v.work_area_id);
        var form = DB.find('hazard_forms', v.hazard_form_id);
        var all = DB.vhsOfSession(s.id);
        var idx = all.map(function (x) { return x.id; }).indexOf(v.id);
        var prev = all[idx - 1], next = all[idx + 1];

        var canCcc = Insp.canEditCCC(s, role), canCcfv = Insp.canEditCCFV(s, role);
        var cccLock = s.status !== 'draft' ? 'Terkunci' : 'Hanya Inspector';
        var ccfvLock = s.status === 'verified' ? 'Terkunci' : 'Hanya Pengawas';
        var view = ctx.query.view || (role === 'Inspector' ? 'ccc' : role === 'Supervisor' ? 'ccfv' : 'both');

        var resp = Insp.vhResponses(v.id);
        var cats = DB.formCategories(form.id).map(function (c) {
            var qs = DB.formQuestions(form.id, true).filter(function (q) { return q.category_id === c.id; });
            if (!qs.length) return '';
            var rows = qs.map(function (q) {
                var r = resp[q.id];
                var boxes = (view !== 'ccfv' ? answerBox('ccc', q, r, canCcc, cccLock) : '') +
                    (view !== 'ccc' ? answerBox('ccfv', q, r, canCcfv, ccfvLock) : '');
                return '<div class="question" data-question="' + q.id + '"><div class="q-text"><span class="mono bold muted">' + q.question_order + '.</span> ' + esc(q.question_text) + '</div>' +
                    '<div class="answers' + (view === 'both' ? '' : ' single') + '">' + boxes + '</div></div>';
            }).join('');
            return '<div class="card"><div class="card-header"><div class="card-title">' + esc(c.category_name) + '</div><span class="xs muted">' + qs.length + ' pertanyaan</span></div>' + rows + '</div>';
        }).join('');

        var base = '#/inspections/' + s.id + '/hazard-forms/' + v.id;
        var segBtn = function (key, label, cls) {
            return '<a class="' + (view === key ? 'active ' + cls : '') + '" href="' + base + '?view=' + key + '">' + label + '</a>';
        };
        var p = Insp.vhProgress(v);
        var editable = canCcc || canCcfv;

        var html =
            '<div class="row between wrap"><a class="link small" href="#/inspections/' + s.id + '/hazard-forms">' + icon('arrowLeft', 12) + ' Semua formulir hazard</a>' +
            '<div class="row">' +
            (prev ? '<a class="btn btn-sm" href="#/inspections/' + s.id + '/hazard-forms/' + prev.id + '">‹ Sebelumnya</a>' : '<button class="btn btn-sm" disabled>‹ Sebelumnya</button>') +
            '<span class="small muted">Formulir ' + (idx + 1) + ' / ' + all.length + '</span>' +
            (next ? '<a class="btn btn-sm" href="#/inspections/' + s.id + '/hazard-forms/' + next.id + '">Berikutnya ›</a>' : '<button class="btn btn-sm" disabled>Berikutnya ›</button>') +
            '</div></div>' +
            '<div class="card mt-8"><div class="card-body">' +
            '<div class="row wrap" style="align-items:flex-start;gap:14px">' + UI.formIcon(form, 'lg') +
            '<div style="flex:1;min-width:200px"><div class="row wrap"><span class="mono small muted">' + v.id + '</span>' + UI.statusBadge(s.status) + '</div>' +
            '<div style="font-size:18px;font-weight:600;margin-top:2px">' + esc(form.form_name) + '</div>' +
            '<div class="small muted">Area #' + area.area_number + ' — ' + esc(area.area_name) + ' ' + UI.risk(area.risk_level) + '</div></div></div>' +
            '<div class="meta-grid mt-16">' +
            [['Sesi', s.id], ['Tanggal', UI.fmtDate(s.inspection_date)], ['Inspector (CCC)', DB.userName(s.inspector_id) + ' · ' + p.ccc + '/' + p.total], ['Pengawas (CCFV)', DB.userName(s.supervisor_id) + ' · ' + p.ccfv + '/' + p.total]]
                .map(function (m) { return '<div><div class="k">' + m[0] + '</div><div class="v">' + esc(m[1]) + '</div></div>'; }).join('') +
            '</div></div></div>' +
            '<div class="row between wrap mt-16"><div class="row"><span class="small muted">Lihat Kolom</span><div class="seg">' +
            segBtn('ccc', 'CCC (Inspector)', 'red') + segBtn('ccfv', 'CCFV (Pengawas)', 'green') + segBtn('both', 'Keduanya', '') +
            '</div></div>' +
            (s.status !== 'draft' ? '<span class="small muted">' + icon('lock', 12) + ' CCC dikunci (sesi sudah disubmit)</span>' : '') + '</div>' +
            '<div class="stack mt-16" id="questions">' + (cats || '<div class="card empty">Formulir ini belum memiliki pertanyaan aktif.</div>') + '</div>' +
            '<div class="row end wrap mt-16">' +
            '<a class="btn" href="#/inspections/' + s.id + '/hazard-forms">Batal</a>' +
            (editable ? '<button class="btn" data-save="stay">Simpan Respon</button>' +
                (next ? '<button class="btn btn-primary" data-save="next">Simpan &amp; Lanjut ' + icon('arrowRight', 13) + '</button>'
                    : '<button class="btn btn-success" data-save="list">' + icon('check', 13) + ' Simpan &amp; Selesai</button>')
                : '<button class="btn" disabled>' + icon('lock', 13) + ' Terkunci</button>') +
            '</div>';

        return {
            title: form.form_name, subtitle: s.id + ' · Area #' + area.area_number, html: html,
            mount: function (root) {
                var box = root.querySelector('#questions');
                UI.on(box, 'click', '.toggle[data-q]', function (e, b) {
                    var group = b.parentNode;
                    var wasOn = b.className.indexOf('on-') !== -1;
                    group.querySelectorAll('.toggle').forEach(function (x) { x.classList.remove('on-green', 'on-red', 'on-gray'); });
                    if (!wasOn) b.classList.add(b.getAttribute('data-on'));
                    var val = wasOn ? null : b.getAttribute('data-val');
                    b.closest('[data-box]').querySelector('[data-note-wrap]').hidden = !(val && val !== 'Ya');
                });

                UI.on(root, 'click', '[data-save]', function (e, b) {
                    var answers = {};
                    box.querySelectorAll('[data-question]').forEach(function (qEl) {
                        var qid = qEl.getAttribute('data-question');
                        var a = {};
                        var existing = resp[qid] || {};
                        ['ccc', 'ccfv'].forEach(function (k) {
                            var bx = qEl.querySelector('[data-box="' + k + '"]');
                            if (!bx) { // column hidden in this view: keep stored value
                                a[k] = existing[k + '_answer'] || null;
                                a[k + '_note'] = existing[k + '_note'] || null;
                                return;
                            }
                            var on = bx.querySelector('.toggle[class*="on-"]');
                            a[k] = on ? on.getAttribute('data-val') : null;
                            a[k + '_note'] = bx.querySelector('[data-note-q]').value.trim();
                        });
                        answers[qid] = a;
                    });
                    var res = Insp.saveVh(s, role, v, answers);
                    if (res.error) return UI.toast(res.error, 'error');
                    UI.toast('Respon ' + form.form_name + ' disimpan.');
                    var after = b.getAttribute('data-save');
                    if (after === 'next' && next) Router.go('/inspections/' + s.id + '/hazard-forms/' + next.id + (ctx.query.view ? '?view=' + view : ''));
                    else if (after === 'list') Router.go('/inspections/' + s.id + '/hazard-forms');
                    else Router.refresh();
                });
            }
        };
    }, { nav: 'inspections' });
})();
