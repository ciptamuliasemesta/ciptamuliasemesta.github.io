// Manajemen Google Drive (Superadmin): daftar Drive, status, dan panduan menambah Drive.

const driveGuide = () => `<details class="card guide">
  <summary>${icon('question-circle-fill', 'blue')} Cara menambah Drive baru</summary>
  <p>Lakukan sekali untuk setiap akun Google baru. Paling mudah dari <strong>laptop/komputer</strong>, sekitar 10 menit.</p>
  <ol>
    <li>Siapkan akun Google baru yang ruangnya masih kosong, lalu masuk dengan akun itu. Pakai jendela Samaran/Incognito agar tidak tercampur akun lain.</li>
    <li>Ketuk tombol ini untuk menyalin kode penghubung:
      <button type="button" class="btn alt" data-copy>${icon('clipboard-fill', 'blue')} Salin kode penghubung</button></li>
    <li>Buka <strong>script.google.com</strong>, lalu pilih <strong>New project</strong> (Proyek baru).</li>
    <li>Hapus semua tulisan yang ada, tempel kode tadi, lalu ketuk ikon <strong>Simpan</strong>.</li>
    <li>Di bagian atas, pilih fungsi <strong>siapkan</strong>, ketuk <strong>Run</strong> (Jalankan), lalu setujui izinnya. Bila muncul peringatan, pilih <strong>Advanced</strong> → <strong>Go to … (unsafe)</strong>. Itu wajar karena kodenya milik Anda sendiri.</li>
    <li>Ketuk <strong>Deploy</strong> → <strong>New deployment</strong> → pilih jenis <strong>Web app</strong>.</li>
    <li>Isi <strong>Execute as: Me</strong> dan <strong>Who has access: Anyone</strong>, lalu ketuk <strong>Deploy</strong>.</li>
    <li>Salin <strong>Web app URL</strong> (diakhiri <strong>/exec</strong>).</li>
    <li>Kembali ke halaman ini, ketuk <strong>Tambah Drive</strong>, tempel di kolom <strong>Link Drive</strong>, lalu simpan.</li>
  </ol>
  <p class="hint">Link folder Google Drive biasa tidak bisa dipakai: foto tetap menghabiskan ruang akun lama. Foto lama tidak dipindah dan tetap bisa dibuka, jadi jangan hapus folder di Drive lama.</p>
  <div data-code></div>
</details>`;

function bindGuide(root) {
  $('[data-copy]', root).addEventListener('click', async () => {
    const box = $('[data-code]', root);
    try {
      const [{ kunci }, res] = await Promise.all([api('drive.kunci'), fetch('penghubung-drive.txt', { cache: 'no-cache' })]);
      if (!res.ok) throw new Error('File penghubung-drive.txt belum ada di GitHub.');
      const code = (await res.text()).replace('__KUNCI__', kunci);
      try {
        await navigator.clipboard.writeText(code);
        box.innerHTML = '';
        toast('Kode disalin. Tempel di script.google.com.');
      } catch {
        // Beberapa browser HP menolak salin otomatis: tampilkan agar bisa disalin manual.
        box.innerHTML = '<p>Tekan lama di kotak ini, pilih semua, lalu salin.</p><textarea readonly rows="8"></textarea>';
        $('textarea', box).value = code;
      }
    } catch (err) { box.innerHTML = errorBox(err.message); }
  });
}

