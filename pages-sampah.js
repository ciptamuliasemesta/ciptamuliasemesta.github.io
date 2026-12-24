// Pulihkan Data: proyek dan laporan harian yang dihapus bisa dikembalikan beserta fotonya.

const stampHapus = (s) => `${fmtDate(s.slice(0, 10))} ${s.slice(11, 16)}`;
const catatanDrive = (r) => (r.peringatan ? ' Sebagian folder foto belum dipindah. Periksa di Lainnya > Drive.' : '');

const sisaTeks = (n) => (n === null || n === undefined ? '' : `<div class="sampah-sisa ${n <= 3 ? 'dekat' : ''}">${icon('hourglass-split', 'orange')} ${n === 0 ? 'Dibuang permanen hari ini' : `Dibuang permanen ${n} hari lagi`}</div>`);

async function hapusPermanen(payload, judul, pesan) {
  if (!await confirmSheet(judul, pesan, 'Ya, hapus permanen')) return false;
  try {
    const r = await api('sampah.hapus', payload);
    toast(`Dihapus permanen: ${r.proyek ? `${r.proyek} proyek, ` : ''}${r.laporan ? `${r.laporan} laporan, ` : ''}${r.foto} foto.`);
    return true;
  } catch (err) { toast(err.message); return false; }
}
const PERINGATAN_PERMANEN = 'Data ini tidak bisa dipulihkan lagi. Foto masuk Sampah Google Drive dan masih bisa diambil dari sana selama 30 hari.';

async function pulihkanLaporan(ids) {
  try {
    let r;
    try { r = await api('sampah.laporan.pulih', { ids }); }
    catch (err) {
      if (err.code !== 'CONFLICT') throw err;
      const hari = String(err.field || '').split(',').filter(Boolean).map(fmtDate).join(', ');
      if (!await confirmSheet('Ganti laporan yang sudah ada?',
        `Hari ${hari} sudah ada isinya. Ganti dengan data laporan yang lama? Laporan yang sekarang ada dipindah ke sampah, jadi masih bisa dipulihkan lagi.`, 'Ya, ganti')) return false;
      r = await api('sampah.laporan.pulih', { ids, ganti: true });
    }
    toast(`${r.dipulihkan} laporan dipulihkan.${catatanDrive(r)}`);
    return true;
  } catch (err) { toast(err.message); return false; }
}

async function pulihkanProyek(id, judul, opsi) {
  const semua = opsi.semua === true;
  if (!await confirmSheet(`Pulihkan perencanaan ${judul}?`,
    semua ? 'Perencanaan, dokumen, kelengkapan, semua laporan harian, dan fotonya dikembalikan.'
      : `Perencanaan dan ${opsi.ids.length} laporan terpilih dikembalikan. Laporan lain tetap di sampah.`, 'Ya, Pulihkan')) return false;
  try {
    const r = await api('sampah.proyek.pulih', { id, ...opsi });
    toast(`Proyek dipulihkan dengan ${r.laporan} laporan.${catatanDrive(r)}`);
    return true;
  } catch (err) { toast(err.message); return false; }
}

App.route(/^\/sampah$/, 'Pulihkan Data', 'data', (view) => {
  const bisaProyek = can('perencanaan.hapus'), bisaLaporan = can('laporan.hapus');
  let tab = bisaProyek ? 'proyek' : 'laporan';
  view.innerHTML = `<div class="sampah-head"><div class="info-box">${icon('recycle', 'green')} Yang dihapus tidak hilang. Pulihkan di sini, lengkap dengan foto.</div>
    ${isSA() ? `<a class="icon-btn" href="#/sampah/pengaturan" aria-label="Pengaturan sampah" title="Pengaturan sampah">${icon('gear-fill', 'purple')}</a>` : ''}</div>
    ${bisaProyek && bisaLaporan ? `<div class="tabs" role="tablist">
      <button type="button" role="tab" data-tab="proyek">Proyek dihapus</button>
      <button type="button" role="tab" data-tab="laporan">Laporan harian dihapus</button></div>` : ''}
    <div data-body></div>`;
  const body = $('[data-body]', view);

  function show() {
    $$('[data-tab]', view).forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    tab === 'proyek' ? proyekTab(body) : laporanTab(body);
  }
  view.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b && b.dataset.tab !== tab) { tab = b.dataset.tab; show(); }
  });
  show();
}, { guard: () => can('perencanaan.hapus') || can('laporan.hapus') });

