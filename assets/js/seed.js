/* ==========================================================================
   Seed — master data ported from database/seeders/*, plus generated sample
   transactions (the original app ships without any) so every screen has
   something to show. Dates are relative to "today" so the dashboard is live.
   ========================================================================== */
(function () {
    'use strict';

    /* ---------- Master data (from the Laravel seeders) ---------- */

    var ROLES = ['Admin', 'Inspector', 'Supervisor', 'Foreman'];

    var DEPARTMENTS = {
        'Maintenance CCN': ['Mechanic', 'General Crew', 'LV', 'HD', 'Special Project / Project'],
        'Warehouse': ['General Crew'],
        'Welding': ['Welder'],
        'Retread': ['Tyre']
    };

    // [full_name, employee_id, department, crew, role]
    var EMPLOYEES = [
        ['Muhamad Arifin', '201187', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Agus Wahyudi', '1021899', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Musakkir', '961783', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Sri Irianti', '1181896', 'Warehouse', 'General Crew', 'Supervisor'],
        ['Rista Widya Fera', '1632095', 'Maintenance CCN', 'LV', 'Supervisor'],
        ['Franssiskus Heatubun', '1591989', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Dedi Fatkur Rohim', '1612093', 'Maintenance CCN', 'Mechanic', 'Supervisor'],
        ['Indra Karna', '1041770', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Lalu Indra Adi Pama', '1782198', 'Maintenance CCN', 'HD', 'Supervisor'],
        ['Ahmad Subakti', '1792185', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Mohamad Ardan Renngur', '1802195', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Seini Apriani Juanda', '1812196', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Jultrianto Batara', '1982198', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Heisty Steisy Karamoy', '2002194', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Zaenal Mustofa', '851781', 'Welding', 'Welder', 'Supervisor'],
        ['S.Gideon Pasolon', '2102288', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Muhammad Barqah Husnul Chotimah', '2172298', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Ahmad Kurtubi', '2232296', 'Retread', 'Tyre', 'Inspector'],
        ['Yohanes Sugi Duli', '2242289', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Kosmas Babaubun', '681781', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Dimas Lindu Aji', '2292304', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Putri Eka Aulia Irianto', '2362300', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Tohirin', '2432379', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Muh Arief', '2582401', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Siti Marwah Syukur', '2352395', 'Warehouse', 'General Crew', 'Inspector'],
        ['Saiful Talib', '2662487', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Vico Duma', '2702402', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Dimas Arya Firdaus', '2752497', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Tumen Pakage', '2772404', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Nir Mala Sari', '1862196', 'Maintenance CCN', 'General Crew', 'Supervisor'],
        ['Grace Cantika Crhista Pinontoan', '2872502', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Ryandita Fernanda Bintang Lucyano', '2892506', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['Florenzo Enjel Payung Tasik', '2612496', 'Maintenance CCN', 'Mechanic', 'Inspector'],
        ['M. Syamzidul Fahlapih', '2952598', 'Welding', 'Welder', 'Inspector'],
        ['Melkianus Gewab', '2962595', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Herivryanto Siagian', '2982577', 'Maintenance CCN', 'Special Project / Project', 'Inspector'],
        ['Gatot Gurianto', '2992558', 'Maintenance CCN', 'Special Project / Project', 'Inspector'],
        ['Akbar Faikhal Nur Alam', '3022598', 'Maintenance CCN', 'Special Project / Project', 'Inspector'],
        ['Agung Prasetyo Abdjul', '3042503', 'Maintenance CCN', 'General Crew', 'Inspector'],
        ['Ilhamsyah', '1882183', 'Welding', 'Welder', 'Inspector'],
        // Demo-only account so the Foreman role (no create permission) can be tried.
        ['Yosias Wenda', '3112601', 'Maintenance CCN', 'HD', 'Foreman']
    ];

    var CHECKLIST = [
        ['A', 'Area Kerja', ['Jalan Masuk – Keluar', 'Peralatan Darurat: P3K, Eye Wash', 'Ijin Kerja: Hot Work, Penggalian', 'Tanda-tanda Peringatan', 'Pengaturan Posisi Permesinan', 'Penyimpanan Material', 'Material Berbahaya: Label & Kontener', 'Kebersihan dan Kerapihan']],
        ['B', 'Peralatan & Perkakas Kerja', ['Alat Pelindung Diri (APD)', 'Perkakas Tangan', 'Peralatan Kerja', 'Peralatan Komunikasi', 'Pemeriksaan Pra-Operasi Peralatan', 'SIM Sesuai / LOTO', 'Pemadam Kebakaran']],
        ['C', 'Pengawasan & Prosedur Kerja', ['Pengawasan Memadai', 'Penugasan / Line Up', 'Prosedur Kerja Tersedia', 'Karyawan Memahami Prosedur / Line Up', 'Karyawan Bekerja Dengan Aman', 'Melakukan Pendekatan K3']]
    ];

    var HAZARD_FORMS = [
        {
            name: 'Pedestrian Tertabrak Kendaraan', icon: 22,
            desc: 'Form inspeksi bahaya pejalan kaki tertabrak kendaraan',
            cats: [
                ['Lisensi & Akses Kontrol', ['Apakah anda memiliki lisensi PTFI dan kendaraan yang dioperasikan memiliki ijin akses yang valid?', 'Apakah anda sehat untuk mengemudi? (tidak lelah, tidak mengantuk, tidak dalam pengaruh alkohol & obat)']],
                ['Pemeriksaan Sebelum Operasi', ['Apakah Anda melakukan pemeriksaan kendaraan sebelum pengoperasian?']],
                ['Pengawasan Kendaraan', ['Apakah Anda tidak meninggalkan kendaraan dalam kondisi mesin menyala?']],
                ['Manuver Parkir yang Aman', ['Apakah Anda memastikan titik buta / blind spot?', 'Apakah Anda memarkirkan kendaraan dengan selamat?']],
                ['Jarak Pandang yang Aman', ['Apakah Anda memiliki jarak pandang yang jelas untuk melihat pejalan kaki di sekitar Anda?']],
                ['Komunikasi Positif', ['Apakah Anda melakukan semua cara komunikasi positif dengan pengguna jalan lain?']],
                ['Jarak Aman Dari Kendaraan', ['Apakah Anda menjaga jarak aman dari kendaraan bergerak dan/atau titik artikulasi kendaraan?']],
                ['Pemisah Jalan Tersedia', ['Apakah Anda memastikan kontrol jalur orang / tanggul / trotoar / barikade tersedia?', 'Apakah anda tidak melewati perangkat proteksi di area operasi?']]
            ]
        },
        {
            name: 'Tabrakan / Terguling Kendaraan', icon: 21,
            desc: 'Form inspeksi bahaya tabrakan atau terguling kendaraan',
            cats: [
                ['Lisensi dan Akses Kontrol', ['Apakah anda memiliki lisence PTFI dan kendaraan yang dioperasikan memiliki ijin akses yang valid?', 'Apakah anda sehat untuk mengemudi?']],
                ['Pemeriksaan Sebelum Pengoperasian', ['Apakah Anda melakukan pemeriksaan kendaraan sebelum pengoperasian termasuk perlengkapan keselamatan tambahan (DSS, ROVR, ROPS, speed limiter, vission link)?']],
                ['Komunikasi Positif', ['Apakah Anda menggunakan spotter saat bermanuver di area blind spot?', 'Apakah Anda mengikuti semua praktek komunikasi positif dengan pengemudi lain?']],
                ['Kondisi Jalan dan Cuaca', ['Apakah Anda memeriksa kondisi jalan, penerangan, dan cuaca aman untuk dilalui?', 'Apakah Anda memastikan tiang dumping, kemiringan lantai dump, dan tanggul yang sesuai?']],
                ['Sabuk Pengaman dan Batas Kecepatan', ['Apakah Anda menggunakan sabuk pengaman secara benar?', 'Apakah Anda mengemudi secara aman dengan mematuhi batas kecepatan yang telah ditetapkan?']],
                ['Pengawasan Kendaraan', ['Apakah Anda tidak meninggalkan kendaraan dalam kondisi mesin menyala?']],
                ['Pengangkutan Barang', ['Apakah Anda memastikan barang yang diangkut dan kendaraan yang digunakan mengikuti persyaratan yang telah ditetapkan?']],
                ['Pemisahan (segregasi), Rambu Lalu-Lintas & Tanggul', ['Apakah Anda memastikan kontrol pemisahan sesuai untuk kondisi bahaya yang ada?']]
            ]
        },
        {
            name: 'Terpapar Bahan Berbahaya - Kronis', icon: 19,
            desc: 'Form inspeksi bahaya paparan bahan berbahaya jangka panjang (kronis)',
            cats: [
                ['Kontrol Akses', ['Apakah Anda diizinkan bekerja di area dengan bahan berbahaya?', 'Apakah Anda menyimpan dan menggunakan bahan berbahaya hanya di area yang ditentukan?']],
                ['Persyaratan Penanganan', ['Apakah Anda memahami Nilai Ambang Batas (NAB) dan risiko bahan berbahaya yang Anda tangani / berada di area kerja?', 'Apakah Anda membersihkan bahan berbahaya sesuai standar atau SDS? (mis: membersihkan debu berbahaya dengan penyiraman air termasuk muck, bukan dengan udara bertekanan)']],
                ['Kontrol Rekayasa', ['Apakah Anda memastikan ventilasi dan /atau dust control system di area kerja berfungsi dengan baik?', 'Apakah Anda memastikan bahan berbahaya terisolasi dengan baik? (mis: conveyor skirting, heat-retention ball, pintu inspeksi tertutup)']],
                ['Alat Pelindung Diri', ['Apakah Anda menggunakan APD khusus yang layak sesuai bahan berbahaya terkait dan area kerja? (mis: respirator, cartridge, HazMat Coverall)', 'Apakah Anda mencukur bersih jenggot sebelum menggunakan respirator dan mengikuti respiratory fit test tahunan?']]
            ]
        },
        {
            name: 'Terpapar Bahan Berbahaya - Akut', icon: 18,
            desc: 'Paparan tempat kerja pada zat-zat langsung beracun, menyebabkan mati lemas, atau korosif (seperti gas H2S, gas NO2, gas CO, asam pekat, kaustik, dan sebagainya).',
            cats: [
                ['Kontrol Akses', ['Apakah Anda diizinkan bekerja di area dengan bahan berbahaya?', 'Apakah Anda menyimpan dan menggunakan bahan berbahaya hanya di area yang ditentukan?']],
                ['Sistem Peringatan', ['Apakah Anda memahami cara pemantauan gas dan menggunakan gas detector sesuai prosedur? (mis: telah di-bump test, clear peak, zeroing, kalibrasi)', 'Apakah Anda memahami rute evakuasi saat terjadi kondisi tidak aman?']],
                ['Persyaratan Penanganan', ['Apakah Anda memastikan bahan berbahaya telah dilengkapi dengan SDS, label yang tepat, dan digunakan sesuai persyaratan?', 'Apakah Anda memahami prosedur penanganan keadaan darurat terhadap bahan berbahaya?', 'Apakah Anda memastikan tindakan pencegahan sebelum membuka pipa, tangki, sel-sel tertutup yang berisi bahan berbahaya?']],
                ['Keselamatan Bongkar Muat', ['Apakah Anda diizinkan dan memahami prosedur bongkar muat bahan berbahaya?']],
                ['Penyimpanan dan Distribusi', ['Apakah Anda menyimpan bahan berbahaya dengan wadah yang tepat, pada volume yang diperbolehkan dan dipisahkan sesuai standar?', 'Apakah Anda memastikan instalasi yang digunakan untuk bahan berbahaya dapat diidentifikasi dengan jelas dan berada dalam kondisi operasi yang baik?']],
                ['Kontrol Rekayasa', ['Apakah Anda memastikan sistem ventilasi / fume hood berfungsi dengan baik?']],
                ['Alat Pelindung Diri', ['Apakah Anda menggunakan APD khusus yang layak sesuai bahan berbahaya terkait dan area kerja? (mis: respirator, cartridge, HazMat Coverall)']]
            ]
        },
        {
            name: 'Bahaya Kebakaran', icon: 20,
            desc: 'Form inspeksi bahaya kebakaran dan pekerjaan panas',
            cats: [
                ['Lisensi dan Pelatihan', ['Apakah Anda memiliki lisensi pekerjaan panas yang sesuai?', 'Apakah Anda telah mendapatkan pelatihan pemadaman kebakaran?']],
                ['Alat Pemadam Kebakaran', ['Apakah Anda memastikan alat pemadam kebakaran tersedia, mudah diakses, dan layak digunakan?']],
                ['Izin Kerja Panas', ['Apakah Anda memastikan Izin Kerja Panas dibuat sesuai prosedur?', 'Apakah Anda memastikan alat kerja dengan energi panas dalam kondisi aman sebelum digunakan? (mis: kabel, tabung, flashback arrestor, hose, regulator, grounding)']],
                ['Pemisahan', ['Apakah Anda memisahkan bahan yang mudah terbakar, bahan yang mudah menyala, gas mudah terbakar, dan bahan mudah meledak?', 'Apakah Anda menyediakan pelindung / pengaman dari sumber panas yang dapat menimbulkan kebakaran atau peledakan? (mis: screen, blanket, air mengalir)', 'Apakah Anda memastikan tidak ada orang yang merokok di tempat yang berpotensi kebakaran dan/atau peledakan?']],
                ['Sistem Peringatan dan Evakuasi', ['Apakah Anda memastikan alat pemantau gas mudah terbakar berfungsi?', 'Apakah Anda memahami arti peringatan kebakaran?', 'Apakah Anda memastikan jalur, pintu, dan tempat evakuasi aman digunakan?']],
                ['Sistem Penyelamatan', ['Apakah Anda memastikan sistem penyelamatan tersedia sesuai tingkat risiko pekerjaan? (mis: refuge chamber, alat komunikasi, self rescuer, dan titik kumpul evakuasi)']]
            ]
        }
    ];

    var WEEKLY = [
        ['1', 'Lingkungan Kerja', ['Lantai/area kerja bersih, tidak licin, dan bebas dari ceceran oli/material.', 'Penerangan ruangan / area kerja mencukupi.', 'Ventilasi & sirkulasi udara baik (tidak ada akumulasi gas / debu).', 'Jalur evakuasi, pintu darurat, dan titik kumpul tidak terhalang.', 'Tanda peringatan / rambu K3 terpasang dan terbaca jelas.']],
        ['2', 'Faktor Manusia', ['Pekerja menggunakan APD lengkap sesuai jenis pekerjaan.', 'Pekerja memiliki lisensi / sertifikasi yang masih berlaku.', 'Pekerja tidak menunjukkan tanda kelelahan / di bawah pengaruh obat.', 'Toolbox talk / safety briefing dilakukan sebelum bekerja.']],
        ['3', 'Mesin', ['Mesin dalam kondisi baik dan layak operasi (tidak ada kebocoran / kerusakan).', 'Guard / pelindung mesin terpasang lengkap.', 'Tombol Emergency Stop berfungsi dan mudah dijangkau.', 'Inspeksi harian (pre-use check) mesin terdokumentasi.']],
        ['4', 'Peralatan Kerja', ['Peralatan kerja (hand tools / power tools) layak pakai & tidak rusak.', 'Peralatan kerja disimpan dengan rapi pada tempatnya.', 'Inspeksi & color coding peralatan dilakukan sesuai jadwal.']],
        ['5', 'Peralatan Listrik', ['Panel listrik dalam kondisi tertutup, tidak ada kabel terkelupas.', 'Kabel ekstensi & stop kontak dalam kondisi baik (tidak bertumpuk).', 'Grounding peralatan listrik terhubung dengan benar.', 'Label tegangan & peringatan listrik terpasang pada panel.']],
        ['6', 'Alat Angkat', ['Alat angkat (crane / hoist / forklift) memiliki sertifikat layak pakai.', 'Sling / rantai / hook tidak ada retak / deformasi.', 'Beban kerja aman (SWL) tertera & dipatuhi.', 'Operator alat angkat memiliki SIO yang masih berlaku.']],
        ['7', 'Tabung Bertekanan', ['Tabung bertekanan (oksigen / asetilen / LPG) disimpan tegak & terikat.', 'Tabung dilengkapi tutup pelindung valve saat tidak digunakan.', 'Regulator, hose, dan flashback arrestor dalam kondisi baik.', 'Tabung kosong & isi dipisahkan dan diberi label jelas.']],
        ['8', 'Material Bahan Kimia / Chemical', ['Bahan kimia / chemical disimpan sesuai kompatibilitas (MSDS / SDS tersedia).', 'Wadah bahan kimia tertutup rapat dan berlabel.', 'Secondary containment / bund tersedia untuk mencegah tumpahan.', 'Eye wash / safety shower tersedia & berfungsi di area kimia.']],
        ['9', 'Tempat Oli / Solar', ['Drum oli / solar tertutup dan disimpan pada bund / pallet.', 'Area penyimpanan oli / solar bebas dari sumber api / panas.', 'APAR tersedia dekat area penyimpanan oli / solar.', 'Spill kit tersedia & lengkap di area penyimpanan.']],
        ['99', 'TAPAR', ['TAPAR (Tanggap Darurat) — APAR terinspeksi bulanan & tersegel.', 'TAPAR — Hydrant / fire pump berfungsi & terjadwal pengujian.', 'TAPAR — Kotak P3K lengkap & tidak ada obat kedaluwarsa.', 'TAPAR — Nomor kontak darurat terpasang di area kerja.', 'TAPAR — Latihan tanggap darurat dilakukan sesuai jadwal.']]
    ];

    var ICON_FILES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 14, 15, 16, 17, 18, 19, 20, 21, 22];

    /* ---------- Sample transaction pools ---------- */

    var AREA_POOL = {
        'Maintenance CCN': ['Workshop Tyre Bay 1', 'Workshop Tyre Bay 2', 'LV Service Bay', 'HD Service Bay', 'Wash Pad Area', 'Area Parkir Alat Berat'],
        'Warehouse': ['Gudang Ban Utama', 'Tyre Storage Yard', 'Area Loading Dock'],
        'Welding': ['Welding Bay', 'Fabrication Shop'],
        'Retread': ['Area Retread Line', 'Buffing Room', 'Curing Chamber']
    };
    var TOOLBOX = ['Penggunaan APD lengkap', 'Bahaya titik jepit (pinch point)', 'Inflasi ban menggunakan safety cage', 'LOTO sebelum perbaikan', 'Housekeeping area kerja', 'Komunikasi positif dengan operator', 'Pengangkatan manual yang aman', 'Bahaya kerja panas'];
    var TDK_NOTES = ['Rambu peringatan pudar, perlu diganti', 'APAR belum diinspeksi bulan ini', 'Ceceran oli di lantai dekat bay 2', 'Kotak P3K tidak lengkap', 'Kabel ekstensi melintang di jalur jalan', 'Material ditumpuk melebihi batas', 'Label kontener bahan kimia hilang', 'Perkakas tangan rusak masih digunakan'];
    var VH_NOTES = ['Spotter tidak tersedia saat manuver', 'Barikade belum terpasang lengkap', 'Gas detector belum di-bump test', 'Sabuk pengaman tidak digunakan'];
    var NEXT_SHIFT = ['Lanjutkan perbaikan rambu di area bay 2.', 'Pastikan APAR diganti sebelum shift dimulai.', 'Follow up housekeeping area loading.', 'Tidak ada catatan khusus, kondisi aman.'];

    /* ---------- Helpers ---------- */

    // Deterministic RNG so every reset produces the same sample data.
    function rng(seed) {
        var s = seed >>> 0;
        return function () {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
    }

    function ymd(date) {
        var m = date.getMonth() + 1, d = date.getDate();
        return date.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d;
    }

    function daysAgo(n) {
        var d = new Date();
        d.setHours(0, 0, 0, 0);
        d.setDate(d.getDate() - n);
        return d;
    }

    function stamp(date, hh, mm) {
        var d = new Date(date.getTime());
        d.setHours(hh, mm || 0, 0, 0);
        return d.toISOString();
    }

    /** Fake handwritten signature as an inline SVG data URL. */
    function fakeSignature(r) {
        var x = 30, y = 80, d = 'M' + x + ' ' + y;
        for (var i = 0; i < 7; i++) {
            var cx = x + 20 + r() * 30, cy = 30 + r() * 80;
            x += 35 + r() * 25;
            y = 60 + r() * 40;
            d += ' Q' + cx.toFixed(0) + ' ' + cy.toFixed(0) + ' ' + x.toFixed(0) + ' ' + y.toFixed(0);
        }
        d += ' M40 ' + (105 + r() * 10).toFixed(0) + ' L' + (x - 20).toFixed(0) + ' ' + (98 + r() * 10).toFixed(0);
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="140" viewBox="0 0 360 140">' +
            '<path d="' + d + '" fill="none" stroke="#1a237e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
    }

    /* ---------- Builder ---------- */

    function build() {
        var DB = window.DB;
        var data = DB.emptyData();
        var r = rng(20260515);
        function add(table, row) {
            row.id = DB.makeId(data, table);
            if (!row.created_at) row.created_at = new Date(2026, 0, 5).toISOString();
            row.updated_at = row.created_at;
            data[table].push(row);
            return row;
        }
        function pick(arr) { return arr[Math.floor(r() * arr.length)]; }

        // Company, roles, departments, crews
        var ccn = add('companies', { company_name: 'Central Cintra Nusantara', company_code: 'CCN', active: true });
        var roleId = {};
        ROLES.forEach(function (n) { roleId[n] = add('roles', { role_name: n }).id; });
        var deptId = {}, crewId = {};
        Object.keys(DEPARTMENTS).forEach(function (dn) {
            var dept = add('departments', { company_id: ccn.id, department_name: dn });
            deptId[dn] = dept.id;
            DEPARTMENTS[dn].forEach(function (cn) {
                crewId[dn + '|' + cn] = add('crews', { crew_name: cn, department_id: dept.id, active: true }).id;
            });
        });

        // Users
        add('users', {
            full_name: 'System Administrator', employee_id: 'ADMIN', username: 'admin', email: 'admin@sims.local',
            password: 'admin123', company_id: ccn.id, role_id: roleId.Admin, active: true,
            department_ids: [deptId['Maintenance CCN']], crew_ids: []
        });
        var used = { admin: true };
        EMPLOYEES.forEach(function (e) {
            var base = e[0].trim().split(' ')[0].toLowerCase().replace(/[^a-z0-9]/g, '');
            var username = base, c = 2;
            while (used[username]) username = base + (c++);
            used[username] = true;
            add('users', {
                full_name: e[0], employee_id: e[1], username: username, email: null, password: 'password',
                company_id: ccn.id, role_id: roleId[e[4]], active: true,
                department_ids: [deptId[e[2]]], crew_ids: [crewId[e[2] + '|' + e[3]]]
            });
        });

        // Checklist items
        CHECKLIST.forEach(function (sec) {
            sec[2].forEach(function (label, i) {
                add('checklist_items', { section_code: sec[0], section_name: sec[1], item_number: i + 1, item_label: label, is_active: true });
            });
        });

        // Icons + hazard forms
        ICON_FILES.forEach(function (n) { data.icons.push('assets/img/hazard-icons/' + n + '.png'); });
        HAZARD_FORMS.forEach(function (f) {
            var form = add('hazard_forms', { form_name: f.name, description: f.desc, icon_path: 'assets/img/hazard-icons/' + f.icon + '.png', is_active: true });
            var order = 1;
            f.cats.forEach(function (cat, ci) {
                var c = add('vh_categories', { hazard_form_id: form.id, category_name: cat[0], display_order: ci + 1 });
                cat[1].forEach(function (q) {
                    add('vh_questions', { hazard_form_id: form.id, category_id: c.id, question_order: order++, question_text: q, is_active: true });
                });
            });
        });

        // Weekly categories + items
        WEEKLY.forEach(function (w, wi) {
            var c = add('weekly_categories', { category_code: w[0], category_name: w[1], display_order: wi + 1, is_active: true });
            w[2].forEach(function (label, i) {
                add('weekly_items', { category_id: c.id, ref: w[0] + '.' + (i + 1), item_order: i + 1, item_label: label, is_active: true });
            });
        });

        /* ----- Sample daily inspection sessions ----- */
        var userByRole = function (role, dept) {
            return data.users.filter(function (u) {
                return u.role_id === roleId[role] && (!dept || u.department_ids.indexOf(deptId[dept]) !== -1);
            });
        };
        var items = data.checklist_items;
        var forms = data.hazard_forms;
        var shifts = [['pagi', '07:00', '16:00'], ['siang', '14:00', '23:00'], ['malam', '22:00', '07:00']];
        var deptWeights = ['Maintenance CCN', 'Maintenance CCN', 'Maintenance CCN', 'Warehouse', 'Welding', 'Retread'];

        function plan(ago) {
            // Status per age: today/yesterday are open; a few stale ones linger 3-8 days.
            if (ago === 0) return ['draft', 'submitted'];
            if (ago === 1) return ['submitted', 'verified'];
            if (ago === 3) return ['draft'];
            if (ago === 4) return ['submitted', 'verified'];
            if (ago === 6) return ['submitted'];
            if (ago === 8) return ['draft', 'verified'];
            return ['verified'];
        }

        for (var ago = 34; ago >= 0; ago--) {
            var date = daysAgo(ago);
            if (date.getDay() === 0 && ago > 1) continue; // fewer sessions on Sundays
            plan(ago).forEach(function (status, idx) {
                var deptName = pick(deptWeights);
                var dId = deptId[deptName];
                var crewCandidates = data.crews.filter(function (c) { return c.department_id === dId; });
                var inspectors = userByRole('Inspector', deptName);
                var supervisors = userByRole('Supervisor', deptName);
                if (!supervisors.length) supervisors = userByRole('Supervisor');
                var inspector = pick(inspectors);
                var supervisor = pick(supervisors);
                var sh = shifts[idx % 2 === 0 ? 0 : (r() < .7 ? 1 : 2)];
                var sess = add('sessions', {
                    inspection_date: ymd(date), shift: sh[0], start_time: sh[1], end_time: sh[2],
                    department_id: dId, crew_id: pick(crewCandidates).id,
                    inspector_id: inspector.id,
                    supervisor_id: status === 'draft' && r() < .5 ? null : supervisor.id,
                    status: status, tdk_notes: null, next_shift_notes: null,
                    submitted_at: null, verified_at: null,
                    created_at: stamp(date, parseInt(sh[1], 10), 5)
                });

                // Areas
                var areaCount = 1 + Math.floor(r() * 3);
                var pool = AREA_POOL[deptName].slice();
                var tdkTotal = [];
                for (var a = 1; a <= areaCount && pool.length; a++) {
                    var nm = pool.splice(Math.floor(r() * pool.length), 1)[0];
                    var risk = pick(['ST', 'T', 'T', 'S', 'S', 'S', 'R', 'R']);
                    var area = add('work_areas', {
                        session_id: sess.id, area_number: a, area_name: nm,
                        worker_count: 3 + Math.floor(r() * 12),
                        inspection_time: sh[1].replace(/:00$/, ':' + (10 + a * 15)),
                        risk_level: risk, toolbox_talk_topic: r() < .8 ? pick(TOOLBOX) : null,
                        reviewed_at: null, reviewed_by: null, reviewer_notes: null,
                        created_at: sess.created_at
                    });

                    // Checklist (filled by Pengawas). Draft sessions only partly done.
                    var fillRatio = status === 'verified' ? 1 : status === 'submitted' ? (a === 1 ? 1 : .6) : (a === 1 ? .5 : 0);
                    items.forEach(function (it, ii) {
                        if (ii >= Math.round(items.length * fillRatio)) return;
                        var roll = r();
                        var result = roll < .08 ? 'TDK' : roll < .13 ? 'NA' : 'OK';
                        var note = null;
                        if (result === 'TDK') {
                            note = (ago === 0 && r() < .5) ? null : pick(TDK_NOTES);
                            tdkTotal.push(note);
                        }
                        add('checklist_responses', { session_id: sess.id, area_id: area.id, item_id: it.id, result: result, note: note, created_at: sess.created_at });
                    });

                    // Hazard forms per area (1-2)
                    var fcount = 1 + (r() < .55 ? 1 : 0);
                    var chosen = forms.slice().sort(function () { return r() - .5; }).slice(0, fcount);
                    chosen.forEach(function (form) {
                        var vhs = add('vh_sessions', {
                            work_area_id: area.id, hazard_form_id: form.id, section: null,
                            inspection_date: sess.inspection_date,
                            verifier_notes: status === 'verified' && r() < .3 ? 'Sudah dikonfirmasi di lapangan.' : null,
                            created_at: sess.created_at
                        });
                        var qs = data.vh_questions.filter(function (q) { return q.hazard_form_id === form.id; });
                        var cccRatio = status === 'draft' ? (a === 1 ? .6 : 0) : 1;
                        var ccfvRatio = status === 'verified' ? 1 : status === 'submitted' ? .5 : 0;
                        qs.forEach(function (q, qi) {
                            var ccc = qi < Math.round(qs.length * cccRatio) ? (r() < .9 ? 'Ya' : (r() < .5 ? 'Tidak' : 'NA')) : null;
                            var ccfv = qi < Math.round(qs.length * ccfvRatio) ? (r() < .92 ? 'Ya' : 'Tidak') : null;
                            if (!ccc && !ccfv) return;
                            add('vh_responses', {
                                vh_session_id: vhs.id, question_id: q.id,
                                ccc_answer: ccc, ccfv_answer: ccfv,
                                ccc_note: ccc && ccc !== 'Ya' ? pick(VH_NOTES) : null,
                                ccfv_note: ccfv === 'Tidak' ? pick(VH_NOTES) : null,
                                created_at: sess.created_at
                            });
                        });
                    });
                }

                // Lifecycle stamps + signatures
                if (status !== 'draft') {
                    sess.submitted_at = stamp(date, parseInt(sh[1], 10) + 3, 20);
                    add('signatures', { session_id: sess.id, user_id: inspector.id, signer_role: 'inspector_current', signed_at: sess.submitted_at, signature_data: fakeSignature(r), created_at: sess.submitted_at });
                }
                if (status === 'verified') {
                    sess.verified_at = stamp(date, parseInt(sh[1], 10) + 5, 45);
                    sess.tdk_notes = tdkTotal.length ? 'Temuan TDK sudah diinformasikan ke crew dan dijadwalkan perbaikan.' : null;
                    sess.next_shift_notes = pick(NEXT_SHIFT);
                    add('signatures', { session_id: sess.id, user_id: supervisor.id, signer_role: 'supervisor_current', signed_at: sess.verified_at, signature_data: fakeSignature(r), created_at: sess.verified_at });
                }
            });
        }

        /* ----- Sample weekly sessions ----- */
        var now = new Date();
        var thisM = now.getMonth() + 1, thisY = now.getFullYear();
        var last = new Date(thisY, now.getMonth() - 1, 1);
        var lastM = last.getMonth() + 1, lastY = last.getFullYear();
        var maintInspectors = userByRole('Inspector', 'Maintenance CCN');
        var whInspectors = userByRole('Inspector', 'Warehouse').concat(userByRole('Inspector', 'Retread'));

        function weekly(area, m, y, owner, insp, status, weeksFilled) {
            var created = new Date(y, m - 1, 2, 8).toISOString();
            var ws = add('weekly_sessions', {
                pt_ccn: 'PT.CCN', area_inspeksi: area, area_owner_user_id: owner.id,
                inspector_minggu1_id: insp[0] ? insp[0].id : null, inspector_minggu2_id: insp[1] ? insp[1].id : null,
                inspector_minggu3_id: insp[2] ? insp[2].id : null, inspector_minggu4_id: insp[3] ? insp[3].id : null,
                month: m, year: y, status: status,
                submitted_at: status !== 'draft' ? new Date(y, m - 1, 27, 15).toISOString() : null,
                closed_at: status === 'closed' ? new Date(y, m - 1, 28, 10).toISOString() : null,
                created_at: created
            });
            for (var w = 1; w <= weeksFilled; w++) {
                data.weekly_items.forEach(function (it) {
                    var ans = r() < .9 ? 'Y' : 'N';
                    add('weekly_responses', {
                        session_id: ws.id, item_id: it.id, week_number: w, answer: ans,
                        note: ans === 'N' ? pick(TDK_NOTES) : null,
                        answered_by: insp[w - 1] ? insp[w - 1].id : null,
                        answered_at: new Date(y, m - 1, w * 7 - 2, 10).toISOString(),
                        created_at: created
                    });
                });
            }
        }
        var rista = data.users.filter(function (u) { return u.full_name === 'Rista Widya Fera'; })[0];
        var sri = data.users.filter(function (u) { return u.full_name === 'Sri Irianti'; })[0];
        var dedi = data.users.filter(function (u) { return u.full_name === 'Dedi Fatkur Rohim'; })[0];
        weekly('Workshop Maintenance Bay 1', lastM, lastY, rista, maintInspectors.slice(0, 4), 'closed', 4);
        weekly('Gudang Ban Utama', lastM, lastY, sri, [whInspectors[0], whInspectors[1], whInspectors[0], whInspectors[1]], 'submitted', 4);
        weekly('Workshop Maintenance Bay 1', thisM, thisY, rista, maintInspectors.slice(4, 8), 'draft', 2);
        weekly('HD Service Bay', thisM, thisY, dedi, [maintInspectors[8], maintInspectors[9]], 'draft', 1);

        return data;
    }

    window.Seed = { build: build };
})();
