// Login, Beranda, Data Master, User, Profil, Pengaturan, Lainnya, Audit Log.

App.route(/^\/login$/, 'Masuk', '', (view) => {
  view.innerHTML = `
    <form class="card" style="max-width:420px;margin:8vh auto">
      <div style="text-align:center;margin-bottom:12px">
        <img src="Logo-DRMS.png" alt="Logo DRMS" style="width:clamp(72px, 22vw, 110px);max-width:100%;height:auto;object-fit:contain;display:inline-block">
      </div>
      <h1 style="text-align:center;margin-bottom:16px;font-size:1.3rem">Daily Report Management System</h1>
      ${App.notice ? `<div class="info-box">${esc(App.notice)}</div>` : ''}
      <div data-error></div>
      ${field('username', 'Username', '', { attrs: 'autocomplete="username" autocapitalize="none"' })}
      <div class="field"><label for="f-password">Password</label>
        <div class="password"><input id="f-password" name="password" type="password" autocomplete="current-password">
          <button type="button" class="icon-btn" data-eye aria-label="Tampilkan password" aria-pressed="false">${icon('eye-fill', 'blue')}</button></div></div>
      <button type="submit" class="btn block">Masuk</button>
      <p class="muted helpdesk" data-help>Lupa password? Hubungi Superadmin.</p>
    </form>`;
  showHelpdesk($('[data-help]', view));
  App.notice = '';
  const form = $('form', view);
  $('[data-eye]', form).addEventListener('click', (e) => {
    const show = form.password.type === 'password';
    form.password.type = show ? 'text' : 'password';
    e.currentTarget.setAttribute('aria-pressed', show);
    e.currentTarget.innerHTML = icon(show ? 'eye-slash-fill' : 'eye-fill', 'blue');
  });
  bindForm(form, async () => {
    store.session = await api('auth.login', { username: form.username.value, password: form.password.value });
    syncTema(store.session.tema);
    location.hash = '#/beranda';
  });
});

// Pesan bantuan dari Pengaturan, diakhiri logo WhatsApp yang bisa diketuk.
async function showHelpdesk(box) {
  let info;
  try { info = await api('public.info'); } catch { return; } // teks bawaan tetap tampil
  const text = encodeURIComponent('Halo Admin, saya butuh bantuan masuk ke aplikasi Daily Report Management System.');
  box.innerHTML = `${esc(info.pesan_helpdesk)}${/^\d+$/.test(info.wa_admin)
    ? ` <a class="wa" href="https://wa.me/${info.wa_admin}?text=${text}" target="_blank" rel="noopener" aria-label="Hubungi admin lewat WhatsApp">${icon('whatsapp')}</a>` : ''}`;
}

const progressBar = (p) => `<div class="bar" aria-hidden="true"><i style="width:${Number(p)}%"></i></div>`;

// Beranda ada di pages-beranda.js.

const MASTERS = {
  satuan: { title: 'Satuan', label: 'Nama satuan', contoh: 'Orang, Unit, m², Zak', max: 30, icon: 'rulers', color: 'purple' },
  alatkerja: { title: 'Alat Kerja', label: 'Nama alat kerja', contoh: 'Molen, Scaffolding, Genset', max: 80, icon: 'tools', color: 'orange' },
  jenispersonel: { title: 'Jenis Personel', label: 'Nama jenis personel', contoh: 'Mandor, Tukang, Kenek, Operator', max: 60, icon: 'people-fill', color: 'teal' }
};

const menuLink = (href, name, color, text) => `<a class="card" href="${href}"><span>${icon(name, color)} ${esc(text)}</span>${icon('chevron-right', 'gray')}</a>`;

App.route(/^\/data$/, 'Data', 'data', (view) => {
  view.innerHTML = `<div class="menu">
    <h2>Proyek</h2>${menuLink('#/laporan', 'journal-text', 'blue', 'Laporan Per Judul')}${menuLink('#/dokumen', 'file-earmark-check-fill', 'green', 'Kelengkapan Dokumen')}${menuLink('#/kelengkapan', 'clipboard-check-fill', 'teal', 'Kelengkapan Proyek')}${can('cetak.laporan') ? menuLink('#/cetak', 'printer-fill', 'purple', 'Cetak Laporan') : ''}${can('perencanaan.hapus') || can('laporan.hapus') ? menuLink('#/sampah', 'recycle', 'green', 'Pulihkan Data') : ''}
    <h2>Data Master</h2>${Object.entries(MASTERS).map(([k, m]) => menuLink(`#/master/${k}`, m.icon, m.color, m.title)).join('')}${isSA() ? menuLink('#/template', 'file-earmark-ruled-fill', 'blue', 'Template Laporan') : ''}</div>`;
});

