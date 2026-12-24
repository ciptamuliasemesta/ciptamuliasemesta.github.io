// Pengaturan akun (nama, password, foto, mode gelap, keluar) dan Hak Akses (RBAC, Superadmin).

// Foto dipotong persegi dan dikecilkan di HP supaya kecil (±10 KB) sebelum dikirim.
function compressAvatar(file, size = 128) {
  return new Promise((resolve, reject) => {
    if (!/^image\//.test(file.type)) { reject(new Error('Pilih file gambar (JPG atau PNG).')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      canvas.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
      let q = 0.85, out = canvas.toDataURL('image/jpeg', q);
      while (out.length > 40000 && q > 0.4) { q -= 0.15; out = canvas.toDataURL('image/jpeg', q); }
      resolve(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Foto tidak bisa dibuka. Coba foto lain.')); };
    img.src = url;
  });
}

const passField = (name, label, auto) => `<div class="field"><label for="f-${name}">${label}</label>
  <div class="password"><input id="f-${name}" name="${name}" type="password" autocomplete="${auto}">
    <button type="button" class="icon-btn" data-eye aria-label="Tampilkan password" aria-pressed="false">${icon('eye-fill', 'blue')}</button></div></div>`;

function bindEyes(root) {
  $$('[data-eye]', root).forEach((btn) => btn.addEventListener('click', () => {
    const input = btn.previousElementSibling;
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', show);
    btn.innerHTML = icon(show ? 'eye-slash-fill' : 'eye-fill', 'blue');
  }));
}

App.route(/^\/akun$/, 'Pengaturan Akun', 'akun', (view) => {
  const u = store.session.user;
  const id = u.id_user;
  view.innerHTML = `
    <div class="card akun-head">
      <div class="avatar besar" data-av></div>
      <div><h3 data-nama>${esc(u.nama_lengkap)}</h3><div class="muted">${esc(u.role)} · ${esc(u.username)}</div></div>
      <div class="actions" style="grid-column:1/-1">
        <label class="btn alt">${icon('camera-fill', 'blue')} Pilih foto<input type="file" accept="image/*" class="visually-hidden" data-foto></label>
        <button type="button" class="btn alt danger" data-hapus-foto>${icon('trash-fill')} Hapus foto</button></div>
      <div data-av-error style="grid-column:1/-1"></div>
    </div>

    <h2>Nama</h2>
    <form class="card" data-f-nama><div data-error></div>
      ${field('nama_lengkap', 'Nama lengkap', u.nama_lengkap, { attrs: 'maxlength="80" autocomplete="name"' })}
      <button type="submit" class="btn block">Simpan nama</button></form>

    <h2>Ganti password</h2>
    <form class="card" data-f-pass><div data-error></div>
      ${passField('lama', 'Password saat ini', 'current-password')}
      ${passField('baru', 'Password baru', 'new-password')}
      ${passField('ulang', 'Ulangi password baru', 'new-password')}
      <div class="hint">Minimal 8 karakter. Perangkat lain akan diminta masuk lagi.</div>
      <button type="submit" class="btn block">Ganti password</button></form>

    <h2>Lupa password baru?</h2>
    <form class="card" data-f-reset><div data-error></div>
      <p class="muted">Mengembalikan password ke <strong>user123</strong>. Segera ganti lagi dengan password yang hanya Anda yang tahu.</p>
      ${passField('lama', 'Password saat ini', 'current-password')}
      <button type="submit" class="btn alt block">Kembalikan ke user123</button></form>`;

  bindEyes(view);
  const av = $('[data-av]', view);
  const showAv = () => { paintAvatar(av, store.session.user, avatarCache.get(id).data, true); paintAccount(); $('[data-hapus-foto]', view).hidden = !avatarCache.get(id).data; };
  showAv();

  $('[data-foto]', view).addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    const box = $('[data-av-error]', view);
    box.innerHTML = '';
    if (!file) return;
    try {
      const data = await compressAvatar(file);
      const saved = await api('akun.avatar.save', { data });
      avatarCache.set(id, { versi: saved.versi, data: saved.data });
      showAv();
      toast('Foto profil disimpan.');
    } catch (err) { box.innerHTML = errorBox(err.message); }
  });
  $('[data-hapus-foto]', view).addEventListener('click', async () => {
    try { await api('akun.avatar.delete'); avatarCache.set(id, { versi: '', data: '' }); showAv(); toast('Foto profil dihapus.'); }
    catch (err) { $('[data-av-error]', view).innerHTML = errorBox(err.message); }
  });

  const fNama = $('[data-f-nama]', view);
  bindForm(fNama, async () => {
    const user = await api('akun.nama', { nama_lengkap: fNama.nama_lengkap.value });
    store.session = { ...store.session, user };
    $('[data-nama]', view).textContent = user.nama_lengkap;
    showAv();
    toast('Nama disimpan.');
  });

  const fPass = $('[data-f-pass]', view);
  bindForm(fPass, async () => {
    if (fPass.baru.value !== fPass.ulang.value) throw Object.assign(new Error('Password baru dan pengulangannya belum sama.'), { field: 'ulang' });
    await api('akun.password', { lama: fPass.lama.value, baru: fPass.baru.value });
    fPass.reset();
    toast('Password diganti.');
  });

  const fReset = $('[data-f-reset]', view);
  bindForm(fReset, async () => {
    if (!(await confirmSheet('Kembalikan password?', 'Password akan menjadi user123 dan perangkat lain harus masuk lagi.', 'Ya, kembalikan'))) return;
    await api('akun.reset', { lama: fReset.lama.value });
    fReset.reset();
    toast('Password sekarang user123. Segera ganti password.');
  });

});