function proyekTab(box) {
  listView(box, {
    action: 'sampah.proyek',
    placeholder: 'Cari judul proyek atau instansi…',
    empty: ['Tidak ada proyek yang dihapus.', 'Proyek yang Anda hapus dari Perencanaan muncul di sini.'],
    card: (p) => `<div class="card">
      <h3>${esc(p.judul_proyek)}</h3><div class="muted">${esc(p.nama_instansi)}</div>
      <div class="muted">Mulai ${fmtDate(p.tanggal_mulai_kerja)} · ${p.total_durasi} hari</div>
      <div class="muted">${p.jumlah_laporan} laporan harian · ${p.jumlah_foto} foto</div>
      <div class="muted">Dihapus ${stampHapus(p.dihapus_pada)}${p.dihapus_oleh ? ` oleh ${esc(p.dihapus_oleh)}` : ''}</div>
      ${sisaTeks(p.sisa_hari)}
      <div class="actions">
        <a class="btn alt" href="#/sampah/${encodeURIComponent(p.id)}">Detail</a>
        <button type="button" class="btn" data-id="${esc(p.id)}">${icon('arrow-counterclockwise')} Pulihkan semua</button>
        ${isSA() ? `<button type="button" class="btn danger" data-id="${esc(p.id)}" data-hapus>${icon('trash3-fill')} Hapus permanen</button>` : ''}
      </div></div>`,
    onClick: async (btn, p, load) => {
      if (btn.matches('[data-hapus]')) {
        if (await hapusPermanen({ jenis: 'proyek', ids: [p.id] }, `Hapus permanen perencanaan ${p.judul_proyek}?`,
          `Perencanaan, ${p.jumlah_laporan} laporan harian, dan ${p.jumlah_foto} foto dihapus selamanya. ${PERINGATAN_PERMANEN}`)) load();
        return;
      }
      if (await pulihkanProyek(p.id, p.judul_proyek, { semua: true })) load();
    }
  });
}

function laporanTab(box) {
  listView(box, {
    action: 'sampah.laporan',
    placeholder: 'Cari judul proyek atau instansi…',
    empty: ['Tidak ada laporan harian yang dihapus.', 'Laporan yang Anda hapus per hari muncul di sini, dikelompokkan per proyek.'],
    card: (g) => `<div class="card" data-grup="${esc(g.id)}">
      <h3>${esc(g.judul_proyek)}</h3><div class="muted">${esc(g.nama_instansi)}</div>
      <div class="sampah-list">${g.laporan.map((l) => `<div class="sampah-row">
        <label><input type="checkbox" data-act data-id="${esc(g.id)}" data-lap="${esc(l.id_laporan)}" aria-label="Pilih laporan ${esc(l.tanggal)}">
          <span><strong>Hari ke-${l.hari_ke}</strong> · ${fmtDate(l.tanggal)}
            <span class="muted block">${l.jumlah_foto} foto · dihapus ${stampHapus(l.dihapus_pada)}${l.dihapus_oleh ? ` oleh ${esc(l.dihapus_oleh)}` : ''}</span>
            ${l.sisa_hari === null || l.sisa_hari === undefined ? '' : `<span class="muted block">${icon('hourglass-split', 'orange')} ${l.sisa_hari === 0 ? 'Dibuang permanen hari ini' : `Dibuang permanen ${l.sisa_hari} hari lagi`}</span>`}
            ${l.hari_terisi ? `<span class="badge warn">${icon('exclamation-triangle-fill', 'orange')} Hari ini sudah terisi</span>` : ''}</span></label>
        <button type="button" class="btn alt" data-id="${esc(g.id)}" data-one="${esc(l.id_laporan)}">Pulihkan</button></div>`).join('')}</div>
      <div class="actions"><button type="button" class="btn" data-id="${esc(g.id)}" data-sel disabled>Pulihkan terpilih</button>
        ${isSA() ? `<button type="button" class="btn danger" data-id="${esc(g.id)}" data-hapus disabled>${icon('trash3-fill')} Hapus permanen</button>` : ''}</div></div>`,
    onClick: async (btn, g, load) => {
      const card = btn.closest('[data-grup]');
      const picked = () => $$('input[data-lap]:checked', card).map((c) => c.dataset.lap);
      if (btn.matches('input[data-lap]')) {
        const n = picked().length;
        const sel = $('[data-sel]', card);
        sel.disabled = !n;
        sel.textContent = n ? `Pulihkan terpilih (${n})` : 'Pulihkan terpilih';
        const hp = $('[data-hapus]', card);
        if (hp) { hp.disabled = !n; hp.lastChild.textContent = n ? ` Hapus permanen (${n})` : ' Hapus permanen'; }
        return;
      }
      if (btn.matches('[data-hapus]')) {
        const pilih = picked();
        if (pilih.length && await hapusPermanen({ jenis: 'laporan', ids: pilih }, `Hapus permanen ${pilih.length} laporan harian?`,
          `Laporan dan fotonya dihapus selamanya. ${PERINGATAN_PERMANEN}`)) load();
        return;
      }
      const ids = btn.matches('[data-one]') ? [btn.dataset.one] : picked();
      if (ids.length && await pulihkanLaporan(ids)) load();
    }
  });
}