for (const [key, m] of Object.entries(MASTERS)) {
  App.route(new RegExp(`^/master/${key}$`), m.title, 'data', (view) => {
    view.innerHTML = '<div data-editor></div><div data-body></div>';
    const editor = $('[data-editor]', view);
    let reload;

    function edit(row) {
      editor.innerHTML = `<form class="card">
        <h3>${row ? 'Ubah' : 'Tambah'} ${esc(m.title)}</h3><div data-error></div>
        ${field('nama', m.label, row?.nama, { attrs: `maxlength="${m.max}"` })}
        ${row ? field('kode', 'ID', row.id, { attrs: 'readonly' }) : '<p class="hint">ID dibuat otomatis oleh sistem.</p>'}
        <div class="actions"><button type="submit" class="btn">Simpan</button><button type="button" class="btn alt" data-cancel>Batal</button></div></form>`;
      const form = $('form', editor);
      $('[data-cancel]', form).addEventListener('click', () => { editor.innerHTML = ''; });
      bindForm(form, async () => {
        await api(`${key}.save`, { id: row?.id, nama: form.nama.value });
        editor.innerHTML = '';
        toast(`${m.title} disimpan.`);
        reload();
      });
      form.scrollIntoView({ block: 'start', behavior: 'smooth' });
      form.nama.focus({ preventScroll: true });
    }

    const body = $('[data-body]', view);
    reload = listView(body, {
      action: `${key}.list`,
      placeholder: `Cari ${m.title.toLowerCase()}…`,
      empty: [`Belum ada ${m.title.toLowerCase()}.`, `Contoh: ${m.contoh}.`],
      card: (r) => `<div class="card"><div class="row"><div><h3>${esc(r.nama)}</h3><div class="muted">${esc(r.id)}</div></div>
        ${isSA() ? `<div class="row"><button type="button" class="btn alt" data-act="edit" data-id="${esc(r.id)}">Ubah</button>
          <button type="button" class="btn alt danger" data-act="del" data-id="${esc(r.id)}">Hapus</button></div>` : ''}</div></div>`,
      onClick: async (btn, row, load) => {
        if (btn.dataset.act === 'edit') edit(row);
        if (btn.dataset.act === 'del' && await confirmSheet(`Hapus ${row.nama}?`, 'Data yang dihapus tidak bisa dikembalikan.')) {
          try { await api(`${key}.delete`, { id: row.id }); toast('Data dihapus.'); load(); }
          catch (err) { toast(err.message); }
        }
      }
    });
    if (isSA()) {
      body.insertAdjacentHTML('beforeend', `<div class="sticky"><div><button type="button" class="btn block">${icon('plus-lg')} Tambah ${esc(m.title)}</button></div></div>`);
      $('.sticky button', body).addEventListener('click', () => edit(null));
    }
  });
}

App.route(/^\/user$/, 'Manajemen User', 'lainnya', (view) => {
  listView(view, {
    action: 'user.list',
    placeholder: 'Cari nama atau username…',
    empty: ['Belum ada user.', 'Tambahkan akun untuk tim Anda.'],
    addHref: '#/user/baru',
    addLabel: 'Tambah User',
    card: (u) => `<div class="card"><h3>${esc(u.nama_lengkap)}</h3>
      <div class="muted">${esc(u.username)} · ${esc(u.role)}${u.jabatan ? ' · ' + esc(u.jabatan) : ''}</div>
      <div class="muted">${u.aktif ? `${icon('check-circle-fill', 'green')} Aktif` : `${icon('slash-circle-fill', 'red')} Nonaktif`}</div>
      <div class="actions"><button type="button" class="btn alt" data-act="edit" data-id="${esc(u.id_user)}">Ubah</button>
      ${u.id_user !== store.session.user.id_user ? `<button type="button" class="btn alt danger" data-act="del" data-id="${esc(u.id_user)}">Hapus</button>` : ''}</div></div>`,
    onClick: async (btn, u, load) => {
      if (btn.dataset.act === 'edit') { App.editingUser = u; location.hash = `#/user/${u.id_user}`; }
      if (btn.dataset.act === 'del' && await confirmSheet(`Hapus user ${u.nama_lengkap}?`, 'User yang punya riwayat akan dinonaktifkan, bukan dihapus.')) {
        try { toast((await api('user.delete', { id: u.id_user })).message); load(); }
        catch (err) { toast(err.message); }
      }
    }
  });
}, { guard: isSA });

