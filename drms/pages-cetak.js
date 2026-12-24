// Template Laporan dan Cetak (PDF / Excel). Tanda tangan basah dilakukan di kertas hasil cetak.

const KERTAS = { A4: [21, 29.7], F4: [21.5, 33], Legal: [21.6, 35.6], Letter: [21.6, 27.9] };
const PRESET_WARNA = [['#2563EB', 'Biru'], ['#15803D', 'Hijau'], ['#843C0C', 'Cokelat'], ['#334155', 'Abu tua'], ['#F8CBAD', 'Krem']];
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const textOn = (hex) => { const [r, g, b] = rgb(hex); return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? [15, 23, 42] : [255, 255, 255]; };
const paperSize = (t) => {
  const [a, b] = t.kertas === 'Custom' ? [Number(t.lebar_cm), Number(t.tinggi_cm)] : KERTAS[t.kertas];
  return t.orientasi === 'landscape' ? [Math.max(a, b), Math.min(a, b)] : [Math.min(a, b), Math.max(a, b)];
};

/* ---------- Template ---------- */

App.route(/^\/template\/standar$/, 'Pengaturan Standar', 'data', async (view) => {
  view.innerHTML = skeleton();
  const [t, logo] = await Promise.all([api('template.get'), getLogo()]);
  if (!view.isConnected) return;
  const select = (name, label, options) => `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}">
    ${options.map(([v, l]) => `<option value="${v}" ${t[name] === v ? 'selected' : ''}>${l}</option>`).join('')}</select></div>`;
  const num = (name, label) => field(name, label, String(t[name]).replace('.', ','), { attrs: 'inputmode="decimal"' });

  view.innerHTML = `<form><div data-error></div>
    <div class="card">
      ${select('posisi_logo', 'Posisi logo', [['kiri', 'Kiri'], ['kanan', 'Kanan']])}
      <p class="hint">Logo diganti di Lainnya → <a href="#/profil">Profil Perusahaan</a>.</p>
      ${select('kertas', 'Ukuran kertas', [...Object.entries(KERTAS).map(([k, [w, h]]) => [k, `${k} (${String(w).replace('.', ',')} × ${String(h).replace('.', ',')} cm)`]), ['Custom', 'Ukuran sendiri']])}
      <div class="grid2" data-custom>${num('lebar_cm', 'Lebar (cm)')}${num('tinggi_cm', 'Tinggi (cm)')}</div>
      ${select('orientasi', 'Arah kertas', [['portrait', 'Tegak (portrait)'], ['landscape', 'Mendatar (landscape)']])}
      <div class="grid2">${num('margin_atas', 'Margin atas (cm)')}${num('margin_bawah', 'Margin bawah (cm)')}${num('margin_kiri', 'Margin kiri (cm)')}${num('margin_kanan', 'Margin kanan (cm)')}</div>
      <div class="field"><label for="f-warna_header">Warna judul tabel</label><input id="f-warna_header" name="warna_header" type="color" value="${t.warna_header}"></div>
      <div class="actions" style="margin-top:0">${PRESET_WARNA.map(([hex, nama]) => `<button type="button" class="preset" data-color="${hex}" style="background:${hex}" aria-label="Warna ${nama}" title="${nama}"></button>`).join('')}</div>
    </div>
    <h2>Pratinjau</h2><div class="paper-wrap"><div class="paper" data-paper aria-hidden="true"></div></div>
    <button type="submit" class="btn block">Simpan</button></form>`;
  const f = $('form', view);
  const values = () => {
    const v = Object.fromEntries(new FormData(f));
    ['lebar_cm', 'tinggi_cm', 'margin_atas', 'margin_bawah', 'margin_kiri', 'margin_kanan'].forEach((k) => { v[k] = parseNum(v[k]); });
    return v;
  };
  const preview = () => {
    const v = values();
    $('[data-custom]', f).hidden = v.kertas !== 'Custom';
    const [w, h] = paperSize({ ...v, lebar_cm: v.lebar_cm || 21, tinggi_cm: v.tinggi_cm || 29.7 });
    const paper = $('[data-paper]', f);
    paper.style.aspectRatio = `${w} / ${h}`;
    const pad = (cm, base) => `${Math.min((cm || 0) / base * 100, 30)}%`;
    // padding persen dihitung dari lebar elemen
    paper.style.padding = `${pad(v.margin_atas, w)} ${pad(v.margin_kanan, w)} ${pad(v.margin_bawah, w)} ${pad(v.margin_kiri, w)}`;
    const ink = `rgb(${textOn(v.warna_header)})`;
    paper.innerHTML = `<div class="paper-head ${v.posisi_logo}">${logo.data ? `<img src="${logo.data}" alt="">` : '<span class="paper-logo">LOGO</span>'}<strong>${esc(logo.nama_pt || 'Nama PT')}</strong></div>
      <div class="paper-title">LAPORAN HARIAN - NAMA PROYEK</div>
      <table><tr style="background:${v.warna_header};color:${ink}"><th>Pekerjaan</th><th>Bobot</th><th>Aktual</th></tr>
        <tr><td>Pekerjaan 1</td><td>40</td><td>20</td></tr><tr><td>Pekerjaan 2</td><td>60</td><td>15</td></tr></table>
      <div class="paper-sign"><span>Pelaksana</span><span>Pengawas</span></div>`;
  };
  f.addEventListener('input', preview);
  f.addEventListener('change', preview);
  $$('[data-color]', f).forEach((b) => b.addEventListener('click', () => { f.warna_header.value = b.dataset.color.toLowerCase(); preview(); }));
  preview();
  bindForm(f, async () => {
    await api('template.save', values());
    toast('Pengaturan disimpan.');
  });
}, { guard: isSA });

