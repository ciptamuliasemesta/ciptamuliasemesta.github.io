// Atur foto sebelum diunggah: putar, potong (pilih bentuk bingkai), perbesar/perkecil, geser bebas, dan "Muat".
// Gambar digambar di canvas; hasilnya dikecilkan lagi (maks. 1024 px, ±100 KB) supaya unggahan tetap cepat.

const FE_RASIO = [
  { id: 'asli', label: 'Asli' }, { id: '4:3', label: '4:3', r: 4 / 3 }, { id: '3:4', label: '3:4', r: 3 / 4 },
  { id: '1:1', label: '1:1', r: 1 }, { id: '16:9', label: '16:9', r: 16 / 9 }, { id: 'bebas', label: 'Bebas' }
];

// Membuka editor. Mengembalikan dataURL JPEG baru, atau null bila dibatalkan.
function aturFoto(sumber, rotasiAwal = 0) {
  const fit = { crop: fiturFoto('crop'), zoom: fiturFoto('zoom'), bebas: fiturFoto('bebas') };
  return new Promise((selesai) => {
    const root = document.createElement('div');
    root.className = 'fe';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', 'Atur foto');
    root.innerHTML = `
      <header><button type="button" class="btn alt" data-batal>${icon('x-lg', 'red')} Batal</button><strong>Atur foto</strong><button type="button" class="btn" data-ok>${icon('check-lg')} Pakai</button></header>
      <div class="fe-stage"><canvas></canvas><div class="fe-muat" data-load>Memuat foto…</div></div>
      <p class="hint fe-hint" data-hint>&nbsp;</p>
      <div class="fe-tools">
        ${fit.crop ? `<div class="fe-row" role="radiogroup" aria-label="Bentuk bingkai">${FE_RASIO.filter((r) => r.id !== 'bebas' || fit.bebas).map((r) => `<button type="button" class="chip" role="radio" data-rasio="${r.id}" aria-checked="false">${r.label}</button>`).join('')}</div>` : ''}
        ${fit.zoom ? `<div class="fe-row fe-zoom"><button type="button" class="icon-btn" data-zm="-1" aria-label="Perkecil">${icon('zoom-out', 'blue')}</button>
          <input type="range" min="0" max="100" value="50" step="1" data-slider aria-label="Perbesar atau perkecil"><button type="button" class="icon-btn" data-zm="1" aria-label="Perbesar">${icon('zoom-in', 'blue')}</button><span data-persen class="muted"></span></div>` : ''}
        <div class="fe-row">
          <button type="button" class="btn alt" data-rot="-90" aria-label="Putar ke kiri">${icon('arrow-counterclockwise', 'blue')} Kiri</button>
          <button type="button" class="btn alt" data-rot="90" aria-label="Putar ke kanan">${icon('arrow-clockwise', 'blue')} Kanan</button>
          ${fit.bebas ? `<button type="button" class="btn alt" data-mode="muat" aria-label="Muat semua foto di dalam bingkai">${icon('arrows-angle-contract', 'green')} Muat</button><button type="button" class="btn alt" data-mode="isi" aria-label="Isi penuh bingkai">${icon('arrows-angle-expand', 'purple')} Isi</button>` : ''}
          <button type="button" class="btn alt" data-reset>${icon('arrow-repeat', 'orange')} Ulangi</button>
        </div>
      </div>`;
    document.body.append(root);
    document.body.classList.add('fe-open');
    const canvas = $('canvas', root), ctx = canvas.getContext('2d');
    const stage = $('.fe-stage', root);
    const S = { img: null, iw: 0, ih: 0, rot: ((rotasiAwal % 360) + 360) % 360, rasio: 'asli', F: { x: 0, y: 0, w: 0, h: 0 }, cx: 0, cy: 0, s: 1, sw: 0, sh: 0, dpr: 1 };
    const hint = $('[data-hint]', root);
    const dims = () => (S.rot % 180 ? [S.ih, S.iw] : [S.iw, S.ih]);
    const scales = () => { const [rw, rh] = dims(); return { cover: Math.max(S.F.w / rw, S.F.h / rh), fit: Math.min(S.F.w / rw, S.F.h / rh) }; };
    const sMin = () => scales().fit * 0.4, sMax = () => scales().cover * 6;

    function setFrame() {
      const [rw, rh] = dims();
      const pad = 14, aw = S.sw - pad * 2, ah = S.sh - pad * 2;
      const meta = FE_RASIO.find((r) => r.id === S.rasio);
      if (S.rasio === 'bebas') {
        if (!S.F.w || S.bebasBaru) { S.bebasBaru = false; const k = Math.min(aw / rw, ah / rh); S.F = { x: (S.sw - rw * k) / 2, y: (S.sh - rh * k) / 2, w: rw * k, h: rh * k }; }
        return;
      }
      const r = meta.r || rw / rh;
      let w = aw, h = w / r;
      if (h > ah) { h = ah; w = h * r; }
      S.F = { x: (S.sw - w) / 2, y: (S.sh - h) / 2, w, h };
    }
    function mode(m) {
      const sc = scales();
      S.s = m === 'muat' ? sc.fit : sc.cover;
      S.cx = S.F.x + S.F.w / 2; S.cy = S.F.y + S.F.h / 2;
      sync(); draw();
    }
    function sync() {
      const sl = $('[data-slider]', root);
      if (sl) { const lo = Math.log(sMin()), hi = Math.log(sMax()); sl.value = Math.round((Math.log(S.s) - lo) / (hi - lo) * 100); }
      const pc = $('[data-persen]', root);
      if (pc) pc.textContent = `${Math.round(S.s / scales().cover * 100)}%`;
      $$('[data-rasio]', root).forEach((b) => b.setAttribute('aria-checked', b.dataset.rasio === S.rasio));
    }
    function paint(c, x, scale, offX, offY) {
      c.save();
      c.setTransform(scale, 0, 0, scale, offX, offY);
      c.translate(S.cx, S.cy); c.rotate(S.rot * Math.PI / 180); c.scale(S.s, S.s);
      c.drawImage(S.img, -S.iw / 2, -S.ih / 2);
      c.restore();
    }
    function draw() {
      if (!S.img) return;
      const c = ctx, { F } = S;
      c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      c.fillStyle = '#0f172a'; c.fillRect(0, 0, S.sw, S.sh);
      c.fillStyle = '#fff'; c.fillRect(F.x, F.y, F.w, F.h);
      paint(c, null, S.dpr, 0, 0);
      c.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
      // Bagian di luar bingkai digelapkan; bagian dalam bingkai berlatar putih (area kosong tetap putih saat dicetak).
      c.fillStyle = 'rgba(15,23,42,.62)';
      c.beginPath(); c.rect(0, 0, S.sw, S.sh); c.rect(F.x, F.y, F.w, F.h); c.fill('evenodd');
      c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(F.x, F.y, F.w, F.h);
      c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = 1; c.beginPath();
      for (const t of [1 / 3, 2 / 3]) { c.moveTo(F.x + F.w * t, F.y); c.lineTo(F.x + F.w * t, F.y + F.h); c.moveTo(F.x, F.y + F.h * t); c.lineTo(F.x + F.w, F.y + F.h * t); }
      c.stroke();
      if (S.rasio === 'bebas') { c.fillStyle = '#fff'; for (const [hx, hy] of [[F.x, F.y], [F.x + F.w, F.y], [F.x, F.y + F.h], [F.x + F.w, F.y + F.h]]) { c.beginPath(); c.arc(hx, hy, 9, 0, 7); c.fill(); } }
    }
    function resize() {
      const r = stage.getBoundingClientRect();
      S.dpr = Math.min(window.devicePixelRatio || 1, 2);
      S.sw = r.width; S.sh = r.height;
      canvas.width = Math.round(r.width * S.dpr); canvas.height = Math.round(r.height * S.dpr);
      canvas.style.width = `${r.width}px`; canvas.style.height = `${r.height}px`;
    }

    // ---- gerakan: geser, cubit, roda mouse, tarik sudut (mode Bebas) ----
    const ptrs = new Map();
    let gest = null;
    const pos = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const sudut = (p) => {
      if (S.rasio !== 'bebas') return null;
      const { F } = S;
      for (const [nx, ny, kx, ky] of [[F.x, F.y, 'l', 't'], [F.x + F.w, F.y, 'r', 't'], [F.x, F.y + F.h, 'l', 'b'], [F.x + F.w, F.y + F.h, 'r', 'b']]) if (Math.hypot(p.x - nx, p.y - ny) < 28) return [kx, ky];
      return null;
    };
    const zoomDi = (factor, titik) => {
      const ns = Math.min(Math.max(S.s * factor, sMin()), sMax());
      const k = ns / S.s;
      S.cx = titik.x - (titik.x - S.cx) * k; S.cy = titik.y - (titik.y - S.cy) * k; S.s = ns;
    };
    canvas.addEventListener('pointerdown', (e) => {
      canvas.setPointerCapture(e.pointerId);
      ptrs.set(e.pointerId, pos(e));
      if (ptrs.size === 1) { const p = pos(e), sd = sudut(p); gest = sd ? { t: 'sudut', sd } : { t: 'geser', last: p }; }
      else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; gest = { t: 'cubit', d: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; }
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!ptrs.has(e.pointerId)) return;
      const p = pos(e); ptrs.set(e.pointerId, p);
      if (gest?.t === 'geser' && ptrs.size === 1) { S.cx += p.x - gest.last.x; S.cy += p.y - gest.last.y; gest.last = p; }
      else if (gest?.t === 'cubit' && ptrs.size === 2 && fit.zoom) {
        const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        zoomDi(d / gest.d, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }); gest.d = d;
      } else if (gest?.t === 'sudut') {
        const { F } = S, [kx, ky] = gest.sd, min = 60;
        let { x, y, w, h } = F;
        if (kx === 'l') { const nx = Math.min(Math.max(p.x, 4), x + w - min); w += x - nx; x = nx; } else w = Math.min(Math.max(p.x - x, min), S.sw - 4 - x);
        if (ky === 't') { const ny = Math.min(Math.max(p.y, 4), y + h - min); h += y - ny; y = ny; } else h = Math.min(Math.max(p.y - y, min), S.sh - 4 - y);
        S.F = { x, y, w, h };
      }
      sync(); draw();
    });
    const lepas = (e) => { ptrs.delete(e.pointerId); gest = ptrs.size === 1 ? { t: 'geser', last: [...ptrs.values()][0] } : null; };
    canvas.addEventListener('pointerup', lepas); canvas.addEventListener('pointercancel', lepas);
    canvas.addEventListener('wheel', (e) => { if (!fit.zoom) return; e.preventDefault(); zoomDi(e.deltaY < 0 ? 1.1 : 1 / 1.1, pos(e)); sync(); draw(); }, { passive: false });

    // ---- tombol ----
    function tutup(hasil) { document.body.classList.remove('fe-open'); window.removeEventListener('resize', onResize); root.remove(); S.img?.close?.(); selesai(hasil); }
    function onResize() { resize(); setFrame(); mode('isi'); }
    window.addEventListener('resize', onResize);
    root.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(null); });
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.matches('[data-batal]')) return tutup(null);
      if (b.matches('[data-rot]')) { S.rot = (S.rot + Number(b.dataset.rot) + 360) % 360; if (S.rasio === 'asli') { setFrame(); } else if (S.rasio === 'bebas') { S.bebasBaru = true; setFrame(); } mode('isi'); }
      else if (b.matches('[data-rasio]')) { S.rasio = b.dataset.rasio; if (S.rasio === 'bebas') S.bebasBaru = true; setFrame(); mode('isi'); }
      else if (b.matches('[data-mode]')) mode(b.dataset.mode);
      else if (b.matches('[data-reset]')) { S.rot = 0; S.rasio = 'asli'; setFrame(); mode('isi'); }
      else if (b.matches('[data-zm]')) { zoomDi(Number(b.dataset.zm) > 0 ? 1.15 : 1 / 1.15, { x: S.F.x + S.F.w / 2, y: S.F.y + S.F.h / 2 }); sync(); draw(); }
      else if (b.matches('[data-ok]')) {
        b.disabled = true;
        try { tutup(await hasilFoto()); } catch (err) { b.disabled = false; hint.textContent = err.message; }
      }
    });
    $('[data-slider]', root)?.addEventListener('input', (e) => {
      const lo = Math.log(sMin()), hi = Math.log(sMax()), ns = Math.exp(lo + (hi - lo) * Number(e.target.value) / 100);
      zoomDi(ns / S.s, { x: S.F.x + S.F.w / 2, y: S.F.y + S.F.h / 2 }); sync(); draw();
    });

    // Hasil akhir: isi bingkai saja, sisi terpanjang 1024 px, berlatar putih, lalu dikecilkan sampai ≤ MAX_BYTES.
    async function hasilFoto() {
      const k0 = 1024 / Math.max(S.F.w, S.F.h);
      const out = document.createElement('canvas');
      for (const [side, q] of [[1024, 0.8], [1024, 0.65], [800, 0.6], [640, 0.5]]) {
        const k = side / Math.max(S.F.w, S.F.h);
        out.width = Math.max(1, Math.round(S.F.w * k)); out.height = Math.max(1, Math.round(S.F.h * k));
        const c = out.getContext('2d');
        c.fillStyle = '#fff'; c.fillRect(0, 0, out.width, out.height);
        paint(c, null, k, -S.F.x * k, -S.F.y * k);
        const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', q));
        if (blob && blob.size <= MAX_BYTES) return await new Promise((ok, no) => { const fr = new FileReader(); fr.onload = () => ok(fr.result); fr.onerror = no; fr.readAsDataURL(blob); });
      }
      void k0;
      throw new Error('Hasil masih terlalu besar. Perkecil bingkai lalu coba lagi.');
    }

    // ---- muat gambar (berkas asli bila ada, supaya perbesaran tetap tajam) ----
    (async () => {
      try {
        if (sumber instanceof Blob) { try { S.img = await createImageBitmap(sumber); } catch { S.img = await muatGambar(URL.createObjectURL(sumber)); } }
        else S.img = await muatGambar(sumber);
        S.iw = S.img.width || S.img.naturalWidth; S.ih = S.img.height || S.img.naturalHeight;
        $('[data-load]', root).remove();
        resize(); setFrame(); mode('isi');
        hint.textContent = fit.zoom ? 'Geser foto dengan jari. Cubit untuk zoom.' : 'Geser foto dengan jari.';
        $('[data-ok]', root).focus();
      } catch { hint.textContent = 'Foto tidak bisa dibuka.'; }
    })();
    function muatGambar(url) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; }); }
  });
}

