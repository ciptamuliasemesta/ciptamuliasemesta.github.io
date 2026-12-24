// Beranda: dashboard ringkas (satu panggilan 'dashboard.summary') + daftar "Proyek terakhir" (halaman server).
// Grafik digambar dengan HTML/SVG biasa, tanpa pustaka grafik, supaya halaman cepat dibuka di HP.

const STATUS_PROYEK = {
  selesai: { label: 'Selesai', badge: 'ok', icon: 'check-circle-fill', color: 'green' },
  berjalan: { label: 'Berjalan sesuai rencana', badge: 'info', icon: 'play-circle-fill', color: 'blue' },
  terlambat: { label: 'Terlambat', badge: 'bad', icon: 'exclamation-triangle-fill', color: 'red' },
  belum: { label: 'Belum mulai', badge: 'warn', icon: 'hourglass-split', color: 'amber' }
};

const tglPendek = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${m[3]}/${m[2]}/${m[1].slice(2)}` : '—';
};

const statCard = (tone, ico, value, label, sub = '') => `<div class="pas pas-${tone}">
  <i class="bi bi-${ico}" aria-hidden="true"></i><strong>${value}</strong><span>${esc(label)}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;

function workloadChart(rows) {
  if (!rows.length) return '<p class="muted">Belum ada proyek yang sedang berjalan.</p>';
  return `<div class="legend"><span><i class="dot dot-target"></i> Target</span><span><i class="dot dot-aktual"></i> Aktual</span></div>` +
    rows.map((r) => {
      const st = STATUS_PROYEK[r.status];
      return `<a class="wl" href="#/laporan/judul/${encodeURIComponent(r.id)}">
      <div class="row"><div class="wl-name">${esc(r.judul_proyek)}</div><span class="badge ${st.badge}">${esc(r.status === 'berjalan' ? 'Berjalan' : st.label)}</span></div>
      <div class="muted">Mulai ${tglPendek(r.mulai)} · Selesai ${tglPendek(r.akhir)}</div>
      <div class="wl-bar" title="Target ${fmtNum(r.target)}%"><i class="t" style="width:${Math.min(r.target, 100)}%"></i><b>Target ${fmtNum(r.target)}%</b></div>
      <div class="wl-bar" title="Aktual ${fmtNum(r.aktual)}%"><i class="a ${r.aktual < r.target ? 'low' : ''}" style="width:${Math.min(r.aktual, 100)}%"></i><b>Aktual ${fmtNum(r.aktual)}%</b></div></a>`;
    }).join('');
}

function timelineTable(rows) {
  if (!rows.length) return '<div class="card empty"><strong>Tidak ada proyek untuk status ini.</strong><p>Pilih status lain.</p></div>';
  return `<div class="scroll-x"><table class="tl"><thead><tr><th scope="col">Proyek</th><th scope="col">Mulai</th><th scope="col">Selesai</th><th scope="col">Status</th></tr></thead><tbody>
    ${rows.map((r) => {
      const st = STATUS_PROYEK[r.status];
      return `<tr><th scope="row"><a href="#/laporan/judul/${encodeURIComponent(r.id)}">${esc(r.judul_proyek)}</a></th>
        <td>${tglPendek(r.mulai)}</td><td>${tglPendek(r.akhir)}</td>
        <td><span class="badge ${st.badge}">${esc(r.status === 'berjalan' ? 'Berjalan' : st.label)}</span></td></tr>`;
    }).join('')}</tbody></table></div>`;
}

const proyekCard = (p) => {
  const st = STATUS_PROYEK[p.status];
  return `<a class="card" href="#/laporan/judul/${encodeURIComponent(p.id)}">
    <div class="row"><h3>${esc(p.judul_proyek)}</h3><span class="badge ${st.badge}">${esc(p.status === 'berjalan' ? 'Berjalan' : st.label)}</span></div>
    <div class="muted">${esc(p.nama_instansi)}${p.mulai ? ` · Mulai ${fmtDate(p.mulai)}` : ''}</div>
    ${progressBar(p.progres_aktual)}<div class="muted">Aktual ${fmtNum(p.progres_aktual)}% · Target ${fmtNum(p.progres_rencana)}%</div></a>`;
};

