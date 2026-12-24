// Kelengkapan Proyek: personel, alat kerja, dan barang habis pakai.

const BAGIAN = [
  { key: 'personel', judul: 'Personel', label: 'Jenis personel', master: 'jenispersonel', icon: 'people-fill', color: 'teal', tambah: 'Tambah personel', menu: 'Jenis Personel', satuan: 'Orang' },
  { key: 'alat', judul: 'Alat kerja', label: 'Nama alat kerja', master: 'alatkerja', icon: 'tools', color: 'orange', tambah: 'Tambah alat', menu: 'Alat Kerja', satuan: 'Unit' },
  { key: 'barang', judul: 'Barang habis pakai', label: 'Nama barang', icon: 'box-seam-fill', color: 'purple', tambah: 'Tambah barang', satuan: '' }
];
const fmtQty = (n) => String(Math.round(n * 100) / 100).replace('.', ',');

// Ambil seluruh isi data master (server membatasi 100 baris per permintaan).
async function allRows(action) {
  const rows = [];
  for (let page = 1; ; page++) {
    const data = await api(action, { page, pageSize: 100 });
    rows.push(...data.rows);
    if (rows.length >= data.total) return rows.map((r) => r.nama);
  }
}

App.route(/^\/kelengkapan$/, 'Kelengkapan Proyek', 'data', (view) => {
  listView(view, {
    action: 'kelengkapan.list',
    placeholder: 'Cari judul proyek atau instansi…',
    empty: ['Belum ada kelengkapan proyek.', 'Catat personel, alat, dan barang yang dipakai di proyek.'],
    addHref: can('kelengkapan.ubah') ? '#/kelengkapan/baru' : null,
    addLabel: 'Tambah Kelengkapan',
    card: (k) => `<div class="card"><h3>${icon('clipboard-check-fill', 'green')} ${esc(k.judul_proyek)}</h3>
      <div class="muted">${esc(k.nama_instansi)}</div>
      <div class="muted">Personel: ${fmtQty(k.total.personel)} · Alat kerja: ${fmtQty(k.total.alat)} · Barang: ${fmtQty(k.total.barang)}</div>
      ${can('kelengkapan.ubah') ? `<div class="actions"><a class="btn alt" href="#/kelengkapan/${encodeURIComponent(k.id)}">Ubah</a>
        <button type="button" class="btn alt danger" data-id="${esc(k.id)}">Hapus</button></div>` : ''}</div>`,
    onClick: async (btn, k, load) => {
      if (await confirmSheet(`Hapus kelengkapan proyek ${k.judul_proyek}?`, 'Daftar personel, alat, dan barang di dalamnya ikut terhapus. Data yang dihapus tidak bisa dikembalikan.')) {
        try { await api('kelengkapan.delete', { id: k.id }); toast('Kelengkapan dihapus.'); load(); }
        catch (err) { toast(err.message); }
      }
    }
  });
});

