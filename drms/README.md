# Laporan Harian Proyek — Revisi 5

## Cara memasang (dari Revisi 4)
**Apps Script** (script.google.com)
1. Ganti isi: **Code.gs, Db.gs, Master.gs, Kelengkapan.gs**.
2. Tambah file baru: **Template.gs**.
3. Deploy -> Manage deployments -> Edit -> Version: **New version**. Setup tidak perlu dijalankan lagi.
   (Sheet `template_laporan` dibuat otomatis, dan dua template bawaan terisi saat menu Template dibuka pertama kali.)

**GitHub**
4. Ganti isi: **index.html, app.css, pages-umum.js, pages-laporan.js, pages-perencanaan.js, pages-cetak.js**.
5. Tambah file baru: **template-engine.js, pages-template.js**.
   Logo, nama aplikasi, dan metadata DRMS di index.html / pages-umum.js tidak diubah.
6. Buka aplikasi lalu muat ulang paksa (Ctrl+Shift+R, atau hapus cache di HP).

Tidak berubah: Auth.gs, Setup.gs, Perencanaan.gs, Dokumen.gs, Laporan.gs, Foto.gs, Drive.gs, Pengaturan.gs, core.js, config.js, pages-dokumen.js, pages-drive.js, pages-kelengkapan.js, penghubung-drive.txt.

## Yang baru
- **Profil Perusahaan**: tiga bagian (Identitas & Branding, Alamat & Kontak Kantor, Legalitas & Administrasi).
- **Data -> Data Master -> Template Laporan** (paling bawah, Superadmin):
  - *Pengaturan Standar*: posisi logo, kertas, margin, warna judul tabel (seperti sebelumnya).
  - *Pengaturan Kompleks*: daftar template (cari, filter Aktif/Tidak aktif, 5/10/25/50/100 per halaman), tambah/ubah/salin/hapus, editor HTML dengan variabel yang bisa diketuk, jadwal aktif mulai–sampai, pratinjau dengan jumlah halaman.
  - Bawaan: "Template CMS 1 - Basic" (aktif) dan "Template CMS 2 - Modern" (dimatikan). Kodenya terkunci, tetapi bisa disalin.
  - Template yang aktif dipakai oleh Cetak Laporan -> PDF. Bila tidak ada yang aktif, dipakai Pengaturan Standar.
- **Excel** kini berisi foto dokumentasi (dua foto per baris) dan gambar S-Curve.
- **HP**: tabel Progres tetap berbentuk tabel (geser ke samping, kolom Pekerjaan tetap terlihat). Tabel Perencanaan: kolom No, Nama pekerjaan, Hari ke/Tanggal, dan baris Total bobot per hari tetap terlihat saat digeser.

## Variabel template
`{{judul_proyek}}`, `{{instansi}}`, `{{tanggal}}`, `{{hari_ke}}`, `{{nama_pt}}`, `{{{grafik_scurve}}}` (tiga kurung = gambar), `{{#each pekerjaan}}…{{/each}}`, `{{#if nomor_po}}…{{else}}…{{/if}}`, dan lainnya. Daftar lengkap ada di editor (ketuk untuk menyisipkan).

## Revisi 6

Ganti (replace) file berikut, lalu **Deploy → Kelola deployment → Edit → Versi baru** untuk Apps Script, dan jalankan `setup()` sekali lagi (membuat sheet `avatar` dan `rbac`).

Apps Script — ganti: `Code.gs`, `Db.gs`, `Auth.gs`, `Dokumen.gs`, `Kelengkapan.gs`, `Template.gs`. Baru: `Akun.gs`, `Rbac.gs`, `Dashboard.gs`.
GitHub Pages — ganti: `index.html`, `app.css`, `core.js`, `pages-umum.js`, `pages-perencanaan.js`, `pages-dokumen.js`, `pages-kelengkapan.js`, `pages-laporan.js`, `pages-cetak.js`, `pages-template.js`, `template-engine.js`. Baru: `pages-beranda.js`, `pages-akun.js`.