/* ---------- Pembuat file ---------- */

const LIBS = {
  jspdf: 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js',
  autotable: 'https://cdn.jsdelivr.net/npm/jspdf-autotable@5.0.9/dist/jspdf.plugin.autotable.min.js',
  exceljs: 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js'
};
const loadedLibs = {};
function loadLib(name) {
  loadedLibs[name] ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = LIBS[name];
    s.onload = resolve;
    s.onerror = () => { delete loadedLibs[name]; s.remove(); reject(new Error('Alat cetak gagal dimuat. Periksa koneksi lalu coba lagi.')); };
    document.head.append(s);
  });
  return loadedLibs[name];
}

// Huruf bawaan PDF hanya mengenal karakter Latin.
const pdfText = (v) => String(v ?? '')
  .replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—−]/g, '-')
  .replace(/…/g, '...').replace(/•/g, '-').replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '?');

const loadImage = (src) => new Promise((resolve, reject) => {
  const img = new Image();
  img.onload = () => resolve(img);
  img.onerror = () => reject(new Error('Gambar tidak bisa dibaca.'));
  img.src = src;
});

// Foto diputar sesuai pilihan di laporan.
async function rotatedPhoto(base64, rotasi) {
  const img = await loadImage(`data:image/jpeg;base64,${base64}`);
  const turned = rotasi % 180 !== 0;
  const canvas = document.createElement('canvas');
  canvas.width = turned ? img.naturalHeight : img.naturalWidth;
  canvas.height = turned ? img.naturalWidth : img.naturalHeight;
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate(rotasi * Math.PI / 180);
  ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return { data: canvas.toDataURL('image/jpeg', 0.85), w: canvas.width, h: canvas.height };
}

// S-Curve digambar di kanvas tersembunyi; garis aktual berhenti di tanggal laporan.
async function curveImage(d) {
  await loadChart();
  const canvas = document.createElement('canvas');
  canvas.width = 1100;
  canvas.height = 480;
  const line = (label, data, color, extra) => ({ label, data, borderColor: color, backgroundColor: color, borderWidth: 3, ...extra });
  const axis = (text) => ({ title: { display: true, text, color: '#0F172A' }, ticks: { color: '#334155' }, grid: { color: '#E2E8F0' } });
  const chart = new Chart(canvas, {
    type: 'line',
    data: {
      labels: d.kurva.rencana.map((_, i) => i),
      datasets: [line('Rencana', d.kurva.rencana, '#2563EB', { pointRadius: 0 }),
        line('Aktual', d.kurva.aktual.map((v, i) => (i <= d.hari_ke ? v : null)), '#F97316', {
          pointRadius: 3, spanGaps: true, segment: { borderDash: (c) => (c.p1DataIndex - c.p0DataIndex > 1 ? [8, 5] : undefined) }
        })]
    },
    options: {
      responsive: false, animation: false, devicePixelRatio: 1,
      scales: { x: axis('Hari ke-'), y: { ...axis('%'), min: 0, max: 100 } },
      plugins: { legend: { labels: { color: '#0F172A', font: { size: 16 } } } }
    },
    plugins: [{ id: 'putih', beforeDraw: (c) => { c.ctx.save(); c.ctx.fillStyle = '#fff'; c.ctx.fillRect(0, 0, c.width, c.height); c.ctx.restore(); } }]
  });
  const url = canvas.toDataURL('image/jpeg', 0.92);
  chart.destroy();
  return url;
}

const progressRows = (d) => d.rows.map((r) => {
  const actual = cents(r.sd_kemarin) + cents(r.hari_ini);
  return { ...r, aktual: actual / 100, selisih: (actual - cents(r.target)) / 100 };
});
const progressTotal = (rows) => ['bobot', 'sd_kemarin', 'hari_ini', 'aktual', 'target', 'selisih']
  .map((k) => rows.reduce((s, r) => s + cents(r[k]), 0) / 100);
const signed = (n) => `${n > 0 ? '+' : n < 0 ? '-' : ''}${fmtNum(Math.abs(n))}`;