// ---- Halaman pengaturan (Superadmin) ----
App.route(/^\/pengaturan\/foto$/, 'Pengaturan Edit Foto', 'lainnya', async (view) => {
  view.innerHTML = skeleton();
  const d = await api('pengaturan.foto.get');
  if (!view.isConnected) return;
  const sw = (nama, judul, ket, on) => `<label class="switch"><input type="checkbox" name="${nama}" ${on ? 'checked' : ''}><span class="track"></span><span><strong>${judul}</strong><span class="muted block">${ket}</span></span></label>`;
  view.innerHTML = `<div class="info-box">${icon('crop', 'orange')} Atur fitur edit foto saat petugas mengunggah foto laporan. Memutar foto selalu tersedia.</div>
    <form class="card"><div data-error></div>
      ${sw('edit_foto', 'Fitur edit foto', 'Tombol Atur foto muncul di setiap foto yang belum diunggah.', d.master)}
      <div data-sub class="sub-switch">
        ${sw('edit_foto_crop', 'Potong foto', 'Pilih bentuk bingkai: Asli, 4:3, 3:4, 1:1, 16:9.', d.opsi_crop)}
        ${sw('edit_foto_zoom', 'Perbesar dan perkecil', 'Tombol plus minus, penggeser, dan cubit dengan dua jari.', d.opsi_zoom)}
        ${sw('edit_foto_bebas', 'Atur bebas', 'Geser foto, tarik sudut bingkai, dan tombol Muat agar foto tidak terpotong.', d.opsi_bebas)}
      </div>
      <div class="actions"><button type="submit" class="btn">Simpan</button></div></form>`;
  const form = $('form', view), sub = $('[data-sub]', form), master = form.elements.edit_foto;
  const cek = () => { sub.classList.toggle('mati', !master.checked); $$('input', sub).forEach((i) => { i.disabled = !master.checked; }); };
  master.addEventListener('change', cek); cek();
  bindForm(form, async () => {
    const e = form.elements;
    const r = await api('pengaturan.foto.save', { edit_foto: e.edit_foto.checked, edit_foto_crop: e.edit_foto_crop.checked, edit_foto_zoom: e.edit_foto_zoom.checked, edit_foto_bebas: e.edit_foto_bebas.checked });
    if (store.session) store.session = { ...store.session, fitur: r };
    toast('Pengaturan edit foto disimpan.');
  });
}, { guard: isSA });