App.route(/^\/sampah\/(?!pengaturan$)([\w-]+)$/, 'Detail Proyek Dihapus', 'data', async (view, id) => {
  view.innerHTML = skeleton();
  const [{ header: h, items, laporan }, logo] = await Promise.all([api('sampah.proyek.get', { id }), getLogo()]);
  if (!view.isConnected) return;
  view.innerHTML = `<div class="info-box">${icon('trash3-fill', 'red')} Proyek ini ada di sampah sejak ${stampHapus(h.dihapus_pada)}${h.dihapus_oleh ? ` (${esc(h.dihapus_oleh)})` : ''}.</div>
    ${planTable({ judul: h.judul_proyek, instansi: h.nama_instansi, mulai: h.tanggal_mulai_kerja, logo,
      items: items.map((i) => ({ nama: i.nama_pekerjaan, bobot: i.bobot, hari: i.mulai_hari_ke, durasi: i.durasi_hari })) })}
    <h2>Laporan harian (${laporan.length})</h2>
    ${laporan.length ? `<div class="card">
      <label class="sampah-all"><input type="checkbox" data-all> <strong>Pilih semua</strong></label>
      <div class="sampah-list">${laporan.map((l) => `<div class="sampah-row"><label><input type="checkbox" data-lap="${esc(l.id_laporan)}" aria-label="Pilih laporan ${esc(l.tanggal)}">
        <span><strong>Hari ke-${l.hari_ke}</strong> · ${fmtDate(l.tanggal)}<span class="muted block">${l.jumlah_foto} foto</span></span></label></div>`).join('')}</div></div>
      <p class="hint">Laporan yang tidak dipilih tetap di sampah dan bisa dipulihkan nanti dari Pulihkan Data, tab Laporan harian dihapus.</p>`
      : '<p class="muted">Proyek ini belum punya laporan harian.</p>'}
    <div class="actions">
      <button type="button" class="btn" data-semua>${icon('arrow-counterclockwise')} Pulihkan semua</button>
      ${laporan.length ? '<button type="button" class="btn alt" data-pilih disabled>Pulihkan terpilih</button>' : ''}
      <a class="btn alt" href="#/sampah">Kembali</a></div>`;
  const picked = () => $$('input[data-lap]:checked', view).map((c) => c.dataset.lap);
  const sync = () => {
    const n = picked().length, b = $('[data-pilih]', view);
    if (b) { b.disabled = !n; b.textContent = n ? `Pulihkan terpilih (${n})` : 'Pulihkan terpilih'; }
    const all = $('[data-all]', view);
    if (all) all.checked = n === laporan.length;
  };
  view.addEventListener('change', (e) => {
    if (e.target.matches('[data-all]')) $$('input[data-lap]', view).forEach((c) => { c.checked = e.target.checked; });
    sync();
  });
  view.addEventListener('click', async (e) => {
    const b = e.target.closest('button');
    if (!b || (!b.matches('[data-semua]') && !b.matches('[data-pilih]'))) return;
    b.disabled = true;
    const ok = await pulihkanProyek(id, h.judul_proyek, b.matches('[data-semua]') ? { semua: true } : { ids: picked() });
    if (ok) location.hash = `#/perencanaan/${encodeURIComponent(id)}`; else b.disabled = false;
  });
}, { guard: () => can('perencanaan.hapus') });