function drawReport(doc, d, info, ctx) {
  const t = ctx.template;
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const m = { top: t.margin_atas * 10, bottom: t.margin_bawah * 10, left: t.margin_kiri * 10, right: t.margin_kanan * 10 };
  const width = W - m.left - m.right;
  const bottom = H - m.bottom - 5; // sisakan tempat nomor halaman
  let y = m.top;

  const space = (need) => { if (y + need > bottom) { doc.addPage(); y = m.top; } };
  const font = (size, style = 'normal') => { doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(15, 23, 42); };
  const heading = (text, keep = 14) => { space(keep); font(10.5, 'bold'); doc.text(pdfText(text), m.left, y + 4); y += 6; };
  const paragraph = (text, indent = 0) => {
    font(9.5);
    doc.splitTextToSize(pdfText(text), width - indent).forEach((line) => { space(5); doc.text(line, m.left + indent, y + 3.5); y += 4.5; });
  };
  const table = (options) => {
    doc.autoTable({
      startY: y, margin: { left: m.left, right: m.right, top: m.top, bottom: m.bottom + 5 }, theme: 'grid', rowPageBreak: 'avoid',
      styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.4, textColor: [15, 23, 42], lineColor: [148, 163, 184], lineWidth: 0.2 },
      headStyles: { fillColor: rgb(t.warna_header), textColor: textOn(t.warna_header), fontStyle: 'bold', halign: 'center', valign: 'middle' },
      footStyles: { fillColor: [241, 245, 249], textColor: [15, 23, 42], fontStyle: 'bold' },
      didParseCell: (h) => { if (h.section === 'foot' && h.column.index > 0 && options.columnStyles?.[h.column.index]?.halign === 'right') h.cell.styles.halign = 'right'; },
      showFoot: 'lastPage',
      ...options
    });
    y = doc.lastAutoTable.finalY + 4;
  };

  // 1. Kepala surat
  let logoW = 0;
  let logoH = 0;
  if (ctx.logo) {
    const scale = Math.min(40 / ctx.logo.naturalWidth, 18 / ctx.logo.naturalHeight);
    logoW = ctx.logo.naturalWidth * scale;
    logoH = ctx.logo.naturalHeight * scale;
    doc.addImage(ctx.logo.src, ctx.logo.src.startsWith('data:image/png') ? 'PNG' : 'JPEG', t.posisi_logo === 'kanan' ? W - m.right - logoW : m.left, y, logoW, logoH, 'logo');
  }
  const right = t.posisi_logo === 'kanan';
  const x = right ? m.left : m.left + (logoW ? logoW + 4 : 0);
  const textWidth = width - (logoW ? logoW + 4 : 0);
  font(13, 'bold');
  const name = doc.splitTextToSize(pdfText(info.nama_pt || ''), textWidth);
  doc.text(name, x, y + 5);
  let textBottom = y + 5 + (name.length - 1) * 5.5;
  if (ctx.alamat) {
    font(8.5);
    const address = doc.splitTextToSize(pdfText(ctx.alamat), textWidth);
    doc.text(address, x, textBottom + 5);
    textBottom += 5 + (address.length - 1) * 3.6;
  }
  y = Math.max(y + logoH, textBottom + 1) + 3;
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.6);
  doc.line(m.left, y, W - m.right, y);
  y += 3;

  // 2. Judul & 3. Info
  font(12, 'bold');
  const title = doc.splitTextToSize(pdfText(`LAPORAN HARIAN - ${d.judul_proyek}`).toUpperCase(), width);
  doc.text(title, W / 2, y + 5, { align: 'center' });
  y += 5 + title.length * 5;
  const weather = WAKTU.map(([k, label]) => `${label.split(',')[0]}: ${d.header[k] || '-'}`).join('    ');
  table({
    theme: 'plain',
    styles: { fontSize: 9.5, cellPadding: 0.6, textColor: [15, 23, 42] },
    columnStyles: { 0: { cellWidth: 26, fontStyle: 'bold' } },
    body: [
      ['Instansi', d.nama_instansi], ['Tanggal', fmtDate(d.tanggal)], ['Hari ke', `${d.hari_ke} dari ${d.total_durasi}`], ['Cuaca', weather],
      ...(info.nomor_spk ? [['No. SPK', info.nomor_spk]] : []), ...(info.nomor_po ? [['No. PO', info.nomor_po]] : [])
    ].map(([k, v]) => [k, pdfText(`: ${v}`)])
  });

  // 4. Progres
  const rows = progressRows(d);
  const total = progressTotal(rows);
  const right7 = Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [i, { halign: 'right' }]));
  table({
    head: [['Pekerjaan', 'Bobot (%)', 's.d. kemarin', 'Hari ini', 'Aktual', 'Target', 'Selisih']],
    body: rows.map((r) => [pdfText(r.nama_pekerjaan), fmtNum(r.bobot), fmtNum(r.sd_kemarin), fmtNum(r.hari_ini), fmtNum(r.aktual), fmtNum(r.target), signed(r.selisih)]),
    foot: [['Total', ...total.slice(0, 5).map(fmtNum), signed(total[5])]],
    columnStyles: right7
  });

  // 5. Catatan tambahan/minus
  const note = badgeNote(d.badge, d.hari_ke);
  if (note) { paragraph(`Catatan (${d.badge.kode === 'tambah' ? '+' : '-'}${d.badge.n} hari): ${note}`); y += 3; }

  // 6 & 7. Aktivitas
  [['Aktivitas hari ini', d.header.aktivitas_hari_ini], ['Aktivitas hari berikutnya', d.header.aktivitas_besok]].forEach(([label, text]) => {
    heading(label);
    const items = lines(text);
    if (!items.length) paragraph('-');
    items.forEach((item, i) => {
      font(9.5);
      doc.splitTextToSize(pdfText(item), width - 7).forEach((line, n) => {
        space(5);
        if (!n) doc.text(`${i + 1}.`, m.left, y + 3.5);
        doc.text(line, m.left + 7, y + 3.5);
        y += 4.5;
      });
    });
    y += 3;
  });

  // Kelengkapan proyek (opsional)
  if (ctx.withKit) info.kelengkapan.forEach((k) => {
    heading('Kelengkapan proyek', 24);
    BAGIAN.filter((b) => k[b.key].length).forEach((b) => table({
      head: [['No', b.judul, 'Jumlah', 'Satuan']],
      body: k[b.key].map((r, i) => [i + 1, pdfText(r.nama), fmtQty(r.jumlah), pdfText(r.satuan)]),
      foot: [['', `Total ${b.judul.toLowerCase()}`, fmtQty(k.total[b.key]), '']],
      columnStyles: { 0: { cellWidth: 10, halign: 'center' }, 2: { cellWidth: 24, halign: 'right' }, 3: { cellWidth: 28 } }
    }));
  });

  // 8. Foto
  if (ctx.photos.length) {
    const cols = width >= 150 ? 3 : 2;
    const cellW = (width - (cols - 1) * 3) / cols;
    const cellH = cellW * 0.75;
    heading('Dokumentasi', cellH + 8);
    ctx.photos.forEach((p, i) => {
      const col = i % cols;
      if (!col) { if (i) y += cellH + 3; space(cellH); }
      const scale = Math.min(cellW / p.w, cellH / p.h);
      doc.addImage(p.data, 'JPEG', m.left + col * (cellW + 3) + (cellW - p.w * scale) / 2, y + (cellH - p.h * scale) / 2, p.w * scale, p.h * scale);
    });
    y += cellH + 5;
  }

  // 9. Durasi
  heading('Durasi proyek', 24);
  table({
    head: [['Total durasi', 'Tanggal mulai', 'Tanggal selesai', 'Hari ke', 'Sisa waktu']],
    body: [[`${d.total_durasi} hari`, fmtDate(d.tanggal_mulai), fmtDate(d.tanggal_selesai), d.hari_ke, `${d.sisa_waktu} hari`]],
    styles: { fontSize: 8.5, cellPadding: 1.4, halign: 'center', textColor: [15, 23, 42], lineColor: [148, 163, 184], lineWidth: 0.2 }
  });

  // 10. S-Curve: tidak lebih tinggi dari 90 mm
  const chartW = Math.min(width, 90 * 1100 / 480);
  const chartH = chartW * 480 / 1100;
  heading('S-Curve', chartH + 8);
  doc.addImage(ctx.chart, 'JPEG', m.left + (width - chartW) / 2, y, chartW, chartH);
  y += chartH + 6;

  // 11. Tanda tangan (basah, di kertas)
  space(48);
  const column = (cx, role, org, person, position) => {
    const w = width / 2 - 8;
    font(9.5, 'bold');
    doc.text(role, cx, y + 4, { align: 'center' });
    font(9.5);
    doc.text(doc.splitTextToSize(pdfText(org), w)[0] || '', cx, y + 9, { align: 'center' });
    const label = pdfText(person) || '(.........................................)';
    doc.text(label, cx, y + 36, { align: 'center', maxWidth: w });
    if (person) {
      const half = Math.min(doc.getTextWidth(label), w) / 2 + 2;
      doc.setLineWidth(0.3);
      doc.line(cx - half, y + 37.2, cx + half, y + 37.2);
    }
    if (position) doc.text(pdfText(position), cx, y + 42, { align: 'center', maxWidth: w });
  };
  column(m.left + width / 4, 'Pelaksana Pekerjaan', info.nama_pt || '', info.nama_pelaksana, info.jabatan_pelaksana);
  column(m.left + width * 3 / 4, 'Pengawas Pekerjaan', info.instansi || '', info.nama_pengawas, info.jabatan_pengawas);
}

