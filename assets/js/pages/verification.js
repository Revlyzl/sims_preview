/* ==========================================================================
   Verification flow (inspections/verification.blade.php).
   Step 1 Inspector signs CCC & submits; step 2 Pengawas verifies & signs.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Insp = window.Insp, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;

    function stepper(s) {
        var steps = [
            ['Draft', 'Inspector & Pengawas isi paralel'],
            ['Inspector Tanda Tangan CCC', 'Submit sesi'],
            ['Pengawas Verifikasi', 'Sesi final']
        ];
        var doneUpTo = s.status === 'draft' ? 0 : s.status === 'submitted' ? 2 : 3;
        return '<div class="stepper">' + steps.map(function (st, i) {
            var cls = i < doneUpTo ? 'done' : i === doneUpTo ? 'current' : '';
            if (s.status === 'draft' && i === 0) cls = 'current';
            return '<div class="step ' + cls + '"><span class="circle">' + (cls === 'done' ? icon('check', 13) : i + 1) + '</span>' +
                '<div><div class="s-label">' + st[0] + '</div><div class="xs muted">' + st[1] + '</div></div></div>';
        }).join('') + '</div>';
    }

    function issuesCard(title, issues, links) {
        if (!issues.length) return '';
        return '<div class="banner banner-amber">' + icon('alert', 16) + '<div style="flex:1"><div class="b-title">' + title + '</div>' +
            '<ul>' + issues.map(function (i) { return '<li>' + esc(i) + '</li>'; }).join('') + '</ul>' +
            (links ? '<div class="row wrap mt-8">' + links + '</div>' : '') + '</div></div>';
    }

    function padCard(title, id) {
        return '<div class="card"><div class="card-header"><div class="card-title">' + title + '</div>' +
            '<button class="btn btn-sm" data-clear="' + id + '">Bersihkan</button></div>' +
            '<div class="card-body"><canvas class="sig-pad" id="' + id + '"></canvas>' +
            '<div class="xs muted mt-8">Tanda tangan di dalam kotak menggunakan mouse atau jari.</div></div></div>';
    }

    function sigCard(label, sig) {
        if (!sig) return '<div class="card"><div class="card-body"><div class="k xs muted bold">' + label + '</div><div class="muted small mt-8">Belum ditandatangani.</div></div></div>';
        return '<div class="card"><div class="card-body"><div class="xs muted bold" style="text-transform:uppercase;letter-spacing:.04em">' + label + '</div>' +
            '<div class="bold mt-8">' + esc(DB.userName(sig.user_id)) + '</div>' +
            '<div class="small muted">Ditandatangani ' + UI.fmtDateTime(sig.signed_at) + '</div>' +
            '<img class="sig-img mt-8" src="' + esc(sig.signature_data) + '" alt="Tanda tangan"></div></div>';
    }

    Router.add('/inspections/:id/verification', function (ctx) {
        var s = DB.find('sessions', ctx.params.id);
        if (!s) return 404;
        var role = ctx.role;
        var inspSig = DB.signature(s.id, 'inspector_current');
        var supSig = DB.signature(s.id, 'supervisor_current');
        var body = '';

        if (s.status === 'draft') {
            var issues = Insp.submitIssues(s);
            body = '<div class="section-title">Langkah 1 — Inspector: Isi CCC, Tanda Tangan &amp; Submit</div>' +
                issuesCard('Belum siap disubmit', issues, '<a class="btn btn-sm" href="#/inspections/' + s.id + '/hazard-forms">Isi kolom CCC hazard</a>' +
                    (DB.areasOf(s.id).length ? '' : '<a class="btn btn-sm" href="#/inspections/' + s.id + '/checklist">Tambah area kerja</a>'));
            if (Insp.canSubmit(s, role)) {
                body += '<div class="mt-16">' + padCard('Tanda Tangan Inspector', 'pad') + '</div>' +
                    '<div class="row end mt-16"><button class="btn btn-primary" data-submit' + (issues.length ? ' disabled' : '') + '>' + icon('pen', 13) + ' Tanda Tangan CCC &amp; Submit</button></div>';
            } else {
                body += '<div class="banner banner-gray mt-16">' + icon('lock', 16) + '<div><div class="b-title">Menunggu Inspector</div>Hanya Inspector yang dapat menandatangani kolom CCC dan submit sesi.</div></div>';
            }
        } else if (s.status === 'submitted') {
            var vIssues = Insp.verifyIssues(s);
            body = '<div class="section-title">Langkah 2 — Pengawas: Lengkapi Checklist &amp; CCFV, lalu Verifikasi</div>' +
                '<div class="grid grid-2">' + sigCard('Tanda Tangan Inspector', inspSig) + '<div></div></div>';
            if (Insp.canVerify(s, role)) {
                var vhNotes = DB.vhsOfSession(s.id).map(function (v) {
                    var f = DB.find('hazard_forms', v.hazard_form_id), a = DB.find('work_areas', v.work_area_id);
                    return '<div class="field"><label>Area #' + a.area_number + ' — ' + esc(f.form_name) + '</label>' +
                        '<textarea class="textarea" data-vh-note="' + v.id + '" rows="2" placeholder="Catatan verifikasi (opsional)">' + esc(v.verifier_notes || '') + '</textarea></div>';
                }).join('');
                body += '<div class="mt-16">' + issuesCard('Belum siap diverifikasi', vIssues,
                    '<a class="btn btn-sm" href="#/inspections/' + s.id + '/checklist">Isi item checklist</a><a class="btn btn-sm" href="#/inspections/' + s.id + '/hazard-forms">Isi kolom CCFV hazard</a>') + '</div>' +
                    '<div class="card mt-16"><div class="card-header"><div class="card-title">Catatan Pengawas</div></div><div class="card-body stack">' +
                    '<div class="field"><label>Catatan TDK</label><textarea class="textarea" id="tdk_notes" placeholder="Tindak lanjut temuan TDK (opsional)">' + esc(s.tdk_notes || '') + '</textarea></div>' +
                    '<div class="field"><label>Catatan untuk Shift Selanjutnya</label><textarea class="textarea" id="next_shift_notes" placeholder="Opsional">' + esc(s.next_shift_notes || '') + '</textarea></div>' +
                    '</div></div>' +
                    (vhNotes ? '<div class="card mt-16"><div class="card-header"><div class="card-title">Catatan Verifikasi Formulir Hazard</div></div><div class="card-body stack">' + vhNotes + '</div></div>' : '') +
                    '<div class="mt-16">' + padCard('Tanda Tangan Pengawas', 'pad') + '</div>' +
                    '<div class="row end mt-16"><button class="btn btn-success" data-verify' + (vIssues.length ? ' disabled' : '') + '>' + icon('check', 13) + ' Verifikasi &amp; Tanda Tangan</button></div>';
            } else {
                body += '<div class="banner banner-gray mt-16">' + icon('lock', 16) + '<div><div class="b-title">Menunggu verifikasi Pengawas</div>Sesi sudah disubmit. Hanya Pengawas yang dapat memverifikasi dan menandatangani.</div></div>';
            }
        } else {
            body = '<div class="banner banner-green mt-16">' + icon('check', 16) + '<div><div class="b-title">Sesi Terverifikasi</div>Diverifikasi pada ' + UI.fmtDateTime(s.verified_at) + '. Sesi ini final dan tidak dapat diubah.</div></div>' +
                '<div class="grid grid-2 mt-16">' + sigCard('Inspector', inspSig) + sigCard('Pengawas', supSig) + '</div>' +
                ((s.tdk_notes || s.next_shift_notes) ? '<div class="card mt-16"><div class="card-body meta-grid">' +
                    '<div><div class="k">Catatan TDK</div><div class="v" style="font-weight:400">' + esc(s.tdk_notes || '—') + '</div></div>' +
                    '<div><div class="k">Catatan Shift Selanjutnya</div><div class="v" style="font-weight:400">' + esc(s.next_shift_notes || '—') + '</div></div></div></div>' : '');
        }

        var html = window.InspUI.sessionHeader(s, {
            back: '#/inspections/' + s.id, backLabel: 'Kembali ke detail sesi',
            heading: 'Verifikasi — ' + Insp.title(s),
            meta: [
                ['Inspector', DB.userName(s.inspector_id)],
                ['Pengawas', DB.userName(s.supervisor_id)],
                ['Disubmit', UI.fmtDateTime(s.submitted_at)],
                ['Diverifikasi', UI.fmtDateTime(s.verified_at)]
            ]
        }) +
            '<div class="card"><div class="card-header"><div class="card-title">Alur Verifikasi</div></div><div class="card-body">' + stepper(s) + '</div></div>' +
            body;

        return {
            title: 'Verifikasi Sesi', subtitle: s.id + ' · ' + Insp.title(s), html: html,
            mount: function (root) {
                var canvas = root.querySelector('#pad');
                var pad = canvas ? UI.signaturePad(canvas) : null;
                UI.on(root, 'click', '[data-clear]', function () { if (pad) pad.clear(); });

                UI.on(root, 'click', '[data-submit]', function () {
                    if (pad.isEmpty()) return UI.toast('Tanda tangan wajib diisi.', 'error');
                    UI.confirm({
                        title: 'Submit sesi?',
                        message: 'Setelah disubmit, kolom CCC akan dikunci dan sesi diteruskan ke Pengawas untuk verifikasi.',
                        okText: 'Tanda Tangan & Submit'
                    }).then(function (ok) {
                        if (!ok) return;
                        var res = Insp.submit(s, ctx.user, role, pad.toDataURL());
                        if (res.error) return UI.toast(res.error, 'error');
                        UI.toast('Sesi ' + s.id + ' berhasil disubmit.');
                        Router.refresh();
                    });
                });

                UI.on(root, 'click', '[data-verify]', function () {
                    if (pad.isEmpty()) return UI.toast('Tanda tangan wajib diisi.', 'error');
                    var vh = {};
                    root.querySelectorAll('[data-vh-note]').forEach(function (t) { vh[t.getAttribute('data-vh-note')] = t.value.trim(); });
                    UI.confirm({
                        title: 'Verifikasi sesi?',
                        message: 'Sesi yang sudah diverifikasi bersifat final dan tidak dapat diubah lagi.',
                        okText: 'Verifikasi', okClass: 'btn-success'
                    }).then(function (ok) {
                        if (!ok) return;
                        var res = Insp.verify(s, ctx.user, role, pad.toDataURL(), {
                            tdk: root.querySelector('#tdk_notes').value.trim(),
                            next: root.querySelector('#next_shift_notes').value.trim(),
                            vh: vh
                        });
                        if (res.error) return UI.toast(res.error, 'error');
                        UI.toast('Sesi ' + s.id + ' terverifikasi.');
                        Router.refresh();
                    });
                });
            }
        };
    }, { nav: 'inspections' });
})();