/* ---------- Pratinjau Dokumentasi di form laporan ---------- */
// Pratinjau memakai template yang sedang aktif (sama dengan hasil cetak) dan foto yang ada sekarang,
// termasuk yang belum diunggah. Hanya bagian DOCUMENTATION yang ditampilkan.

const dokFotoCache = new Map();
async function dokFoto(src, rotasi) {
  const key = `${rotasi}:${src.length}:${src.slice(-40)}`;
  if (!dokFotoCache.has(key)) dokFotoCache.set(key, rotatedPhoto(src.split(',')[1], rotasi || 0));
  return dokFotoCache.get(key);
}

let dokTema = null; // { projectId, promise }
function dokBahan(idProyek) {
  if (dokTema?.id !== idProyek) {
    dokTema = {
      id: idProyek,
      promise: Promise.all([api('laporan.tema', { id_perencanaan: idProyek }), getLogo(), api('template.get')])
        .then(([tema, logo, std]) => ({ ...tema, logo: logo.data, std }))
        .catch((err) => { dokTema = null; throw err; })
    };
  }
  return dokTema.promise;
}

/** Tampilkan hanya bagian DOCUMENTATION dari hasil template. Mengembalikan jumlah halaman lanjutan. */
function mountDokFrame(box, html, { penuh = false } = {}) {
  return new Promise((resolve) => {
    box.innerHTML = '<div class="dok-frame"><iframe title="Pratinjau dokumentasi" sandbox="allow-same-origin"></iframe></div>';
    const wrap = $('.dok-frame', box), frame = $('iframe', wrap);
    const PAGE_W = 840;
    frame.style.width = `${PAGE_W}px`;
    frame.addEventListener('load', () => {
      const doc = frame.contentDocument;
      const root = doc.documentElement;
      const hdr = doc.querySelector('.doc-hdr')
        || [...doc.body.querySelectorAll('*')].find((el) => !el.children.length && /^(documentation|dokumentasi)$/i.test(el.textContent.trim()));
      const page = hdr?.closest('.halaman') || null;
      const full = Math.max(root.scrollHeight, doc.body?.scrollHeight || 0);
      const top = hdr ? hdr.getBoundingClientRect().top + doc.defaultView.scrollY : 0;
      const bottom = page ? page.getBoundingClientRect().bottom + doc.defaultView.scrollY : full;
      const scale = penuh ? 1 : Math.min(1, wrap.clientWidth / PAGE_W);
      frame.style.height = `${full}px`;
      frame.style.transform = `translateY(${-top * scale}px) scale(${scale})`;
      wrap.style.height = `${Math.ceil((bottom - top) * scale)}px`;
      if (penuh) { wrap.style.width = `${PAGE_W}px`; }
      const sisa = page ? [...doc.querySelectorAll('.halaman')].filter((el) => el !== page && el.getBoundingClientRect().top > bottom - 2).length : 0;
      resolve(sisa);
    }, { once: true });
    frame.srcdoc = html;
  });
}

