// Tentang Aplikasi: Panduan Pekerja (cara memakai) dan Panduan Developer (cara merawat dan mengembangkan).
// Isi berupa teks statis di file ini. Saat fitur berubah, ubah teksnya di sini juga.

const bagian = (judul, ikon, warna, isi, buka = false) => `<details class="panduan"${buka ? ' open' : ''}><summary>${icon(ikon, warna)} <span>${judul}</span></summary><div class="panduan-isi">${isi}</div></details>`;
const langkah = (...l) => `<ol class="langkah">${l.map((x) => `<li>${x}</li>`).join('')}</ol>`;
const tips = (t) => `<div class="info-box">${icon('lightbulb-fill', 'orange')} ${t}</div>`;
const kode = (t) => `<pre class="kode"><code>${esc(t)}</code></pre>`;
const tabel = (kepala, baris) => `<div class="table-wrap"><table class="tabel-panduan"><thead><tr>${kepala.map((k) => `<th>${k}</th>`).join('')}</tr></thead><tbody>${baris.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;

App.route(/^\/tentang$/, 'Tentang Aplikasi', 'lainnya', (view) => {
  view.innerHTML = `<div class="menu">
    <a class="card" href="#/tentang/pekerja"><span>${icon('book-fill', 'blue')} <strong>Panduan Pekerja</strong><span class="muted block">Cara memakai semua fitur, langkah demi langkah.</span></span>${icon('chevron-right', 'gray')}</a>
    ${isSA() ? `<a class="card" href="#/tentang/developer"><span>${icon('code-slash', 'purple')} <strong>Panduan Developer</strong><span class="muted block">Struktur aplikasi untuk perawatan dan pengembangan.</span></span>${icon('chevron-right', 'gray')}</a>` : ''}</div>`;
});

App.route(/^\/tentang\/pekerja$/, 'Panduan Pekerja', 'lainnya', (view) => {
  view.innerHTML = `<div class="info-box">${icon('book-fill', 'blue')} Ketuk judul untuk membuka. Semua langkah bisa dikerjakan dari HP.</div>
  ${bagian('Gambaran singkat', 'house-door-fill', 'blue', `
    <p>Aplikasi ini dipakai untuk <strong>merencanakan pekerjaan proyek</strong> dan <strong>mengisi laporan harian</strong> lengkap dengan foto. Dari laporan itu aplikasi menghitung kemajuan pekerjaan dan menyiapkan <strong>laporan siap cetak</strong>.</p>
    ${tabel(['Menu bawah', 'Fungsinya'], [
      [`${icon('house-door-fill', 'blue')} Beranda`, 'Ringkasan proyek dan kemajuannya.'],
      [`${icon('calendar-check-fill', 'orange')} Perencanaan`, 'Daftar pekerjaan dan bobotnya untuk setiap proyek.'],
      [`${icon('plus-circle-fill', 'blue')} Laporan (tombol tengah)`, 'Isi laporan harian baru.'],
      [`${icon('folder-fill', 'orange')} Data`, 'Laporan, dokumen, kelengkapan, cetak, dan pulihkan data.'],
      [`${icon('grid-fill', 'purple')} Lainnya`, 'Profil perusahaan, pengaturan, panduan ini.']])}`, true)}
  ${bagian('Masuk dan keluar', 'box-arrow-in-right', 'green', langkah(
    'Buka alamat aplikasi, isi <strong>username</strong> dan <strong>password</strong>, lalu ketuk <strong>Masuk</strong>.',
    'Lupa password? Ketuk logo WhatsApp di halaman Masuk untuk menghubungi admin.',
    'Untuk keluar, ketuk foto profil di kanan atas lalu pilih <strong>Keluar</strong>.') + tips('Foto profil juga punya <strong>Mode gelap</strong> (layar lebih redup, enak di tempat terang atau malam hari). Pilihan ini tersimpan di akun Anda.'))}
  ${bagian('Membuat perencanaan proyek', 'calendar-check-fill', 'orange', langkah(
    'Buka <strong>Perencanaan</strong>, ketuk <strong>Tambah</strong>.',
    'Isi judul proyek, nama instansi, tanggal mulai bekerja, dan total hari.',
    'Tambah pekerjaan satu per satu. Isi <strong>Mulai hari ke</strong> (bukan tanggal), lama hari, dan <strong>bobot</strong>.',
    'Total bobot semua pekerjaan harus <strong>100%</strong>. Ketuk <strong>Simpan</strong>.') + tips('Tabel Perencanaan menampilkan pekerjaan dan bobotnya per hari. Ketuk proyek untuk melihatnya, lalu <strong>Ubah</strong> bila ada perubahan.'))}
  ${bagian('Mengisi laporan harian', 'journal-plus', 'blue', langkah(
    'Ketuk tombol <strong>Laporan</strong> di tengah, lalu pilih proyek dan tanggal.',
    'Isi cuaca (pagi, siang, malam) dan aktivitas hari ini serta besok.',
    'Pada tabel progres, isi <strong>pekerjaan hari ini</strong> di kolom pekerjaan yang dikerjakan saja. Aplikasi menghitung total otomatis.',
    'Tambah foto (lihat bagian Foto di bawah).',
    'Ketuk <strong>Simpan</strong>. Tunggu sampai muncul tulisan berhasil.') + tips('Sinyal lemah? Foto dikecilkan otomatis sebelum dikirim. Jangan tutup halaman sebelum selesai. Bila gagal, ketuk Simpan lagi.'))}
  ${bagian('Foto: ambil, atur, dan pratinjau', 'camera-fill', 'green', langkah(
    'Ketuk <strong>Tambah foto</strong>, lalu ambil foto atau pilih dari galeri.',
    'Jendela <strong>Atur foto</strong> terbuka (bila fiturnya aktif): putar, pilih bentuk bingkai, perbesar atau perkecil, geser, lalu <strong>Muat</strong> atau <strong>Isi</strong>. Ketuk <strong>Pakai</strong>.',
    'Di bawah foto ada <strong>Pratinjau Dokumentasi</strong>: tampilan kolom foto persis seperti di laporan cetak. Periksa sebelum menyimpan.',
    'Ketuk foto untuk memperbesar. Foto yang salah bisa dihapus dengan tombol hapus.') + tips('Foto tersimpan di Google Drive perusahaan, tidak memenuhi memori HP.'))}
  ${bagian('Melihat, mengubah, dan menghapus laporan', 'journal-text', 'blue', langkah(
    'Buka <strong>Data &gt; Laporan Per Judul</strong>, ketuk proyek. Muncul kartu per hari: yang terisi dan yang belum.',
    'Ketuk kartu hari untuk melihat, <strong>Ubah</strong>, atau mengisi hari yang kosong.',
    'Laporan yang sudah <strong>terkunci</strong> tidak bisa diubah. Minta orang yang berwenang untuk <strong>Buka kunci</strong>.',
    'Hapus banyak laporan sekaligus: ketuk <strong>Pilih</strong>, centang hari yang mau dihapus, lalu <strong>Hapus</strong>.') + tips('Laporan yang dihapus tidak hilang. Ia masuk <strong>sampah</strong> dan bisa dipulihkan (lihat Pulihkan Data).'))}
  ${bagian('Kelengkapan Dokumen dan Kelengkapan Proyek', 'clipboard-check-fill', 'teal', `
    <p><strong>Kelengkapan Dokumen</strong>: nomor SPK, PO, LOI, dan SPMK proyek. Nomor PO wajib diisi, LOI dan SPMK boleh kosong. Nomor ini tampil di laporan cetak.</p>
    <p><strong>Kelengkapan Proyek</strong>: daftar <strong>personel</strong>, <strong>alat</strong>, dan <strong>barang</strong> yang dipakai di proyek, lengkap dengan jumlah dan satuan. Jenis personel, alat, dan satuan dipilih dari <strong>Data Master</strong>.</p>`)}
  ${bagian('Mencetak laporan (PDF dan Excel)', 'printer-fill', 'purple', langkah(
    'Buka <strong>Data &gt; Cetak Laporan</strong>, pilih proyek.',
    'Pilih satu tanggal, rentang, atau <strong>Semua tanggal</strong>.',
    'Pilih ukuran kertas (A4, F4, Legal, Letter, atau ukuran sendiri) dan template.',
    'Ketuk <strong>Cetak / PDF</strong> atau <strong>Excel</strong> (Excel sudah memuat foto).') + tips('Tanda tangan dilakukan <strong>basah</strong> di kertas hasil cetak, bukan di aplikasi.'))}
  ${bagian('Pulihkan Data (sampah)', 'recycle', 'green', langkah(
    'Buka <strong>Data &gt; Pulihkan Data</strong>.',
    'Tab <strong>Proyek dihapus</strong>: ketuk <strong>Detail</strong> untuk melihat isinya, lalu <strong>Pulihkan semua</strong> atau centang laporan tertentu lalu <strong>Pulihkan terpilih</strong>.',
    'Tab <strong>Laporan harian dihapus</strong>: laporan dikelompokkan per proyek. Ketuk <strong>Pulihkan</strong> (satu) atau centang beberapa lalu <strong>Pulihkan terpilih</strong>.',
    'Bila hari itu sudah ada isinya, aplikasi bertanya apakah mau <strong>mengganti</strong>. Laporan yang diganti masuk sampah, jadi tidak hilang.') + tips('Bila pengaturan otomatis aktif, tiap data menampilkan <strong>sisa hari</strong> sebelum dibuang permanen. Segera pulihkan bila masih dibutuhkan.'))}
  ${bagian('Menghapus perencanaan', 'trash3-fill', 'red', langkah(
    'Buka perencanaan, ketuk <strong>Hapus</strong>.',
    'Muncul konfirmasi pertama. Ketuk <strong>Ya, Hapus</strong>.',
    'Bila proyek sudah punya laporan, muncul konfirmasi kedua yang menyebut <strong>jumlah laporan</strong>. Ketuk <strong>Ya, Hapus</strong> bila yakin.') + tips('Hanya peran dengan izin hapus perencanaan yang melihat tombol ini. Data masuk sampah dan bisa dipulihkan, kecuali sudah dibuang permanen.'))}
  ${bagian('Memasang di layar HP (PWA)', 'phone-fill', 'blue', langkah(
    'Bila muncul kartu <strong>Pasang aplikasi</strong>, ketuk tombol pasangnya.',
    'Di iPhone: buka lewat Safari, ketuk <strong>Bagikan</strong>, lalu <strong>Tambah ke Layar Utama</strong>.') + '<p>Aplikasi terbuka seperti aplikasi biasa. Data tetap perlu internet.</p>')}
  ${bagian('Kalau ada masalah', 'question-circle-fill', 'orange', tabel(['Masalah', 'Coba ini'], [
    ['Gagal simpan', 'Cek sinyal, tunggu, lalu ketuk Simpan lagi. Foto yang sudah terkirim tidak dikirim dua kali.'],
    ['Tampilan tidak berubah setelah pembaruan', 'Tutup aplikasi lalu buka lagi. Bila masih sama, muat ulang halaman.'],
    ['Tombol tidak muncul', 'Peran Anda belum diberi izin itu. Hubungi admin.'],
    ['Lupa password', 'Hubungi admin lewat WhatsApp di halaman Masuk. Admin bisa mengembalikan password awal.']]))}`;
});

App.route(/^\/tentang\/developer$/, 'Panduan Developer', 'lainnya', (view) => {
  view.innerHTML = `<div class="info-box">${icon('code-slash', 'purple')} Untuk yang merawat atau mengembangkan aplikasi. Isinya struktur, aturan, dan resep umum.</div>
  ${bagian('Arsitektur', 'diagram-3-fill', 'blue', `
    <p>Tiga bagian, tanpa server sendiri:</p>
    ${tabel(['Bagian', 'Teknologi', 'Peran'], [
      ['Frontend', 'HTML, CSS, JavaScript biasa (tanpa framework), GitHub Pages', 'Tampilan, validasi ringan, PWA'],
      ['Backend', 'Google Apps Script (web app)', 'Satu pintu API, aturan bisnis, izin'],
      ['Database', 'Google Spreadsheet', 'Satu sheet per tabel, header di baris 1'],
      ['Penyimpanan foto', 'Google Drive (bisa beberapa Drive)', 'Foto laporan, folder per proyek dan per hari']])}
    <p>Frontend memanggil backend dengan <code>POST</code> bertipe <code>text/plain</code> (menghindari preflight CORS) berisi JSON:</p>
    ${kode('{ "action": "laporan.save", "token": "...", "payload": { ... } }')}
    <p>Balasan sukses <code>{ ok: true, data }</code>, gagal <code>{ ok: false, error: { code, message, field } }</code>. Fungsi <code>api()</code> di <code>core.js</code> melempar <code>Error</code> dengan <code>.code</code> dan <code>.field</code>.</p>`, true)}
  ${bagian('Peta file frontend', 'folder2-open', 'orange', tabel(['File', 'Isi'], [
    ['index.html', 'Kerangka halaman, urutan script. Branding (logo, judul, meta) jangan diubah.'],
    ['config.js', 'Alamat web app Apps Script.'],
    ['core.js', 'Router <code>App.route</code>, <code>api()</code>, <code>listView</code>, <code>confirmSheet</code>, <code>toast</code>, <code>icon</code>, <code>can()</code>.'],
    ['pages-*.js', 'Satu file per area: beranda, perencanaan, laporan, dokumen, kelengkapan, cetak, template, drive, akun, umum, fotoedit, sampah, panduan.'],
    ['template-engine.js', 'Mengisi template laporan dengan data (variabel <code>{{...}}</code>).'],
    ['app.css', 'Seluruh gaya, mode gelap lewat <code>[data-theme="dark"]</code>.'],
    ['sw.js, manifest.json', 'PWA. Aset statis network-first, Apps Script selalu langsung ke jaringan.']]))}
  ${bagian('Peta file backend (Apps Script)', 'filetype-js', 'green', tabel(['File', 'Isi'], [
    ['Code.gs', '<code>doPost</code>, <code>dispatch_</code>, dan tabel rute <code>routes_()</code> (satu baris per aksi).'],
    ['Db.gs', '<code>SCHEMA</code> (nama sheet dan kolom), <code>readAll_</code>, <code>append_</code>, <code>replaceAll_</code>, <code>updateRow_</code>, <code>removeWhere_</code>, <code>audit_</code>, <code>fail_</code>.'],
    ['Auth.gs, Akun.gs, Rbac.gs', 'Login dan sesi, akun sendiri, izin per peran.'],
    ['Perencanaan.gs, Laporan.gs', 'Inti proyek dan laporan, hitung progres (<code>recompute_</code>).'],
    ['Dokumen.gs, Kelengkapan.gs, Master.gs', 'Dokumen, personel/alat/barang, data master.'],
    ['Foto.gs, Drive.gs', 'Folder dan unggah foto, manajemen Drive tambahan, Rapikan Drive.'],
    ['Sampah.gs', 'Hapus lunak, pulihkan, hapus permanen, pembersihan otomatis.'],
    ['Template.gs, Dashboard.gs, Pengaturan.gs, Setup.gs', 'Template laporan, ringkasan beranda, pengaturan, setup awal.']]))}
  ${bagian('Model data (sheet)', 'database-fill', 'purple', `
    ${tabel(['Sheet', 'Isi'], [
      ['users, sessions, rbac, avatar, preferensi', 'Akun, sesi, izin per peran, foto profil, mode gelap per user.'],
      ['profil', 'Pasangan kunci-nilai: profil perusahaan dan semua pengaturan.'],
      ['perencanaan, perencanaan_item', 'Proyek dan pekerjaannya (bobot, hari mulai, durasi).'],
      ['nomor_dokumen', 'SPK, PO, LOI, SPMK.'],
      ['kelengkapan, kelengkapan_personel/alat/barang', 'Kelengkapan proyek.'],
      ['laporan, laporan_progress, laporan_foto', 'Laporan harian, progres per pekerjaan, foto (file_id dan drive_id).'],
      ['satuan, alat_kerja, jenis_personel', 'Data master.'],
      ['drive, template_laporan, audit_log', 'Drive tambahan, template, riwayat perubahan.'],
      ['sampah_*', 'Salinan tiap tabel proyek dan laporan untuk data terhapus (lihat Hapus lunak).']])}
    <p>Sheet dan header dibuat otomatis bila belum ada (<code>sheet_()</code>). Menambah kolom: tambahkan nama di <code>SCHEMA</code>, header ikut diperbaiki otomatis. Jangan mengubah urutan kolom lama.</p>`)}
  ${bagian('Hak akses (RBAC)', 'shield-lock-fill', 'orange', `
    <p>Peran: <strong>Superadmin</strong> (semua izin), <strong>Manajer Proyek</strong>, <strong>Pengguna</strong>. Izin disimpan di sheet <code>rbac</code> dan diatur Superadmin lewat halaman Hak Akses.</p>
    ${tabel(['Izin', 'Arti'], [
      ['perencanaan.ubah / perencanaan.hapus', 'Buat, ubah / hapus dan pulihkan proyek.'],
      ['laporan.isi / laporan.hapus / laporan.buka_kunci', 'Isi laporan / hapus dan pulihkan laporan / buka kunci.'],
      ['dokumen.ubah, kelengkapan.ubah', 'Kelola dokumen dan kelengkapan proyek.'],
      ['cetak.laporan', 'Cetak laporan.']])}
    <p>Di backend, rute memakai <code>roles: [...]</code> atau <code>izin: 'kunci'</code>. Di frontend, <code>can('kunci')</code> dan <code>isSA()</code> hanya menyembunyikan tombol. <strong>Pemeriksaan sebenarnya selalu di backend.</strong> Manajer Proyek secara bawaan belum punya <code>perencanaan.hapus</code>.</p>`)}
  ${bagian('Hapus lunak, pulihkan, hapus permanen', 'recycle', 'green', `
    <p>Menghapus tidak memakai flag. Baris <strong>dipindah</strong> dari sheet aktif ke <code>sampah_&lt;tabel&gt;</code> dengan kolom tambahan <code>dihapus_pada, dihapus_oleh, batch, jenis</code>. Karena itu semua pembaca data aktif tidak perlu diubah.</p>
    ${tabel(['jenis', 'Arti'], [['proyek', 'Terhapus bersama proyek. <code>batch</code> sama dengan baris di <code>sampah_perencanaan</code>.'], ['laporan', 'Dihapus sendiri, proyeknya masih aktif.']])}
    <ul class="hint-list">
      <li>Urutan aman: salin ke sampah dulu, baru hapus dari sheet aktif.</li>
      <li>Pulihkan: baris dikembalikan, progres dihitung ulang. Bila hari sudah terisi, backend membalas <code>CONFLICT</code> dan <code>field</code> berisi tanggalnya; frontend meminta konfirmasi lalu kirim ulang dengan <code>ganti: true</code>.</li>
      <li>Hapus proyek berlaporan: backend membalas <code>HAS_REPORTS</code> (jumlah di <code>field</code>); frontend kirim ulang dengan <code>paksa: true</code> setelah konfirmasi kedua.</li>
      <li>Hapus permanen (hanya Superadmin): <code>sampah.hapus</code>. Baris sampah dibuang, foto ke Sampah Google Drive (bisa diambil 30 hari).</li>
      <li>Otomatis: pengaturan <code>sampah_auto</code> dan <code>sampah_hari</code> di sheet <code>profil</code>. <code>sampahAutoCek_()</code> dipanggil dari <code>app.init</code>, paling banyak sekali sehari (penanda di Script Properties), tanpa trigger terjadwal.</li></ul>`)}
  ${bagian('Struktur folder Drive', 'google', 'blue', kode(`Foto Laporan Harian
 ├─ PROYEK AKTIF
 │   └─ {proyek}_{instansi}_{tanggal mulai}
 │       └─ Hari_ke_{n}_{tanggal}
 └─ PROYEK SAMPAH
     └─ {proyek}_{instansi}_{tanggal mulai}   (proyek dihapus, atau hari yang dihapus sendiri)
         └─ Hari_ke_{n}_{tanggal}`) + `
    <p>Folder dipindah dengan <code>moveTo</code>, ID file tetap. Fungsi ada di <code>Foto.gs</code>. <strong>Rapikan Drive</strong> (<code>Drive.gs</code>) menata folder lama ke struktur ini, menggabungkan folder kembar, dan membuang folder kosong (tidak pernah menyentuh PROYEK SAMPAH).</p>
    <p>Drive tambahan ada dua jenis, dibedakan dari kolom <code>link</code> di sheet <code>drive</code>: <strong>folder</strong> (<code>link</code> kosong, <code>folder_url</code> berisi link folder yang dibagikan sebagai Editor; aplikasi menulis lewat <code>DriveApp</code>, ruang yang terpakai tetap ruang akun aplikasi) dan <strong>penghubung</strong> (di bawah). Lokasi root Drive utama disimpan di Script Property <code>FOTO_FOLDER_ID</code> lewat rute <code>drive.root.save</code>.</p>
    <p>Drive utama: link-nya dapat diganti lewat <code>drive.save</code> (id <code>DRV-UTAMA</code> + <code>link</code>), memanggil <code>setRootFolder_</code> yang mengganti <code>FOTO_FOLDER_ID</code> dan mereset folder aktif/sampah. Foto lama dicocokkan ulang ke folder baru lewat <code>migrasi.cocokkan</code> (kunci: folder proyek/folder hari/nama file, cadangan: nama file unik), lalu <code>file_id</code> dan <code>drive_id</code> diperbarui. Rute <code>drive.root.*</code> sudah dihapus.</p>
    <p>Drive penghubung (lama, hanya terbaca/dipakai; tidak bisa dibuat baru dari menu): dipanggil lewat <code>gateway_(link, aksi, data)</code> ke kode penghubung (<code>penghubung-drive.txt</code>) dengan aksi <code>put, get, trash, sampah, pulih, rapikan</code>. Bila kode penghubung diubah, tempel ulang di tiap Drive tambahan.</p>`)}
  ${bagian('Kinerja di sinyal lemah', 'speedometer2', 'red', `
    <ul class="hint-list">
      <li>Foto dikompres di browser sebelum dikirim (maksimal 1024 px, sekitar 100 KB).</li>
      <li>Operasi Sheets dibuat per-batch (<code>readAll_</code> sekali, <code>replaceAll_</code> sekali), bukan per sel.</li>
      <li>Rute tulis (<code>lock: true</code>) memakai <code>LockService</code> dan menghapus cache <code>dash</code>. Data yang sering dibaca ada di <code>CacheService</code>.</li>
      <li>Frontend memakai kerangka tampil (skeleton), pencarian ditunda (debounce), dan gabung beberapa permintaan dalam satu payload bila bisa.</li></ul>`)}
  ${bagian('Menambah fitur: resep', 'tools', 'orange', langkah(
    'Bila perlu data baru: tambahkan sheet dan kolom di <code>SCHEMA</code> (<code>Db.gs</code>).',
    'Tulis fungsi di file <code>.gs</code> yang sesuai. Validasi dengan <code>fail_(kode, pesan, field)</code> memakai bahasa sederhana.',
    'Daftarkan rute di <code>routes_()</code> (<code>Code.gs</code>) dengan <code>izin</code> atau <code>roles</code>, dan <code>lock: true</code> bila menulis.',
    'Bila perlu izin baru: tambahkan di <code>Rbac.gs</code> beserta daftar di halaman Hak Akses.',
    'Frontend: tambahkan <code>App.route(regex, judul, nav, render, { guard })</code> di <code>pages-*.js</code>, dan tautan menunya.',
    'Audit: panggil <code>audit_(user, aksi, entitas, id, ringkasan)</code> dan daftarkan nama entitas di <code>ENTITAS</code> (<code>pages-umum.js</code>).',
    'Script baru? Tambahkan tag di <code>index.html</code> dan daftar <code>PRECACHE</code> di <code>sw.js</code>.',
    'Saat rilis: naikkan angka <code>?v=</code> pada semua script dan css di <code>index.html</code>, dan <code>VERSI</code> di <code>sw.js</code>, agar HP pengguna memuat versi baru.'))}
  ${bagian('Aturan yang harus dijaga', 'exclamation-triangle-fill', 'red', `
    <ul class="hint-list">
      <li><strong>Branding tidak boleh berubah</strong>: logo dan judul di halaman Masuk, serta blok <code>&lt;!-- META:START --&gt;…&lt;!-- META:END --&gt;</code> dan <code>&lt;title&gt;</code> di <code>index.html</code>.</li>
      <li>Semua teks tampilan berbahasa Indonesia sederhana. Pengguna adalah pekerja lapangan di HP, sinyal lemah.</li>
      <li>Ikon memakai Bootstrap Icons berwarna, tanpa emoji. Tombol minimal 44 px.</li>
      <li>Tanda tangan laporan basah di kertas cetak. Kelengkapan Proyek hanya personel, alat, barang.</li>
      <li>Pagination memakai pilihan 25, 50, 100, Semua.</li>
      <li>Jangan simpan rahasia di frontend. Kata sandi disimpan sebagai hash dan salt.</li></ul>`)}
  ${bagian('Pemasangan dan pembaruan', 'cloud-arrow-up-fill', 'blue', langkah(
    'Salin file <code>.gs</code> ke proyek Apps Script, lalu jalankan <code>setup()</code> sekali (membuat sheet dan akun Superadmin awal).',
    '<strong>Deploy &gt; Kelola deployment &gt; Edit &gt; Versi baru</strong> setiap kali kode <code>.gs</code> berubah.',
    'Isi alamat web app di <code>config.js</code>, unggah file frontend ke GitHub Pages.',
    'Setelah unggah, muat ulang keras sekali. Service worker membersihkan cache lama saat <code>VERSI</code> naik.') + tips('Uji lokal sebelum rilis: simulasikan Apps Script dengan objek tiruan <code>SpreadsheetApp</code>, <code>DriveApp</code>, <code>CacheService</code>, lalu panggil <code>doPost</code> dengan JSON seperti dari frontend.'))}`;
}, { guard: isSA });
