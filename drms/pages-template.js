// Template Laporan (Superadmin): pengaturan standar dan template kompleks (kode HTML dengan variabel).
// Dipakai juga oleh halaman Cetak untuk membuat PDF dari template yang sedang aktif.

/* ---------- Daftar variabel yang bisa dipakai di template ---------- */

const VAR_GROUPS = [
  { judul: 'Umum', icon: 'info-circle-fill', warna: 'blue', vars: [
    ['judul_proyek', 'Judul proyek'], ['instansi', 'Nama instansi'], ['tanggal', 'Tanggal laporan (panjang)'], ['tanggal_pendek', 'Tanggal laporan (pendek)'],
    ['hari_ke', 'Hari ke'], ['total_durasi', 'Total durasi (hari)'], ['mulai', 'Tanggal mulai'], ['mulai_pendek', 'Tanggal mulai (pendek)'],
    ['selesai', 'Tanggal selesai'], ['selesai_pendek', 'Tanggal selesai (pendek)'], ['sisa_waktu', 'Sisa waktu (hari)'], ['catatan', 'Catatan status']] },
  { judul: 'Perusahaan', icon: 'building-fill', warna: 'teal', vars: [
    ['nama_pt', 'Nama PT'], ['singkatan_pt', 'Singkatan PT'], ['tagline_pt', 'Tagline'], ['alamat_pt', 'Alamat PT'], ['telepon_pt', 'Telepon / WhatsApp'],
    ['email_pt', 'Email'], ['website_pt', 'Website'], ['npwp_pt', 'NPWP'], ['nib_pt', 'NIB / SIUJK'], ['direktur_pt', 'Nama direktur'],
    ['logo', 'Gambar logo (untuk src)'], ['#if logo', 'Tampil bila ada logo', 'if']] },
  { judul: 'Dokumen & tanda tangan', icon: 'file-earmark-check-fill', warna: 'green', vars: [
    ['nomor_spk', 'Nomor SPK'], ['tanggal_spk', 'Tanggal SPK'], ['nomor_po', 'Nomor PO'], ['nomor_loi', 'Nomor LOI'], ['tanggal_loi', 'Tanggal LOI'],
    ['nomor_spmk', 'Nomor SPMK'], ['tanggal_spmk', 'Tanggal SPMK'], ['pt_pelaksana', 'PT pelaksana'], ['nama_pelaksana', 'Nama pelaksana'],
    ['jabatan_pelaksana', 'Jabatan pelaksana'], ['nama_pengawas', 'Nama pengawas'], ['jabatan_pengawas', 'Jabatan pengawas'],
    ['nama_pelaksana_ttd', 'Nama pelaksana (titik-titik bila kosong)'], ['nama_pengawas_ttd', 'Nama pengawas (titik-titik bila kosong)']] },
  { judul: 'Cuaca & aktivitas', icon: 'cloud-sun-fill', warna: 'amber', vars: [
    ['cuaca_pagi', 'Cuaca pagi'], ['cuaca_siang', 'Cuaca siang'], ['cuaca_malam', 'Cuaca malam'],
    ['#each aktivitas_hari_ini', 'Daftar aktivitas hari ini', 'each', '{{teks}}'], ['#each aktivitas_besok', 'Daftar aktivitas besok', 'each', '{{teks}}']] },
  { judul: 'Tabel progres', icon: 'bar-chart-steps', warna: 'purple', vars: [
    ['#each pekerjaan', 'Baris pekerjaan', 'each', '<tr><td>{{@no}}</td><td>{{nama}}</td><td>{{bobot}}</td><td>{{sd_kemarin}}</td><td>{{hari_ini}}</td><td>{{aktual}}</td><td>{{target}}</td><td>{{selisih}}</td></tr>'],
    ['nama', 'Nama pekerjaan (di dalam baris)', 'item'], ['bobot', 'Bobot (di dalam baris)', 'item'], ['sd_kemarin', 'Aktual s.d. kemarin (di dalam baris)', 'item'],
    ['hari_ini', 'Aktual hari ini (di dalam baris)', 'item'], ['aktual', 'Akumulasi aktual (di dalam baris)', 'item'], ['target', 'Akumulasi rencana (di dalam baris)', 'item'],
    ['selisih', 'Deviasi (di dalam baris)', 'item'], ['selisih_tanda', 'Deviasi dengan tanda + / - (di dalam baris)', 'item'], ['@no', 'Nomor urut (di dalam baris)', 'item'],
    ['total_bobot', 'Total bobot'], ['total_sd_kemarin', 'Total s.d. kemarin'], ['total_hari_ini', 'Total hari ini'], ['total_aktual', 'Total aktual'],
    ['total_target', 'Total rencana'], ['total_selisih', 'Total deviasi'], ['total_selisih_tanda', 'Total deviasi dengan tanda']] },
  { judul: 'Personel, alat, barang', icon: 'people-fill', warna: 'orange', vars: [
    ['#each personel', 'Daftar personel', 'each', '<tr><td>{{nama}}</td><td>{{jumlah}}</td><td>{{satuan}}</td></tr>'],
    ['#each alat', 'Daftar alat kerja', 'each', '<tr><td>{{nama}}</td><td>{{jumlah}}</td><td>{{satuan}}</td></tr>'],
    ['#each barang', 'Daftar barang / bahan', 'each', '<tr><td>{{nama}}</td><td>{{jumlah}}</td><td>{{satuan}}</td></tr>'],
    ['total_personel', 'Total personel'], ['total_alat', 'Total alat'], ['total_barang', 'Total barang']] },
  { judul: 'Foto & grafik', icon: 'images', warna: 'red', vars: [
    ['#each foto_utama', '4 foto pertama', 'each', '<img src="{{src}}" alt="Foto {{no}}">'],
    ['#each halaman_foto', 'Halaman lanjutan foto (6 foto per halaman)', 'each', '<div class="halaman">{{#each foto}}<img src="{{src}}" alt="Foto {{no}}">{{/each}}</div>'],
    ['#each foto', 'Semua foto', 'each', '<img src="{{src}}" alt="Foto {{no}}">'],
    ['#if tanpa_halaman_foto', 'Tampil bila semua foto muat di halaman pertama', 'if'], ['#if terakhir', 'Tampil di halaman foto terakhir (di dalam halaman foto)', 'if'],
    ['jumlah_foto', 'Jumlah foto'], ['#if tanpa_foto', 'Tampil bila tidak ada foto', 'if'],
    ['grafik_scurve', 'Grafik S-Curve (oranye)', 'raw'], ['grafik_scurve_modern', 'Grafik S-Curve (merah, bertitik)', 'raw']] }
];