Penyetelan cache Beranda: `DASH_TTL` di `Dashboard.gs` (detik; 0 = selalu hitung ulang).

## Revisi 10 – PWA dan tema tersimpan di akun

- PWA: `manifest.json`, `sw.js`, banner pasang di `index.html` (petunjuk manual untuk iPhone), aturan cetak di `app.css`.
- Mode gelap kini tersimpan per user di sheet baru `preferensi` (dibuat otomatis) dan ikut ke perangkat lain saat login. Route baru `akun.tema.save`.
- Halaman Profil: bagian Tampilan dan tombol Keluar dihapus (Mode gelap dan Keluar ada di menu foto profil).

## Revisi 9 – Pratinjau dokumentasi dan menu foto profil

- Form laporan (langkah 2) punya bagian **Pratinjau Dokumentasi** di bawah unggah foto. Isinya bagian DOCUMENTATION dari **template yang sedang aktif** (sama dengan hasil cetak, termasuk mode padat), atau tampilan standar bila tidak ada template aktif. Foto lama dan foto yang belum diunggah ikut tampil, dan pratinjau berubah saat foto ditambah, dihapus, diputar, atau diatur. Ada tombol "Lihat ukuran penuh".
- Server: route baru `laporan.tema`.
- Foto profil di atas kini membuka menu: **Profil**, **Mode gelap** (saklar siang/malam), **Keluar**.

## Revisi 8 – Edit foto

- Menu baru **Lainnya → Pengaturan Edit Foto** (khusus Superadmin): saklar utama + saklar Potong foto, Perbesar/perkecil, Atur bebas. Memutar foto selalu tersedia.
- Di form laporan, foto yang belum diunggah punya tombol **Atur foto**: bentuk bingkai (Asli, 4:3, 3:4, 1:1, 16:9, Bebas), zoom (tombol, penggeser, cubit), geser, **Muat** (seluruh foto terlihat, tepi putih), **Isi**, putar, Ulangi.
- Hasil tetap dikecilkan otomatis (maks. 1024 px, ≤100 KB), jadi unggahan tetap ringan.
- Foto yang sudah tersimpan di server hanya bisa diputar atau dihapus.

## Revisi 7

Apps Script — ganti: `Code.gs`, `Db.gs`, `Dashboard.gs`, `Foto.gs`, `Kelengkapan.gs`, `Laporan.gs`, `Template.gs`, lalu deploy versi baru.
GitHub Pages — ganti: `index.html` (?v=9), `app.css`, `core.js`, `template-engine.js`, `pages-beranda.js`, `pages-cetak.js`, `pages-dokumen.js`, `pages-kelengkapan.js`, `pages-laporan.js`, `pages-template.js`, `pages-umum.js`.

Penyetelan kecepatan: `READ_TTL` di `core.js` (cache baca, 0 = mati), `DASH_TTL` di `Dashboard.gs`, `MAX_FOTO_PER_LAPORAN` di `Foto.gs` dan `MAX_FOTO` di `pages-laporan.js` (harus sama), `FOTO_PADAT` di `template-engine.js`.

## Revisi 11 — Hapus aman & Pulihkan Data