App.route(/^\/beranda$/, 'Beranda', 'beranda', async (view) => {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Jakarta' }).format(new Date()));
  const greet = hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
  // Kerangka tampil seketika; angka dashboard dan daftar proyek dimuat paralel.
  view.innerHTML = `
    <div class="card"><h3>Selamat ${greet}, ${esc(store.session.user.nama_lengkap)}</h3><div class="muted" data-tgl>&nbsp;</div>
      ${can('laporan.isi') ? `<a class="btn block" href="#/laporan/baru" style="margin-top:12px">${icon('plus-lg')} Buat Laporan Harian</a>` : ''}</div>
    <div data-dash>${skeleton()}</div>
    <h2>Proyek terakhir</h2>
    <div data-last></div>`;

  const lastBox = $('[data-last]', view);
  const filter = { mode: '', tanggal: '' };
  const reload = listView(lastBox, {
    action: 'dashboard.proyek',
    placeholder: 'Cari nama proyek atau instansi…',
    empty: ['Belum ada perencanaan.', 'Proyek yang dibuat akan tampil di sini.'],
    params: () => ({ mode: filter.tanggal ? filter.mode : '', tanggal: filter.tanggal }),
    filters: `<div class="card"><div class="grid2">
      <div class="field"><label for="f-mode">Mulai kerja</label><select id="f-mode" data-mode>
        <option value="">Semua</option><option value="hari">Per hari</option><option value="bulan">Per bulan</option><option value="tahun">Per tahun</option></select></div>
      <div class="field" data-pick hidden><label for="f-pick">Pilih</label><input id="f-pick" data-pick-input></div></div></div>`,
    card: proyekCard
  });
  const mode = $('[data-mode]', lastBox), pickWrap = $('[data-pick]', lastBox), pick = $('[data-pick-input]', lastBox);
  const TYPES = { hari: ['date', ''], bulan: ['month', ''], tahun: ['number', 'min="2000" max="2100" step="1" inputmode="numeric" placeholder="2026"'] };
  mode.addEventListener('change', () => {
    filter.mode = mode.value;
    filter.tanggal = '';
    pickWrap.hidden = !mode.value;
    if (mode.value) {
      pick.type = TYPES[mode.value][0];
      pick.value = mode.value === 'tahun' ? String(new Date().getFullYear()) : '';
      if (pick.value) filter.tanggal = pick.value;
      pick.min = pick.max = '';
      if (mode.value === 'tahun') { pick.min = 2000; pick.max = 2100; pick.placeholder = '2026'; }
    }
    reload(true);
  });
  let timer;
  pick.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const ok = { hari: /^\d{4}-\d{2}-\d{2}$/, bulan: /^\d{4}-\d{2}$/, tahun: /^\d{4}$/ }[filter.mode];
      const v = pick.value.trim();
      const next = ok && ok.test(v) ? v : '';
      if (next === filter.tanggal) return;
      filter.tanggal = next;
      reload(true);
    }, 300);
  });

  let d;
  try { d = await api('dashboard.summary'); } catch (err) { $('[data-dash]', view).innerHTML = errorBox(err.message) + '<button type="button" class="btn alt" onclick="App.render()">Coba lagi</button>'; return; }
  if (!view.isConnected) return;
  $('[data-tgl]', view).textContent = fmtDate(d.tanggal);
  const dash = $('[data-dash]', view);
  dash.innerHTML = `
    <h2>Ringkasan proyek <small class="muted">(${d.proyek_total} proyek)</small></h2>
    <div class="pas-grid">${[['berjalan', 'blue', 'play-circle-fill', 'Berjalan'], ['terlambat', 'red', 'exclamation-triangle-fill', 'Terlambat'], ['selesai', 'green', 'check-circle-fill', 'Selesai'], ['belum', 'amber', 'hourglass-split', 'Belum mulai']]
      .map(([k, tone, ico, label]) => `<button type="button" class="pas pas-${tone}" data-status="${k}" aria-label="${label}: ${d.status[k]} proyek. Ketuk untuk menyaring jadwal">
        <i class="bi bi-${ico}" aria-hidden="true"></i><strong>${d.status[k]}</strong><span>${label}</span></button>`).join('')}</div>
    <div class="card"><div class="row"><span>Rata-rata progres semua proyek</span><strong>${fmtNum(d.rata_progres)}%</strong></div>${progressBar(d.rata_progres)}
      <div class="row" style="margin-top:10px"><span>Laporan hari ini</span><strong>${d.proyek_aktif ? `${d.sudah_lapor} dari ${d.proyek_aktif} proyek` : 'Tidak ada proyek berjalan'}</strong></div>
      ${d.proyek_aktif && d.sudah_lapor < d.proyek_aktif ? `<div class="muted">${d.proyek_aktif - d.sudah_lapor} proyek belum diisi laporannya hari ini.</div>` : ''}</div>
    <div class="card"><h3>Monitoring Progres</h3>${workloadChart(d.beban)}</div>
    <div class="card"><div class="row"><h3>Jadwal proyek</h3>
      <select data-tl-status aria-label="Saring status"><option value="">Semua status</option>${Object.entries(STATUS_PROYEK).map(([k, s]) => `<option value="${k}">${esc(s.label)}</option>`).join('')}</select></div>
      <div data-tl></div></div>
    <p style="text-align:center"><a href="#/laporan">Lihat semua laporan</a></p>`;
  const sel = $('[data-tl-status]', dash);
  const draw = () => { $('[data-tl]', dash).innerHTML = timelineTable(d.timeline.filter((r) => !sel.value || r.status === sel.value)); };
  sel.addEventListener('change', draw);
  dash.addEventListener('click', (e) => {
    const b = e.target.closest('[data-status]');
    if (!b) return;
    sel.value = sel.value === b.dataset.status ? '' : b.dataset.status;
    $$('[data-status]', dash).forEach((x) => x.setAttribute('aria-pressed', x.dataset.status === sel.value));
    draw();
    $('[data-tl]', dash).scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
  draw();
});
