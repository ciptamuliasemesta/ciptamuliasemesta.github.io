// Manajemen Google Drive (Superadmin): lokasi penyimpanan foto, daftar Drive tambahan, dan status.
// Drive tambahan paling mudah lewat link folder; kode penghubung hanya untuk yang butuh ruang akun Google lain.

const driveGuide = () => `<details class="card guide">
  <summary>${icon('question-circle-fill', 'blue')} Cara menambah Drive dengan penghubung</summary>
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
    <li>Kembali ke halaman ini, ketuk <strong>Tambah Drive</strong>, pilih <strong>Penghubung (lanjutan)</strong>, tempel di kolom <strong>Link penghubung</strong>, lalu simpan.</li>
  </ol>
  <p class="hint">Cara ini membuat foto benar-benar memakai ruang akun Google tersebut. Foto lama tidak dipindah dan tetap bisa dibuka, jadi jangan hapus folder di Drive lama.</p>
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


const STATUS_ROOT = {
  terhubung: ['ok', 'check-circle-fill', 'green', 'Terhubung'],
  otomatis: ['info', 'gear-fill', 'blue', 'Otomatis'],
  terputus: ['bad', 'x-circle-fill', 'red', 'Tidak tersambung'],
  'tidak-bisa-tulis': ['warn', 'exclamation-triangle-fill', 'orange', 'Hanya bisa dibaca']
};

const rootStatusHtml = (r) => {
  const [kelas, ikon, warna, teks] = STATUS_ROOT[r.status] || STATUS_ROOT.otomatis;
  return `<div class="status-drive ${kelas}" role="status">
    <div class="stat-judul">${icon(ikon, warna)} <strong>${teks}</strong></div>
    ${r.nama ? `<div>Folder: <strong>${esc(r.nama)}</strong>${r.pemilik ? ` <span class="muted">(milik ${esc(r.pemilik)})</span>` : ''}</div>` : ''}
    ${r.pesan ? `<div class="muted">${esc(r.pesan)}</div>` : ''}
    ${r.url ? `<a class="btn alt" href="${esc(r.url)}" target="_blank" rel="noopener">${icon('folder2-open', 'amber')} Buka folder</a>` : ''}
    ${r.akun_aplikasi ? `<div class="muted">Akun yang menjalankan aplikasi: ${esc(r.akun_aplikasi)}</div>` : ''}
  </div>`;
};

function rootCard(view, onSaved) {
  const box = $('[data-root]', view);
  box.innerHTML = `<form class="card" data-root-form><div data-error></div>
    <h3>${icon('folder-symlink-fill', 'amber')} Lokasi penyimpanan foto</h3>
    <p class="muted">Setting Link Penyimpanan Google Drive. Semua foto laporan disimpan di dalam folder ini.</p>
    <div data-root-status><div class="skeleton" style="height:90px"></div></div>
    ${field('nilai', 'Link atau ID folder Google Drive', '', { type: 'text', attrs: 'autocapitalize="none" autocorrect="off" spellcheck="false" placeholder="https://drive.google.com/drive/folders/…"', hint: 'Buka folder di Google Drive, ketuk Bagikan, ubah akses menjadi "Siapa saja yang memiliki link" sebagai Editor, lalu salin link dan tempel di sini.' })}
    <div class="actions"><button type="submit" class="btn">${icon('check-lg')} Simpan</button>
      <button type="button" class="btn alt" data-uji>${icon('arrow-clockwise', 'blue')} Periksa sambungan</button></div>
    <div data-root-info></div></form>`;
  const form = $('form', box), st = $('[data-root-status]', box);
  const show = (r) => { st.innerHTML = rootStatusHtml(r); };
  api('drive.root.get', {}).then(show).catch((err) => { st.innerHTML = errorBox(err.message); });
  $('[data-uji]', box).addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    st.innerHTML = '<div class="skeleton" style="height:90px"></div>';
    try { show(await api('drive.root.get', { uji: true })); } catch (err) { st.innerHTML = errorBox(err.message); }
    b.disabled = false;
  });
  bindForm(form, async () => {
    const r = await api('drive.root.save', { nilai: form.nilai.value });
    show(r);
    form.nilai.value = '';
    toast('Folder tersambung. Foto baru disimpan di sini.');
    $('[data-root-info]', box).innerHTML = r.perlu_rapikan
      ? `<div class="info-box">${icon('info-circle-fill', 'blue')} ${r.perlu_rapikan} folder proyek masih di lokasi lama. Ketuk <strong>Rapikan folder foto</strong> di bawah untuk memindahkannya ke folder ini.</div>` : '';
    onSaved();
  });
}

App.route(/^\/drive$/, 'Manajemen Google Drive', 'lainnya', (view) => {
  view.innerHTML = '<div data-root></div><div data-body></div>';
  const body = $('[data-body]', view);
  const filter = { status: '' };
  let force = false;
  rootCard(view, () => reload(true));
  const reload = listView(body, {
    action: 'drive.list',
    placeholder: 'Cari nama Drive atau email…',
    empty: ['Belum ada Drive.', 'Tambahkan Drive baru bila yang lama hampir penuh.'],
    addHref: '#/drive/baru',
    addLabel: 'Tambah Drive',
    params: () => { const cek = force; force = false; return cek ? { ...filter, cek } : { ...filter }; },
    filters: `<div class="field"><label for="f-status">Status</label><select id="f-status">
      <option value="">Semua status</option><option>Tersedia</option><option>Penuh</option><option>Terputus</option></select></div>`,
    card: (d) => `<div class="card" data-current="${d.dipakai}">
      <div class="row"><h3>${icon('device-hdd-fill', d.status === 'Tersedia' ? 'green' : 'red')} ${esc(d.nama)}</h3>
        <span class="badge ${d.status === 'Tersedia' ? 'ok' : 'bad'}">${esc(d.status)}</span></div>
      <div class="muted">${esc(d.email || 'Email belum diisi')}</div>
      ${d.dipakai ? `<div><span class="badge info">${icon('cloud-upload-fill')} Foto baru disimpan di sini</span></div>` : ''}
      <div class="muted">Aktif pada: ${d.aktif_pada ? fmtDate(d.aktif_pada) : 'sejak awal'} · Mati pada: ${d.mati_pada ? fmtDate(d.mati_pada) : 'belum diatur'}</div>
      <div class="muted">${d.jenis === 'folder' ? 'Link folder · memakai ruang akun aplikasi · ' : d.jenis === 'penghubung' ? 'Penghubung akun lain · ' : ''}${d.terpakai && d.jenis !== 'folder' ? `Terpakai ${esc(d.terpakai)} · ` : ''}${d.jumlah_foto} foto laporan</div>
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
        ${r.folder_gagal ? `<div class="info-box">${icon('exclamation-triangle-fill', 'orange')} ${r.folder_gagal} folder proyek belum bisa dipindah (mungkin milik akun lain). Fotonya tetap aman di tempat lama.</div>` : ''}
        ${r.drive_tambahan_gagal ? `<div class="info-box">${icon('exclamation-triangle-fill', 'orange')} ${r.drive_tambahan_gagal} Drive tambahan belum bisa dirapikan. Tempel kode penghubung versi terbaru di Drive itu, lalu rapikan lagi.</div>` : ''}`;
    } catch (err) { out.innerHTML = errorBox(err.message); }
    btn.disabled = false;
  });
}, { guard: isSA });

App.route(/^\/drive\/([\w-]+)$/, 'Form Drive', 'lainnya', (view, id) => {
  const d = id === 'baru' ? null : App.editingDrive;
  if (id !== 'baru' && d?.id !== id) { location.replace('#/drive'); return; }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  let mode = d ? (d.jenis === 'penghubung' ? 'penghubung' : 'folder') : 'folder';
  const linkField = () => mode === 'penghubung'
    ? field('link', 'Link penghubung', d?.link, { type: 'url', attrs: 'autocapitalize="none" autocorrect="off" placeholder="https://script.google.com/macros/s/…/exec"', hint: 'Link Web app dari langkah-langkah di bawah. Diakhiri /exec.' })
    : field('link', 'Link Drive', d?.folder_url, { type: 'url', attrs: 'autocapitalize="none" autocorrect="off" placeholder="https://drive.google.com/drive/folders/…"', hint: 'Tempel link folder Google Drive yang sudah dibagikan sebagai Editor ke "Siapa saja yang memiliki link".' });
  view.innerHTML = `<form class="card"><div data-error></div>
      ${d?.utama || d ? '' : `<div class="seg" role="group" aria-label="Cara menyambung"><button type="button" class="btn" data-mode="folder" aria-pressed="true">Link folder (mudah)</button><button type="button" class="btn alt" data-mode="penghubung" aria-pressed="false">Penghubung (lanjutan)</button></div>`}
      ${field('nama', 'Nama Drive', d?.nama, { attrs: 'maxlength="80" placeholder="Contoh: Drive Proyek 2027"' })}
      ${field('email', 'Email Google pemilik Drive', d?.email, { type: 'email', attrs: 'autocapitalize="none" autocorrect="off" placeholder="nama@gmail.com"' })}
      ${d?.utama ? '<p class="hint">Drive utama adalah akun yang menjalankan aplikasi. Lokasi foldernya diatur di kartu "Lokasi penyimpanan foto".</p>' : '<div data-link>' + linkField() + '</div>'}
      ${field('aktif_pada', 'Aktif pada tanggal', d ? d.aktif_pada : today, { type: 'date', hint: 'Mulai tanggal ini foto baru boleh disimpan ke Drive ini.' })}
      ${field('mati_pada', 'Mati pada tanggal (opsional)', d?.mati_pada, { type: 'date', attrs: 'data-clear', hint: 'Mulai tanggal ini tidak dipakai untuk foto baru. Foto lama tetap bisa dibuka.' })}
      <p class="muted">Status Tersedia, Penuh, atau Terputus diisi otomatis. Bila lebih dari satu Drive tersedia, yang tanggal aktifnya paling baru dipakai lebih dulu.</p>
      <div data-mode-note></div>
      <button type="submit" class="btn block">${d?.utama ? 'Simpan' : 'Tes sambungan dan simpan'}</button></form>
    <div data-guide></div>`;
  const f = $('form', view);
  const paint = () => {
    if (d?.utama) return;
    $('[data-link]', view).innerHTML = linkField();
    $('[data-mode-note]', view).innerHTML = mode === 'folder'
      ? `<div class="info-box">${icon('info-circle-fill', 'blue')} Foto disimpan oleh aplikasi ke folder ini, jadi <strong>ruang yang terpakai tetap ruang akun aplikasi</strong>. Cara ini mengatur lokasi foto, bukan menambah ruang. Untuk menambah ruang dari akun Google lain, pilih "Penghubung (lanjutan)".</div>` : '';
    $('[data-guide]', view).innerHTML = mode === 'penghubung' ? driveGuide() : '';
    if (mode === 'penghubung') bindGuide(view);
    $$('[data-mode]', view).forEach((b) => { const on = b.dataset.mode === mode; b.classList.toggle('alt', !on); b.setAttribute('aria-pressed', String(on)); });
  };
  $$('[data-mode]', view).forEach((b) => b.addEventListener('click', () => { mode = b.dataset.mode; paint(); }));
  paint();
  bindDates(f);
  bindForm(f, async () => {
    await api('drive.save', { ...Object.fromEntries(new FormData(f)), id: d?.id, mode });
    toast('Drive disimpan.');
    location.hash = '#/drive';
  });
}, { guard: isSA });