const KNOWN_VARS = (() => {
  const set = new Set(['src', 'no', 'teks', 'foto', 'positif', 'total_negatif', 'jumlah', 'satuan', 'terakhir', 'kolom', 'tinggi', 'foto_padat', 'kolom_utama', 'ada_halaman_foto', 'tanpa_halaman_foto']);
  VAR_GROUPS.forEach((g) => g.vars.forEach(([name, , kind]) => {
    if (kind === 'each' || kind === 'if') set.add(name.split(' ')[1]); else set.add(name);
  }));
  return set;
})();

/* ---------- Mesin template di sisi browser ---------- */

/** Buang script dan atribut on… agar template tidak bisa menjalankan kode di aplikasi. */
function sanitizeTemplate(html) {
  return String(html)
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '')
    .replace(/<script[^>]*>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '');
}

/** Gabungkan beberapa dokumen hasil template (satu per laporan) menjadi satu dokumen. */
function combineDocs(docs) {
  if (docs.length === 1) return docs[0];
  const first = docs[0];
  const at = first.search(/<body[^>]*>/i);
  const head = at >= 0 ? first.slice(0, first.indexOf('>', at) + 1) : '<!doctype html><html><head><meta charset="utf-8"></head><body>';
  const bodies = docs.map((h) => {
    const m = /<body[^>]*>([\s\S]*?)<\/body\s*>/i.exec(h);
    return m ? m[1] : h;
  });
  return `${head}\n${bodies.join('\n')}\n</body></html>`;
}

const hasPageRule = (html) => /@page\b/i.test(html);