/* ---------- Hak Akses (RBAC) ---------- */

App.route(/^\/rbac$/, 'Hak Akses', 'lainnya', async (view) => {
  view.innerHTML = skeleton();
  const data = await api('rbac.get');
  if (!view.isConnected) return;
  const ROLES = ['Manajer Proyek', 'Pengguna'];
  const groups = [...new Set(data.izin.map((i) => i.grup))];
  const cell = (r, k, on) => `<td><input type="checkbox" data-role="${esc(r)}" data-izin="${esc(k)}" ${on ? 'checked' : ''} aria-label="${esc(r)}"></td>`;
  view.innerHTML = `<div class="info-box">${icon('shield-lock-fill', 'blue')} Atur apa saja yang boleh dilakukan tiap jenis pengguna. Perubahan berlaku segera setelah disimpan. Superadmin selalu boleh semuanya.</div>
    <form class="card"><div data-error></div><div class="scroll-x"><table class="rbac"><thead><tr><th scope="col">Izin</th>${ROLES.map((r) => `<th scope="col">${esc(r)}</th>`).join('')}<th scope="col">Superadmin</th></tr></thead><tbody>
      ${groups.map((g) => `<tr class="grup"><th colspan="4" scope="colgroup">${esc(g)}</th></tr>` + data.izin.filter((i) => i.grup === g).map((i) => `<tr><th scope="row">${esc(i.label)}</th>
        ${ROLES.map((r) => cell(r, i.kunci, (data.matriks[r] || []).includes(i.kunci))).join('')}<td><input type="checkbox" checked disabled aria-label="Superadmin"></td></tr>`).join('')).join('')}</tbody></table></div>
      <p class="muted">Pengelolaan user, hak akses, Google Drive, template, profil perusahaan, dan audit log hanya untuk Superadmin.</p>
      <div class="actions"><button type="button" class="btn alt" data-bawaan>Kembalikan ke bawaan</button><button type="submit" class="btn">Simpan hak akses</button></div></form>`;
  const form = $('form', view);
  const apply = (matrix) => $$('input[data-izin]', form).forEach((c) => { c.checked = (matrix[c.dataset.role] || []).includes(c.dataset.izin); });
  $('[data-bawaan]', form).addEventListener('click', () => { apply(data.bawaan); toast('Sudah dikembalikan ke bawaan. Tekan Simpan untuk menerapkan.'); });
  bindForm(form, async () => {
    const matriks = Object.fromEntries(ROLES.map((r) => [r, $$(`input[data-role="${CSS.escape(r)}"]:checked`, form).map((c) => c.dataset.izin)]));
    await api('rbac.save', { matriks });
    toast('Hak akses disimpan.');
  });
}, { guard: isSA });
