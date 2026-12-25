// Migrasi Data Sistem (Superadmin): memindahkan foto lama ke folder Drive baru tanpa kode tambahan.
// Aplikasi hanya menyimpan ID file. Setelah folder diunggah ulang, ID berubah, jadi foto dicocokkan
// lewat nama folder proyek, nama folder hari, dan nama file, lalu ID di spreadsheet diperbarui.

const SUSUNAN = `<div class="tree">Foto Laporan Harian
 ├─ PROYEK AKTIF
 │   └─ Gedung Sekolah_Dinas PU_2026-11-01
 │       ├─ Hari_ke_1_2026-11-01
 │       └─ Hari_ke_2_2026-11-02
 └─ PROYEK SAMPAH
     └─ Gedung Sekolah_Dinas PU_2026-11-01
         └─ Hari_ke_3_2026-11-03</div>`;

App.route(/^\/migrasi$/, 'Migrasi Data Sistem', 'lainnya', async (view) => {
  view.innerHTML = skeleton();
  const list = await api('drive.list', { pageSize: 'all' });
  if (!view.isConnected) return;
  const opsi = list.rows.map((d) => `<option value="${esc(d.id)}" ${d.dipakai ? 'selected' : ''}>${esc(d.nama)}${d.dipakai ? ' (aktif sekarang)' : ''} · ${d.jumlah_foto} foto tercatat</option>`).join('');
  view.innerHTML = `<div class="info-box">${icon('truck', 'blue')} Pakai menu ini bila foto lama mau dipindah ke akun Google lain (misalnya ruang akun lama sudah penuh). Foto tidak hilang: aplikasi mencocokkan ulang foto yang sudah Anda pindah.</div>
    <div class="card">
      <h3>${icon('list-ol', 'blue')} Langkah-langkah</h3>
      <ol class="langkah">
        <li><strong>Unduh folder induk lama.</strong> Di Google Drive akun lama, klik kanan folder <strong>Foto Laporan Harian</strong>, pilih <strong>Download</strong>, lalu ekstrak hasilnya di komputer.</li>
        <li><strong>Buat folder induk baru</strong> di akun Google baru dengan nama yang sama: <strong>Foto Laporan Harian</strong>.</li>
        <li><strong>Unggah semua isinya</strong> ke folder baru itu. Nama folder dan nama file jangan diubah. Susunannya harus sama:${SUSUNAN}</li>
        <li><strong>Bagikan folder baru:</strong> klik Bagikan, ubah akses menjadi <strong>Siapa saja yang memiliki link</strong> sebagai <strong>Editor</strong>, lalu salin link.</li>
        <li><strong>Tempel link</strong> di <a href="#/drive/baru">Manajemen Google Drive &gt; Tambah Drive</a> (atau ubah link Drive utama).</li>
        <li><strong>Cocokkan foto</strong> di bawah ini. Setelah selesai, foto lama dibuka dari folder baru.</li>
      </ol>
      <div class="box-info">${icon('shield-check', 'green')} Foto di folder lama tidak dihapus aplikasi. Hapus sendiri setelah Anda memeriksa beberapa laporan.</div>
    </div>
    <form class="card" data-sync><div data-error></div>
      <h3>${icon('arrow-repeat', 'green')} Cocokkan foto dengan folder baru</h3>
      <div class="field"><label for="f-tujuan">Folder tujuan</label><select id="f-tujuan" name="id_drive">${opsi}</select>
        <div class="hint">Pilih Drive yang berisi folder baru hasil unggahan.</div></div>
      <div class="actions"><button type="submit" class="btn" data-mode="nyata">${icon('check-lg')} Cocokkan sekarang</button>
        <button type="submit" class="btn alt" data-mode="uji">${icon('search', 'blue')} Periksa dulu (tanpa mengubah)</button></div>
      <div data-hasil></div>
    </form>
    <div class="card">
      <h3>${icon('folder-check', 'amber')} Rapikan folder lama (lanjutan)</h3>
      <p class="muted">Menyusun folder Drive utama ke PROYEK AKTIF dan PROYEK SAMPAH, menyatukan folder kembar, dan membuang folder yang kosong. Tidak perlu untuk migrasi biasa.</p>
      <button type="button" class="btn alt block" data-tidy>${icon('folder-check', 'green')} Rapikan folder foto</button>
      <div data-tidy-result></div>
    </div>`;

  const f = $('form[data-sync]', view), out = $('[data-hasil]', view);
  let mode = 'nyata';
  $$('button[type=submit]', f).forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; }));
  bindForm(f, async () => {
    const uji = mode === 'uji';
    if (!uji && !await confirmSheet('Cocokkan foto sekarang?', 'ID foto di spreadsheet diganti ke file di folder baru. Foto di folder lama tidak dihapus.', 'Ya, cocokkan')) return;
    out.innerHTML = '<div class="info-box">Membaca folder… jangan tutup halaman ini. Bisa beberapa menit bila fotonya banyak.</div>';
    const r = await api('migrasi.cocokkan', { id_drive: f.id_drive.value, uji });
    out.innerHTML = `<div class="status-drive ${r.tidak_ditemukan ? 'warn' : 'ok'}" role="status">
        <div class="stat-judul">${icon(r.tidak_ditemukan ? 'exclamation-triangle-fill' : 'check-circle-fill', r.tidak_ditemukan ? 'orange' : 'green')} <strong>${uji ? 'Hasil pemeriksaan' : 'Selesai'}</strong></div>
        <div>File di folder tujuan: <strong>${r.file_di_folder}</strong></div>
        <div>${uji ? 'Akan dicocokkan' : 'Berhasil dicocokkan'}: <strong>${r.dipindah}</strong></div>
        <div>Sudah benar: <strong>${r.sudah}</strong></div>
        <div>Belum ketemu: <strong>${r.tidak_ditemukan}</strong></div>
        ${r.tidak_ditemukan ? `<div class="muted">Foto yang belum ketemu tetap memakai lokasi lamanya. Contoh:<br>${r.contoh.map((x) => esc(x)).join('<br>')}</div>` : ''}
        ${r.belum_selesai ? `<div class="muted">${icon('exclamation-triangle-fill', 'orange')} Folder terlalu besar untuk sekali jalan. Ketuk lagi untuk melanjutkan.</div>` : ''}
        ${uji && r.dipindah ? '<div class="muted">Bila angkanya sesuai, ketuk Cocokkan sekarang.</div>' : ''}
      </div>`;
    if (!uji) toast(`${r.dipindah} foto dicocokkan.`);
  });
  $('[data-tidy]', view).addEventListener('click', async (e) => {
    const btn = e.currentTarget, box = $('[data-tidy-result]', view);
    btn.disabled = true;
    box.innerHTML = '<div class="info-box">Merapikan folder… jangan tutup halaman ini.</div>';
    try {
      const r = await api('drive.rapikan');
      box.innerHTML = `<div class="info-box">${r.folder} folder dan ${r.dipindah} foto dipindah ke tempatnya, ${r.dibuang} folder kosong dibuang.${r.sisa ? ' Masih ada sisa: ketuk sekali lagi.' : ' Selesai.'}</div>
        ${r.folder_gagal ? `<div class="info-box">${icon('exclamation-triangle-fill', 'orange')} ${r.folder_gagal} folder proyek belum bisa dipindah (mungkin milik akun lain). Fotonya tetap aman di tempat lama.</div>` : ''}`;
    } catch (err) { box.innerHTML = errorBox(err.message); }
    btn.disabled = false;
  });
}, { guard: isSA });