App.route(/^\/user\/([\w-]+)$/, 'Form User', 'lainnya', (view, id) => {
  const u = id === 'baru' ? null : App.editingUser;
  if (id !== 'baru' && u?.id_user !== id) { location.replace('#/user'); return; }
  view.innerHTML = `<form class="card"><div data-error></div>
    ${field('nama_lengkap', 'Nama lengkap', u?.nama_lengkap)}
    ${field('jabatan', 'Jabatan', u?.jabatan)}
    <div class="field"><label for="f-role">Role</label><select id="f-role" name="role">
      ${['Pengguna', 'Superadmin', 'Manajer Proyek'].map((r) => `<option ${u?.role === r ? 'selected' : ''}>${r}</option>`).join('')}</select></div>
    ${field('username', 'Username', u?.username, { attrs: 'autocapitalize="none" autocomplete="off"' })}
    ${field('password', 'Password', '', { type: 'password', attrs: 'autocomplete="new-password"', hint: u ? 'Kosongkan bila tidak diubah.' : 'Minimal 8 karakter.' })}
    <div class="field"><label class="row" style="justify-content:flex-start;min-height:44px"><input type="checkbox" name="aktif" ${!u || u.aktif ? 'checked' : ''}> Aktif</label></div>
    <button type="submit" class="btn block">Simpan</button></form>`;
  const f = $('form', view);
  bindForm(f, async () => {
    const saved = await api('user.save', {
      id_user: u?.id_user, nama_lengkap: f.nama_lengkap.value, jabatan: f.jabatan.value, role: f.role.value,
      username: f.username.value, password: f.password.value, aktif: f.aktif.checked
    });
    if (saved.id_user === store.session.user.id_user) store.session = { ...store.session, user: saved };
    toast('User disimpan.');
    location.hash = '#/user';
  });
}, { guard: isSA });