function withPrint(html, { auto = false } = {}) {
  const rule = hasPageRule(html) ? '' : '<style>@page { size: A4; margin: 0 }</style>';
  const script = auto ? '<script>window.addEventListener("load",function(){setTimeout(function(){window.print()},700)})<\/script>' : '';
  const add = rule + script;
  return /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${add}</head>`) : add + html;
}

/** Tampilkan hasil template di iframe yang diperkecil agar pas di layar HP. Mengembalikan jumlah halaman. */
function mountPreview(box, html) {
  return new Promise((resolve) => {
    box.innerHTML = '<div class="tpl-frame"><iframe title="Pratinjau template" sandbox="allow-same-origin"></iframe></div>';
    const wrap = $('.tpl-frame', box);
    const frame = $('iframe', wrap);
    const PAGE_W = 840;
    frame.style.width = `${PAGE_W}px`;
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      const scale = Math.min(1, wrap.clientWidth / PAGE_W);
      const h = Math.max(doc.documentElement.scrollHeight, doc.body?.scrollHeight || 0);
      frame.style.height = `${h}px`;
      frame.style.transform = `scale(${scale})`;
      wrap.style.height = `${Math.ceil(h * scale)}px`;
      // Satu .halaman bisa lebih panjang dari satu kertas bila isinya banyak.
      const sheets = [...doc.querySelectorAll('.halaman')].reduce((n, el) => n + Math.max(1, Math.ceil((el.offsetHeight - 4) / 1122.5)), 0);
      resolve(sheets || Math.max(1, Math.ceil(h / 1122.5)));
    }, { once: true });
    frame.srcdoc = html;
  });
}

/** Isi template dengan data satu laporan. photos = [{ data }]. */
function fillTemplate(tpl, { d, info, profil, photos, logo }) {
  const fmt = { num: fmtNum, qty: fmtQty, date: fmtDate, note: badgeNote(d.badge, d.hari_ke) };
  const ctx = Desain.buildContext({ d, info, profil, fmt, photos, logo });
  return Desain.render(sanitizeTemplate(tpl), ctx);
}

/* ---------- Data contoh untuk pratinjau ---------- */

function samplePhotos(n) {
  const colors = [['#9db4c0', '#5c6b73'], ['#c2dfe3', '#7d9aa0'], ['#e0fbfc', '#98c1d9'], ['#c9ada7', '#8d7471']];
  return Array.from({ length: n }, (_, i) => {
    const c = document.createElement('canvas');
    c.width = 640; c.height = 480;
    const g = c.getContext('2d');
    const [a, b] = colors[i % colors.length];
    const grad = g.createLinearGradient(0, 0, 640, 480);
    grad.addColorStop(0, a); grad.addColorStop(1, b);
    g.fillStyle = grad; g.fillRect(0, 0, 640, 480);
    g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold 44px Arial'; g.textAlign = 'center';
    g.fillText(`Foto contoh ${i + 1}`, 320, 255);
    return { data: c.toDataURL('image/jpeg', 0.6), w: 640, h: 480 };
  });
}

function sampleData(photoCount, logoData, profilNyata) {
  // [nama, bobot, aktual s.d. kemarin, aktual hari ini, rencana akumulasi]
  const items = [['Persiapan lahan', 10, 10, 0, 10], ['Pondasi', 25, 23, 2, 25], ['Struktur beton', 30, 15, 3, 24], ['Dinding dan plesteran', 20, 4, 1, 12], ['Atap', 10, 0, 0, 3], ['Finishing', 5, 0, 0, 0]];
  const rows = items.map(([nama, bobot, sd, hari, target], i) => ({ id_item: `I${i}`, nama_pekerjaan: nama, bobot, sd_kemarin: sd, hari_ini: hari, target }));
  const rencana = Array.from({ length: 16 }, (_, i) => Math.round((i / 15) ** 1.4 * 1000) / 10);
  const aktual = rencana.map((v, i) => (i <= 8 ? Math.round(v * 0.9 * 10) / 10 : null));
  const d = {
    judul_proyek: 'Pembangunan Gedung Contoh', nama_instansi: 'Dinas Pekerjaan Umum', tanggal: todayIso(), hari_ke: 9, total_durasi: 15,
    tanggal_mulai: addDays(todayIso(), -8), tanggal_selesai: addDays(todayIso(), 6), sisa_waktu: 6, badge: { kode: 'terlambat' },
    header: { cuaca_pagi: 'Cerah', cuaca_siang: 'Mendung', cuaca_malam: 'Hujan', aktivitas_hari_ini: 'Pengecoran kolom lantai 1\nPemasangan bekisting balok', aktivitas_besok: 'Pembesian pelat lantai 2\nPembersihan area kerja' },
    rows, kurva: { rencana, aktual, mulai: addDays(todayIso(), -8) }, foto: []
  };
  const unit = (nama, jumlah, satuan) => ({ nama, jumlah, satuan });
  const info = {
    nama_pt: profilNyata.nama_pt || 'PT Contoh Karya', instansi: 'Dinas Pekerjaan Umum', nomor_spk: '012/SPK/2026', tanggal_spk: todayIso(), nomor_po: 'PO-2026-045',
    nomor_loi: '003/LOI/2026', tanggal_loi: todayIso(), nomor_spmk: '005/SPMK/2026', tanggal_spmk: todayIso(),
    nama_pelaksana: 'Budi Santoso', jabatan_pelaksana: 'Pelaksana Lapangan', nama_pengawas: 'Siti Rahma', jabatan_pengawas: 'Pengawas Lapangan',
    kelengkapan: [{ nama_kelengkapan: 'Awal', personel: [unit('Mandor', 2, 'Orang'), unit('Tukang batu', 6, 'Orang'), unit('Kenek', 8, 'Orang')],
      alat: [unit('Molen', 1, 'Unit'), unit('Vibrator', 2, 'Unit')], barang: [unit('Semen', 40, 'Zak'), unit('Pasir', 6, 'M3')],
      total: { personel: 16, alat: 3, barang: 46 } }]
  };
  return { d, info, profil: { nama_pt: 'PT Contoh Karya', ...profilNyata }, photos: samplePhotos(photoCount), logo: logoData || '' };
}

/* ---------- Halaman utama Template Laporan ---------- */

App.route(/^\/template$/, 'Template Laporan', 'data', (view) => {
  view.innerHTML = `<div class="menu">
    <a class="card tpl-choice" href="#/template/standar"><span>${icon('sliders', 'blue')} <strong>Pengaturan Standar</strong>
      <span class="muted block">Atur posisi logo, ukuran kertas, arah kertas, margin, dan warna judul tabel. Dipakai bila tidak ada template kompleks yang aktif.</span></span>${icon('chevron-right', 'gray')}</a>
    <a class="card tpl-choice" href="#/template/kompleks"><span>${icon('code-slash', 'purple')} <strong>Pengaturan Kompleks</strong>
      <span class="muted block">Kelola template laporan berbentuk kode HTML, lengkap dengan variabel, jadwal aktif, dan pratinjau halaman.</span></span>${icon('chevron-right', 'gray')}</a></div>`;
}, { guard: isSA });

/* ---------- Daftar template kompleks ---------- */

App.route(/^\/template\/kompleks$/, 'Template Kompleks', 'data', (view) => {
  const filter = { status: '' };
  const reload = listView(view, {
    action: 'tplk.list',
    placeholder: 'Cari nama template…',
    empty: ['Belum ada template.', 'Ketuk "Tambah Template" untuk membuat yang pertama.'],
    addHref: '#/template/kompleks/baru',
    addLabel: 'Tambah Template',
    params: () => ({ ...filter }),
    filters: `<div class="field tpl-filter"><label class="visually-hidden" for="f-status">Status</label><select id="f-status" aria-label="Filter status">
      <option value="">Semua status</option><option value="aktif">Aktif</option><option value="tidak">Tidak aktif</option></select></div>`,
    card: (t) => `<div class="card" data-id="${esc(t.id)}">
      <div class="row"><h3>${icon('file-earmark-code-fill', t.aktif ? 'green' : 'gray')} ${esc(t.nama)}</h3>
        <span class="badge ${t.aktif ? 'ok' : 'bad'}">${t.aktif ? 'Aktif' : 'Tidak aktif'}</span></div>
      <div>${t.bawaan ? `<span class="badge info">${icon('patch-check-fill')} Bawaan</span> ` : ''}${t.dipakai ? `<span class="badge info">${icon('printer-fill')} Dipakai untuk cetak</span>` : ''}</div>
      <div class="muted">Aktif: ${t.aktif_mulai ? fmtDate(t.aktif_mulai) : 'sejak awal'} s.d. ${t.aktif_sampai ? fmtDate(t.aktif_sampai) : 'tanpa batas'}${t.nonaktif ? ' · dimatikan' : ''}</div>
      <div class="muted">Dibuat: ${esc(String(t.dibuat_pada).slice(0, 10) === '2026-01-01' ? 'bawaan aplikasi' : `${fmtDate(String(t.dibuat_pada).slice(0, 10))} oleh ${t.dibuat_oleh}`)}</div>
      <div class="muted">Diubah: ${fmtDate(String(t.diperbarui_pada).slice(0, 10))} · Ukuran kode: ${Math.round(t.ukuran / 1024 * 10) / 10} KB</div>
      <label class="switch"><input type="checkbox" role="switch" data-act="toggle" data-id="${esc(t.id)}" ${t.nonaktif ? '' : 'checked'}>
        <span class="track" aria-hidden="true"></span><span>${t.nonaktif ? 'Dimatikan' : 'Menyala'}<small class="muted block">Geser untuk menyalakan atau mematikan, walau tanggalnya masih aktif.</small></span></label>
      <div class="actions"><button type="button" class="btn alt" data-act="edit" data-id="${esc(t.id)}">${icon('eye-fill', 'blue')} ${t.bawaan ? 'Lihat / atur jadwal' : 'Buka kode'}</button>
        <button type="button" class="btn alt" data-act="copy" data-id="${esc(t.id)}">${icon('copy', 'purple')} Salin</button>
        ${t.bawaan ? '' : `<button type="button" class="btn alt danger" data-act="del" data-id="${esc(t.id)}">Hapus</button>`}</div></div>`,
    onClick: async (btn, t, load) => {
      if (btn.dataset.act === 'toggle') {
        btn.disabled = true;
        try { await api('tplk.toggle', { id: t.id, nyala: btn.checked }); toast(btn.checked ? 'Template dinyalakan.' : 'Template dimatikan.'); }
        catch (err) { toast(err.message); }
        load();
        return;
      }
      if (btn.dataset.act === 'edit') location.hash = `#/template/kompleks/${t.id}`;
      if (btn.dataset.act === 'copy') location.hash = `#/template/kompleks/salin/${t.id}`;
      if (btn.dataset.act === 'del' && await confirmSheet(`Hapus "${t.nama}"?`, 'Template ini dihapus permanen. Laporan yang sudah ada tidak berubah.')) {
        try { await api('tplk.delete', { id: t.id }); toast('Template dihapus.'); load(); }
        catch (err) { toast(err.message); }
      }
    }
  });
  const search = $('.search', view);
  const wrap = document.createElement('div');
  wrap.className = 'search-row';
  search.replaceWith(wrap);
  wrap.append(search, $('.tpl-filter', view));
  $('#f-status', view).addEventListener('change', (e) => { filter.status = e.target.value; reload(true); });
}, { guard: isSA });