/** Tampilan standar (tanpa template khusus): meniru kisi foto pada PDF standar. */
function dokStandar(box, std, photos) {
  const [pw] = paperSize(std);
  const lebar = pw * 10 - (std.margin_kiri + std.margin_kanan) * 10;
  const kolom = lebar >= 150 ? 3 : 2;
  box.innerHTML = `<div class="dok-std" style="--kolom:${kolom}"><div class="dok-std-h">Dokumentasi</div><div class="dok-std-g">
    ${photos.map((p, i) => `<div class="dok-std-c"><img src="${p.data}" alt="Foto ${i + 1}"></div>`).join('')}</div></div>`;
}

function dokPreviewFor(get) {
  let timer = 0, seq = 0;
  async function jalan() {
    const { box, data, form, rows, existing, queue } = get();
    if (!box || !box.isConnected || $('[data-step="3"]', form).hidden) return;
    const mine = ++seq;
    const list = [...existing.filter((f) => f.src), ...queue.filter((q) => q.src)];
    const menunggu = existing.length - existing.filter((f) => f.src).length;
    if (!list.length) {
      box.innerHTML = `<p class="muted">${icon('image', 'gray')} ${menunggu ? 'Memuat foto…' : 'Belum ada foto. Pilih foto di atas, pratinjau muncul di sini.'}</p>`;
      return;
    }
    if (!box.firstElementChild || box.dataset.siap !== '1') box.innerHTML = `<div class="hint">Menyiapkan pratinjau…</div>`;
    try {
      const [bahan, photos] = await Promise.all([dokBahan(data.id_perencanaan), Promise.all(list.map((f) => dokFoto(f.src, f.rotasi)))]);
      if (mine !== seq || !box.isConnected) return;
      const tpl = bahan.template_aktif;
      const head = tpl ? `${icon('layout-text-window-reverse', 'purple')} Memakai template: <strong>${esc(tpl.nama)}</strong>` : `${icon('file-earmark-pdf', 'red')} Memakai tampilan standar`;
      const catatan = menunggu ? `<div class="hint">${menunggu} foto lama masih dimuat…</div>` : '';
      box.innerHTML = `<div class="hint dok-head">${head} · ${photos.length} foto</div>${catatan}<div data-dokbox></div><div data-dokinfo></div>`;
      box.dataset.siap = '1';
      const inner = $('[data-dokbox]', box);
      if (!tpl) { dokStandar(inner, bahan.std, photos); return; }
      const d = {
        judul_proyek: data.judul_proyek, nama_instansi: data.nama_instansi, tanggal: data.tanggal, hari_ke: data.hari_ke, total_durasi: data.total_durasi,
        tanggal_mulai: data.tanggal_mulai, tanggal_selesai: data.tanggal_selesai, sisa_waktu: data.sisa_waktu, badge: {},
        header: Object.fromEntries(['cuaca_pagi', 'cuaca_siang', 'cuaca_malam', 'aktivitas_hari_ini', 'aktivitas_besok'].map((k) => [k, form.elements[k]?.value ?? ''])),
        rows: rows.map((r) => ({ id_item: r.id_item, nama_pekerjaan: r.nama_pekerjaan, bobot: r.bobot, sd_kemarin: r.sd_kemarin, hari_ini: r.hari_ini, target: r.target })),
        kurva: data.kurva, foto: []
      };
      const html = withPrint(fillTemplate(tpl.html, { d, info: bahan.info, profil: bahan.profil, photos, logo: bahan.logo }).html);
      const sisa = await mountDokFrame(inner, html);
      if (mine !== seq) return;
      $('[data-dokinfo]', box).innerHTML = `${sisa ? `<div class="hint">${icon('files', 'blue')} Foto lanjutan ada di ${sisa} halaman berikutnya (tidak ditampilkan di sini).</div>` : ''}
        <button type="button" class="btn alt block" data-dokfull>${icon('arrows-fullscreen', 'blue')} Lihat ukuran penuh</button>`;
      $('[data-dokfull]', box).addEventListener('click', () => dokPenuh(html));
    } catch (err) {
      if (mine === seq && box.isConnected) box.innerHTML = errorBox(`Pratinjau tidak bisa dibuat: ${err.message}`);
    }
  }
  return { soon() { clearTimeout(timer); timer = setTimeout(jalan, 300); } };
}

async function dokPenuh(html) {
  const root = document.createElement('div');
  root.className = 'fe dok-full';
  root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-label', 'Pratinjau dokumentasi ukuran penuh');
  root.innerHTML = `<header><button type="button" class="btn alt" data-x>${icon('x-lg', 'red')} Tutup</button><strong>Ukuran penuh</strong><span></span></header>
    <p class="hint fe-hint">Geser untuk melihat. Cubit untuk memperbesar.</p><div class="dok-scroll"><div data-b></div></div>`;
  document.body.append(root);
  document.body.classList.add('fe-open');
  const tutup = () => { document.body.classList.remove('fe-open'); root.remove(); };
  $('[data-x]', root).addEventListener('click', tutup);
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') tutup(); });
  $('[data-x]', root).focus();
  await mountDokFrame($('[data-b]', root), html, { penuh: true });
}
