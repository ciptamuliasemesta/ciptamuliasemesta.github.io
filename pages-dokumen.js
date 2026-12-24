// Kelengkapan Dokumen + combobox pemilih proyek.

const projectLabel = (p) => `${p.judul_proyek} — ${p.nama_instansi} — ${fmtDate(p.tanggal_mulai_kerja)}`;

// Combobox dengan pencarian di server; hasil dipilih ke input tersembunyi id_perencanaan.
function projectPicker(root, selected, onChange = () => {}) {
  root.innerHTML = `<div class="field"><label for="f-proyek">Proyek / Perencanaan</label>
    <input id="f-proyek" name="id_perencanaan" type="search" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" placeholder="Ketik nama proyek atau instansi…">
    <div class="options" data-options hidden></div><div data-chosen></div></div>`;
  const input = $('input', root);
  const options = $('[data-options]', root);
  const chosen = $('[data-chosen]', root);
  let value = selected?.id_perencanaan ?? '';
  let rows = [];
  let timer;
  let seq = 0;

  function show(p) {
    chosen.innerHTML = p ? `<div class="info-box" style="margin:8px 0 0">${icon('check-circle-fill', 'green')} <strong>${esc(p.judul_proyek)}</strong><br>${esc(p.nama_instansi)}<br>${fmtDate(p.tanggal_mulai_kerja)}</div>` : '';
    input.value = p ? p.judul_proyek : '';
  }
  async function search(q) {
    const mine = ++seq;
    options.hidden = false;
    options.innerHTML = '<div class="hint" style="padding:12px">Mencari…</div>';
    try {
      const data = await api('perencanaan.list', { q, page: 1, pageSize: 25 });
      if (mine !== seq) return;
      rows = data.rows;
      options.innerHTML = rows.length
        ? rows.map((p, n) => `<button type="button" data-n="${n}">${esc(projectLabel(p))}</button>`).join('')
          + (data.total > rows.length ? '<div class="hint" style="padding:12px">Ketik untuk mempersempit hasil.</div>' : '')
        : '<div class="hint" style="padding:12px">Proyek tidak ditemukan.</div>';
    } catch (err) {
      if (mine === seq) options.innerHTML = errorBox(err.message);
    }
  }

  input.addEventListener('focus', () => search(value ? '' : input.value.trim()));
  input.addEventListener('input', () => {
    value = '';
    chosen.innerHTML = '';
    onChange(null);
    rows = [];
    options.hidden = false;
    options.innerHTML = '<div class="hint" style="padding:12px">Mencari…</div>';
    clearTimeout(timer);
    timer = setTimeout(() => search(input.value.trim()), 350);
  });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') options.hidden = true;
    if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
  });
  options.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-n]');
    if (!btn) return;
    const p = rows[btn.dataset.n];
    value = p.id;
    clearTimeout(timer);
    seq++;
    options.hidden = true;
    input.blur();
    show(p);
    onChange(p);
  });
  // Safari/iPhone tidak memberi fokus ke tombol yang diketuk, jadi daftar tidak boleh ditutup
  // saat kolom kehilangan fokus. Tutup hanya bila pengguna mengetuk di luar, atau pindah dengan Tab.
  const outside = (e) => {
    if (!root.isConnected) document.removeEventListener('pointerup', outside);
    else if (!root.contains(e.target)) options.hidden = true;
  };
  document.addEventListener('pointerup', outside);
  root.addEventListener('focusout', (e) => { if (e.relatedTarget && !root.contains(e.relatedTarget)) options.hidden = true; });
  if (selected) show(selected);
  return () => value;
}

