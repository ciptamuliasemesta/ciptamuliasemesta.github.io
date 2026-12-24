// Inti aplikasi: API, sesi, router, format, dan komponen bersama.
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const fmtDate = (iso) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${m[3]} ${BULAN[m[2] - 1]} ${m[1]}` : '—';
};
const fmtNum = (n) => Number(n || 0).toFixed(2).replace('.', ',');
const parseNum = (s) => {
  const t = String(s ?? '').trim().replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
};

// Bootstrap Icons berwarna; tanpa warna = ikut warna teks (mis. di tombol biru).
const icon = (name, color = '') => `<i class="bi bi-${name}${color ? ` c-${color}` : ''}" aria-hidden="true"></i>`;

// Tampilan gelap disimpan di perangkat masing-masing; bawaan: terang.
const theme = {
  get dark() { try { return localStorage.getItem('tema') === 'gelap'; } catch { return false; } },
  set dark(on) { try { localStorage.setItem('tema', on ? 'gelap' : 'terang'); } catch { /* tetap diterapkan */ } this.apply(on); },
  apply(on = this.dark) { document.documentElement.dataset.theme = on ? 'dark' : 'light'; }
};
theme.apply();
// Tema juga disimpan di akun (sheet preferensi) supaya ikut ke perangkat lain. Nilai dari server dipakai bila ada.
function syncTema(t) { if ((t === 'gelap' || t === 'terang') && theme.dark !== (t === 'gelap')) theme.dark = t === 'gelap'; }

const store = {
  get session() { try { return JSON.parse(sessionStorage.getItem('sesi')); } catch { return null; } },
  set session(v) {
    if (v) sessionStorage.setItem('sesi', JSON.stringify(v));
    else { sessionStorage.removeItem('sesi'); readCache.clear(); fotoCache.clear(); noticeAt = 0; notices = { rows: [], penyimpanan: '' }; } // keluar: buang notifikasi pengguna sebelumnya
  }
};
const role = () => store.session?.user.role;
const isSA = () => role() === 'Superadmin';
// Izin per role diatur Superadmin (RBAC); Superadmin selalu boleh. Daftar izin ikut sesi dan diperbarui di latar.
// Fitur edit foto: menyala bila Superadmin belum mematikannya (belum diketahui = menyala).
const fiturFoto = (k = 'edit_foto') => store.session?.fitur?.[k] !== false;
const can = (key) => isSA() || !!store.session?.izin?.includes(key);

const avatarCache = {
  get(id) { try { return JSON.parse(localStorage.getItem('av:' + id)) || { versi: '', data: '' }; } catch { return { versi: '', data: '' }; } },
  set(id, v) { try { localStorage.setItem('av:' + id, JSON.stringify(v)); } catch { /* tanpa cache */ } }
};
const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

// Isi tombol avatar: foto bila ada, kalau tidak inisial nama.
function paintAvatar(el, user, data, big) {
  el.innerHTML = data ? `<img src="${data}" alt="" decoding="async">` : `<span>${esc(initials(user?.nama_lengkap))}</span>`;
  el.classList.toggle('foto', !!data);
  if (big) el.classList.add('besar');
}

// Cache baca singkat (45 dtk): pindah halaman bolak-balik langsung tampil tanpa menunggu sinyal.
// Setiap tindakan yang mengubah data mengosongkan cache, jadi hasil simpan Anda sendiri selalu langsung terlihat.
// Perubahan oleh orang lain bisa tertunda paling lama sekali masa cache. Ubah READ_TTL untuk menyetelnya (0 = mati).
const READ_TTL = 45000;
const CACHE_OK = /^(dashboard\.(summary|proyek)|laporan\.(judul|hari|proyek)|perencanaan\.(list|get)|[a-z]+\.list)$/;
const NO_CLEAR = /^(auth\.|app\.init$|notif\.|laporan\.foto\.(get|many)$|print\.data$|laporan\.prepare$|[a-z]+\.get$)/;
const readCache = new Map();

function api(action, payload = {}) {
  if (!READ_TTL || !CACHE_OK.test(action)) {
    if (!NO_CLEAR.test(action)) readCache.clear();
    return apiCall(action, payload);
  }
  const key = action + JSON.stringify(payload) + (store.session?.token || '');
  const hit = readCache.get(key);
  if (hit && Date.now() - hit.at < READ_TTL) return hit.promise.then((d) => structuredClone(d));
  const promise = apiCall(action, payload);
  readCache.set(key, { at: Date.now(), promise });
  promise.catch(() => { if (readCache.get(key)?.promise === promise) readCache.delete(key); });
  return promise.then((d) => structuredClone(d));
}

// Foto diambil 4 sekaligus, 2 permintaan paralel, dan disimpan di memori agar tidak diunduh dua kali.
const fotoCache = new Map();
const fotoPut = (id, base64) => { fotoCache.set(id, base64); if (fotoCache.size > 80) fotoCache.delete(fotoCache.keys().next().value); };
async function fotoFetch(ids, onEach = () => {}) {
  const need = [];
  for (const id of ids) { if (fotoCache.has(id)) onEach(id, fotoCache.get(id)); else need.push(id); }
  const batches = [];
  for (let i = 0; i < need.length; i += 4) batches.push(need.slice(i, i + 4));
  const worker = async () => {
    for (let b = batches.shift(); b; b = batches.shift()) {
      let got = {};
      try { got = (await api('laporan.foto.many', { ids: b })).fotos; } catch { /* ditandai gagal di bawah */ }
      for (const id of b) { if (got[id]) fotoPut(id, got[id]); onEach(id, got[id] || null); }
    }
  };
  await Promise.all([worker(), worker()]);
}

async function apiCall(action, payload = {}) {
  let body;
  try {
    const res = await fetch(CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // hindari preflight CORS
      body: JSON.stringify({ action, token: store.session?.token, payload })
    });
    body = await res.json();
  } catch {
    const message = navigator.onLine ? 'Server sedang sibuk atau sinyal lemah. Tunggu sebentar lalu coba lagi.' : 'Tidak ada sinyal. Periksa internet Anda lalu coba lagi.';
    throw Object.assign(new Error(message), { code: 'NETWORK' });
  }
  if (body.ok) return body.data;
  const err = Object.assign(new Error(body.error.message), body.error);
  if (err.code === 'UNAUTHORIZED') {
    store.session = null;
    App.notice = err.message;
    location.hash = '#/login';
  }
  throw err;
}

let toastTimer;
function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 4500);
}

// Bottom sheet untuk konfirmasi.
function confirmSheet(title, message, okLabel = 'Ya, hapus') {
  const dlg = $('#sheet');
  dlg.innerHTML = `<h3>${esc(title)}</h3><p>${esc(message)}</p>
    <form method="dialog" class="actions"><button class="btn alt" value="no">Batal</button><button class="btn danger" value="yes">${esc(okLabel)}</button></form>`;
  dlg.returnValue = '';
  dlg.showModal();
  return new Promise((done) => dlg.addEventListener('close', () => done(dlg.returnValue === 'yes'), { once: true }));
}

const skeleton = () => '<div class="skeleton"></div>'.repeat(3);
const errorBox = (msg) => `<div class="error-box" role="alert">${icon('exclamation-triangle-fill', 'red')} ${esc(msg)}</div>`;

function field(name, label, value = '', { type = 'text', attrs = '', hint = '' } = {}) {
  const control = type === 'textarea'
    ? `<textarea id="f-${name}" name="${name}" ${attrs}>${esc(value)}</textarea>`
    : `<input id="f-${name}" name="${name}" type="${type}" value="${esc(value)}" ${attrs}>`;
  return `<div class="field"><label for="f-${name}">${esc(label)}</label>${control}${hint ? `<div class="hint">${esc(hint)}</div>` : ''}</div>`;
}

// Tampilkan tanggal "03 November 2026" di bawah setiap date picker (BR-10).
function bindDates(root) {
  $$('input[type="date"]', root).forEach((input) => {
    if (input.dataset.bound) return;
    input.dataset.bound = '1';
    const out = document.createElement('div');
    out.className = 'hint';
    input.after(out);
    // Di HP tidak ada tombol untuk mengosongkan tanggal, jadi tambahkan tombol "Hapus tanggal".
    let clear = null;
    if (input.hasAttribute('data-clear')) {
      clear = document.createElement('button');
      clear.type = 'button';
      clear.className = 'btn alt';
      clear.innerHTML = `${icon('x-circle-fill', 'red')} Hapus tanggal`;
      clear.addEventListener('click', () => { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); });
      out.after(clear);
    }
    const show = () => { out.textContent = input.value ? fmtDate(input.value) : ''; if (clear) clear.hidden = !input.value; };
    input.addEventListener('input', show);
    show();
  });
}

// Pasang submit: tombol loading, pesan error, dan fokus ke field bermasalah.
function bindForm(form, submit) {
  const box = $('[data-error]', form);
  form.noValidate = true;
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.submitter || $('button[type="submit"]', form);
    if (btn.disabled || form.dataset.busy) return;
    form.dataset.busy = '1';
    const label = btn.innerHTML;
    btn.disabled = true;
    btn.textContent = 'Memproses…';
    box.innerHTML = '';
    $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
    try {
      await submit();
    } catch (err) {
      box.innerHTML = errorBox(err.message);
      const bad = err.field && form.querySelector(`[name="${CSS.escape(err.field)}"]`);
      if (bad) { bad.setAttribute('aria-invalid', 'true'); bad.focus(); }
      else box.scrollIntoView({ block: 'center' });
    } finally {
      delete form.dataset.busy;
      btn.disabled = false;
      btn.innerHTML = label;
    }
  });
}

function pager({ page, pageSize, total, rows, semua }) {
  const from = (page - 1) * pageSize + 1;
  const to = from + rows.length - 1;
  return `<div class="pager">
    <label class="muted">Baris per halaman
      <select data-size>${[25, 50, 100, 'all'].map((n) => `<option value="${n}" ${(semua ? n === 'all' : n === pageSize) ? 'selected' : ''}>${n === 'all' ? 'Semua' : n}</option>`).join('')}</select>
    </label>
    <span class="muted">Menampilkan ${from}–${to} dari ${total}</span>
    <div class="row">
      <button type="button" class="btn alt" data-prev ${page <= 1 ? 'disabled' : ''}>${icon('chevron-left')} Sebelumnya</button>
      <button type="button" class="btn alt" data-next ${to >= total ? 'disabled' : ''}>Berikutnya ${icon('chevron-right')}</button>
    </div></div>`;
}

// Daftar standar: cari, pagination server (25/50/100/Semua), empty state.
function listView(view, { action, placeholder, card, empty, addHref, addLabel, onClick, filters = '', params = () => ({}) }) {
  const state = { q: '', page: 1, pageSize: 25 };
  view.innerHTML = `
    <input class="search" type="search" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}">
    ${filters}
    <div data-list></div>
    ${addHref ? `<div class="sticky"><div><a class="btn block" href="${addHref}">${icon('plus-lg')} ${esc(addLabel)}</a></div></div>` : ''}`;
  const list = $('[data-list]', view);
  let rows = [];
  let seq = 0;

  async function load() {
    const mine = ++seq;
    list.innerHTML = skeleton();
    try {
      const extra = params();
      const data = await api(action, { ...state, ...extra });
      if (mine !== seq || !list.isConnected) return;
      rows = data.rows;
      state.page = data.page;
      if (!data.total) {
        list.innerHTML = state.q || Object.values(extra).some(Boolean)
          ? `<div class="card empty"><strong>Tidak ada hasil${state.q ? ` untuk "${esc(state.q)}"` : ''}.</strong><p>Coba kata lain atau hapus filter.</p></div>`
          : `<div class="card empty"><strong>${esc(empty[0])}</strong><p>${esc(empty[1])}</p></div>`;
        return;
      }
      list.innerHTML = rows.map(card).join('') + pager(data);
    } catch (err) {
      if (mine === seq) list.innerHTML = errorBox(err.message) + '<button type="button" class="btn alt" data-retry>Coba lagi</button>';
    }
  }

  let timer;
  $('.search', view).addEventListener('input', (e) => {
    clearTimeout(timer);
    // Keyboard HP kadang mengirim 'input' tanpa perubahan saat ditutup; jangan muat ulang daftar.
    timer = setTimeout(() => { const q = e.target.value.trim(); if (q === state.q) return; state.q = q; state.page = 1; load(); }, 400);
  });
  $('.search', view).addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  list.addEventListener('change', (e) => {
    if (e.target.matches('[data-size]')) { state.pageSize = e.target.value === 'all' ? 'all' : Number(e.target.value); state.page = 1; load(); }
  });
  list.addEventListener('click', (e) => {
    const btn = e.target.closest('button, input[data-act]');
    if (!btn) return;
    if (btn.matches('[data-prev]')) { state.page--; load(); }
    else if (btn.matches('[data-next]')) { state.page++; load(); }
    else if (btn.matches('[data-retry]')) load();
    else if (onClick) onClick(btn, rows.find((r) => String(r.id ?? r.id_user) === btn.dataset.id), load);
  });
  load();
  return (reset) => { if (reset) state.page = 1; return load(); };
}

// Ganti elemen halaman agar listener lama tidak ikut.
function replaceView(old) {
  const view = old.cloneNode(false);
  view.removeAttribute('style');
  old.replaceWith(view);
  return view;
}

/* ---------- Notifikasi (lonceng kanan atas) ---------- */

let notices = { rows: [], penyimpanan: '' };
let noticeAt = 0;

function paintBell() {
  const n = notices.rows.length;
  const count = $('#bell-count');
  count.textContent = n;
  count.hidden = !n;
  $('#bell').classList.toggle('kosong', !n); // abu-abu bila tidak ada notifikasi
  $('#bell').setAttribute('aria-label', n ? `Notifikasi, ${n} baru` : 'Notifikasi');
}

function paintAccount() {
  const s = store.session;
  if (!s) return;
  $('#nav-report').style.visibility = can('laporan.isi') ? '' : 'hidden';
  paintAvatar($('#akun-btn'), s.user, avatarCache.get(s.user.id_user).data);
  $('#akun-btn').setAttribute('aria-label', `Menu akun ${s.user.nama_lengkap}`);
  $('#akun-btn').setAttribute('aria-haspopup', 'menu');
  $('#akun-btn').setAttribute('aria-expanded', accountMenu.isOpen() ? 'true' : 'false');
}

// Satu panggilan 'app.init' membawa user, izin, notifikasi, dan avatar (hanya bila berubah).
// Dicek ulang paling sering tiap 10 menit, atau saat dipaksa (mis. setelah unggahan gagal).
async function refreshBell(force) {
  if (!store.session || (!force && Date.now() - noticeAt < 600000)) return;
  noticeAt = Date.now();
  const id = store.session.user.id_user;
  let init;
  try { init = await api('app.init', { avatar_versi: avatarCache.get(id).versi }); } catch { return; }
  if (!store.session) return;
  store.session = { ...store.session, user: init.user, izin: init.izin, fitur: init.fitur, tema: init.tema };
  syncTema(init.tema);
  if (init.avatar !== undefined) avatarCache.set(id, { versi: init.avatar_versi, data: init.avatar });
  notices = init.notif;
  paintBell();
  paintAccount();
}

async function openBell() {
  await refreshBell(true);
  const dlg = $('#sheet');
  dlg.innerHTML = `<h3>Notifikasi</h3>
    ${notices.rows.map((n) => `<div class="${n.level === 'bahaya' ? 'error-box' : 'info-box'}">${icon('device-hdd-fill', n.level === 'bahaya' ? 'red' : 'orange')}
      <strong>${esc(n.judul)}</strong><br>${esc(n.pesan)}</div>`).join('') || `<p>${icon('check-circle-fill', 'green')} Tidak ada notifikasi.</p>`}
    ${notices.penyimpanan ? `<p class="muted">Google Drive terpakai: ${esc(notices.penyimpanan)}</p>` : ''}
    <form method="dialog" class="actions"><button class="btn alt">Tutup</button></form>`;
  dlg.showModal();
}

/* ---------- Menu foto profil: Profil, Mode gelap (siang/malam), Keluar ---------- */

async function keluar() {
  try { await api('auth.logout'); } catch { /* sesi lokal tetap dihapus */ }
  store.session = null;
  location.hash = '#/login';
}

const SAKLAR_SVG = `<svg class="sk-matahari" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="5.2" fill="#FBBF24"/><g stroke="#FBBF24" stroke-width="2" stroke-linecap="round"><path d="M16 4v3M16 25v3M4 16h3M25 16h3M7.5 7.5l2.1 2.1M22.4 22.4l2.1 2.1M7.5 24.5l2.1-2.1M22.4 9.6l2.1-2.1"/></g></svg>
  <svg class="sk-bulan" viewBox="0 0 32 32" aria-hidden="true"><path d="M20.5 22.5A9 9 0 0 1 12 7.2a9 9 0 1 0 11.8 11.8 9 9 0 0 1-3.3 3.5z" fill="#E2E8F0"/><g fill="#E2E8F0"><circle cx="24" cy="8" r="1.1"/><circle cx="27" cy="15" r=".9"/><circle cx="19" cy="5" r=".8"/></g></svg>`;

const accountMenu = {
  el: null,
  isOpen() { return !!this.el && !this.el.hidden; },
  build() {
    const el = document.createElement('div');
    el.id = 'akun-menu';
    el.className = 'akun-menu';
    el.setAttribute('role', 'menu');
    el.hidden = true;
    el.addEventListener('click', (e) => e.stopPropagation());
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { this.close(true); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const items = $$('[role^="menuitem"]', el);
        const at = items.indexOf(document.activeElement);
        items[(at + (e.key === 'ArrowDown' ? 1 : items.length - 1)) % items.length].focus();
      }
    });
    document.body.append(el);
    document.addEventListener('click', () => this.close());
    this.el = el;
  },
  paint() {
    const u = store.session?.user;
    if (!u) return;
    const gelap = theme.dark;
    this.el.innerHTML = `<div class="am-head"><strong>${esc(u.nama_lengkap)}</strong><span class="muted">${esc(u.role)}</span></div>
      <button type="button" role="menuitem" class="am-item" data-am="profil">${icon('person-circle', 'blue')}<span>Profil</span></button>
      <button type="button" role="menuitemcheckbox" aria-checked="${gelap}" class="am-item" data-am="gelap">
        <span class="am-label">${icon('moon-stars-fill', 'purple')}<span>Mode gelap<small>${gelap ? 'Malam' : 'Siang'}</small></span></span>
        <span class="saklar${gelap ? ' malam' : ''}" aria-hidden="true">${SAKLAR_SVG}<span class="knob"></span></span></button>
      <button type="button" role="menuitem" class="am-item am-keluar" data-am="keluar">${icon('box-arrow-right', 'red')}<span>Keluar</span></button>`;
    $('[data-am="profil"]', this.el).addEventListener('click', () => { this.close(); location.hash = '#/akun'; });
    $('[data-am="keluar"]', this.el).addEventListener('click', (e) => { e.currentTarget.disabled = true; this.close(); keluar(); });
    $('[data-am="gelap"]', this.el).addEventListener('click', () => {
      theme.dark = !theme.dark;
      const tema = theme.dark ? 'gelap' : 'terang';
      if (store.session) store.session = { ...store.session, tema };
      api('akun.tema.save', { tema }).catch(() => toast('Tema tersimpan di perangkat ini, tetapi belum tersimpan ke akun. Periksa sinyal.'));
      const b = $('[data-am="gelap"]', this.el);
      b.setAttribute('aria-checked', theme.dark);
      $('.saklar', b).classList.toggle('malam', theme.dark);
      $('small', b).textContent = theme.dark ? 'Malam' : 'Siang';
    });
  },
  open() {
    if (!this.el) this.build();
    this.paint();
    const r = $('#akun-btn').getBoundingClientRect();
    this.el.style.top = `${Math.round(r.bottom + 6)}px`;
    this.el.hidden = false;
    $('#akun-btn').setAttribute('aria-expanded', 'true');
    $('[role^="menuitem"]', this.el)?.focus();
  },
  close(refocus) {
    if (!this.isOpen()) return;
    this.el.hidden = true;
    $('#akun-btn').setAttribute('aria-expanded', 'false');
    if (refocus) $('#akun-btn').focus();
  },
  toggle() { if (this.isOpen()) this.close(); else this.open(); }
};

const App = {
  routes: [],
  notice: '',
  navCount: 0,
  // pattern: RegExp terhadap hash; render(view, ...cocokan)
  route(pattern, title, nav, render, opts = {}) { this.routes.push({ pattern, title, nav, render, ...opts }); },

  async render() {
    const path = location.hash.slice(1) || '/beranda';
    const logged = !!store.session;
    if (!logged && path !== '/login') { noticeAt = 0; location.replace('#/login'); return; }
    if (logged && path === '/login') { location.replace('#/beranda'); return; }

    let match;
    const route = this.routes.find((r) => (match = r.pattern.exec(path)));
    if (!route || (route.guard && !route.guard())) { location.replace('#/beranda'); return; }

    if ($('#sheet').open) $('#sheet').close();
    const bare = path === '/login';
    $('#appbar').hidden = bare;
    $('#nav').hidden = bare;
    $('#title').textContent = route.title;
    $('#back').hidden = path === '/beranda';
    $$('[data-nav]').forEach((a) => a.toggleAttribute('aria-current', false));
    $(`[data-nav="${route.nav}"]`)?.setAttribute('aria-current', 'page');
    document.title = `${route.title} · Laporan Harian Proyek`;

    if (!bare) { paintAccount(); paintBell(); refreshBell(); }
    const view = replaceView($('#view'));
    window.scrollTo(0, 0);
    if (!bare) $('#title').focus({ preventScroll: true });
    try {
      await route.render(view, ...match.slice(1));
    } catch (err) {
      view.innerHTML = errorBox(err.message);
    }
  },

  start() {
    window.addEventListener('hashchange', () => { this.navCount++; this.render(); });
    $('#back').addEventListener('click', () => (this.navCount ? history.back() : (location.hash = '#/beranda')));
    $('#nav-report').addEventListener('click', () => {
      if (location.hash === '#/laporan/baru') this.render();
      else location.hash = '#/laporan/baru';
    });
    $('#bell').addEventListener('click', openBell);
    $('#akun-btn').addEventListener('click', (e) => { e.stopPropagation(); accountMenu.toggle(); });
    window.addEventListener('hashchange', () => accountMenu.close());
    this.render();
  }
};