// Pengaturan sampah (Superadmin): kosongkan otomatis (hidup/mati + jumlah hari) dan kosongkan sekarang.
App.route(/^\/sampah\/pengaturan$/, 'Pengaturan Sampah', 'data', async (view) => {
  view.innerHTML = skeleton();
  const set = await api('sampah.pengaturan.get');
  if (!view.isConnected) return;
  view.innerHTML = `<div class="info-box">${icon('info-circle-fill', 'blue')} Sampah bisa dikosongkan otomatis supaya Google Drive tidak penuh. Bila dimatikan, data di sampah disimpan terus sampai Anda menghapusnya sendiri.</div>
    <form class="card" novalidate>
      <h3>${icon('clock-history', 'orange')} Kosongkan otomatis</h3>
      <label class="switch"><input type="checkbox" name="auto" role="switch" ${set.auto ? 'checked' : ''}><span class="track"></span>
        <span><strong>Hapus otomatis data lama di sampah</strong><span class="muted block" data-ket></span></span></label>
      <div data-hari>
        <label for="hari">Dihapus permanen setelah berapa hari?</label>
        <div class="sampah-chips" role="group" aria-label="Pilihan cepat">${[7, 14, 30, 90].map((n) => `<button type="button" class="chip" data-cepat="${n}">${n} hari</button>`).join('')}</div>
        <input id="hari" name="hari" type="number" inputmode="numeric" min="1" max="365" value="${set.hari}" aria-describedby="hari-err">
        <div class="hint">Isi 1 sampai 365 hari. Dihitung sejak data dihapus.</div>
        <div class="err" id="hari-err" role="alert"></div>
      </div>
      <p class="hint">Pembersihan berjalan otomatis sekali sehari, saat ada yang membuka aplikasi.</p>
      <div class="actions"><button class="btn" type="submit">${icon('check-lg')} Simpan</button><a class="btn alt" href="#/sampah">Kembali</a></div>
    </form>
    <div class="card danger-zone">
      <h3>${icon('exclamation-triangle-fill', 'red')} Kosongkan sampah sekarang</h3>
      <p class="muted">Semua proyek dan laporan harian di sampah dihapus selamanya. ${PERINGATAN_PERMANEN}</p>
      <button type="button" class="btn danger" data-kosong>${icon('trash3-fill')} Kosongkan sampah</button>
    </div>`;
  const f = $('form', view), hari = f.hari;
  const paint = () => {
    $('[data-hari]', view).hidden = !f.auto.checked;
    $('[data-ket]', view).textContent = f.auto.checked ? `Aktif: dibuang setelah ${hari.value || '…'} hari.` : 'Mati: data di sampah disimpan terus.';
  };
  f.addEventListener('input', paint);
  f.addEventListener('click', (e) => { const c = e.target.closest('[data-cepat]'); if (c) { hari.value = c.dataset.cepat; paint(); } });
  paint();
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    $('#hari-err', view).textContent = '';
    try {
      const r = await api('sampah.pengaturan.save', { auto: f.auto.checked, hari: Number(hari.value) });
      hari.value = r.hari; paint();
      toast(r.auto ? `Disimpan. Data sampah dibuang setelah ${r.hari} hari.` : 'Disimpan. Sampah tidak dikosongkan otomatis.');
    } catch (err) { if (err.field === 'hari') { $('#hari-err', view).textContent = err.message; hari.focus(); } else toast(err.message); }
  });
  $('[data-kosong]', view).addEventListener('click', async () => {
    if (!await confirmSheet('Kosongkan sampah?', 'Semua proyek dan laporan harian di sampah akan dihapus selamanya.', 'Lanjut')) return;
    if (!await confirmSheet('Yakin hapus selamanya?', PERINGATAN_PERMANEN, 'Ya, hapus permanen')) return;
    try {
      const r = await api('sampah.hapus', { semua: true });
      toast(`Sampah kosong. ${r.proyek} proyek, ${r.laporan} laporan, ${r.foto} foto dihapus.`);
    } catch (err) { toast(err.message); }
  });
}, { guard: isSA });