async function buildPdf(plan, { withKit, progress }) {
  await Promise.all([loadLib('jspdf'), loadChart()]);
  await loadLib('autotable');
  const t = plan.template;
  const [w, h] = paperSize(t).map((cm) => cm * 10);
  const doc = new window.jspdf.jsPDF({ unit: 'mm', format: [w, h], orientation: w > h ? 'landscape' : 'portrait', compress: true });
  window.autoTable?.applyPlugin?.(window.jspdf.jsPDF);
  if (!doc.autoTable) doc.autoTable = (options) => window.autoTable(doc, options);
  const logoData = (await getLogo()).data;
  const logo = logoData ? await loadImage(logoData) : null;

  const footers = [];
  const loadReport = reportLoader(plan.laporan);
  for (const [i, item] of plan.laporan.entries()) {
    progress(`Menyusun laporan ${i + 1} dari ${plan.laporan.length}…`);
    const d = await loadReport(i);
    const photos = [];
    await prefetchFoto(d, progress, `Laporan ${i + 1} dari ${plan.laporan.length}`);
    for (const [n, f] of d.foto.entries()) {
      progress(`Laporan ${i + 1} dari ${plan.laporan.length}: mengambil foto ${n + 1} dari ${d.foto.length}…`);
      const base64 = await fotoOne(f.id_foto);
      photos.push(await rotatedPhoto(base64, f.rotasi));
    }
    if (i) doc.addPage();
    const first = doc.getNumberOfPages();
    drawReport(doc, d, plan.proyek[item.id_perencanaan], { template: t, alamat: plan.alamat_pt, logo, photos, withKit, chart: await curveImage(d) });
    for (let p = first; p <= doc.getNumberOfPages(); p++) footers[p] = `${d.judul_proyek} - ${fmtDate(d.tanggal)}`;
  }
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    const y = h - t.margin_bawah * 10;
    doc.text(pdfText(footers[p]).slice(0, 90), t.margin_kiri * 10, y);
    doc.text(`Halaman ${p} dari ${pages}`, w - t.margin_kanan * 10, y, { align: 'right' });
  }
  return doc.output('blob');
}