App.route(/^\/kelengkapan\/([\w-]+)$/, 'Form Kelengkapan Proyek', 'data', async (view, id) => {
  view.innerHTML = skeleton();
  const [data, units, jenis, alat] = await Promise.all([
    id === 'baru' ? null : api('kelengkapan.get', { id }), allRows('satuan.list'), allRows('jenispersonel.list'), allRows('alatkerja.list')
  ]);
  if (!view.isConnected) return;
  const masters = { jenispersonel: jenis, alatkerja: alat };
  const option = (value, selected) => `<option ${value === selected ? 'selected' : ''}>${esc(value)}</option>`;

  const row = (b, r = {}) => `<div class="line" data-line>
    <div class="field"><label>${b.label}
      ${b.master ? `<select data-k="nama"><option value="">Pilih…</option>${masters[b.master].map((n) => option(n, r.nama)).join('')}</select>`
        : `<input data-k="nama" maxlength="120" value="${esc(r.nama ?? '')}" placeholder="Contoh: Semen">`}</label></div>
    <div class="line-qty">
      <div class="field"><label>Jumlah<input data-k="jumlah" inputmode="decimal" value="${r.jumlah ? fmtQty(r.jumlah) : ''}"></label></div>
      <div class="field"><label>Satuan<select data-k="satuan"><option value="">Pilih…</option>${units.map((u) => option(u, r.satuan ?? b.satuan)).join('')}</select></label></div>
      <button type="button" class="icon-btn" data-remove aria-label="Hapus baris">${icon('trash-fill', 'red')}</button>
    </div></div>`;

  view.innerHTML = `<form><div data-error></div>
    <div class="card"><div data-picker></div></div>
    ${BAGIAN.map((b, i) => `<details class="card section" data-section="${b.key}" ${i === 0 || data?.[b.key].length ? 'open' : ''}>
      <summary>${icon(b.icon, b.color)} ${b.judul}</summary>
      ${b.master && !masters[b.master].length ? `<div class="info-box">Daftar ${b.judul.toLowerCase()} masih kosong. Superadmin bisa menambahnya di Data → ${b.menu}.</div>` : ''}
      <div data-lines>${(data?.[b.key] || []).map((r) => row(b, r)).join('')}</div>
      <button type="button" class="btn alt block" data-add>${icon('plus-lg')} ${b.tambah}</button>
      <div class="total" data-total></div></details>`).join('')}
    <p class="muted">Nama untuk tanda tangan diambil dari Kelengkapan Dokumen.</p>
    <button type="submit" class="btn block">Simpan</button></form>`;

  const f = $('form', view);
  const getProject = projectPicker($('[data-picker]', f), data);
  const sum = (section) => {
    const total = $$('[data-k=jumlah]', section).reduce((s, el) => s + (parseNum(el.value) || 0), 0);
    $('[data-total]', section).textContent = `Total ${BAGIAN.find((b) => b.key === section.dataset.section).judul.toLowerCase()}: ${fmtQty(total)}`;
  };
  $$('[data-section]', f).forEach((section) => {
    const b = BAGIAN.find((x) => x.key === section.dataset.section);
    const lines = $('[data-lines]', section);
    if (!data && b.key === 'personel') lines.innerHTML = row(b);
    section.addEventListener('input', () => sum(section));
    section.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      if (btn.matches('[data-add]')) { lines.insertAdjacentHTML('beforeend', row(b)); $('[data-k=nama]', lines.lastElementChild).focus(); }
      if (btn.matches('[data-remove]')) { btn.closest('[data-line]').remove(); sum(section); }
    });
    sum(section);
  });

  bindForm(f, async () => {
    const payload = { id: data?.id, id_perencanaan: getProject() };
    if (!payload.id_perencanaan) throw Object.assign(new Error('Pilih proyek dari daftar.'), { field: 'id_perencanaan' });
    $$('[data-section]', f).forEach((section) => {
      payload[section.dataset.section] = $$('[data-line]', section).map((line) => {
        const value = (k) => $(`[data-k=${k}]`, line).value.trim();
        const jumlah = value('jumlah');
        return { nama: value('nama'), jumlah: jumlah ? jumlah.replace(',', '.') : '', satuan: value('satuan') };
      });
    });
    try {
      await api('kelengkapan.save', payload);
    } catch (err) {
      // Buka bagian dan tandai baris yang bermasalah.
      const [key, n, k] = String(err.field || '').split('.');
      const section = $(`[data-section="${key}"]`, f);
      if (section) {
        section.open = true;
        const el = $$('[data-line]', section)[n]?.querySelector(`[data-k=${k}]`);
        if (el) { el.setAttribute('aria-invalid', 'true'); setTimeout(() => el.focus(), 0); }
      }
      throw err;
    }
    toast('Kelengkapan proyek disimpan.');
    location.hash = '#/kelengkapan';
  });
}, { guard: () => can('kelengkapan.ubah') });
