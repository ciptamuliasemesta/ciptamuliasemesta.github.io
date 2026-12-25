// Manajemen Google Drive (Superadmin).
// Cara kerja: tempel link folder Google Drive yang sudah dibagikan sebagai Editor ("Siapa saja yang memiliki link").
// Foto baru disimpan di Drive yang sedang aktif. Bila penuh, tambahkan folder Drive lain.
// Memindahkan foto lama ke folder baru: menu Migrasi Data Sistem (pages-migrasi.js).

const NOTE_RUANG = `${icon('info-circle-fill', 'blue')} Foto disimpan oleh aplikasi ke folder ini, jadi <strong>ruang yang terpakai tetap ruang akun yang menjalankan aplikasi</strong>. Folder lain berguna untuk memisahkan lokasi foto atau pindah akun, lalu memindahkan foto lama lewat Migrasi Data Sistem.`;

App.route(/^\/drive$/, 'Manajemen Google Drive', 'lainnya', (view) => {
  const filter = { status: '' };
  let force = false;
  const reload = listView(view, {
    action: 'drive.list',
    placeholder: 'Cari nama Drive atau email…',
    empty: ['Belum ada Drive.', 'Tambahkan folder Drive baru bila yang lama hampir penuh.'],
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
      <div class="muted">${d.jumlah_foto} foto laporan${d.jenis === 'penghubung' ? ' · penghubung lama' : ''}</div>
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
  $('#f-status', view).addEventListener('change', (e) => { filter.status = e.target.value; reload(true); });
  $('.sticky', view).insertAdjacentHTML('beforebegin', `<div class="info-box">${icon('folder-symlink-fill', 'amber')} Cukup <strong>tempel link folder Google Drive</strong> yang sudah dibagikan sebagai Editor. Tanpa kode tambahan. Mau memindahkan foto lama ke folder baru? Buka <a href="#/migrasi">Migrasi Data Sistem</a>.</div>
    <div class="card"><button type="button" class="btn alt block" data-check>${icon('arrow-clockwise', 'blue')} Cek status sekarang</button></div>`);
  $('[data-check]', view).addEventListener('click', async () => { force = true; await reload(); toast('Status sudah diperbarui.'); });
}, { guard: isSA });

App.route(/^\/drive\/([\w-]+)$/, 'Form Drive', 'lainnya', (view, id) => {
  const d = id === 'baru' ? null : App.editingDrive;
  if (id !== 'baru' && d?.id !== id) { location.replace('#/drive'); return; }
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date());
  const legacy = d?.jenis === 'penghubung';
  view.innerHTML = `<form class="card"><div data-error></div>
      ${field('nama', 'Nama Drive', d?.nama, { attrs: 'maxlength="80" placeholder="Contoh: Drive Proyek 2027"' })}
      ${field('email', 'Email Google pemilik Drive', d?.email, { type: 'email', attrs: 'autocapitalize="none" autocorrect="off" placeholder="nama@gmail.com"' })}
      ${legacy
    ? `<div class="field"><label>Link Drive</label><div class="muted">Drive ini memakai penghubung lama. Link-nya tidak bisa diubah. Tambahkan folder baru sebagai Drive baru bila ingin pindah.</div></div>`
    : field('link', 'Link Drive', d?.folder_url, { type: 'url', attrs: 'autocapitalize="none" autocorrect="off" placeholder="https://drive.google.com/drive/folders/…"', hint: 'Tempel link folder Google Drive yang sudah dibagikan sebagai Editor ke "Siapa saja yang memiliki link".' })}
      ${field('aktif_pada', 'Aktif pada tanggal', d ? d.aktif_pada : today, { type: 'date', hint: 'Mulai tanggal ini foto baru boleh disimpan ke Drive ini.' })}
      ${field('mati_pada', 'Mati pada tanggal (opsional)', d?.mati_pada, { type: 'date', attrs: 'data-clear', hint: 'Mulai tanggal ini tidak dipakai untuk foto baru. Foto lama tetap bisa dibuka.' })}
      <p class="muted">Status Tersedia, Penuh, atau Terputus diisi otomatis. Bila lebih dari satu Drive tersedia, yang tanggal aktifnya paling baru dipakai lebih dulu.</p>
      <div class="info-box">${NOTE_RUANG}</div>
      <button type="submit" class="btn block">${legacy ? 'Simpan' : 'Tes sambungan dan simpan'}</button></form>`;
  const f = $('form', view);
  bindDates(f);
  bindForm(f, async () => {
    const r = await api('drive.save', { ...Object.fromEntries(new FormData(f)), id: d?.id });
    toast(r.lokasi_diubah ? 'Drive disimpan. Lokasi foto utama berganti. Lanjutkan di Migrasi Data Sistem.' : 'Drive disimpan.');
    location.hash = r.lokasi_diubah ? '#/migrasi' : '#/drive';
  });
}, { guard: isSA });