// Logo dikecilkan maks 600 px; PNG agar latar transparan tetap, JPEG bila masih terlalu besar.
async function resizeLogo(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => { throw new Error('File tidak dikenali sebagai gambar.'); });
    const scale = Math.min(1, 600 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL('image/png');
    if (data.length * 0.75 > 500 * 1024) {
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      data = canvas.toDataURL('image/jpeg', 0.85);
    }
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

App.route(/^\/profil$/, 'Profil Perusahaan', 'lainnya', async (view) => {
  view.innerHTML = skeleton();
  const p = await api('profil.get');
  const ro = isSA() ? '' : 'readonly';
  const ph = (t) => `placeholder="${t}"`;
  view.innerHTML = `<form><div data-error></div>
    ${isSA() ? '' : '<div class="info-box">Hanya Superadmin yang bisa mengubah profil perusahaan.</div>'}
    <h2>${icon('building-fill', 'blue')} Identitas &amp; Branding Perusahaan</h2>
    <div class="card">
      ${field('nama_pt', 'Nama PT', p.nama_pt, { attrs: ro })}
      ${field('nama_singkat', 'Nama singkatan / inisial', p.nama_singkat, { attrs: ro + ' ' + ph('Contoh: CMS'), hint: 'Boleh dikosongkan.' })}
      ${field('tagline', 'Tagline / bidang usaha', p.tagline, { attrs: ro + ' ' + ph('Contoh: Kontraktor Sipil &amp; Bangunan'), hint: 'Boleh dikosongkan.' })}
      <div class="field"><label>Logo perusahaan</label>
        <div class="plan-logo" data-logo></div>
        ${isSA() ? '<div class="actions"><label class="btn alt">' + icon('image-fill', 'blue') + ' Pilih logo<input type="file" accept="image/png,image/jpeg,image/webp" class="visually-hidden" data-logo-file></label></div><div class="hint">Tampil di Tabel Perencanaan dan laporan cetak. Otomatis dikecilkan. Logo langsung tersimpan setelah dipilih.</div>' : ''}
        <div data-logo-error></div></div></div>
    <h2>${icon('geo-alt-fill', 'red')} Alamat &amp; Kontak Kantor</h2>
    <div class="card">
      ${field('alamat_pt', 'Alamat PT', p.alamat_pt, { type: 'textarea', attrs: ro })}
      ${field('telepon', 'Nomor telepon / WhatsApp kantor', p.telepon, { type: 'tel', attrs: ro + ' inputmode="tel" ' + ph('Contoh: 021 1234567'), hint: 'Boleh dikosongkan.' })}
      ${field('email', 'Email resmi perusahaan', p.email, { type: 'email', attrs: ro + ' inputmode="email" ' + ph('kantor@perusahaan.co.id'), hint: 'Boleh dikosongkan.' })}
      ${field('website', 'Website perusahaan', p.website, { attrs: ro + ' inputmode="url" ' + ph('www.perusahaan.co.id'), hint: 'Boleh dikosongkan.' })}</div>
    <h2>${icon('file-earmark-text-fill', 'orange')} Legalitas &amp; Administrasi</h2>
    <div class="card">
      ${field('npwp', 'NPWP perusahaan', p.npwp, { attrs: ro + ' inputmode="numeric"', hint: 'Boleh dikosongkan.' })}
      ${field('nib', 'Nomor NIB / SIUJK', p.nib, { attrs: ro, hint: 'Boleh dikosongkan.' })}
      ${field('direktur', 'Nama direktur / pimpinan utama', p.direktur, { attrs: ro })}</div>
    ${isSA() ? '<button type="submit" class="btn block">Simpan profil</button>' : ''}</form>`;
  const showLogo = async () => {
    const logo = await getLogo();
    $('[data-logo]', view).innerHTML = logo.data ? `<img src="${logo.data}" alt="Logo perusahaan">` : '<span class="muted">Belum ada logo.</span>';
  };
  showLogo();
  $('[data-logo-file]', view)?.addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    const box = $('[data-logo-error]', view);
    box.innerHTML = '<div class="hint">Mengunggah logo…</div>';
    try {
      await api('profil.logo.upload', { base64: (await resizeLogo(file)).split(',')[1] });
      logoCache = null;
      box.innerHTML = '';
      toast('Logo disimpan.');
      await showLogo();
    } catch (err) { box.innerHTML = errorBox(err.message); }
  });
  if (!isSA()) return;
  const f = $('form', view);
  bindForm(f, async () => {
    await api('profil.save', Object.fromEntries(new FormData(f)));
    toast('Profil disimpan.');
  });
});

App.route(/^\/pengaturan$/, 'Pengaturan', 'lainnya', async (view) => {
  view.innerHTML = skeleton();
  const s = await api('pengaturan.get');
  if (!view.isConnected) return;
  const toggle = (name, label, hint) => `<div class="field"><label class="check"><input type="checkbox" name="${name}" ${s[name] ? 'checked' : ''}> <span>${label}</span></label><div class="hint">${hint}</div></div>`;
  view.innerHTML = `<form><div data-error></div>
    <h2>${icon('calendar-check-fill', 'blue')} Input laporan harian</h2>
    <div class="card"><div class="info-box">Laporan tanggal hari ini selalu bisa diisi. Pilihan di bawah berlaku untuk laporan baru; laporan yang sudah ada tetap bisa diubah.</div>
      ${toggle('izin_backdate', 'Boleh isi laporan susulan (backdate)', 'Untuk hari yang lupa diisi.')}
      ${toggle('izin_nextdate', 'Boleh isi laporan lebih awal (nextdate)', 'Untuk hari yang akan datang.')}</div>
    <h2>${icon('whatsapp', 'green')} Bantuan di halaman Masuk</h2>
    <div class="card">
      ${field('wa_admin', 'Nomor WhatsApp admin', s.wa_admin, { type: 'tel', attrs: 'inputmode="tel" placeholder="081234567890"', hint: 'Nomor ini bisa dilihat siapa pun yang membuka halaman Masuk. Kosongkan untuk menyembunyikan logo WhatsApp.' })}
      ${field('pesan_helpdesk', 'Pesan bantuan', s.pesan_helpdesk, { type: 'textarea', attrs: 'maxlength="200"', hint: 'Logo WhatsApp muncul di akhir pesan.' })}</div>
    <button type="submit" class="btn block">Simpan</button></form>`;
  const f = $('form', view);
  bindForm(f, async () => {
    const saved = await api('pengaturan.save', {
      wa_admin: f.wa_admin.value, pesan_helpdesk: f.pesan_helpdesk.value,
      izin_backdate: f.izin_backdate.checked, izin_nextdate: f.izin_nextdate.checked
    });
    f.wa_admin.value = saved.wa_admin;
    f.pesan_helpdesk.value = saved.pesan_helpdesk;
    toast('Pengaturan disimpan.');
  });
}, { guard: isSA });

