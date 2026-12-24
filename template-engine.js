/**
 * Mesin template laporan: {{variabel}}, {{{mentah}}}, {{#each daftar}}, {{#if x}}...{{else}}...{{/if}}.
 * Tanpa DOM, jadi bisa diuji di Node. Variabel tidak dikenal dikosongkan dan dilaporkan.
 */
const FOTO_PADAT = 4; // lebih dari 4 foto: semua foto dimuat di halaman pertama (kolom menyesuaikan, foto mengecil)
const Desain = (() => {
  const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function parse(source) {
    const parts = String(source).split(/(\{\{\{[^{}]+\}\}\}|\{\{[^{}]+\}\})/);
    const root = { kind: 'root', body: [] };
    const stack = [{ node: root, branch: root.body }];
    const top = () => stack[stack.length - 1];
    parts.forEach((part, i) => {
      if (i % 2 === 0) { if (part) top().branch.push({ kind: 'text', text: part }); return; }
      const raw = part.startsWith('{{{');
      const tag = part.slice(raw ? 3 : 2, raw ? -3 : -2).trim();
      let m;
      if ((m = /^#(each|if)\s+(\S+)$/.exec(tag))) {
        const node = { kind: m[1], name: m[2], body: [], other: [] };
        top().branch.push(node);
        stack.push({ node, branch: node.body });
      } else if (tag === 'else') {
        const t = top();
        if (t.node.kind !== 'if' || t.branch === t.node.other) throw new Error('Ada {{else}} yang tidak berada di dalam {{#if ...}}.');
        t.branch = t.node.other;
      } else if ((m = /^\/(each|if)$/.exec(tag))) {
        const t = top();
        if (t.node.kind !== m[1]) throw new Error(t.node.kind === 'root' ? `Ada {{/${m[1]}}} yang tidak punya pembuka {{#${m[1]} ...}}.` : `{{#${t.node.kind} ${t.node.name}}} harus ditutup dengan {{/${t.node.kind}}}, bukan {{/${m[1]}}}.`);
        stack.pop();
      } else if (/^[#/]/.test(tag)) {
        throw new Error(`Perintah {{${tag}}} tidak dikenal. Yang tersedia: #each, #if, else.`);
      } else {
        top().branch.push({ kind: 'var', name: tag, raw });
      }
    });
    if (stack.length > 1) {
      const n = stack[stack.length - 1].node;
      throw new Error(`{{#${n.kind} ${n.name}}} belum ditutup. Tambahkan {{/${n.kind}}}.`);
    }
    return root.body;
  }

  const truthy = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === 'string' ? v.trim() !== '' : !!v);

  function render(source, data) {
    const unknown = new Set();
    const lookup = (name, scopes) => {
      if (name === '@no') {
        for (let i = scopes.length - 1; i >= 0; i--) if (scopes[i].no !== undefined) return scopes[i].no;
        return '';
      }
      for (let i = scopes.length - 1; i >= 0; i--) {
        const s = scopes[i].item;
        if (s && typeof s === 'object' && name in s) return s[name];
      }
      unknown.add(name);
      return undefined;
    };
    const run = (nodes, scopes) => nodes.map((n) => {
      if (n.kind === 'text') return n.text;
      if (n.kind === 'var') { const v = lookup(n.name, scopes); return v === undefined || v === null ? '' : n.raw ? String(v) : escapeHtml(v); }
      if (n.kind === 'if') return run(truthy(lookup(n.name, scopes)) ? n.body : n.other, scopes);
      const list = lookup(n.name, scopes);
      return Array.isArray(list) ? list.map((item, i) => run(n.body, [...scopes, { item, no: i + 1 }])).join('') : '';
    }).join('');
    const html = run(parse(source), [{ item: data }]);
    return { html, unknown: [...unknown] };
  }

  /** Cek penulisan tanpa data: kembalikan pesan salah (atau '') dan daftar variabel yang dipakai. */
  function check(source, known) {
    try {
      const used = new Set();
      const walk = (nodes, inEach) => nodes.forEach((n) => {
        if (n.kind === 'var' && n.name !== '@no') used.add(n.name);
        if (n.kind === 'if' || n.kind === 'each') { used.add(n.name); walk(n.body, inEach || n.kind === 'each'); walk(n.other, inEach); }
      });
      walk(parse(source), false);
      return { error: '', unknown: known ? [...used].filter((u) => !known.has(u)) : [] };
    } catch (err) { return { error: err.message, unknown: [] }; }
  }

  /** Grafik S-Curve sebagai SVG; titik aktual berhenti di hari laporan. */
  function curveSvg(kurva, hariKe, color) {
    const n = Math.max(1, kurva.rencana.length - 1);
    const x = (i) => 38 + i * (315 / n);
    const y = (v) => 142 - Math.max(0, Math.min(100, v)) * 1.3;
    const poly = (arr, stroke, width) => {
      const pts = arr.map((v, i) => (v === null || v === undefined ? null : `${x(i).toFixed(1)},${y(v).toFixed(1)}`)).filter(Boolean).join(' ');
      return pts ? `<polyline fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round" points="${pts}"/>` : '';
    };
    const step = Math.max(1, Math.ceil(n / 15));
    let out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 380 155" style="width:100%;height:145px;">';
    out += '<g stroke="#d9d9d9" stroke-width="0.7">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => `<line x1="28" y1="${y(k * 10)}" x2="365" y2="${y(k * 10)}"/>`).join('') + '</g>';
    out += '<g fill="#404040" font-size="6.5" font-family="Arial,sans-serif" text-anchor="end">' + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((k) => `<text x="23" y="${y(k * 10) + 2}">${k * 10}</text>`).join('') + '</g>';
    out += '<g fill="#404040" font-size="6.5" font-family="Arial,sans-serif" text-anchor="middle">' + kurva.rencana.map((_, i) => (i % step === 0 ? `<text x="${x(i).toFixed(1)}" y="152">${i}</text>` : '')).join('') + '</g>';
    out += poly(kurva.rencana, color.rencana, 1.8);
    const actual = kurva.aktual.map((v, i) => (i <= hariKe ? v : null));
    out += poly(actual, color.aktual, 2);
    if (color.titik) out += actual.map((v, i) => (v === null || v === undefined || i === 0 ? '' : `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2" fill="${color.aktual}"/>`)).join('');
    return out + '</svg>';
  }

  /** Susun data untuk template dari satu laporan (hasil laporan.get) dan data cetak. */
  function buildContext({ d, info, profil, fmt, photos, logo }) {
    const L = (t) => String(t || '').split('\n').map((s) => s.trim()).filter(Boolean).map((teks) => ({ teks }));
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const short = (iso, yearLen) => {
      if (!iso) return '';
      const [y, m, day] = iso.split('-').map(Number);
      return `${yearLen === 2 ? String(day).padStart(2, '0') : day}-${MON[m - 1]}-${yearLen === 2 ? String(y).slice(2) : y}`;
    };
    const cents = (v) => Math.round(Number(v) * 100);
    const signed = (n) => `${n > 0 ? '+' : n < 0 ? '-' : ''}${fmt.num(Math.abs(n))}`;
    const rows = d.rows.map((r, i) => {
      const aktual = cents(r.sd_kemarin) + cents(r.hari_ini);
      const selisih = (aktual - cents(r.target)) / 100;
      return {
        no: i + 1, nama: r.nama_pekerjaan, bobot: fmt.num(r.bobot), sd_kemarin: fmt.num(r.sd_kemarin), hari_ini: fmt.num(r.hari_ini),
        aktual: fmt.num(aktual / 100), target: fmt.num(r.target), selisih: fmt.num(selisih), selisih_tanda: signed(selisih), positif: selisih > 0
      };
    });
    const sum = (k, f) => d.rows.reduce((s, r) => s + f(r), 0) / 100;
    const tAktual = d.rows.reduce((s, r) => s + cents(r.sd_kemarin) + cents(r.hari_ini), 0) / 100;
    const tTarget = sum('target', (r) => cents(r.target));
    const tSel = Math.round((tAktual - tTarget) * 100) / 100;
    const kit = (key) => (info.kelengkapan || []).flatMap((k) => k[key]).map((r) => ({ nama: r.nama, jumlah: fmt.qty(r.jumlah), satuan: r.satuan }));
    const total = (key) => fmt.qty((info.kelengkapan || []).reduce((s, k) => s + (k.total[key] || 0), 0));
    // Foto: 4 di halaman pertama + lampiran 6 per halaman. Bila foto lebih dari FOTO_PADAT, SEMUA foto masuk
    // halaman pertama (bersama tabel data dan tanda tangan): jumlah kolom menyesuaikan, foto mengecil mengisi sisa halaman.
    const padat = photos.length > FOTO_PADAT;
    const utama = padat ? photos : photos.slice(0, 4);
    const lampiran = [];
    if (!padat) for (let i = 4; i < photos.length; i += 6) lampiran.push({ kolom: 2, tinggi: 200, foto: photos.slice(i, i + 6).map((p, n) => ({ src: p.data, no: i + n + 1 })), terakhir: i + 6 >= photos.length });
    const kolomUtama = Math.max(Math.ceil(Math.sqrt(photos.length * 2.6)), 4);
    const rencanaAktual = { rencana: '#2f5597', aktual: '#ed7d31' };
    return {
      judul_proyek: d.judul_proyek, instansi: d.nama_instansi || info.instansi || '', nama_instansi: d.nama_instansi || info.instansi || '',
      tanggal: fmt.date(d.tanggal), tanggal_pendek: short(d.tanggal, 4), hari_ke: d.hari_ke, total_durasi: d.total_durasi,
      mulai: fmt.date(d.tanggal_mulai), mulai_pendek: short(d.tanggal_mulai, 2), selesai: fmt.date(d.tanggal_selesai), selesai_pendek: short(d.tanggal_selesai, 2), sisa_waktu: d.sisa_waktu,
      cuaca_pagi: d.header.cuaca_pagi || '-', cuaca_siang: d.header.cuaca_siang || '-', cuaca_malam: d.header.cuaca_malam || '-',
      aktivitas_hari_ini: L(d.header.aktivitas_hari_ini), aktivitas_besok: L(d.header.aktivitas_besok),
      catatan: fmt.note || '',
      nama_pt: profil.nama_pt || '', singkatan_pt: profil.nama_singkat || '', tagline_pt: profil.tagline || '', alamat_pt: profil.alamat_pt || '',
      telepon_pt: profil.telepon || '', email_pt: profil.email || '', website_pt: profil.website || '', npwp_pt: profil.npwp || '', nib_pt: profil.nib || '', direktur_pt: profil.direktur || '',
      logo: logo || '',
      nomor_spk: info.nomor_spk || '', tanggal_spk: fmt.date(info.tanggal_spk), nomor_po: info.nomor_po || '',
      nomor_loi: info.nomor_loi || '', tanggal_loi: fmt.date(info.tanggal_loi), nomor_spmk: info.nomor_spmk || '', tanggal_spmk: fmt.date(info.tanggal_spmk),
      pt_pelaksana: info.nama_pt || profil.nama_pt || '', nama_pelaksana: info.nama_pelaksana || '', jabatan_pelaksana: info.jabatan_pelaksana || '',
      nama_pengawas: info.nama_pengawas || '', jabatan_pengawas: info.jabatan_pengawas || '',
      nama_pelaksana_ttd: info.nama_pelaksana || '(............................)', nama_pengawas_ttd: info.nama_pengawas || '(............................)',
      pekerjaan: rows,
      total_bobot: fmt.num(sum('bobot', (r) => cents(r.bobot))), total_sd_kemarin: fmt.num(sum('', (r) => cents(r.sd_kemarin))), total_hari_ini: fmt.num(sum('', (r) => cents(r.hari_ini))),
      total_aktual: fmt.num(tAktual), total_target: fmt.num(tTarget), total_selisih: fmt.num(tSel), total_selisih_tanda: signed(tSel), total_negatif: tSel < 0,
      personel: kit('personel'), alat: kit('alat'), barang: kit('barang'), total_personel: total('personel'), total_alat: total('alat'), total_barang: total('barang'),
      foto: photos.map((p, i) => ({ src: p.data, no: i + 1 })), foto_utama: utama.map((p, i) => ({ src: p.data, no: i + 1 })), foto_padat: padat, kolom_utama: kolomUtama,
      halaman_foto: lampiran, ada_halaman_foto: lampiran.length > 0, tanpa_halaman_foto: lampiran.length === 0, jumlah_foto: photos.length, tanpa_foto: photos.length === 0,
      grafik_scurve: curveSvg(d.kurva, d.hari_ke, rencanaAktual),
      grafik_scurve_modern: curveSvg(d.kurva, d.hari_ke, { rencana: '#2563EB', aktual: '#C8102E', titik: true })
    };
  }

  return { render, check, parse, escapeHtml, curveSvg, buildContext };
})();
if (typeof module !== 'undefined') module.exports = Desain;
