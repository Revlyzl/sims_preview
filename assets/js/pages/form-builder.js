/* ==========================================================================
   Pengaturan Formulir (FormBuilderController): hazard forms with categories
   & questions, the icon library, and the daily checklist items.
   ========================================================================== */
(function () {
    'use strict';

    var DB = window.DB, UI = window.UI, Router = window.Router;
    var esc = UI.esc, icon = UI.icon;
    var ROLES = ['Admin', 'Supervisor'];

    function err(el, msg) {
        var box = el.querySelector('[data-err]');
        box.textContent = msg;
        box.hidden = false;
    }

    function formModal(o) {
        return UI.modal({
            title: o.title, wide: o.wide,
            body: '<form data-mform class="stack">' + o.body + '<div class="banner banner-red" data-err hidden></div></form>',
            footer: '<button class="btn" data-close>Batal</button><button class="btn btn-primary" data-ok>' + esc(o.okText || 'Simpan') + '</button>',
            onMount: function (el, api) {
                var form = el.querySelector('[data-mform]');
                function go() {
                    var res = o.onSave(UI.formData(form), form);
                    if (typeof res === 'string') return err(el, res);
                    api.close();
                    Router.refresh();
                }
                el.querySelector('[data-ok]').addEventListener('click', go);
                form.addEventListener('submit', function (e) { e.preventDefault(); go(); });
                if (o.onMount) o.onMount(el, form);
            }
        });
    }

    /* ---------- Icon picker & manager ---------- */

    function iconPicker(selected) {
        var opts = [{ path: '', label: 'Tanpa ikon' }].concat(DB.all('icons').map(function (p) { return { path: p }; }));
        return '<div class="field"><label>Ikon</label><input type="hidden" name="icon_path" value="' + esc(selected || '') + '">' +
            '<div class="row wrap" data-icon-grid style="gap:8px">' + opts.map(function (o) {
                var on = (selected || '') === o.path;
                return '<button type="button" class="select-card' + (on ? ' selected' : '') + '" data-icon="' + esc(o.path) + '" style="padding:6px;width:58px;height:58px;justify-content:center;align-items:center">' +
                    (o.path ? '<img src="' + esc(o.path) + '" alt="" style="width:40px;height:40px">' : '<span class="xs muted">' + o.label + '</span>') + '</button>';
            }).join('') + '</div></div>';
    }

    function wireIconPicker(el, form) {
        UI.on(el, 'click', '[data-icon]', function (e, b) {
            form.elements.icon_path.value = b.getAttribute('data-icon');
            el.querySelectorAll('[data-icon]').forEach(function (x) { x.classList.toggle('selected', x === b); });
        });
    }

    function openIconManager() {
        function grid() {
            return DB.all('icons').map(function (p) {
                var used = DB.first('hazard_forms', function (f) { return f.icon_path === p; });
                return '<div style="position:relative;border:1px solid var(--gray-200);border-radius:8px;padding:6px;width:66px;height:66px;display:flex;align-items:center;justify-content:center">' +
                    '<img src="' + esc(p) + '" alt="" style="width:48px;height:48px;object-fit:contain">' +
                    '<button class="icon-btn" data-del-icon="' + esc(p) + '" title="' + (used ? 'Dipakai oleh ' + esc(used.form_name) : 'Hapus') + '" style="position:absolute;top:-8px;right:-8px;width:22px;height:22px;border-radius:50%;background:#fff;border:1px solid var(--gray-300)">' + icon('x', 10) + '</button></div>';
            }).join('');
        }
        UI.modal({
            title: 'Kelola Ikon', wide: true,
            body: '<div class="field"><label>Unggah ikon baru</label><input type="file" id="icon-file" accept="image/png,image/jpeg,image/svg+xml,image/webp" class="input">' +
                '<span class="hint">PNG / JPG / SVG / WEBP, maksimal 512KB.</span></div>' +
                '<div class="row wrap" id="icon-grid" style="gap:12px;padding-top:8px">' + grid() + '</div>',
            footer: '<button class="btn" data-close>Tutup</button>',
            onMount: function (el) {
                function redraw() { el.querySelector('#icon-grid').innerHTML = grid(); }
                el.querySelector('#icon-file').addEventListener('change', function (e) {
                    var file = e.target.files[0];
                    if (!file) return;
                    if (['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'].indexOf(file.type) === -1) return UI.toast('Format ikon tidak didukung.', 'error');
                    if (file.size > 512 * 1024) return UI.toast('Ukuran ikon maksimal 512KB.', 'error');
                    var reader = new FileReader();
                    reader.onload = function () {
                        DB.all('icons').push(reader.result);
                        DB.save();
                        redraw();
                        e.target.value = '';
                        UI.toast('Ikon diunggah.');
                    };
                    reader.readAsDataURL(file);
                });
                UI.on(el, 'click', '[data-del-icon]', function (e, b) {
                    var p = b.getAttribute('data-del-icon');
                    if (DB.first('hazard_forms', function (f) { return f.icon_path === p; })) return UI.toast('Ikon sedang digunakan oleh formulir dan tidak dapat dihapus.', 'error');
                    DB.data.icons = DB.all('icons').filter(function (x) { return x !== p; });
                    DB.save();
                    redraw();
                    UI.toast('Ikon dihapus.');
                });
            }
        });
    }

    /* ---------- Hazard form index ---------- */

    Router.add('/form-builder', function () {
        var forms = DB.all('hazard_forms');
        var cards = forms.map(function (f) {
            var cats = DB.formCategories(f.id).length, qs = DB.formQuestions(f.id).length;
            return '<div class="card"><div class="card-body stack" style="gap:10px">' +
                '<div class="row between" style="align-items:flex-start">' + UI.formIcon(f, 'lg') +
                (f.is_active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-gray">Nonaktif</span>') + '</div>' +
                '<div><div class="bold">' + esc(f.form_name) + '</div><div class="small muted" style="margin-top:2px">' + esc(f.description || '') + '</div></div>' +
                '<div class="xs muted">' + cats + ' kategori / ' + qs + ' pertanyaan</div>' +
                '<a class="btn btn-sm btn-block" href="#/form-builder/' + f.id + '">Buka &amp; Kelola</a></div></div>';
        }).join('');

        var html =
            '<div class="row between wrap mb-16"><div><div class="bold">Formulir Bahaya</div><div class="small muted">' + forms.length + ' formulir</div></div>' +
            '<div class="row wrap"><a class="btn" href="#/form-builder/checklist">' + icon('checkSquare', 13) + ' Kelola Item Checklist Harian</a>' +
            '<button class="btn" data-icons>' + icon('image', 13) + ' Kelola Ikon</button>' +
            '<button class="btn btn-primary" data-new-form>' + icon('plus', 13) + ' Tambah Formulir Bahaya</button></div></div>' +
            '<div class="grid grid-3">' + (cards || '<div class="card empty">Belum ada formulir.</div>') + '</div>';

        return {
            title: 'Pengaturan Formulir', subtitle: 'Formulir bahaya & pertanyaan', html: html,
            mount: function (root) {
                UI.on(root, 'click', '[data-icons]', openIconManager);
                UI.on(root, 'click', '[data-new-form]', function () {
                    formModal({
                        title: 'Tambah Formulir Bahaya', wide: true,
                        body: '<div class="field"><label>Nama Formulir <span class="req">*</span></label><input class="input" name="form_name"></div>' +
                            '<div class="field"><label>Deskripsi</label><textarea class="textarea" name="description"></textarea></div>' + iconPicker(''),
                        onMount: wireIconPicker,
                        onSave: function (d) {
                            if (!d.form_name) return 'Nama formulir wajib diisi.';
                            var f = DB.insert('hazard_forms', { form_name: d.form_name, description: d.description || null, icon_path: d.icon_path || null, is_active: true });
                            UI.toast('Formulir ' + f.form_name + ' dibuat.');
                        }
                    });
                });
            }
        };
    }, { nav: 'form-builder', roles: ROLES });

    /* ---------- Daily checklist items (registered before /:id) ---------- */

    Router.add('/form-builder/checklist', function () {
        var items = DB.all('checklist_items');
        var sections = {};
        items.forEach(function (i) { (sections[i.section_code] = sections[i.section_code] || []).push(i); });

        var cards = Object.keys(sections).sort().map(function (code) {
            var list = sections[code].sort(function (a, b) { return a.item_number - b.item_number; });
            return '<div class="card"><div class="card-header"><div class="row"><span class="chip chip-dark">Seksi ' + esc(code) + '</span><span class="card-title">' + esc(list[0].section_name) + '</span></div>' +
                '<span class="xs muted">' + list.length + ' item</span></div>' +
                list.map(function (i) {
                    return '<div class="check-row"><div style="flex:1"><span class="num">' + esc(code) + i.item_number + '.</span>' + esc(i.item_label) +
                        (i.is_active ? '' : ' <span class="badge badge-gray nodot">Nonaktif</span>') + '</div>' +
                        '<div class="row"><button class="btn btn-xs" data-edit-item="' + i.id + '">Edit</button><button class="btn btn-xs btn-danger-ghost" data-del-item="' + i.id + '">Hapus</button></div></div>';
                }).join('') + '</div>';
        }).join('');

        var html =
            '<a class="link small" href="#/form-builder">' + icon('arrowLeft', 12) + ' Pengaturan Formulir</a>' +
            '<div class="row between wrap mt-8 mb-16"><div><div class="bold">Item Checklist Harian</div><div class="small muted">' + items.length + ' item dalam ' + Object.keys(sections).length + ' seksi</div></div>' +
            '<button class="btn btn-primary" data-new-item>' + icon('plus', 13) + ' Tambah Item</button></div>' +
            '<div class="stack">' + cards + '</div>';

        function itemForm(i) {
            return '<div class="form-grid"><div class="field"><label>Seksi <span class="req">*</span></label><select class="select" name="section_code">' + UI.options(['A', 'B', 'C', 'D'], null, null, i ? i.section_code : 'A') + '</select></div>' +
                '<div class="field"><label>Nama Seksi <span class="req">*</span></label><input class="input" name="section_name" value="' + esc(i ? i.section_name : 'Area Kerja') + '"></div>' +
                (i ? '<div class="field"><label>Nomor</label><input class="input" type="number" min="1" name="item_number" value="' + i.item_number + '"></div>' : '') +
                '<div class="field full"><label>Label Item <span class="req">*</span></label><input class="input" name="item_label" value="' + esc(i ? i.item_label : '') + '"></div>' +
                (i ? '<label class="check full"><input type="checkbox" name="is_active"' + (i.is_active ? ' checked' : '') + '> Aktif</label>' : '') + '</div>';
        }

        return {
            title: 'Item Checklist Harian', subtitle: 'Pengaturan Formulir', html: html,
            mount: function (root) {
                UI.on(root, 'click', '[data-new-item]', function () {
                    formModal({
                        title: 'Tambah Item Checklist', body: itemForm(null),
                        onSave: function (d) {
                            if (!d.section_name || !d.item_label) return 'Nama seksi dan label item wajib diisi.';
                            var max = DB.where('checklist_items', function (x) { return x.section_code === d.section_code; })
                                .reduce(function (m, x) { return Math.max(m, x.item_number); }, 0);
                            DB.insert('checklist_items', { section_code: d.section_code, section_name: d.section_name, item_number: max + 1, item_label: d.item_label, is_active: true });
                            UI.toast('Item checklist ditambahkan.');
                        }
                    });
                });
                UI.on(root, 'click', '[data-edit-item]', function (e, b) {
                    var i = DB.find('checklist_items', b.getAttribute('data-edit-item'));
                    formModal({
                        title: 'Edit Item Checklist', body: itemForm(i),
                        onSave: function (d) {
                            if (!d.section_name || !d.item_label) return 'Nama seksi dan label item wajib diisi.';
                            DB.update('checklist_items', i.id, { section_code: d.section_code, section_name: d.section_name, item_number: +d.item_number || i.item_number, item_label: d.item_label, is_active: d.is_active });
                            UI.toast('Item checklist diperbarui.');
                        }
                    });
                });
                UI.on(root, 'click', '[data-del-item]', function (e, b) {
                    var i = DB.find('checklist_items', b.getAttribute('data-del-item'));
                    var used = DB.first('checklist_responses', function (r) { return r.item_id === i.id; });
                    if (used) return UI.toast('Item sudah memiliki respon inspeksi. Nonaktifkan saja melalui Edit.', 'error');
                    UI.confirm({ title: 'Hapus item?', message: 'Item <b>' + esc(i.item_label) + '</b> akan dihapus.', okText: 'Hapus' }).then(function (ok) {
                        if (!ok) return;
                        DB.remove('checklist_items', i.id);
                        UI.toast('Item dihapus.');
                        Router.refresh();
                    });
                });
            }
        };
    }, { nav: 'checklist-builder', roles: ROLES });

    /* ---------- Hazard form detail ---------- */

    Router.add('/form-builder/:id', function (ctx) {
        var f = DB.find('hazard_forms', ctx.params.id);
        if (!f) return 404;
        var cats = DB.formCategories(f.id);
        var allQs = DB.formQuestions(f.id);

        var catBlocks = cats.map(function (c) {
            var qs = allQs.filter(function (q) { return q.category_id === c.id; });
            return '<div style="border:1px solid var(--gray-200);border-radius:8px">' +
                '<div class="row between wrap" style="padding:10px 14px;background:var(--gray-50);border-bottom:1px solid var(--gray-200);border-radius:8px 8px 0 0">' +
                '<div><span class="mono muted">#' + c.display_order + '</span> <span class="bold">' + esc(c.category_name) + '</span> <span class="xs muted">(' + qs.length + ' pertanyaan)</span></div>' +
                '<div class="row"><button class="btn btn-xs" data-add-q="' + c.id + '">' + icon('plus', 11) + ' Pertanyaan</button>' +
                '<button class="btn btn-xs" data-edit-cat="' + c.id + '">Edit</button><button class="btn btn-xs btn-danger-ghost" data-del-cat="' + c.id + '">Hapus</button></div></div>' +
                (qs.map(function (q) {
                    return '<div class="check-row"><div style="flex:1"><span class="num">' + q.question_order + '.</span>' + esc(q.question_text) +
                        (q.is_active ? '' : ' <span class="badge badge-gray nodot">Nonaktif</span>') + '</div>' +
                        '<div class="row"><button class="btn btn-xs" data-edit-q="' + q.id + '">Edit</button><button class="btn btn-xs btn-danger-ghost" data-del-q="' + q.id + '">Hapus</button></div></div>';
                }).join('') || '<div class="small muted" style="padding:12px 14px">Belum ada pertanyaan.</div>') + '</div>';
        }).join('');

        var html =
            '<a class="link small" href="#/form-builder">' + icon('arrowLeft', 12) + ' Semua formulir</a>' +
            '<div class="card mt-8"><div class="card-header"><div class="card-title">Header Formulir</div>' +
            '<div class="row wrap"><button class="btn btn-sm" data-icons>' + icon('image', 12) + ' Kelola Ikon</button><button class="btn btn-sm" data-edit-form>Edit Header</button>' +
            '<button class="btn btn-sm btn-danger-ghost" data-del-form>Hapus Formulir</button></div></div>' +
            '<div class="card-body row wrap" style="align-items:flex-start;gap:16px">' + UI.formIcon(f, 'lg') +
            '<div class="meta-grid" style="flex:1"><div><div class="k">Nama</div><div class="v">' + esc(f.form_name) + '</div></div>' +
            '<div><div class="k">Status</div><div class="v">' + (f.is_active ? '<span class="badge badge-green">Aktif</span>' : '<span class="badge badge-gray">Nonaktif</span>') + '</div></div>' +
            '<div style="grid-column:1/-1"><div class="k">Deskripsi</div><div class="v" style="font-weight:400">' + esc(f.description || '—') + '</div></div></div></div></div>' +
            '<div class="card mt-16"><div class="card-header"><div><div class="card-title">Kategori &amp; Pertanyaan</div><div class="card-sub">' + cats.length + ' kategori · ' + allQs.length + ' pertanyaan</div></div>' +
            '<button class="btn btn-sm btn-success" data-add-cat>' + icon('plus', 12) + ' Tambah Kategori</button></div>' +
            '<div class="card-body stack">' + (catBlocks || '<div class="muted small">Belum ada kategori.</div>') + '</div></div>';

        return {
            title: f.form_name, subtitle: 'Pengaturan Formulir', html: html,
            mount: function (root) {
                UI.on(root, 'click', '[data-icons]', openIconManager);
                UI.on(root, 'click', '[data-edit-form]', function () {
                    formModal({
                        title: 'Edit Header Formulir', wide: true,
                        body: '<div class="field"><label>Nama Formulir <span class="req">*</span></label><input class="input" name="form_name" value="' + esc(f.form_name) + '"></div>' +
                            '<div class="field"><label>Deskripsi</label><textarea class="textarea" name="description">' + esc(f.description || '') + '</textarea></div>' +
                            iconPicker(f.icon_path) + '<label class="check"><input type="checkbox" name="is_active"' + (f.is_active ? ' checked' : '') + '> Aktif</label>',
                        onMount: wireIconPicker,
                        onSave: function (d) {
                            if (!d.form_name) return 'Nama formulir wajib diisi.';
                            DB.update('hazard_forms', f.id, { form_name: d.form_name, description: d.description || null, icon_path: d.icon_path || null, is_active: d.is_active });
                            UI.toast('Header formulir diperbarui.');
                        }
                    });
                });
                UI.on(root, 'click', '[data-del-form]', function () {
                    if (DB.first('vh_sessions', function (v) { return v.hazard_form_id === f.id; })) {
                        return UI.toast('Formulir sudah digunakan pada sesi inspeksi. Nonaktifkan saja melalui Edit Header.', 'error');
                    }
                    UI.confirm({ title: 'Hapus formulir?', message: 'Formulir <b>' + esc(f.form_name) + '</b> beserta semua kategori dan pertanyaannya akan dihapus.', okText: 'Hapus' }).then(function (ok) {
                        if (!ok) return;
                        DB.removeWhere('vh_questions', function (q) { return q.hazard_form_id === f.id; });
                        DB.removeWhere('vh_categories', function (c) { return c.hazard_form_id === f.id; });
                        DB.remove('hazard_forms', f.id);
                        UI.toast('Formulir dihapus.');
                        Router.go('/form-builder');
                    });
                });

                UI.on(root, 'click', '[data-add-cat]', function () {
                    formModal({
                        title: 'Tambah Kategori', body: '<div class="field"><label>Nama Kategori <span class="req">*</span></label><input class="input" name="category_name"></div>',
                        onSave: function (d) {
                            if (!d.category_name) return 'Nama kategori wajib diisi.';
                            var max = cats.reduce(function (m, c) { return Math.max(m, c.display_order); }, 0);
                            DB.insert('vh_categories', { hazard_form_id: f.id, category_name: d.category_name, display_order: max + 1 });
                            UI.toast('Kategori ditambahkan.');
                        }
                    });
                });
                UI.on(root, 'click', '[data-edit-cat]', function (e, b) {
                    var c = DB.find('vh_categories', b.getAttribute('data-edit-cat'));
                    formModal({
                        title: 'Edit Kategori',
                        body: '<div class="form-grid"><div class="field"><label>Urutan</label><input class="input" type="number" min="1" name="display_order" value="' + c.display_order + '"></div>' +
                            '<div class="field"><label>Nama Kategori <span class="req">*</span></label><input class="input" name="category_name" value="' + esc(c.category_name) + '"></div></div>',
                        onSave: function (d) {
                            if (!d.category_name) return 'Nama kategori wajib diisi.';
                            DB.update('vh_categories', c.id, { category_name: d.category_name, display_order: +d.display_order || c.display_order });
                            UI.toast('Kategori diperbarui.');
                        }
                    });
                });
                UI.on(root, 'click', '[data-del-cat]', function (e, b) {
                    var c = DB.find('vh_categories', b.getAttribute('data-del-cat'));
                    UI.confirm({ title: 'Hapus kategori?', message: 'Kategori <b>' + esc(c.category_name) + '</b> dan semua pertanyaannya akan dihapus.', okText: 'Hapus' }).then(function (ok) {
                        if (!ok) return;
                        DB.removeWhere('vh_questions', function (q) { return q.category_id === c.id; });
                        DB.remove('vh_categories', c.id);
                        UI.toast('Kategori dihapus.');
                        Router.refresh();
                    });
                });

                UI.on(root, 'click', '[data-add-q]', function (e, b) {
                    var cid = b.getAttribute('data-add-q');
                    formModal({
                        title: 'Tambah Pertanyaan', body: '<div class="field"><label>Pertanyaan <span class="req">*</span></label><textarea class="textarea" name="question_text"></textarea></div>',
                        onSave: function (d) {
                            if (!d.question_text) return 'Teks pertanyaan wajib diisi.';
                            var max = allQs.reduce(function (m, q) { return Math.max(m, q.question_order); }, 0);
                            DB.insert('vh_questions', { hazard_form_id: f.id, category_id: cid, question_order: max + 1, question_text: d.question_text, is_active: true });
                            UI.toast('Pertanyaan ditambahkan.');
                        }
                    });
                });
                UI.on(root, 'click', '[data-edit-q]', function (e, b) {
                    var q = DB.find('vh_questions', b.getAttribute('data-edit-q'));
                    formModal({
                        title: 'Edit Pertanyaan',
                        body: '<div class="field"><label>Urutan</label><input class="input" type="number" min="1" name="question_order" value="' + q.question_order + '"></div>' +
                            '<div class="field"><label>Pertanyaan <span class="req">*</span></label><textarea class="textarea" name="question_text">' + esc(q.question_text) + '</textarea></div>' +
                            '<label class="check"><input type="checkbox" name="is_active"' + (q.is_active ? ' checked' : '') + '> Aktif</label>',
                        onSave: function (d) {
                            if (!d.question_text) return 'Teks pertanyaan wajib diisi.';
                            DB.update('vh_questions', q.id, { question_text: d.question_text, question_order: +d.question_order || q.question_order, is_active: d.is_active });
                            UI.toast('Pertanyaan diperbarui.');
                        }
                    });
                });
                UI.on(root, 'click', '[data-del-q]', function (e, b) {
                    var q = DB.find('vh_questions', b.getAttribute('data-del-q'));
                    if (DB.first('vh_responses', function (r) { return r.question_id === q.id; })) {
                        return UI.toast('Pertanyaan sudah memiliki jawaban. Nonaktifkan saja melalui Edit.', 'error');
                    }
                    UI.confirm({ title: 'Hapus pertanyaan?', message: esc(q.question_text), okText: 'Hapus' }).then(function (ok) {
                        if (!ok) return;
                        DB.remove('vh_questions', q.id);
                        UI.toast('Pertanyaan dihapus.');
                        Router.refresh();
                    });
                });
            }
        };
    }, { nav: 'form-builder', roles: ROLES });
})();