App.route(/^\/lainnya$/, 'Lainnya', 'lainnya', (view) => {
  view.innerHTML = `<div class="menu">
    ${menuLink('#/profil', 'building-fill', 'blue', 'Profil Perusahaan')}
    ${menuLink('#/tentang', 'book-fill', 'green', 'Tentang Aplikasi')}
    ${isSA() ? menuLink('#/pengaturan', 'gear-fill', 'purple', 'Pengaturan Aplikasi') + menuLink('#/pengaturan/foto', 'crop', 'orange', 'Pengaturan Edit Foto') + menuLink('#/drive', 'google', 'green', 'Manajemen Google Drive') + menuLink('#/migrasi', 'truck', 'blue', 'Migrasi Data Sistem') + menuLink('#/user', 'person-fill-gear', 'teal', 'Manajemen User') + menuLink('#/rbac', 'shield-lock-fill', 'orange', 'Hak Akses (RBAC)') + menuLink('#/audit', 'clock-history', 'red', 'Audit Log') : ''}</div>`;
});

const ENTITAS = { perencanaan: 'Perencanaan', laporan: 'Laporan harian', nomor_dokumen: 'Kelengkapan dokumen', user: 'User', satuan: 'Satuan', alat_kerja: 'Alat kerja', jenis_personel: 'Jenis personel', profil: 'Profil', drive: 'Google Drive', kelengkapan: 'Kelengkapan proyek', template: 'Template laporan', sampah: 'Sampah' };
const AKSI = { create: `${icon('plus-circle-fill', 'green')} Tambah`, update: `${icon('pencil-fill', 'blue')} Ubah`, delete: `${icon('trash-fill', 'red')} Hapus` };

App.route(/^\/audit$/, 'Audit Log', 'lainnya', async (view) => {
  view.innerHTML = skeleton();
  const users = (await api('user.list', { pageSize: 100 })).rows;
  if (!view.isConnected) return;
  const filter = { entitas: '', id_user: '', tanggal_dari: '', tanggal_sampai: '' };
  const select = (name, label, options) => `<div class="field"><label for="f-${name}">${label}</label><select id="f-${name}" name="${name}">
    <option value="">Semua</option>${options.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('')}</select></div>`;
  const reload = listView(view, {
    action: 'auditlog.list',
    placeholder: 'Cari ringkasan atau ID…',
    empty: ['Belum ada catatan.', 'Perubahan data akan tercatat di sini.'],
    params: () => filter,
    filters: `<div class="card"><div class="grid2">${select('entitas', 'Data', Object.entries(ENTITAS))}${select('id_user', 'User', users.map((u) => [u.id_user, u.nama_lengkap]))}
      ${field('tanggal_dari', 'Dari', '', { type: 'date' })}${field('tanggal_sampai', 'Sampai', '', { type: 'date' })}</div></div>`,
    card: (r) => `<div class="card"><div class="row"><strong>${AKSI[r.action] || esc(r.action)} · ${esc(ENTITAS[r.entitas] || r.entitas)}</strong></div>
      <div>${esc(r.ringkasan)}</div><div class="muted">${fmtDate(r.waktu)} ${esc(r.waktu.slice(11, 16))} · ${esc(r.nama_user)}</div></div>`
  });
  bindDates(view);
  $$('select, input[type=date]', view).forEach((el) => el.addEventListener('change', () => {
    if (el.name) { filter[el.name] = el.value; reload(true); }
  }));
}, { guard: isSA });
