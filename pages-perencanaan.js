// Manajemen Perencanaan: daftar, detail, dan form.

const addDays = (iso, n) => {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Dua kali konfirmasi bila proyek sudah punya laporan. Data tidak dibuang: masuk ke Data > Pulihkan Data.
async function deleteProject(id, judul) {
  if (!await confirmSheet(`Hapus perencanaan ${judul}?`, 'Tindakan ini tidak bisa dibatalkan.', 'Ya, Hapus')) return false;
  try {
    let r;
    try { r = await api('perencanaan.delete', { id }); }
    catch (err) {
      if (err.code !== 'HAS_REPORTS') throw err;
      const n = err.field || '';
      if (!await confirmSheet(`Tetap hapus perencanaan ${judul} dengan isi laporan?`, `Perencanaan ${judul} memiliki ${n} laporan harian yang terisi.`, 'Ya, Hapus')) return false;
      r = await api('perencanaan.delete', { id, paksa: true });
    }
    toast(r.peringatan ? 'Perencanaan dihapus, tetapi sebagian folder foto belum dipindah. Periksa di Lainnya > Drive.' : 'Perencanaan dihapus. Bisa dipulihkan di Data > Pulihkan Data.');
    return true;
  } catch (err) { toast(err.message); return false; }
}

App.route(/^\/perencanaan$/, 'Perencanaan', 'perencanaan', (view) => {
  listView(view, {
    action: 'perencanaan.list',
    placeholder: 'Cari judul proyek atau instansi…',
    empty: ['Belum ada perencanaan.', 'Mulai dengan menambahkan proyek pertama Anda.'],
    addHref: can('perencanaan.ubah') ? '#/perencanaan/baru' : null,
    addLabel: 'Tambah Perencanaan',
    card: (p) => `<div class="card">
      <h3>${esc(p.judul_proyek)}</h3><div class="muted">${esc(p.nama_instansi)}</div>
      <div class="muted">Mulai ${fmtDate(p.tanggal_mulai_kerja)} · ${p.total_durasi} hari</div>
      ${progressBar(p.progres_rencana)}<div class="muted">Progres rencana ${fmtNum(p.progres_rencana)}%</div>
      <div class="actions">
        <a class="btn alt" href="#/perencanaan/${encodeURIComponent(p.id)}">Detail</a>
        ${can('perencanaan.ubah') ? `<a class="btn alt" href="#/perencanaan/${encodeURIComponent(p.id)}/ubah">Ubah</a>` : ''}
        ${can('perencanaan.hapus') ? `<button type="button" class="btn alt danger" data-id="${esc(p.id)}">Hapus</button>` : ''}
      </div></div>`,
    onClick: async (btn, p, load) => { if (await deleteProject(p.id, p.judul_proyek)) load(); }
  });
});

App.route(/^\/perencanaan\/baru$/, 'Tambah Perencanaan', 'perencanaan', (view) => projectForm(view, null), { guard: () => can('perencanaan.ubah') });

App.route(/^\/perencanaan\/([\w-]+)\/ubah$/, 'Ubah Perencanaan', 'perencanaan', async (view, id) => {
  view.innerHTML = skeleton();
  const data = await api('perencanaan.get', { id });
  if (view.isConnected) projectForm(view, data);
}, { guard: () => can('perencanaan.ubah') });

App.route(/^\/perencanaan\/([\w-]+)$/, 'Detail Perencanaan', 'perencanaan', async (view, id) => {
  view.innerHTML = skeleton();
  const [{ header: h, items }, logo] = await Promise.all([api('perencanaan.get', { id }), getLogo()]);
  if (!view.isConnected) return;
  const unlock = can('laporan.buka_kunci') && h.selesai_hari_ke && !h.kunci_dibuka;
  view.innerHTML = `
    ${planTable({ judul: h.judul_proyek, instansi: h.nama_instansi, mulai: h.tanggal_mulai_kerja, logo,
      items: items.map((i) => ({ nama: i.nama_pekerjaan, bobot: i.bobot, hari: i.mulai_hari_ke, durasi: i.durasi_hari })) })}
    <div class="actions">
      ${can('perencanaan.ubah') ? `<a class="btn" href="#/perencanaan/${encodeURIComponent(id)}/ubah">Ubah</a>` : ''}
      ${can('perencanaan.hapus') ? '<button type="button" class="btn alt danger" data-del>Hapus</button>' : ''}
      ${unlock ? `<button type="button" class="btn alt" data-unlock>${icon('unlock-fill', 'orange')} Buka kunci laporan</button>` : ''}</div>`;
  $('[data-unlock]', view)?.addEventListener('click', async () => {
    if (!await confirmSheet('Buka kunci laporan?', `Proyek sudah 100% di hari ke-${h.selesai_hari_ke}. Setelah dibuka, Superadmin bisa membuat laporan sesudah tanggal itu. Tercatat di audit log.`, 'Ya, buka kunci')) return;
    try { await api('perencanaan.unlockDailyReport', { id }); toast('Kunci laporan dibuka.'); App.render(); }
    catch (err) { toast(err.message); }
  });
  $('[data-del]', view)?.addEventListener('click', async () => {
    if (await deleteProject(id, h.judul_proyek)) location.hash = '#/perencanaan';
  });
});

/* ---------- Logo & Tabel Perencanaan ---------- */

let logoCache;
function getLogo() {
  // Kegagalan memuat logo tidak boleh menghalangi tabel.
  logoCache ??= api('profil.logo.get').catch(() => { logoCache = null; return { data: '', nama_pt: '' }; });
  return logoCache;
}

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const shortDate = (iso, fullYear) => `${iso.slice(8, 10)}-${BULAN_PENDEK[iso.slice(5, 7) - 1]}-${fullYear ? iso.slice(0, 4) : iso.slice(2, 4)}`;
const pct = (c) => `${String(c / 100).replace('.', ',')}%`;

// items: [{ nama, bobot, hari, durasi }]. Bobot disebar rata per hari; pembulatan kumulatif agar jumlahnya pas.
function planTable({ judul, instansi, mulai, items, logo }) {
  const valid = (i) => Number.isInteger(i.hari) && i.hari >= 1 && Number.isInteger(i.durasi) && i.durasi >= 1 && i.hari + i.durasi - 1 <= 3650;
  const days = Math.max(0, ...items.filter(valid).map((i) => i.hari + i.durasi - 1));
  const columns = Array.from({ length: days }, (_, n) => n + 1);
  const perDay = new Array(days + 1).fill(0);
  let grand = 0;
  const rows = items.map((item, n) => {
    const bobot = Math.round((item.bobot || 0) * 100);
    grand += bobot;
    const cells = columns.map((d) => {
      const k = d - item.hari + 1;
      if (!valid(item) || k < 1 || k > item.durasi) return '<td></td>';
      const value = Math.round(bobot * k / item.durasi) - Math.round(bobot * (k - 1) / item.durasi);
      perDay[d] += value;
      return `<td class="on">${pct(value)}</td>`;
    }).join('');
    return `<tr><td class="no c1">${n + 1}</td><th scope="row" colspan="2" class="name c23">${esc(item.nama || '—')}</th>${cells}<td class="sum">${pct(bobot)}</td></tr>`;
  }).join('');
  const brand = logo.data
    ? `<img src="${logo.data}" alt="Logo ${esc(logo.nama_pt || 'perusahaan')}">`
    : `<span class="muted">${esc(logo.nama_pt || 'Logo PT belum diunggah')}</span>`;
  return `<div class="card plan">
    <div class="plan-head"><div class="plan-title"><h2>SCHEDULE &amp; KURVA S</h2><h3>${esc(judul || 'Judul proyek')}</h3><h3>${esc(instansi || 'Nama instansi')}</h3></div><div class="plan-logo">${brand}</div></div>
    <p><strong>Tanggal mulai bekerja: ${mulai ? shortDate(mulai, true) : '—'}</strong></p>
    <div class="plan-scroll" tabindex="0" role="region" aria-label="Tabel perencanaan, geser ke samping untuk melihat semua hari">
      <table>
        <thead>
          <tr><th rowspan="2" class="no c1">No</th><th rowspan="2" class="c2">Nama pekerjaan</th><th class="c3">Hari ke</th>${columns.map((d) => `<th class="day">${d}</th>`).join('')}<th rowspan="2">Total bobot per pekerjaan</th></tr>
          <tr><th class="c3">Tanggal</th>${columns.map((d) => `<th class="day">${mulai ? shortDate(addDays(mulai, d - 1)) : ''}</th>`).join('')}</tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot><tr><th scope="row" colspan="3" class="c123">Total bobot per hari</th>${columns.map((d) => `<td class="sum">${perDay[d] ? pct(perDay[d]) : ''}</td>`).join('')}
          <td class="grand ${grand === 10000 ? '' : 'bad'}">${pct(grand)}</td></tr></tfoot>
      </table></div></div>`;
}

function projectForm(view, data) {
  const h = data?.header ?? {};
  const items = data
    ? data.items.map((i) => ({ ...i, bobot: String(i.bobot).replace('.', ','), durasi_hari: String(i.durasi_hari), mulai_hari_ke: String(i.mulai_hari_ke) }))
    : [{ mulai_hari_ke: '1' }];

  view.innerHTML = `<form><div data-error></div>
    <div class="card">
      ${field('judul_proyek', 'Judul proyek', h.judul_proyek, { attrs: 'maxlength="120"' })}
      ${field('nama_instansi', 'Nama instansi', h.nama_instansi)}
      ${field('deskripsi_pekerjaan', 'Deskripsi pekerjaan (opsional)', h.deskripsi_pekerjaan, { type: 'textarea' })}
    </div>
    <h2>Pekerjaan</h2>
    <div data-items></div>
    <button type="button" class="btn alt block" data-add style="margin-bottom:12px">${icon('plus-lg')} Tambah Pekerjaan</button>
    <div class="card"><div class="grid2">
      ${field('tanggal_mulai_kerja', 'Tanggal mulai bekerja', h.tanggal_mulai_kerja, { type: 'date' })}
      ${field('total_durasi', 'Total durasi (hari)', '', { attrs: 'readonly' })}
    </div><div class="hint">Tanggal mulai boleh diisi belakangan. Total durasi dihitung otomatis.</div></div>
    <section data-preview hidden aria-label="Preview Tabel Perencanaan"><h2>Preview Tabel Perencanaan</h2><div data-table></div></section>
    <div class="sticky"><div style="flex-direction:column">
      <div class="total" data-total aria-live="polite"></div>
      <div class="buttons"><button type="button" class="btn alt" data-cancel>Batal</button>
        <button type="button" class="btn alt" data-show>${icon('eye-fill')} Preview</button>
        <button type="submit" class="btn">Simpan</button></div></div></div>
  </form>`;
  view.style.paddingBottom = '230px';
  const form = $('form', view);
  const box = $('[data-items]', form);
  const preview = $('[data-preview]', form);
  let logo = null;
  let dirty = false;

  function draw() {
    box.innerHTML = items.map((it, n) => `
      <fieldset class="card" data-row="${n}" style="border:0">
        <div class="row"><strong>Pekerjaan ${n + 1}</strong><div class="row">
          <button type="button" class="icon-btn" data-up aria-label="Naikkan pekerjaan ${n + 1}" ${n === 0 ? 'disabled' : ''}>${icon('arrow-up', 'blue')}</button>
          <button type="button" class="icon-btn" data-down aria-label="Turunkan pekerjaan ${n + 1}" ${n === items.length - 1 ? 'disabled' : ''}>${icon('arrow-down', 'blue')}</button>
          <button type="button" class="icon-btn" data-remove aria-label="Hapus pekerjaan ${n + 1}" ${items.length === 1 ? 'disabled' : ''}>${icon('trash-fill', 'red')}</button></div></div>
        ${field(`items.${n}.nama_pekerjaan`, 'Nama pekerjaan', it.nama_pekerjaan, { attrs: 'data-k="nama_pekerjaan"' })}
        <div class="grid2">
          ${field(`items.${n}.bobot`, 'Bobot (%)', it.bobot, { attrs: 'data-k="bobot" inputmode="decimal"' })}
          ${field(`items.${n}.durasi_hari`, 'Durasi (hari)', it.durasi_hari, { attrs: 'data-k="durasi_hari" inputmode="numeric"' })}
          ${field(`items.${n}.mulai_hari_ke`, 'Mulai hari ke', it.mulai_hari_ke, { attrs: 'data-k="mulai_hari_ke" inputmode="numeric"' })}
          ${field(`items.${n}.tanggal`, 'Tanggal mulai', '', { attrs: 'readonly tabindex="-1" data-date' })}
        </div>
        <div class="muted" data-end></div>
      </fieldset>`).join('');
    recalc();
  }

  const numbers = (it) => ({ nama: it.nama_pekerjaan, bobot: parseNum(it.bobot) || 0, hari: parseNum(it.mulai_hari_ke), durasi: parseNum(it.durasi_hari) });

  function recalc() {
    const mulai = form.tanggal_mulai_kerja.value;
    let cents = 0;
    let last = 0;
    items.forEach((it, n) => {
      const { bobot, hari, durasi } = numbers(it);
      cents += Math.round(bobot * 100);
      const okDay = Number.isInteger(hari) && hari >= 1 && hari <= 3650;
      const okEnd = okDay && Number.isInteger(durasi) && durasi >= 1 && hari + durasi - 1 <= 3650;
      if (okEnd) last = Math.max(last, hari + durasi - 1);
      const row = $(`[data-row="${n}"]`, box);
      $('[data-date]', row).value = mulai && okDay ? shortDate(addDays(mulai, hari - 1), true) : '';
      $('[data-end]', row).textContent = mulai && okEnd ? `Selesai: ${fmtDate(addDays(mulai, hari + durasi - 2))}` : '';
    });
    form.total_durasi.value = last || '';
    const total = $('[data-total]', form);
    const ok = cents === 10000;
    total.innerHTML = `${ok ? icon('check-circle-fill', 'green') : icon('exclamation-triangle-fill', 'red')} Total bobot: ${fmtNum(cents / 100)}% dari 100%`;
    total.className = `total ${ok ? 'ok' : 'bad'}`;
    if (!preview.hidden) drawPreview();
  }

  function drawPreview() {
    $('[data-table]', preview).innerHTML = planTable({
      judul: form.judul_proyek.value, instansi: form.nama_instansi.value, mulai: form.tanggal_mulai_kerja.value,
      items: items.map(numbers), logo: logo ?? { data: '', nama_pt: '' }
    });
  }

  form.addEventListener('input', (e) => {
    dirty = true;
    const key = e.target.dataset.k;
    if (key) items[e.target.closest('[data-row]').dataset.row][key] = e.target.value;
    recalc();
  });

  form.addEventListener('click', async (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.type === 'submit') return;
    if (btn.matches('[data-cancel]')) {
      if (!dirty || await confirmSheet('Batalkan pengisian?', 'Isian yang belum disimpan akan hilang.', 'Ya, buang isian')) $('#back').click();
      return;
    }
    if (btn.matches('[data-show]')) {
      preview.hidden = false;
      drawPreview();
      preview.scrollIntoView({ block: 'start' });
      logo = await getLogo();
      if (preview.isConnected) drawPreview();
      return;
    }
    if (btn.matches('[data-add]')) {
      items.push({});
      dirty = true;
      draw();
      box.lastElementChild.querySelector('input').focus();
      return;
    }
    const row = btn.closest('[data-row]');
    if (!row) return;
    const n = Number(row.dataset.row);
    if (btn.matches('[data-up]')) [items[n - 1], items[n]] = [items[n], items[n - 1]];
    else if (btn.matches('[data-down]')) [items[n + 1], items[n]] = [items[n], items[n + 1]];
    else if (btn.matches('[data-remove]')) items.splice(n, 1);
    dirty = true;
    draw();
  });

  bindForm(form, async () => {
    const parsed = items.map((it) => ({
      id_item: it.id_item,
      nama_pekerjaan: it.nama_pekerjaan ?? '',
      bobot: parseNum(it.bobot) || 0,
      durasi_hari: parseNum(it.durasi_hari) || 0,
      mulai_hari_ke: parseNum(it.mulai_hari_ke) || 0
    }));
    const low = parsed.findIndex((i) => i.bobot < 0.01);
    if (low >= 0) throw Object.assign(new Error('Bobot setiap pekerjaan minimal 0,01%.'), { field: `items.${low}.bobot` });
    const cents = parsed.reduce((s, i) => s + Math.round(i.bobot * 100), 0);
    if (cents !== 10000) throw new Error(`Total bobot harus tepat 100%. Saat ini ${fmtNum(cents / 100)}%.`);
    const res = await api('perencanaan.save', {
      id: h.id,
      header: {
        judul_proyek: form.judul_proyek.value, nama_instansi: form.nama_instansi.value,
        deskripsi_pekerjaan: form.deskripsi_pekerjaan.value, tanggal_mulai_kerja: form.tanggal_mulai_kerja.value
      },
      items: parsed
    });
    toast('Perencanaan disimpan.');
    location.hash = `#/perencanaan/${res.id}`;
  });

  bindDates(form);
  draw();
}