- **Hapus perencanaan** (walau sudah ada laporan) lewat 2 konfirmasi. Data tidak dibuang: dipindah ke sheet `sampah_*` (perencanaan, item, dokumen, kelengkapan, laporan, progres, foto). Sheet dibuat otomatis.
- **Hapus laporan harian** per hari atau banyak sekaligus (mode pilih di Laporan > Per Judul); perencanaan tetap aktif.
- **Data > Pulihkan Data** (di bawah Cetak Laporan): tab *Proyek dihapus* (Detail, pulihkan semua / terpilih) dan tab *Laporan harian dihapus* (pulihkan 1-1 atau terpilih). Jika hari tujuan sudah terisi, muncul konfirmasi **ganti**; laporan yang tergantikan masuk sampah.
- **Drive**: `Foto Laporan Harian / PROYEK AKTIF` dan `PROYEK SAMPAH`. Foto dipindah (bukan dihapus). Hari yang dihapus ada di `PROYEK SAMPAH / {folder proyek}`.
- **Lainnya > Drive > Rapikan** menata ulang folder lama ke struktur baru.
- Drive tambahan: tempel ulang kode `penghubung-drive.txt` terbaru.
- Izin: `perencanaan.hapus` (proyek) dan `laporan.hapus` (laporan). MP default tidak punya `perencanaan.hapus`.
- Route baru: `sampah.proyek`, `sampah.proyek.get`, `sampah.proyek.pulih`, `sampah.laporan`, `sampah.laporan.pulih`.

## Revisi 12 — Hapus permanen, pengaturan sampah, Tentang Aplikasi

- **Pulihkan Data** punya ikon pengaturan (kanan atas, Superadmin): kosongkan otomatis hidup/mati + jumlah hari (1-365, default mati, 30 hari), dan tombol *Kosongkan sampah* (2 konfirmasi).
- **Hapus permanen** (Superadmin): per proyek, per laporan terpilih, atau semua. Foto masuk Sampah Google Drive (bisa diambil 30 hari). Rute: `sampah.hapus`, `sampah.pengaturan.get/save`.
- Otomatis: `sampahAutoCek_()` dipanggil dari `app.init`, maksimal sekali sehari (Script Properties `SAMPAH_AUTO_TGL`), tanpa trigger. Kunci di sheet `profil`: `sampah_auto`, `sampah_hari`.
- Kartu sampah menampilkan sisa hari bila otomatis aktif.
- **Lainnya > Tentang Aplikasi**: Panduan Pekerja (semua pengguna) dan Panduan Developer (Superadmin), file `pages-panduan.js`. Ubah teksnya di file itu bila fitur berubah.
- Cache `?v=15`, service worker `drms-v3`.

## Revisi 13 — Manajemen Google Drive disederhanakan

- Kartu **Lokasi penyimpanan foto**: tempel link/ID folder Drive, Simpan, indikator status (Terhubung, Otomatis, Tidak tersambung, Hanya bisa dibaca). Rute `drive.root.get/save`; menyimpan `FOTO_FOLDER_ID`, folder diuji bisa ditulisi.
- **Tambah Drive** kini cukup: Nama, Email, Link folder, Aktif pada, Mati pada. Jenis *folder* memakai ruang akun aplikasi. Jenis *penghubung* (kode di akun lain) tetap ada sebagai "Penghubung (lanjutan)".
- Status baru **Terputus** bila folder tidak bisa dibuka; Drive itu dilewati sampai tersambung lagi.
- Cache `?v=16`, service worker `drms-v4`.

## Revisi 14
- **Manajemen Google Drive** dirombak: cukup tempel link folder (dibagikan Editor ke "Siapa saja yang memiliki link"). Tanpa kode penghubung/exec. Form: Nama Drive, Email Google pemilik Drive, Link Drive, Aktif pada, Mati pada. Kartu "Lokasi penyimpanan foto" dihapus; link Drive utama diubah lewat Ubah. Rute `drive.root.*` dihapus.
- **Lainnya > Migrasi Data Sistem** (baru, Superadmin): rute `migrasi.cocokkan` mencocokkan foto di spreadsheet dengan file hasil unggah ulang ke folder baru (kunci folder proyek/folder hari/nama file), mode "Periksa dulu" tanpa mengubah. Tombol Rapikan dipindah ke bagian lanjutan halaman ini.
- Catatan kuota: file yang dibuat aplikasi tetap memakai kuota akun yang menjalankan aplikasi, apa pun pemilik foldernya.
- File berubah: Code.gs, Drive.gs, index.html, app.css, sw.js (drms-v5), pages-umum.js, pages-drive.js, pages-migrasi.js (baru), pages-panduan.js, README.md.