/* ---------- Form template kompleks ---------- */

function templateForm(view, { tpl, copyOf }) {
  const locked = !!tpl?.bawaan;
  const start = tpl || copyOf;
  const palette = VAR_GROUPS.map((g) => `<details class="card guide"><summary>${icon(g.icon, g.warna)} ${esc(g.judul)}</summary>
    <div class="chips">${g.vars.map(([name, label, kind, inner]) => {
    const snippet = kind === 'each' ? `{{${name}}}\n  ${inner}\n{{/each}}` : kind === 'if' ? `{{${name}}}\n  \n{{/if}}` : kind === 'raw' ? `{{{${name}}}}` : `{{${name}}}`;
    const shown = kind === 'each' || kind === 'if' ? `{{${name}}}…` : kind === 'raw' ? `{{{${name}}}}` : `{{${name}}}`;
    return `<button type="button" class="chip" data-insert="${esc(snippet)}" title="${esc(label)}"><code>${esc(shown)}</code><span>${esc(label)}</span></button>`;
  }).join('')}</div></details>`).join('');

  view.innerHTML = `<form><div data-error></div>
    ${locked ? `<div class="info-box">${icon('patch-check-fill', 'blue')} Ini template bawaan, jadi kodenya tidak bisa diubah. Anda tetap bisa mengatur jadwal aktifnya, atau ketuk <strong>Salin</strong> di daftar untuk membuat versi sendiri.</div>` : ''}
    <div class="card">
      ${field('nama', 'Nama template', copyOf ? (copyOf.nama ? `${copyOf.nama} (salinan)` : '') : tpl?.nama, { attrs: `maxlength="80" ${locked ? 'readonly' : ''}` })}
      <div class="grid2">${field('aktif_mulai', 'Aktif mulai', tpl?.aktif_mulai || '', { type: 'date', attrs: 'data-clear', hint: 'Kosong = sejak sekarang.' })}${field('aktif_sampai', 'Aktif sampai', tpl?.aktif_sampai || '', { type: 'date', attrs: 'data-clear', hint: 'Kosong = tanpa batas.' })}</div>
      <label class="check"><input type="checkbox" name="nonaktif" ${tpl?.nonaktif ? 'checked' : ''}> Matikan template ini (tidak dipakai walau tanggalnya cocok)</label>
      <p class="hint">Bila ada beberapa template aktif bersamaan, dipakai yang tanggal mulainya paling baru, lalu yang terakhir disimpan. Bila tidak ada yang aktif, laporan dicetak dengan Pengaturan Standar.</p></div>
    <h2>${icon('braces', 'purple')} Kode HTML</h2>
    <div class="card">
      <div class="field"><label for="f-html">Kode template</label>
        <textarea id="f-html" name="html" class="code" rows="16" spellcheck="false" autocapitalize="none" autocorrect="off" wrap="off" ${locked ? 'readonly' : ''}>${esc(start?.html || '')}</textarea>
        <div class="hint" data-size></div></div>
      <div data-check></div>
      ${locked ? '' : `<details class="guide"><summary>${icon('question-circle-fill', 'blue')} Cara memakai variabel</summary>
        <ul class="hint-list"><li>Tulis <code>{{nama_variabel}}</code> di mana pun Anda ingin isinya muncul, atau ketuk variabel di bawah untuk menyisipkannya di tempat kursor.</li>
        <li><code>{{#each pekerjaan}} … {{/each}}</code> mengulang isinya untuk setiap baris.</li><li><code>{{#if nomor_po}} … {{else}} … {{/if}}</code> menampilkan isinya hanya bila terisi.</li>
        <li><code>{{{grafik_scurve}}}</code> (tiga kurung) menampilkan gambar apa adanya.</li>
        <li>Satu halaman dibuat dengan <code>&lt;div class="halaman"&gt;</code> berukuran 210 × 297 mm. Jumlah halaman pada pratinjau dihitung dari elemen ini.</li>
        <li>Script dan atribut seperti <code>onclick</code> otomatis dibuang demi keamanan.</li></ul></details>
      <h3>Sisipkan variabel</h3>${palette}`}</div>
    <h2>${icon('eye-fill', 'blue')} Pratinjau</h2>
    <div class="card">
      <div class="field"><label for="f-contoh">Data contoh</label><select id="f-contoh"><option value="4">4 foto</option><option value="0">Tanpa foto</option><option value="12">12 foto (banyak halaman)</option></select></div>
      <button type="button" class="btn alt block" data-preview>${icon('arrow-repeat', 'blue')} Perbarui pratinjau</button>
      <div class="info-box" data-pages hidden></div></div>
    <div data-preview-box class="tpl-preview"></div>
    <div class="sticky"><div class="actions"><a class="btn alt" href="#/template/kompleks">Batal</a><button type="submit" class="btn">${icon('check-lg')} Simpan</button></div></div></form>`;

  const f = $('form', view);
  const area = f.html;
  const sizeInfo = () => {
    $('[data-size]', f).textContent = `${area.value.length.toLocaleString('id-ID')} dari 45.000 karakter`;
    $('[data-check]', f).innerHTML = '';
    const r = Desain.check(area.value, KNOWN_VARS);
    if (r.error) $('[data-check]', f).innerHTML = errorBox(r.error);
    else if (r.unknown.length) $('[data-check]', f).innerHTML = `<div class="info-box">${icon('exclamation-triangle-fill', 'amber')} Variabel ini tidak dikenal dan akan kosong: ${r.unknown.map((u) => `<code>{{${esc(u)}}}</code>`).join(', ')}</div>`;
  };
  area.addEventListener('input', sizeInfo);
  sizeInfo();

  $$('[data-insert]', f).forEach((b) => b.addEventListener('click', () => {
    const s = area.selectionStart ?? area.value.length;
    const e = area.selectionEnd ?? s;
    area.setRangeText(b.dataset.insert, s, e, 'end');
    area.focus();
    sizeInfo();
  }));

  let logoData = '';
  let profil = {};
  const preview = async () => {
    const box = $('[data-preview-box]', f);
    const info = $('[data-pages]', f);
    try {
      if (!logoData) { const [l, p] = await Promise.all([getLogo(), api('profil.get')]); logoData = l.data || ''; profil = p; }
      const chk = Desain.check(area.value, KNOWN_VARS);
      if (chk.error) throw new Error(chk.error);
      const out = fillTemplate(area.value, sampleData(Number($('#f-contoh', f).value), logoData, profil));
      const pages = await mountPreview(box, withPrint(out.html));
      info.hidden = false;
      info.innerHTML = `${icon('files', 'blue')} Laporan ini akan menjadi <strong>${pages} halaman</strong>. Pratinjau memakai data contoh.`;
    } catch (err) { box.innerHTML = errorBox(err.message); info.hidden = true; }
  };
  $('[data-preview]', f).addEventListener('click', preview);
  $('#f-contoh', f).addEventListener('change', preview);
  preview();

  bindDates(f);
  bindForm(f, async () => {
    const saved = await api('tplk.save', {
      id_template: tpl?.id_template, nama: f.nama.value, html: area.value,
      aktif_mulai: f.aktif_mulai.value, aktif_sampai: f.aktif_sampai.value, nonaktif: f.nonaktif.checked
    });
    toast('Template disimpan.');
    location.hash = '#/template/kompleks';
    return saved;
  });
}

App.route(/^\/template\/kompleks\/baru$/, 'Template Baru', 'data', (view) => {
  templateForm(view, { copyOf: { nama: '', html: '<!doctype html>\n<html lang="id">\n<head>\n<meta charset="utf-8">\n<style>\n  body { font-family: Arial, sans-serif; background: #e5e7eb; }\n  .halaman { width: 210mm; height: 297mm; margin: 10px auto; padding: 15mm; background: #fff; }\n  @media print { body { background: none; } .halaman { margin: 0; break-after: page; } }\n</style>\n</head>\n<body>\n<div class="halaman">\n  <h2>DAILY REPORT</h2>\n  <p>{{judul_proyek}} - {{instansi}}</p>\n  <p>Hari ke-{{hari_ke}}, {{tanggal}}</p>\n</div>\n</body>\n</html>' } });
}, { guard: isSA });

App.route(/^\/template\/kompleks\/salin\/(TPL-[\w-]+)$/, 'Salin Template', 'data', async (view, id) => {
  view.innerHTML = skeleton();
  const t = await api('tplk.get', { id });
  if (view.isConnected) templateForm(view, { copyOf: t });
}, { guard: isSA });

App.route(/^\/template\/kompleks\/(TPL-[\w-]+)$/, 'Ubah Template', 'data', async (view, id) => {
  view.innerHTML = skeleton();
  const t = await api('tplk.get', { id });
  if (view.isConnected) templateForm(view, { tpl: t });
}, { guard: isSA });
