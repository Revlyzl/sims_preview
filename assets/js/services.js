/* ==========================================================================
   Inspection workflow — ports the rules from InspectionsController:
   draft -> submitted (Inspector signs CCC) -> verified (Pengawas signs).
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI;

    function nowIso() { return new Date().toISOString(); }

    var Insp = {
        MAX_AREAS: 3,

        title: function (s) {
            var shift = UI.SHIFTS[s.shift] ? UI.SHIFTS[s.shift].label : s.shift;
            return 'Sesi ' + shift + ' – [CCN] ' + DB.deptName(s.department_id);
        },

        /* ---------- Permissions ---------- */
        canCreate: function (role) { return ['Admin', 'Inspector', 'Supervisor'].indexOf(role) !== -1; },
        canEditChecklist: function (s, role) { return s.status !== 'verified' && (role === 'Supervisor' || role === 'Admin'); },
        canEditCCC: function (s, role) { return s.status === 'draft' && (role === 'Inspector' || role === 'Admin'); },
        canEditCCFV: function (s, role) { return (s.status === 'draft' || s.status === 'submitted') && (role === 'Supervisor' || role === 'Admin'); },
        canSubmit: function (s, role) { return s.status === 'draft' && (role === 'Inspector' || role === 'Admin'); },
        canVerify: function (s, role) { return s.status === 'submitted' && (role === 'Supervisor' || role === 'Admin'); },

        /* ---------- Create session ---------- */
        create: function (user, role, d) {
            if (!this.canCreate(role)) return { error: 'Akses ditolak. Peran Anda tidak diizinkan memulai sesi.' };
            if (!d.inspection_date || !d.shift || !d.department_id) return { error: 'Tanggal, shift, dan departemen wajib diisi.' };
            if (!/^\d{2}:\d{2}$/.test(d.start_time) || !/^\d{2}:\d{2}$/.test(d.end_time)) return { error: 'Format jam harus HH:MM.' };

            var asRole = role;
            if (role === 'Admin') asRole = d.initiate_as === 'supervisor' ? 'Supervisor' : 'Inspector';
            var inspectorId = null, supervisorId = null;
            if (asRole === 'Inspector') {
                inspectorId = user.id;
            } else {
                if (!d.inspector_id) return { error: 'Pilih Inspector untuk sesi ini.' };
                inspectorId = d.inspector_id;
                supervisorId = user.id;
            }
            return DB.insert('sessions', {
                inspection_date: d.inspection_date, shift: d.shift,
                start_time: d.start_time, end_time: d.end_time,
                department_id: d.department_id, crew_id: d.crew_id || null,
                inspector_id: inspectorId, supervisor_id: supervisorId,
                status: 'draft', tdk_notes: null, next_shift_notes: null,
                submitted_at: null, verified_at: null
            });
        },

        /* ---------- Work areas ---------- */
        addArea: function (s, d) {
            if (s.status !== 'draft') return { error: 'Area hanya dapat ditambahkan saat sesi masih draft.' };
            var areas = DB.areasOf(s.id);
            if (areas.length >= this.MAX_AREAS) return { error: 'Maksimum 3 area kerja per sesi.' };
            if (!d.area_name) return { error: 'Nama area wajib diisi.' };
            if (!(+d.worker_count >= 1)) return { error: 'Jumlah pekerja minimal 1.' };
            if (!d.risk_level) return { error: 'Tingkat risiko wajib dipilih.' };
            var activeForms = DB.where('hazard_forms', function (f) { return f.is_active; });
            var formIds = d.hazard_form_ids || [];
            if (activeForms.length && !formIds.length) return { error: 'Pilih minimal 1 formulir hazard untuk area ini.' };

            var nextNo = areas.reduce(function (m, a) { return Math.max(m, a.area_number); }, 0) + 1;
            var area = DB.insert('work_areas', {
                session_id: s.id, area_number: nextNo, area_name: d.area_name,
                worker_count: +d.worker_count, inspection_time: d.inspection_time || '07:00',
                risk_level: d.risk_level, toolbox_talk_topic: d.toolbox_talk_topic || null,
                reviewed_at: null, reviewed_by: null, reviewer_notes: null
            });
            formIds.forEach(function (fid) {
                DB.insert('vh_sessions', {
                    work_area_id: area.id, hazard_form_id: fid, section: null,
                    inspection_date: s.inspection_date, verifier_notes: null
                });
            });
            return area;
        },

        /* ---------- Checklist ---------- */
        checklistOf: function (areaId) {
            var map = {};
            DB.where('checklist_responses', function (r) { return r.area_id === areaId; })
                .forEach(function (r) { map[r.item_id] = r; });
            return map;
        },

        saveChecklist: function (s, role, areaId, entries) {
            if (!this.canEditChecklist(s, role)) return { error: 'Item checklist hanya dapat diisi oleh Pengawas.' };
            var existing = this.checklistOf(areaId);
            entries.forEach(function (e) {
                var row = existing[e.item_id];
                if (!e.result) {
                    if (row) DB.remove('checklist_responses', row.id);
                    return;
                }
                var note = e.result === 'TDK' ? (e.note || null) : null;
                if (row) DB.update('checklist_responses', row.id, { result: e.result, note: note });
                else DB.insert('checklist_responses', { session_id: s.id, area_id: areaId, item_id: e.item_id, result: e.result, note: note });
            });
            return { ok: true };
        },

        /* ---------- Hazard forms (CCC / CCFV) ---------- */
        vhResponses: function (vhsId) {
            var map = {};
            DB.where('vh_responses', function (r) { return r.vh_session_id === vhsId; })
                .forEach(function (r) { map[r.question_id] = r; });
            return map;
        },

        vhProgress: function (vhs) {
            var qs = DB.formQuestions(vhs.hazard_form_id, true);
            var resp = this.vhResponses(vhs.id);
            var ccc = 0, ccfv = 0;
            qs.forEach(function (q) {
                var r = resp[q.id];
                if (r && r.ccc_answer) ccc++;
                if (r && r.ccfv_answer) ccfv++;
            });
            return { total: qs.length, ccc: ccc, ccfv: ccfv };
        },

        saveVh: function (s, role, vhs, answers) {
            var canCcc = this.canEditCCC(s, role), canCcfv = this.canEditCCFV(s, role);
            if (!canCcc && !canCcfv) return { error: 'Formulir terkunci untuk peran Anda.' };
            var existing = this.vhResponses(vhs.id);
            Object.keys(answers).forEach(function (qid) {
                var a = answers[qid], row = existing[qid];
                var patch = {};
                if (canCcc) {
                    patch.ccc_answer = a.ccc || null;
                    patch.ccc_note = a.ccc && a.ccc !== 'Ya' ? (a.ccc_note || null) : null;
                }
                if (canCcfv) {
                    patch.ccfv_answer = a.ccfv || null;
                    patch.ccfv_note = a.ccfv && a.ccfv !== 'Ya' ? (a.ccfv_note || null) : null;
                }
                if (row) DB.update('vh_responses', row.id, patch);
                else if (patch.ccc_answer || patch.ccfv_answer) {
                    DB.insert('vh_responses', {
                        vh_session_id: vhs.id, question_id: qid,
                        ccc_answer: patch.ccc_answer || null, ccfv_answer: patch.ccfv_answer || null,
                        ccc_note: patch.ccc_note || null, ccfv_note: patch.ccfv_note || null
                    });
                }
            });
            return { ok: true };
        },

        /* ---------- Submit / verify ---------- */
        submitIssues: function (s) {
            var self = this, issues = [];
            var areas = DB.areasOf(s.id);
            if (!areas.length) issues.push('Minimal 1 area kerja diperlukan.');
            areas.forEach(function (a) {
                DB.vhsOfArea(a.id).forEach(function (v) {
                    var p = self.vhProgress(v);
                    if (p.ccc < p.total) {
                        var f = DB.find('hazard_forms', v.hazard_form_id);
                        issues.push('Area #' + a.area_number + ' — Kolom CCC ' + (f ? f.form_name : '') + ' belum lengkap (' + p.ccc + '/' + p.total + ').');
                    }
                });
            });
            return issues;
        },

        verifyIssues: function (s) {
            var self = this, issues = [];
            var items = DB.activeChecklistItems();
            DB.areasOf(s.id).forEach(function (a) {
                var map = self.checklistOf(a.id);
                var missing = items.filter(function (i) { return !map[i.id]; }).length;
                if (missing) issues.push('Area #' + a.area_number + ' belum mengisi ' + missing + ' item checklist.');
                DB.vhsOfArea(a.id).forEach(function (v) {
                    var p = self.vhProgress(v);
                    if (p.ccfv < p.total) {
                        var f = DB.find('hazard_forms', v.hazard_form_id);
                        issues.push('Area #' + a.area_number + ' — Kolom CCFV ' + (f ? f.form_name : '') + ' belum lengkap (' + p.ccfv + '/' + p.total + ').');
                    }
                });
            });
            if (!DB.signature(s.id, 'inspector_current')) issues.push('Tanda tangan Inspector belum tersedia.');
            return issues;
        },

        sign: function (s, user, signerRole, dataUrl) {
            var existing = DB.signature(s.id, signerRole);
            if (existing) DB.remove('signatures', existing.id);
            return DB.insert('signatures', { session_id: s.id, user_id: user.id, signer_role: signerRole, signed_at: nowIso(), signature_data: dataUrl });
        },

        submit: function (s, user, role, dataUrl) {
            if (!this.canSubmit(s, role)) return { error: 'Hanya Inspector yang dapat submit sesi draft.' };
            if (!dataUrl) return { error: 'Tanda tangan wajib diisi.' };
            var issues = this.submitIssues(s);
            if (issues.length) return { error: issues[0] };
            this.sign(s, user, 'inspector_current', dataUrl);
            DB.update('sessions', s.id, { status: 'submitted', inspector_id: user.id, submitted_at: nowIso() });
            return { ok: true };
        },

        verify: function (s, user, role, dataUrl, notes) {
            if (!this.canVerify(s, role)) return { error: 'Hanya Pengawas yang dapat memverifikasi sesi.' };
            if (!dataUrl) return { error: 'Tanda tangan wajib diisi.' };
            var issues = this.verifyIssues(s);
            if (issues.length) return { error: issues[0] };
            Object.keys(notes.vh || {}).forEach(function (vid) {
                DB.update('vh_sessions', vid, { verifier_notes: notes.vh[vid] || null });
            });
            this.sign(s, user, 'supervisor_current', dataUrl);
            DB.update('sessions', s.id, {
                status: 'verified', supervisor_id: user.id, verified_at: nowIso(),
                tdk_notes: notes.tdk || null, next_shift_notes: notes.next || null
            });
            return { ok: true };
        },

        removeSignature: function (s, signerRole) {
            if (s.status === 'verified') return { error: 'Sesi terverifikasi tidak dapat diubah.' };
            if (signerRole === 'inspector_current' && s.status !== 'draft') return { error: 'Tanda tangan Inspector hanya dapat dihapus saat draft.' };
            var sig = DB.signature(s.id, signerRole);
            if (sig) DB.remove('signatures', sig.id);
            return { ok: true };
        }
    };

    window.Insp = Insp;
})();