App.route(/^\/dokumen$/, 'Kelengkapan Dokumen', 'data', (view) => {
  listView(view, {
    action: 'dokumen.list',
    placeholder: 'Cari nomor atau nama proyek…',
    empty: ['Belum ada kelengkapan dokumen.', 'Catat SPK dan PO proyek agar mudah dirujuk.'],
    addHref: can('dokumen.ubah') ? '#/dokumen/baru' : null,
    addLabel: 'Tambah Dokumen',
    card: (d) => `<div class="card"><h3>${icon('file-earmark-text-fill', 'blue')} ${esc(d.nomor_spk)}</h3>
      <div>${esc(d.judul_proyek)}</div><div class="muted">${esc(d.instansi_dokumen)}</div>
      <div class="muted">Tanggal SPK ${fmtDate(d.tanggal_spk)}</div>
      ${[['PO', d.nomor_po], ['LOI', d.nomor_loi, d.tanggal_loi], ['SPMK', d.nomor_spmk, d.tanggal_spmk]]
        .filter((x) => x[1]).map((x) => `<div class="muted">${x[0]}: ${esc(x[1])}${x[2] ? ` (${fmtDate(x[2])})` : ''}</div>`).join('')}
      ${[['Pelaksana', d.nama_pelaksana, d.jabatan_pelaksana], ['Pengawas', d.nama_pengawas, d.jabatan_pengawas]]
        .filter((x) => x[1]).map((x) => `<div class="muted">${x[0]}: ${esc(x[1])}${x[2] ? `, ${esc(x[2])}` : ''}</div>`).join('')}
      ${can('dokumen.ubah') ? `<div class="actions"><a class="btn alt" href="#/dokumen/${encodeURIComponent(d.id)}">Ubah</a>
        <button type="button" class="btn alt danger" data-id="${esc(d.id)}">Hapus</button></div>` : ''}</div>`,
    onClick: async (btn, d, load) => {
      if (await confirmSheet(`Hapus dokumen ${d.nomor_spk}?`, 'Data yang dihapus tidak bisa dikembalikan.')) {
        try { await api('dokumen.delete', { id: d.id }); toast('Dokumen dihapus.'); load(); }
        catch (err) { toast(err.message); }
      }
    }
  });
});

App.route(/^\/dokumen\/([\w-]+)$/, 'Form Kelengkapan Dokumen', 'data', async (view, id) => {
  view.innerHTML = skeleton();
  const [d, profil] = await Promise.all([id === 'baru' ? null : api('dokumen.get', { id }), api('profil.get')]);
  if (!view.isConnected) return;
  const date = (name, label) => field(name, label, d?.[name], { type: 'date', attrs: 'data-clear' });
  const text = (name, label, value = d?.[name], hint = '') => field(name, label, value, { attrs: 'maxlength="120"', hint });
  view.innerHTML = `<form><div data-error></div>
    <h2>${icon('file-earmark-text-fill', 'blue')} Dokumen</h2><div class="card"><div data-picker></div>
      ${field('nomor_spk', 'Nomor SPK', d?.nomor_spk)}${date('tanggal_spk', 'Tanggal SPK')}
      ${field('nomor_po', 'Nomor PO', d?.nomor_po)}
      ${field('nomor_loi', 'Nomor LOI (opsional)', d?.nomor_loi)}${date('tanggal_loi', 'Tanggal LOI (opsional)')}
      ${field('nomor_spmk', 'Nomor SPMK (opsional)', d?.nomor_spmk)}${date('tanggal_spmk', 'Tanggal SPMK (opsional)')}</div>
    <h2>${icon('building-fill', 'teal')} Pelaksana</h2><div class="card">
      ${text('nama_pt', 'Nama PT kita', d?.nama_pt || profil.nama_pt, 'Terisi otomatis dari Profil Perusahaan.')}
      ${text('nama_pelaksana', 'Nama Pelaksana Pekerjaan')}
      ${text('jabatan_pelaksana', 'Jabatan pelaksana')}</div>
    <h2>${icon('person-check-fill', 'purple')} Instansi dan pengawas</h2><div class="card">
      ${text('instansi_dokumen', 'Nama instansi', d?.instansi_dokumen, 'Terisi otomatis dari proyek yang dipilih.')}
      ${text('nama_pengawas', 'Nama Pengawas Pekerjaan')}
      ${text('jabatan_pengawas', 'Jabatan pengawas')}</div>
    <button type="submit" class="btn block">Simpan</button></form>`;
  const f = $('form', view);
  const getProject = projectPicker($('[data-picker]', f), d, (p) => { if (p) f.instansi_dokumen.value = p.nama_instansi; });
  bindDates(f);
  bindForm(f, async () => {
    const payload = Object.fromEntries(new FormData(f));
    payload.id = d?.id;
    payload.id_perencanaan = getProject();
    if (!payload.id_perencanaan) throw Object.assign(new Error('Pilih proyek dari daftar.'), { field: 'id_perencanaan' });
    await api('dokumen.save', payload);
    toast('Kelengkapan dokumen disimpan.');
    location.hash = '#/dokumen';
  });
}, { guard: () => can('dokumen.ubah') });