async function buildExcel(plan, { withKit, progress }) {
  await Promise.all([loadLib('exceljs'), loadChart()]);
  const book = new window.ExcelJS.Workbook();
  book.creator = 'Laporan Harian Proyek';
  const used = new Set();
  const sheetName = (text) => {
    const base = text.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31).trim() || 'Laporan';
    let name = base;
    for (let n = 2; used.has(name.toLowerCase()); n++) name = `${base.slice(0, 31 - String(n).length - 1)} ${n}`;
    used.add(name.toLowerCase());
    return name;
  };
  const head = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${plan.template.warna_header.slice(1)}` } }, alignment: { horizontal: 'center', vertical: 'middle', wrapText: true } };
  const inkOnHead = textOn(plan.template.warna_header);
  if (inkOnHead[0] < 100) head.font.color = { argb: 'FF0F172A' };
  const boxed = { top: { style: 'thin', color: { argb: 'FF94A3B8' } }, left: { style: 'thin', color: { argb: 'FF94A3B8' } }, bottom: { style: 'thin', color: { argb: 'FF94A3B8' } }, right: { style: 'thin', color: { argb: 'FF94A3B8' } } };
  const pure = (url) => url.slice(url.indexOf(',') + 1);

  const latest = {};
  const loadReport = reportLoader(plan.laporan);
  for (const [i, item] of plan.laporan.entries()) {
    progress(`Menyusun laporan ${i + 1} dari ${plan.laporan.length}…`);
    const d = await loadReport(i);
    const info = plan.proyek[item.id_perencanaan];
    latest[item.id_perencanaan] = d; // daftar sudah urut tanggal per proyek
    const rows = progressRows(d);
    const note = badgeNote(d.badge, d.hari_ke);
    const ws = book.addWorksheet(sheetName(`${d.tanggal.slice(5)} ${d.judul_proyek}`));
    ws.columns = [34, 14, 14, 24, 10, 10, 10].map((width) => ({ width }));
    const tableAt = [];
    const out = [];
    const push = (row, kind) => { out.push(row); if (kind) tableAt.push([out.length, kind, row.length]); };
    [[info.nama_pt], [plan.alamat_pt], [`LAPORAN HARIAN - ${d.judul_proyek}`], [],
      ['Instansi', d.nama_instansi], ['Tanggal', fmtDate(d.tanggal)], ['Hari ke', d.hari_ke],
      ...WAKTU.map(([k, label]) => [`Cuaca ${label.split(',')[0].toLowerCase()}`, d.header[k] || '-']),
      ['No. SPK', info.nomor_spk || '-'], ['No. PO', info.nomor_po || '-'], []].forEach((r) => push(r));
    push(['Pekerjaan', 'Bobot (%)', 's.d. kemarin', 'Hari ini', 'Aktual', 'Target', 'Selisih'], 'head');
    rows.forEach((r) => push([r.nama_pekerjaan, r.bobot, r.sd_kemarin, r.hari_ini, r.aktual, r.target, r.selisih], 'body'));
    push(['Total', ...progressTotal(rows)], 'total');
    if (note) { push([]); push(['Catatan', note]); }
    push([]); push(['Aktivitas hari ini'], 'title');
    lines(d.header.aktivitas_hari_ini).forEach((l, n) => push([`${n + 1}. ${l}`]));
    push([]); push(['Aktivitas hari berikutnya'], 'title');
    lines(d.header.aktivitas_besok).forEach((l, n) => push([`${n + 1}. ${l}`]));
    push([]);
    [['Total durasi (hari)', d.total_durasi], ['Tanggal mulai', fmtDate(d.tanggal_mulai)], ['Tanggal selesai', fmtDate(d.tanggal_selesai)], ['Sisa waktu (hari)', d.sisa_waktu]].forEach((r) => push(r));
    if (withKit) info.kelengkapan.forEach((k) => {
      push([]); push(['Kelengkapan proyek'], 'title');
      BAGIAN.filter((b) => k[b.key].length).forEach((b) => {
        push([b.judul, 'Jumlah', 'Satuan'], 'head');
        k[b.key].forEach((r) => push([r.nama, r.jumlah, r.satuan], 'body'));
        push([`Total ${b.judul.toLowerCase()}`, k.total[b.key]], 'total');
      });
    });
    push([]);
    push(['Pelaksana Pekerjaan', '', '', 'Pengawas Pekerjaan']); push([info.nama_pt, '', '', info.instansi]); push([]); push([]); push([]);
    push([info.nama_pelaksana || '(....................)', '', '', info.nama_pengawas || '(....................)']); push([info.jabatan_pelaksana, '', '', info.jabatan_pengawas]);
    ws.addRows(out);
    ws.getCell('A1').font = { bold: true, size: 13 };
    ws.getCell('A3').font = { bold: true, size: 12 };
    tableAt.forEach(([n, kind, width]) => {
      const row = ws.getRow(n);
      if (kind === 'title') { row.font = { bold: true }; return; }
      for (let c = 1; c <= (kind === 'head' ? width : Math.max(width, 3)); c++) {
        const cell = row.getCell(c);
        cell.border = boxed;
        if (kind === 'head') Object.assign(cell, head);
        if (kind === 'total') cell.font = { bold: true };
        if (c > 1 && typeof cell.value === 'number') cell.numFmt = '0.00';
      }
    });

    // Grafik S-Curve di sisi kanan tabel.
    const chartId = book.addImage({ base64: pure(await curveImage(d)), extension: 'jpeg' });
    ws.addImage(chartId, { tl: { col: 8, row: 1 }, ext: { width: 520, height: 227 } });

    // Foto dokumentasi, dua per baris.
    if (d.foto.length) {
      const start = ws.rowCount + 2;
      ws.getCell(`A${start}`).value = 'Dokumentasi';
      ws.getCell(`A${start}`).font = { bold: true };
      await prefetchFoto(d, progress, `Laporan ${i + 1} dari ${plan.laporan.length}`);
      for (const [n, f] of d.foto.entries()) {
        progress(`Laporan ${i + 1} dari ${plan.laporan.length}: memasukkan foto ${n + 1} dari ${d.foto.length}…`);
        const base64 = await fotoOne(f.id_foto);
        const photo = await rotatedPhoto(base64, f.rotasi);
        const rowNo = start + 1 + Math.floor(n / 2);
        ws.getRow(rowNo).height = 156;
        const maxW = 250, maxH = 190;
        const scale = Math.min(maxW / photo.w, maxH / photo.h);
        const id = book.addImage({ base64: pure(photo.data), extension: 'jpeg' });
        ws.addImage(id, { tl: { col: n % 2 ? 1.4 : 0.05, row: rowNo - 1 + 0.03 }, ext: { width: Math.round(photo.w * scale), height: Math.round(photo.h * scale) } });
      }
    }
  }

  const recap = book.addWorksheet(sheetName('Rekap S-Curve'));
  recap.columns = [34, 9, 20, 13, 12].map((width) => ({ width }));
  recap.addRow(['Proyek', 'Hari ke', 'Tanggal', 'Rencana (%)', 'Aktual (%)']).eachCell((c) => Object.assign(c, head));
  Object.values(latest).forEach((d) => d.kurva.rencana.forEach((plan_, day) => {
    const actual = day <= d.hari_ke ? d.kurva.aktual[day] : null;
    recap.addRow([d.judul_proyek, day, day ? fmtDate(addDays(d.kurva.mulai, day - 1)) : 'Awal', plan_, actual ?? '']);
  }));
  progress('Menyimpan file Excel…');
  const buffer = await book.xlsx.writeBuffer();
  return new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

/** PDF dari template kompleks: dirender sebagai HTML lalu dicetak lewat jendela cetak browser. */
async function buildTemplateDoc(plan, { withKit, progress }) {
  const tpl = plan.template_aktif;
  const logo = (await getLogo()).data;
  const docs = [];
  const loadReport = reportLoader(plan.laporan);
  for (const [i, item] of plan.laporan.entries()) {
    progress(`Menyusun laporan ${i + 1} dari ${plan.laporan.length}…`);
    const d = await loadReport(i);
    const photos = [];
    await prefetchFoto(d, progress, `Laporan ${i + 1} dari ${plan.laporan.length}`);
    for (const [n, f] of d.foto.entries()) {
      progress(`Laporan ${i + 1} dari ${plan.laporan.length}: mengambil foto ${n + 1} dari ${d.foto.length}…`);
      const base64 = await fotoOne(f.id_foto);
      photos.push(await rotatedPhoto(base64, f.rotasi));
    }
    const base = plan.proyek[item.id_perencanaan];
    const info = withKit ? base : { ...base, kelengkapan: [] };
    docs.push(fillTemplate(tpl.html, { d, info, profil: plan.profil, photos, logo }).html);
  }
  return { html: combineDocs(docs), nama: tpl.nama };
}

/* ---------- Halaman Cetak ---------- */

let lastFileUrl = '';

function showFile(box, blob, name) {
  if (lastFileUrl) URL.revokeObjectURL(lastFileUrl);
  lastFileUrl = URL.createObjectURL(blob);
  const file = new File([blob], name, { type: blob.type });
  const canShare = !!navigator.canShare?.({ files: [file] });
  box.innerHTML = `<div class="card"><h3>${icon('check-circle-fill', 'green')} File sudah jadi</h3><p class="muted">${esc(name)}</p>
    <a class="btn block" data-download href="${lastFileUrl}" download="${esc(name)}">${icon('download')} Unduh file</a>
    ${canShare ? `<button type="button" class="btn alt block" data-share>${icon('share-fill', 'blue')} Bagikan / kirim</button>` : ''}
    <p class="hint">Cetak file ini, lalu tanda tangani langsung di kertasnya.</p></div>`;
  $('[data-share]', box)?.addEventListener('click', () => navigator.share({ files: [file] }).catch(() => {}));
  box.scrollIntoView({ block: 'center' });
}

async function showTemplateResult(box, { html, nama }) {
  if (lastFileUrl) URL.revokeObjectURL(lastFileUrl);
  lastFileUrl = URL.createObjectURL(new Blob([withPrint(html, { auto: true })], { type: 'text/html' }));
  box.innerHTML = `<div class="card"><h3>${icon('check-circle-fill', 'green')} Laporan sudah jadi</h3>
    <p class="muted">Memakai template: ${esc(nama)} · <span data-pages>menghitung halaman…</span></p>
    <button type="button" class="btn block" data-print>${icon('printer-fill')} Cetak / simpan sebagai PDF</button>
    <p class="hint">Di jendela cetak, pilih <strong>Simpan sebagai PDF</strong> atau printer Anda. Atur ukuran kertas sesuai template (umumnya A4), margin <strong>Tidak ada</strong>, dan nyalakan <strong>Grafik latar belakang</strong>. Setelah dicetak, tanda tangani langsung di kertasnya.</p></div>
    <div class="tpl-preview" data-preview-box></div>`;
  $('[data-print]', box).addEventListener('click', () => { if (!window.open(lastFileUrl, '_blank')) toast('Jendela cetak diblokir browser. Izinkan pop-up lalu coba lagi.'); });
  box.scrollIntoView({ block: 'start' });
  const pages = await mountPreview($('[data-preview-box]', box), withPrint(html));
  $('[data-pages]', box).textContent = `${pages} halaman`;
}

// Data tiap laporan diminta 3 sekaligus di depan, jadi tidak menunggu satu per satu.
function reportLoader(items) {
  let active = 0;
  const waiting = [];
  const start = (item) => new Promise((resolve, reject) => {
    const go = () => { active++; api('laporan.get', { id: item.id }).then(resolve, reject).finally(() => { active--; waiting.shift()?.(); }); };
    if (active < 3) go(); else waiting.push(go);
  });
  const all = items.map(start);
  all.forEach((p) => p.catch(() => {}));
  return (i) => all[i];
}

// Foto laporan diunduh berkelompok dulu (lebih cepat di sinyal lemah), baru disusun ke file.
async function prefetchFoto(d, progress, teks) {
  let n = 0;
  await fotoFetch(d.foto.map((f) => f.id_foto), () => progress(`${teks}: mengambil foto ${++n} dari ${d.foto.length}…`));
}
async function fotoOne(id) {
  if (!fotoCache.has(id)) await fotoFetch([id]);
  const b = fotoCache.get(id);
  if (!b) throw new Error('Foto tidak bisa diambil. Periksa sinyal lalu coba lagi.');
  return b;
}

function cetakPage(view, report) {
  const today = todayIso();
  const radio = (name, value, label, checked) => `<label class="check"><input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''}> ${label}</label>`;
  view.innerHTML = `<form class="card"><div data-error></div>
    ${report ? `<div class="info-box"><strong>${esc(report.judul_proyek)}</strong><br>${fmtDate(report.tanggal)} · Hari ke-${report.hari_ke}</div>` : ''}
    <fieldset class="choice"><legend>Jenis file</legend>${radio('jenis', 'pdf', 'PDF (untuk dicetak, dengan foto)', true)}${radio('jenis', 'xlsx', 'Excel (angka dan foto)')}</fieldset>
    ${report ? '' : `<fieldset class="choice"><legend>Proyek</legend>${radio('lingkup', 'satu', 'Satu proyek', true)}${radio('lingkup', 'semua', 'Semua proyek')}</fieldset>
      <div data-picker></div>
      <fieldset class="choice"><legend>Tanggal laporan</legend>${radio('mode', 'hari', 'Satu tanggal', true)}${radio('mode', 'rentang', 'Beberapa hari')}${radio('mode', 'semua', 'Semua tanggal (semua laporan harian)')}</fieldset>
      <div class="grid2"><div data-from>${field('tanggal_dari', 'Tanggal', today, { type: 'date' })}</div><div data-to hidden>${field('tanggal_sampai', 'Sampai', today, { type: 'date' })}</div></div>`}
    <label class="check"><input type="checkbox" name="kelengkapan" checked> Sertakan Kelengkapan Proyek</label>
    <button type="submit" class="btn block">${icon('printer-fill')} Buat file</button>
    <div data-progress role="status"></div></form>
    <div data-result></div>`;
  const f = $('form', view);
  const result = $('[data-result]', view);
  let getProject = () => '';
  if (!report) {
    getProject = projectPicker($('[data-picker]', f), null);
    bindDates(f);
  }
  f.addEventListener('change', (e) => {
    if (e.target.name === 'lingkup') $('[data-picker]', f).hidden = f.lingkup.value === 'semua';
    if (e.target.name === 'mode') {
      const range = f.mode.value === 'rentang';
      $('[data-from]', f).parentElement.hidden = f.mode.value === 'semua';
      $('[data-to]', f).hidden = !range;
      $('label', $('[data-from]', f)).textContent = range ? 'Dari' : 'Tanggal';
    }
  });
  bindForm(f, async () => {
    const status = $('[data-progress]', f);
    const progress = (text) => { status.innerHTML = `<div class="info-box">${esc(text)}</div>`; };
    result.innerHTML = '';
    let request;
    if (report) request = { id_laporan: report.id };
    else {
      const one = f.lingkup.value === 'satu';
      if (one && !getProject()) throw Object.assign(new Error('Pilih proyek dari daftar, atau pilih "Semua proyek".'), { field: 'id_perencanaan' });
      request = { id_perencanaan: one ? getProject() : '', semua_tanggal: f.mode.value === 'semua', tanggal_dari: f.tanggal_dari.value, tanggal_sampai: f.mode.value === 'rentang' ? f.tanggal_sampai.value : f.tanggal_dari.value };
    }
    try {
      progress('Mengambil data…');
      const plan = await api('print.data', request);
      const pdf = f.jenis.value === 'pdf';
      if (pdf && plan.template_aktif) {
        const made = await buildTemplateDoc(plan, { withKit: f.kelengkapan.checked, progress });
        if (view.isConnected) await showTemplateResult(result, made);
        return;
      }
      const blob = await (pdf ? buildPdf : buildExcel)(plan, { withKit: f.kelengkapan.checked, progress });
      const projects = new Set(plan.laporan.map((l) => l.id_perencanaan));
      const dates = plan.laporan.map((l) => l.tanggal).sort();
      // Nama file hanya huruf, angka, titik, strip: karakter lain sering merusak unduhan di HP.
      const clean = (s) => s.replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().replace(/[\s-]+/g, '-').slice(0, 60) || 'Proyek';
      const period = dates[0] === dates.at(-1) ? dates[0] : `${dates[0]}_sd_${dates.at(-1)}`;
      const name = `Laporan-Harian_${projects.size === 1 ? clean(plan.laporan[0].judul_proyek) : 'Semua-Proyek'}_${period}.${pdf ? 'pdf' : 'xlsx'}`;
      if (!view.isConnected) return;
      showFile(result, blob, name);
      const empty = [...projects].filter((id) => !plan.proyek[id].ada_dokumen).length;
      if (empty) result.insertAdjacentHTML('afterbegin', `<div class="info-box">${icon('info-circle-fill', 'blue')} ${empty} proyek belum punya Kelengkapan Dokumen, jadi nama tanda tangannya dibiarkan kosong.</div>`);
    } finally {
      status.innerHTML = '';
    }
  });
}

App.route(/^\/cetak$/, 'Cetak Laporan', 'data', (view) => cetakPage(view, null), { guard: () => can('cetak.laporan') });
App.route(/^\/cetak\/(LAP-[\w-]+)$/, 'Cetak Laporan', 'data', async (view, id) => {
  view.innerHTML = skeleton();
  const d = await api('laporan.get', { id });
  if (view.isConnected) cetakPage(view, { ...d, id });
}, { guard: () => can('cetak.laporan') });