App.route(/^\/drive$/, 'Manajemen Google Drive', 'lainnya', (view) => {
  view.innerHTML = '<div data-now></div><div data-guide></div><div data-body></div>';
  $('[data-guide]', view).innerHTML = driveGuide();
  bindGuide(view);
  const body = $('[data-body]', view);
  const filter = { status: '' };
  let force = false;
  const reload = listView(body, {
    action: 'drive.list',
    placeholder: 'Cari nama Drive atau email…',
    empty: ['Belum ada Drive.', 'Tambahkan Drive baru bila yang lama hampir penuh.'],
    addHref: '#/drive/baru',
    addLabel: 'Tambah Drive',
    params: () => { const cek = force; force = false; return cek ? { ...filter, cek } : { ...filter }; },
    filters: `<div class="field"><label for="f-status">Status</label><select id="f-status">
      <option value="">Semua status</option><option>Tersedia</option><option>Penuh</option></select></div>`,
    card: (d) => `<div class="card" data-current="${d.dipakai}">
      <div class="row"><h3>${icon('device-hdd-fill', d.status === 'Penuh' ? 'red' : 'green')} ${esc(d.nama)}</h3>
        <span class="badge ${d.status === 'Penuh' ? 'bad' : 'ok'}">${esc(d.status)}</span></div>
      <div class="muted">${esc(d.email || 'Email belum diisi')}</div>
      ${d.dipakai ? `<div><span class="badge info">${icon('cloud-upload-fill')} Foto baru disimpan di sini</span></div>` : ''}
      <div class="muted">Aktif pada: ${d.aktif_pada ? fmtDate(d.aktif_pada) : 'sejak awal'} · Mati pada: ${d.mati_pada ? fmtDate(d.mati_pada) : 'belum diatur'}</div>
      <div class="muted">${d.terpakai ? `Terpakai ${esc(d.terpakai)} · ` : ''}${d.jumlah_foto} foto laporan</div>
      ${d.catatan ? errorBox(d.catatan) : ''}
      <div class="actions">${d.folder_url ? `<a class="btn alt" href="${esc(d.folder_url)}" target="_blank" rel="noopener">${icon('folder2-open', 'amber')} Buka folder</a>` : ''}
        <button type="button" class="btn alt" data-act="edit" data-id="${esc(d.id)}">Ubah</button>
        ${d.utama ? '' : `<button type="button" class="btn alt danger" data-act="del" data-id="${esc(d.id)}">Hapus</button>`}</div></div>`,
    onClick: async (btn, d, load) => {
      if (btn.dataset.act === 'edit') { App.editingDrive = d; location.hash = `#/drive/${d.id}`; }
      if (btn.dataset.act === 'del' && await confirmSheet(`Hapus ${d.nama}?`, 'Drive ini tidak akan dipakai lagi. Folder di Google Drive tidak ikut terhapus.')) {
        try { await api('drive.delete', { id: d.id }); toast('Drive dihapus.'); load(); }
        catch (err) { toast(err.message); }
      }
    }
  });
  $('#f-status', body).addEventListener('change', (e) => { filter.status = e.target.value; reload(true); });
  $('.sticky', body).insertAdjacentHTML('beforebegin', `<div class="card">
    <button type="button" class="btn alt block" data-check>${icon('arrow-clockwise', 'blue')} Cek status sekarang</button>
    <button type="button" class="btn alt block" data-tidy>${icon('folder-check', 'green')} Rapikan folder foto</button>
    <p class="hint">Rapikan folder menyusun semua foto ke dalam folder PROYEK AKTIF dan PROYEK SAMPAH, menyatukan foto yang terpencar di folder kembar, dan membuat folder yang belum ada. Drive tambahan ikut dirapikan bila kode penghubungnya sudah versi terbaru.</p><div data-tidy-result></div></div>`);
  $('[data-check]', body).addEventListener('click', async () => { force = true; await reload(); toast('Status sudah diperbarui.'); });
  $('[data-tidy]', body).addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const out = $('[data-tidy-result]', body);
    btn.disabled = true;
    out.innerHTML = '<div class="info-box">Merapikan folder… jangan tutup halaman ini.</div>';
    try {
      const r = await api('drive.rapikan');
      out.innerHTML = `<div class="info-box">${r.folder} folder dan ${r.dipindah} foto dipindah ke tempatnya, ${r.dibuang} folder kosong dibuang.${r.drive_tambahan ? ` Drive tambahan: ${r.drive_tambahan} folder dipindah.` : ''}${r.sisa ? ' Masih ada sisa: ketuk sekali lagi.' : ' Selesai.'}</div>
        ${r.drive_tambahan_gagal ? `<div class="info-box">${icon('exclamation-triangle-fill', 'orange')} ${r.drive_tambahan_gagal} Drive tambahan belum bisa dirapikan. Tempel kode penghubung versi terbaru di Drive itu, lalu rapikan lagi.</div>` : ''}`;
    } catch (err) { out.innerHTML = errorBox(err.message); }
    btn.disabled = false;
  });
}, { guard: isSA });

App.route(/^\/drive\/([\w-]+)$/, 'Form Drive', 'lainnya', (view, id) => {
  const d = id === 'baru' ? null : App.editingDrive;
  if (id !== 'baru' && d?.id !== id) { location.replace('#/drive'); return; }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  view.innerHTML = `<form class="card"><div data-error></div>
      ${field('nama', 'Nama Drive', d?.nama, { attrs: 'maxlength="80" placeholder="Contoh: Drive Proyek 2027"' })}
      ${field('email', 'Email Google pemilik Drive', d?.email, { type: 'email', attrs: 'autocapitalize="none" autocorrect="off" placeholder="nama@gmail.com"' })}
      ${d?.utama ? '<p class="hint">Drive utama adalah akun yang menjalankan aplikasi, jadi tidak perlu link.</p>'
        : field('link', 'Link Drive', d?.link, { type: 'url', attrs: 'autocapitalize="none" autocorrect="off" placeholder="https://script.google.com/macros/s/…/exec"', hint: 'Link Web app dari langkah-langkah di bawah. Diakhiri /exec.' })}
      ${field('aktif_pada', 'Aktif pada tanggal', d ? d.aktif_pada : today, { type: 'date', hint: 'Mulai tanggal ini foto baru boleh disimpan ke Drive ini.' })}
      ${field('mati_pada', 'Mati pada tanggal (opsional)', d?.mati_pada, { type: 'date', hint: 'Mulai tanggal ini tidak dipakai untuk foto baru. Foto lama tetap bisa dibuka.' })}
      <p class="muted">Status Tersedia atau Penuh diisi otomatis. Bila lebih dari satu Drive tersedia, yang tanggal aktifnya paling baru dipakai lebih dulu.</p>
      <button type="submit" class="btn block">${d?.utama ? 'Simpan' : 'Tes sambungan dan simpan'}</button></form>
    ${d?.utama ? '' : driveGuide()}`;
  if (!d?.utama) bindGuide(view);
  const f = $('form', view);
  bindDates(f);
  bindForm(f, async () => {
    await api('drive.save', { ...Object.fromEntries(new FormData(f)), id: d?.id });
    toast('Drive disimpan.');
    location.hash = '#/drive';
  });
}, { guard: isSA });
