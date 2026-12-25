/** Router API. Semua request: POST text/plain berisi { action, token?, payload }. */

function doGet() {
  return json_({ ok: true, data: { service: 'Laporan Harian Proyek', fase: 3, revisi: 6 } });
}

function doPost(e) {
  try {
    var req;
    try { req = JSON.parse(e.postData.contents); }
    catch (x) { fail_('BAD_REQUEST', 'Permintaan tidak dikenali.'); }
    return json_({ ok: true, data: dispatch_(req) });
  } catch (err) {
    if (err && err.isApp) {
      return json_({ ok: false, error: { code: err.code, message: err.message, field: err.field || null } });
    }
    console.error(err && err.stack ? err.stack : err);
    return json_({ ok: false, error: { code: 'SERVER_ERROR', message: 'Terjadi gangguan di server. Coba lagi beberapa saat.', field: null } });
  }
}

function routes_() {
  var SA = [ROLE.SA];
  var ALL = [ROLE.SA, ROLE.MP, ROLE.USER];
  var r = {
    'auth.logout': { roles: ALL, fn: authLogout_ },
    'auth.me': { roles: ALL, fn: authMe_ },
    'dashboard.summary': { roles: ALL, fn: dashboardSummary_ },
    'dashboard.proyek': { roles: ALL, fn: dashboardProyek_ },
    'laporan.judul': { roles: ALL, fn: dashboardProyek_ },
    'app.init': { roles: ALL, fn: appInit_ },
    'akun.nama': { roles: ALL, fn: akunNama_, lock: true },
    'akun.password': { roles: ALL, fn: akunPassword_, lock: true },
    'akun.reset': { roles: ALL, fn: akunReset_, lock: true },
    'akun.tema.save': { roles: ALL, fn: temaSave_, lock: true },
    'akun.avatar.save': { roles: ALL, fn: avatarSave_, lock: true },
    'akun.avatar.delete': { roles: ALL, fn: avatarDelete_, lock: true },
    'rbac.get': { roles: SA, fn: rbacGet_ },
    'rbac.save': { roles: SA, fn: rbacSave_, lock: true },

    'perencanaan.list': { roles: ALL, fn: perencanaanList_ },
    'perencanaan.get': { roles: ALL, fn: perencanaanGet_ },
    'perencanaan.save': { izin: 'perencanaan.ubah', fn: perencanaanSave_, lock: true },
    'perencanaan.delete': { izin: 'perencanaan.hapus', fn: perencanaanDelete_, lock: true, deny: 'Anda tidak punya izin menghapus perencanaan.' },

    'perencanaan.unlockDailyReport': { izin: 'laporan.buka_kunci', fn: unlockDailyReport_, lock: true },

    'pengaturan.get': { roles: ALL, fn: function () { return settings_(); } },
    'pengaturan.foto.get': { roles: SA, fn: fiturFoto_ },
    'pengaturan.foto.save': { roles: SA, fn: fiturFotoSave_, lock: true },
    'pengaturan.save': { roles: SA, fn: pengaturanSave_, lock: true },
    'notif.list': { roles: ALL, fn: notifList_ },

    'drive.list': { roles: SA, fn: driveList_, lock: true },
    'drive.save': { roles: SA, fn: driveSave_, lock: true },
    'drive.delete': { roles: SA, fn: driveDelete_, lock: true },
    'drive.kunci': { roles: SA, fn: function () { return { kunci: gatewayKey_() }; }, lock: true },
    'migrasi.cocokkan': { roles: SA, fn: migrasiCocokkan_, lock: true },
    'drive.rapikan': { roles: SA, fn: driveRapikan_, lock: true },

    'laporan.proyek': { roles: ALL, fn: laporanProyek_ },
    'laporan.hari': { roles: ALL, fn: laporanHari_ },
    'laporan.list': { roles: ALL, fn: laporanList_ },
    'laporan.get': { roles: ALL, fn: laporanGet_ },
    'laporan.prepare': { roles: ALL, fn: laporanPrepare_ },
    'laporan.save': { izin: 'laporan.isi', fn: laporanSave_, lock: true },
    'laporan.delete': { izin: 'laporan.hapus', fn: laporanDelete_, lock: true },
    'sampah.proyek': { izin: 'perencanaan.hapus', fn: sampahProyek_ },
    'sampah.proyek.get': { izin: 'perencanaan.hapus', fn: sampahProyekGet_ },
    'sampah.proyek.pulih': { izin: 'perencanaan.hapus', fn: sampahPulihProyek_, lock: true },
    'sampah.hapus': { roles: SA, fn: sampahHapus_, lock: true },
    'sampah.pengaturan.get': { roles: SA, fn: sampahSet_ },
    'sampah.pengaturan.save': { roles: SA, fn: sampahSetSave_, lock: true },
    'sampah.laporan': { izin: 'laporan.hapus', fn: sampahLaporan_ },
    'sampah.laporan.pulih': { izin: 'laporan.hapus', fn: sampahPulihLaporan_, lock: true },
    'laporan.foto.upload': { izin: 'laporan.isi', fn: fotoUpload_, lock: true },
    'laporan.foto.get': { roles: ALL, fn: fotoGet_ },
    'laporan.foto.many': { roles: ALL, fn: fotoGetMany_ },
    'laporan.foto.rotate': { izin: 'laporan.isi', fn: fotoRotate_, lock: true },
    'laporan.foto.delete': { izin: 'laporan.isi', fn: fotoDelete_, lock: true },

    'auditlog.list': { roles: SA, fn: auditList_ },

    'kelengkapan.list': { roles: ALL, fn: kelengkapanList_ },
    'kelengkapan.get': { roles: ALL, fn: kelengkapanGet_ },
    'kelengkapan.save': { izin: 'kelengkapan.ubah', fn: kelengkapanSave_, lock: true },
    'kelengkapan.delete': { izin: 'kelengkapan.ubah', fn: kelengkapanDelete_, lock: true },

    'template.get': { roles: ALL, fn: function () { return templateGet_(); } },
    'template.save': { roles: SA, fn: templateSave_, lock: true },
    'tplk.list': { roles: SA, fn: tplList_ },
    'tplk.get': { roles: SA, fn: tplGet_ },
    'tplk.save': { roles: SA, fn: tplSave_, lock: true },
    'tplk.toggle': { roles: SA, fn: tplToggle_, lock: true },
    'tplk.delete': { roles: SA, fn: tplDelete_, lock: true },
    'laporan.tema': { roles: ALL, fn: temaLaporan_ },
    'print.data': { izin: 'cetak.laporan', fn: printData_ },

    'dokumen.list': { roles: ALL, fn: dokumenList_ },
    'dokumen.get': { roles: ALL, fn: dokumenGet_ },
    'dokumen.save': { izin: 'dokumen.ubah', fn: dokumenSave_, lock: true },
    'dokumen.delete': { izin: 'dokumen.ubah', fn: dokumenDelete_, lock: true },

    'user.list': { roles: SA, fn: userList_ },
    'user.save': { roles: SA, fn: userSave_, lock: true },
    'user.delete': { roles: SA, fn: userDelete_, lock: true },

    'profil.get': { roles: ALL, fn: profilGet_ },
    'profil.logo.get': { roles: ALL, fn: logoGet_ },
    'profil.logo.upload': { roles: SA, fn: logoUpload_, lock: true },
    'profil.save': { roles: SA, fn: profilSave_, lock: true }
  };
  Object.keys(MASTER).forEach(function (key) {
    r[key + '.list'] = { roles: ALL, fn: function (p) { return masterList_(MASTER[key], p); } };
    r[key + '.save'] = { roles: SA, lock: true, fn: function (p, u) { return masterSave_(MASTER[key], p, u); } };
    r[key + '.delete'] = { roles: SA, lock: true, fn: function (p, u) { return masterDelete_(MASTER[key], p, u); } };
  });
  return r;
}

function dispatch_(req) {
  var action = String((req && req.action) || '');
  var payload = (req && req.payload) || {};
  if (action === 'auth.login') return authLogin_(payload);
  if (action === 'public.info') return publicInfo_();

  var routes = routes_();
  if (!Object.prototype.hasOwnProperty.call(routes, action)) fail_('NOT_FOUND', 'Aksi tidak dikenal.');
  var route = routes[action];

  var user = requireSession_(req.token);
  var allowed = route.izin
    ? izinOf_(user.role).indexOf(route.izin) >= 0
    : route.roles.indexOf(user.role) >= 0;
  if (!allowed) fail_('FORBIDDEN', route.deny || 'Anda tidak punya akses untuk tindakan ini.');
  if (!route.lock) return route.fn(payload, user, req.token);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) fail_('BUSY', 'Server sedang sibuk. Coba lagi sebentar.');
  try {
    var result = route.fn(payload, user, req.token);
    SpreadsheetApp.flush();
    CacheService.getScriptCache().remove('dash'); // setiap penulisan membuat angka Beranda dihitung ulang
    return result;
  } finally {
    lock.releaseLock();
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
