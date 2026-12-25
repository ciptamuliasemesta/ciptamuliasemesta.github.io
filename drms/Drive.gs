/**
 * Manajemen Google Drive: Drive utama (akun yang menjalankan aplikasi) dan Drive tambahan.
 *
 * File yang dibuat aplikasi selalu memakai kuota akun pembuatnya, walau disimpan di folder
 * milik akun lain. Karena itu setiap Drive tambahan memasang "kode penghubung" sendiri
 * (penghubung-drive.txt), sehingga foto benar-benar tersimpan memakai ruang akun tersebut.
 * Foto lama tetap di Drive asalnya (kolom laporan_foto.drive_id).
 */

var DRIVE_UTAMA = 'DRV-UTAMA';
var BATAS_PENUH = 0.98;
var CEK_ULANG_MS = 10 * 60 * 1000;
var POLA_LINK = /^https:\/\/script\.google\.com\/(a\/macros\/[\w.-]+|a\/[\w.-]+\/macros|macros)\/s\/[\w-]+\/exec$/;

/** Drive tambahan jenis "folder" (tanpa penghubung): foto disimpan oleh aplikasi ke folder yang dibagikan. */
function viaFolder_(d) { return d.id_drive !== DRIVE_UTAMA && !d.link && !!d.folder_url; }

/** Ambil ID folder dari link Google Drive atau ID polos. */
function parseFolderId_(text, field) {
  var s = String(text || '').trim();
  var m = s.match(/\/folders\/([\w-]{10,})/) || s.match(/[?&]id=([\w-]{10,})/) || s.match(/^([\w-]{10,})$/);
  if (!m) fail_('VALIDATION', 'Link folder belum benar. Buka folder di Google Drive, ketuk Bagikan, lalu salin link-nya. Contoh: https://drive.google.com/drive/folders/1AbC…', field || 'link');
  return m[1];
}

/**
 * Uji folder: bisa dibuka, belum dibuang, dan bisa ditulisi (file uji dibuat lalu dibuang).
 * Mengembalikan keterangan untuk indikator status.
 */
function ujiFolder_(id, field) {
  var folder;
  try { folder = DriveApp.getFolderById(id); }
  catch (e) { fail_('DRIVE_LINK', 'Folder tidak bisa dibuka. Pastikan link benar dan folder dibagikan sebagai Editor kepada "Siapa saja yang memiliki link".', field || 'link'); }
  if (folder.isTrashed()) fail_('DRIVE_LINK', 'Folder ini ada di Sampah Google Drive. Pulihkan dulu atau pilih folder lain.', field || 'link');
  try { folder.createFile('uji-sambungan.txt', 'ok').setTrashed(true); }
  catch (e) { fail_('DRIVE_LINK', 'Folder bisa dibuka tapi tidak bisa ditulisi. Ubah pembagiannya menjadi Editor (bukan Pelihat).', field || 'link'); }
  var owner = '';
  try { var o = folder.getOwner(); owner = o ? o.getEmail() : ''; } catch (e) { owner = ''; }
  return { id: id, nama: folder.getName(), url: folder.getUrl(), pemilik: owner };
}

function akunAplikasi_() {
  try { return Session.getEffectiveUser().getEmail(); } catch (e) { return ''; }
}

function folderIdOf_(d) { return parseFolderId_(d.folder_url, 'link'); }

function gatewayKey_() {
  var props = PropertiesService.getScriptProperties();
  var key = props.getProperty('KUNCI_PENGHUBUNG');
  if (!key) {
    key = randomHex32_();
    props.setProperty('KUNCI_PENGHUBUNG', key);
  }
  return key;
}

function gateway_(link, aksi, data) {
  var body;
  try {
    var payload = Object.assign({ kunci: gatewayKey_(), aksi: aksi }, data || {});
    var res = UrlFetchApp.fetch(link, { method: 'post', contentType: 'text/plain;charset=utf-8', payload: JSON.stringify(payload), muteHttpExceptions: true });
    body = JSON.parse(res.getContentText());
  } catch (e) {
    console.warn('Penghubung Drive gagal: ' + e);
    if (/permission|izin|authoriz/i.test(String(e && e.message))) {
      fail_('DRIVE_LINK', 'Aplikasi belum diberi izin. Buka Apps Script, jalankan fungsi setup, lalu setujui izinnya.', 'link');
    }
    fail_('DRIVE_LINK', 'Drive tambahan tidak bisa dihubungi. Periksa link, dan pastikan aksesnya "Siapa saja" (Anyone).', 'link');
  }
  if (body.ok) return body.data;
  if (body.code === 'FULL') fail_('DRIVE_FULL', 'Penyimpanan Google Drive penuh.');
  fail_('DRIVE_LINK', body.message || 'Drive tambahan menolak permintaan.', 'link');
}

/** Semua Drive; Drive utama selalu ada walau belum pernah disimpan di sheet. */
function driveRows_() {
  var rows = readAll_('drive');
  var main = rows.filter(function (d) { return d.id_drive === DRIVE_UTAMA; })[0];
  if (!main) {
    main = { id_drive: DRIVE_UTAMA, nama: 'Drive utama', email: '', link: '', aktif_pada: '', mati_pada: '', status: 'Tersedia', dibuat_pada: '' };
  } else {
    rows.splice(rows.indexOf(main), 1);
  }
  rows.unshift(main); // Drive utama selalu paling atas
  var s = storage_();
  main.terpakai = s.used;
  main.kapasitas = s.limit;
  var failed = PropertiesService.getScriptProperties().getProperty('DRIVE_UTAMA_PENUH');
  main.status = failed || isPenuh_(s.used, s.limit) ? 'Penuh' : 'Tersedia';
  return rows;
}

function isPenuh_(used, limit) { return Number(limit) > 0 && Number(used) >= Number(limit) * BATAS_PENUH; }

function driveById_(id) {
  var d = driveRows_().filter(function (x) { return x.id_drive === id; })[0];
  if (!d) fail_('NOT_FOUND', 'Data Drive tidak ditemukan.');
  return d;
}

function saveDrive_(d) {
  var exists = readAll_('drive').some(function (x) { return x.id_drive === d.id_drive; });
  if (exists) updateRow_('drive', 'id_drive', d.id_drive, d); else append_('drive', [d]);
}

/** Tanya kapasitas ke Drive tambahan dan perbarui statusnya. */
function checkDrive_(d) {
  if (d.id_drive === DRIVE_UTAMA) return d;
  if (viaFolder_(d)) {
    var s = storage_(); // foto tetap memakai ruang akun aplikasi
    d.terpakai = s.used;
    d.kapasitas = s.limit;
    var folder = folderById_(folderIdOf_(d));
    if (!folder) {
      d.status = 'Terputus';
      d.catatan = 'Folder tidak bisa dibuka lagi. Periksa apakah folder dihapus atau pembagiannya dicabut.';
    } else {
      d.status = isPenuh_(s.used, s.limit) ? 'Penuh' : 'Tersedia';
      d.catatan = '';
    }
    d.dicek_pada = String(Date.now());
    saveDrive_(d);
    return d;
  }
  try {
    var info = gateway_(d.link, 'info');
    d.terpakai = info.terpakai;
    d.kapasitas = info.kapasitas;
    d.folder_url = info.folder_url;
    d.status = isPenuh_(info.terpakai, info.kapasitas) ? 'Penuh' : 'Tersedia';
    d.catatan = '';
  } catch (e) {
    if (!e.isApp) throw e;
    d.catatan = e.message;
  }
  d.dicek_pada = String(Date.now());
  saveDrive_(d);
  return d;
}

function stale_(d) { return Date.now() - Number(d.dicek_pada || 0) > CEK_ULANG_MS; }

/**
 * Drive yang boleh dipakai hari ini, urut dari yang tanggal aktifnya paling baru.
 * recheck: Drive tambahan yang tercatat penuh ditanya ulang (mungkin sudah dikosongkan).
 */
function driveCandidates_(rows, recheck) {
  var today = today_();
  return rows.filter(function (d) {
    if (d.aktif_pada && d.aktif_pada > today) return false;
    if (d.mati_pada && today >= d.mati_pada) return false;
    if (d.id_drive === DRIVE_UTAMA) return !isPenuh_(d.terpakai, d.kapasitas); // dicek langsung tiap kali
    if (recheck && (d.status === 'Penuh' || d.status === 'Terputus') && stale_(d)) checkDrive_(d);
    return d.status !== 'Penuh' && d.status !== 'Terputus';
  }).sort(function (a, b) {
    return (b.aktif_pada || '').localeCompare(a.aktif_pada || '') || (b.dibuat_pada || '').localeCompare(a.dibuat_pada || '');
  });
}

/** Simpan satu foto ke Drive yang sedang dipakai; pindah ke Drive berikutnya bila penuh. */
function simpanFoto_(report, name, bytes, base64) {
  var props = PropertiesService.getScriptProperties();
  var list = driveCandidates_(driveRows_(), true);
  for (var i = 0; i < list.length; i++) {
    var d = list[i];
    try {
      if (d.id_drive === DRIVE_UTAMA) {
        var file = withDrive_(bytes.length, function () {
          return reportFolder_(report).createFile(Utilities.newBlob(bytes, 'image/jpeg', name));
        });
        props.deleteProperty('DRIVE_UTAMA_PENUH');
        return { file_id: file.getId(), drive_id: '' };
      }
      var project = findProject_(report.id_perencanaan);
      if (viaFolder_(d)) {
        var root = folderById_(folderIdOf_(d));
        if (!root) {
          d.status = 'Terputus';
          d.catatan = 'Folder tidak bisa dibuka lagi. Periksa apakah folder dihapus atau pembagiannya dicabut.';
          saveDrive_(d);
          continue;
        }
        var hari = subFolder_(subFolder_(subFolder_(root, 'PROYEK AKTIF'), projectFolderName_(project, report)), dayFolderName_(report));
        var berkas = withDrive_(bytes.length, function () { return hari.createFile(Utilities.newBlob(bytes, 'image/jpeg', name)); });
        return { file_id: berkas.getId(), drive_id: d.id_drive };
      }
      var res = gateway_(d.link, 'put', {
        proyek_id: project.id_perencanaan, proyek_nama: projectFolderName_(project, report),
        hari_id: report.id_laporan, hari_nama: dayFolderName_(report), nama: name, base64: base64
      });
      props.deleteProperty('DRIVE_PENUH');
      return { file_id: res.file_id, drive_id: d.id_drive };
    } catch (e) {
      if (e.code !== 'DRIVE_FULL') throw e;
      if (d.id_drive === DRIVE_UTAMA) props.setProperty('DRIVE_UTAMA_PENUH', nowIso_());
      else {
        d.status = 'Penuh';
        d.dicek_pada = String(Date.now());
        saveDrive_(d);
      }
    }
  }
  driveFull_();
}

function driveList_(p) {
  var rows = driveRows_();
  rows.forEach(function (d) { if (d.id_drive !== DRIVE_UTAMA && (p.cek || stale_(d))) checkDrive_(d); });
  var current = driveCandidates_(rows, false)[0];
  var count = {};
  readAll_('laporan_foto').forEach(function (f) { var k = f.drive_id || DRIVE_UTAMA; count[k] = (count[k] || 0) + 1; });
  var rootUrl = fotoRoot_().getUrl();
  var out = rows.filter(function (d) {
    return matches_(p.q, [d.nama, d.email]) && (!p.status || d.status === p.status);
  }).map(function (d) {
    var utama = d.id_drive === DRIVE_UTAMA;
    var limit = Number(d.kapasitas) || 0;
    return {
      id: d.id_drive, nama: d.nama, email: d.email, link: d.link, aktif_pada: d.aktif_pada, mati_pada: d.mati_pada,
      status: d.status, catatan: d.catatan || '', utama: utama, folder_url: utama ? rootUrl : d.folder_url,
      jenis: utama ? 'utama' : (d.link ? 'penghubung' : 'folder'),
      terpakai: limit ? gb_(Number(d.terpakai)) + ' GB dari ' + gb_(limit) + ' GB' : '',
      jumlah_foto: count[d.id_drive] || 0, dipakai: !!current && current.id_drive === d.id_drive
    };
  });
  var page = paginate_(out, p);
  page.dipakai = current ? current.nama : '';
  return page;
}

function driveSave_(p, user) {
  var rows = driveRows_();
  var old = p.id ? driveById_(p.id) : null;
  var utama = !!old && old.id_drive === DRIVE_UTAMA;
  var d = {};
  SCHEMA.drive.forEach(function (k) { d[k] = old && old[k] !== undefined ? old[k] : ''; });
  d.nama = text_(p.nama, 'Nama Drive', 'nama', { required: true, max: 80 });
  d.email = text_(p.email, 'Email Google', 'email', { required: !utama, max: 120 });
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) fail_('VALIDATION', 'Email tidak valid. Contoh: nama@gmail.com.', 'email');
  d.aktif_pada = dateField_(p.aktif_pada, 'Aktif pada tanggal', 'aktif_pada', !utama);
  d.mati_pada = dateField_(p.mati_pada, 'Mati pada tanggal', 'mati_pada', false);
  if (d.mati_pada && d.aktif_pada && d.mati_pada <= d.aktif_pada) fail_('VALIDATION', '"Mati pada tanggal" harus setelah tanggal aktif.', 'mati_pada');

  var legacy = !!old && !!old.link; // Drive berbasis penghubung (versi lama): hanya nama, email, tanggal yang bisa diubah
  var aturRoot = '';
  if (utama) {
    // Drive utama: link boleh diganti untuk memindahkan lokasi penyimpanan foto.
    var nilai = String(p.link || '').trim();
    if (nilai) {
      var idBaru = parseFolderId_(nilai, 'link');
      if (idBaru !== PropertiesService.getScriptProperties().getProperty('FOTO_FOLDER_ID')) {
        if (rows.some(function (x) { return x.id_drive !== DRIVE_UTAMA && x.folder_url && x.folder_url.indexOf(idBaru) >= 0; })) fail_('DUPLICATE', 'Folder ini sudah terdaftar sebagai Drive lain.', 'link');
        d.folder_url = ujiFolder_(idBaru, 'link').url;
        aturRoot = idBaru;
      }
    }
  } else if (!legacy) {
    // Tempel link folder Google Drive yang sudah dibagikan sebagai Editor.
    var fid = parseFolderId_(text_(p.link, 'Link Drive', 'link', { required: true, max: 300 }), 'link');
    if (rows.some(function (x) { return x.id_drive !== d.id_drive && x.folder_url && x.folder_url.indexOf(fid) >= 0; })) fail_('DUPLICATE', 'Folder ini sudah terdaftar sebagai Drive lain.', 'link');
    var uji = ujiFolder_(fid, 'link');
    if (old && old.folder_url && old.folder_url.indexOf(fid) < 0 && readAll_('laporan_foto').some(function (f) { return f.drive_id === old.id_drive; })) {
      fail_('IN_USE', 'Folder ini berbeda, padahal foto lama masih tersimpan di folder sebelumnya. Tambahkan sebagai Drive baru, lalu pindahkan fotonya lewat Migrasi Data Sistem.', 'link');
    }
    var st = storage_();
    d.link = '';
    d.folder_url = uji.url;
    d.terpakai = st.used;
    d.kapasitas = st.limit;
    d.status = isPenuh_(st.used, st.limit) ? 'Penuh' : 'Tersedia';
    d.catatan = '';
    d.dicek_pada = String(Date.now());
  }
  if (!old) {
    d.id_drive = nextId_('DRV', 'drive', 'id_drive');
    d.dibuat_pada = nowIso_();
  } else {
    d.id_drive = old.id_drive;
  }
  saveDrive_(d);
  audit_(user, old ? 'update' : 'create', 'drive', d.id_drive, d.nama);
  if (aturRoot) setRootFolder_(aturRoot, user);
  return { id: d.id_drive, lokasi_diubah: !!aturRoot };
}

function driveDelete_(p, user) {
  var d = driveById_(p.id);
  if (d.id_drive === DRIVE_UTAMA) fail_('IN_USE', 'Drive utama tidak bisa dihapus.');
  var n = readAll_('laporan_foto').filter(function (f) { return f.drive_id === d.id_drive; }).length;
  if (n) fail_('IN_USE', 'Drive ini menyimpan ' + n + ' foto laporan, jadi tidak bisa dihapus. Isi "Mati pada tanggal" agar tidak dipakai lagi.');
  removeWhere_('drive', 'id_drive', d.id_drive);
  audit_(user, 'delete', 'drive', d.id_drive, d.nama);
  return {};
}

function isIn_(folder, parent) {
  var it = folder.getParents();
  while (it.hasNext()) if (it.next().getId() === parent.getId()) return true;
  return false;
}

/**
 * Rapikan struktur folder Drive utama (dan minta Drive tambahan melakukan hal yang sama):
 *   Foto Laporan Harian / PROYEK AKTIF / {proyek} / Hari_ke_...   proyek yang aktif
 *   Foto Laporan Harian / PROYEK SAMPAH / {proyek} / Hari_ke_...  proyek / laporan yang dihapus
 * Folder PROYEK AKTIF dan PROYEK SAMPAH dibuat bila belum ada, folder lama dipindah ke tempatnya, foto yang terpencar
 * di folder kembar disatukan. Yang dibuang hanya folder yang sudah kosong.
 */
function driveRapikan_(p, user) {
  var started = Date.now();
  var late = function () { return Date.now() - started > 4 * 60 * 1000; };
  var aktif = aktifRoot_();
  var sampah = sampahRoot_();
  var moved = 0, folders = 0, gagal = 0, sisa = false;

  var projects = readAll_('perencanaan');
  // 1. Folder proyek aktif yang masih di luar PROYEK AKTIF.
  projects.forEach(function (h) {
    if (late()) { sisa = true; return; }
    var f = folderById_(h.folder_id);
    if (f && !isIn_(f, aktif)) { try { f.moveTo(aktif); folders++; } catch (e) { gagal++; console.warn('Folder proyek belum bisa dipindah: ' + h.id_perencanaan + ' ' + e); } }
  });

  // 2. Foto proyek aktif: satu folder per proyek, satu per hari.
  var byReport = groupBy_(readAll_('laporan_foto').filter(function (f) { return !f.drive_id; }), 'id_laporan');
  var reports = readAll_('laporan').filter(function (r) { return byReport[r.id_laporan]; });
  for (var i = 0; i < reports.length && !sisa; i++) {
    if (late()) { sisa = true; break; }
    var report = reports[i];
    var parent = projectFolder_(findProject_(report.id_perencanaan), report);
    if (!isIn_(parent, aktif)) { parent.moveTo(aktif); folders++; }
    var day = childByName_(parent, dayFolderName_(report)) || parent.createFolder(dayFolderName_(report));
    byReport[report.id_laporan].forEach(function (f) {
      try {
        var file = DriveApp.getFileById(f.file_id);
        var parents = file.getParents();
        if (!parents.hasNext() || parents.next().getId() !== day.getId()) { file.moveTo(day); moved++; }
      } catch (e) { console.warn('Foto tidak bisa dipindah: ' + f.file_id + ' ' + e); }
    });
    if (report.folder_id !== day.getId()) {
      report.folder_id = day.getId();
      updateRow_('laporan', 'id_laporan', report.id_laporan, report);
    }
  }

  // 3. Yang sudah dihapus: folder proyek ke PROYEK SAMPAH, folder hari yang dihapus sendiri ke PROYEK SAMPAH / {proyek}.
  var trashedProjects = readAll_('sampah_perencanaan');
  trashedProjects.forEach(function (h) {
    if (late()) { sisa = true; return; }
    var f = folderById_(h.folder_id);
    if (f && !isIn_(f, sampah)) { f.moveTo(sampah); folders++; }
  });
  var known = {};
  projects.concat(trashedProjects).forEach(function (h) { known[h.id_perencanaan] = h; });
  readAll_('sampah_laporan').forEach(function (r) {
    if (r.jenis !== 'laporan' || !known[r.id_perencanaan] || late()) { if (late()) sisa = true; return; }
    var f = folderById_(r.folder_id);
    if (!f) return;
    var target = subFolder_(sampah, projectFolderName_(known[r.id_perencanaan], r));
    if (!isIn_(f, target)) { f.moveTo(target); folders++; }
  });

  // 4. Drive tambahan: minta penghubung merapikan juga (butuh kode penghubung versi terbaru).
  var extra = 0, extraGagal = 0;
  driveRows_().forEach(function (d) {
    if (d.id_drive === DRIVE_UTAMA || !d.link) return;
    try { var r = gateway_(d.link, 'rapikan'); extra += Number(r.dipindah) || 0; }
    catch (e) { extraGagal++; console.warn('Drive tambahan ' + d.id_drive + ' belum bisa dirapikan: ' + e.message); }
  });

  var removed = sisa ? 0 : removeEmptyFolders_();
  audit_(user, 'update', 'drive', DRIVE_UTAMA, 'Rapikan folder: ' + moved + ' foto dan ' + folders + ' folder dipindah, ' + removed + ' folder kosong dibuang');
  return { dipindah: moved, folder: folders, dibuang: removed, sisa: sisa, drive_tambahan: extra, drive_tambahan_gagal: extraGagal, folder_gagal: gagal };
}

function removeEmptyFolders_() {
  var keep = {};
  var names = {};
  readAll_('perencanaan').forEach(function (p) {
    keep[p.folder_id] = true;
    names[folderName_(p.judul_proyek) + '_' + folderName_(p.nama_instansi) + '_' + p.tanggal_mulai_kerja] = true;
  });
  readAll_('laporan').forEach(function (r) { keep[r.folder_id] = true; });
  var removed = 0;
  var hasLive = function (it) {
    while (it.hasNext()) if (!it.next().isTrashed()) return true;
    return false;
  };
  var drop = function (folder) {
    if (keep[folder.getId()] || folder.isTrashed() || hasLive(folder.getFiles()) || hasLive(folder.getFolders())) return;
    folder.setTrashed(true);
    removed++;
  };
  // Di dalam PROYEK AKTIF dan di folder utama (lokasi lama). PROYEK SAMPAH tidak pernah disentuh.
  [aktifRoot_(), fotoRoot_()].forEach(function (root) {
    var projects = root.getFolders();
    while (projects.hasNext()) {
      var project = projects.next();
      if (!names[project.getName()]) continue; // folder lain buatan pengguna tidak disentuh
      var days = project.getFolders();
      while (days.hasNext()) {
        var day = days.next();
        if (/^Hari_ke_/.test(day.getName())) drop(day);
      }
      drop(project);
    }
  });
  return removed;
}


/* ---------- Lokasi folder utama & Migrasi Data Sistem ---------- */

/** Ganti folder root foto (Drive utama). Subfolder PROYEK AKTIF / PROYEK SAMPAH dicari atau dibuat di dalamnya. */
function setRootFolder_(id, user) {
  var props = PropertiesService.getScriptProperties();
  props.setProperty('FOTO_FOLDER_ID', id);
  props.deleteProperty('FOTO_AKTIF_ID');
  props.deleteProperty('FOTO_SAMPAH_ID');
  props.deleteProperty('DRIVE_UTAMA_PENUH');
  aktifRoot_();
  audit_(user, 'update', 'drive', DRIVE_UTAMA, 'Lokasi foto utama diganti ke folder baru');
}

/** Kosongkan ID folder lama di data proyek/laporan; folder dicari lagi lewat nama di lokasi yang sekarang. */
function lepasFolderId_() {
  ['perencanaan', 'laporan', 'sampah_perencanaan', 'sampah_laporan'].forEach(function (t) {
    var rows = readAll_(t), ubah = false;
    rows.forEach(function (r) { if (r.folder_id) { r.folder_id = ''; ubah = true; } });
    if (ubah) replaceAll_(t, rows);
  });
}

/**
 * Baca isi folder sekali jalan. Kunci: "{folder proyek}/{folder hari}/{nama file}" (dua folder terakhir sebelum file),
 * jadi tidak masalah bila folder induknya bernama lain atau ada tingkat tambahan.
 */
function indeksFolder_(root, batasMs) {
  var mulai = Date.now(), peta = {}, nama = {}, total = 0, selesai = true;
  function jalan(folder, path) {
    var fs = folder.getFiles();
    while (fs.hasNext()) {
      if (Date.now() - mulai > batasMs) { selesai = false; return; }
      var f = fs.next(), n = f.getName(), item = { id: f.getId() };
      total++;
      if (path.length >= 2) {
        var k = path[path.length - 2] + '/' + path[path.length - 1] + '/' + n;
        (peta[k] = peta[k] || []).push(item);
      }
      (nama[n] = nama[n] || []).push(item);
    }
    var ds = folder.getFolders();
    while (ds.hasNext() && selesai) { var s = ds.next(); jalan(s, path.concat(s.getName())); }
  }
  jalan(root, []);
  return { peta: peta, nama: nama, total: total, selesai: selesai };
}

/**
 * Cocokkan foto di spreadsheet dengan file di folder tujuan (setelah folder diunggah ulang, ID file berubah).
 * payload: { id_drive, uji } ; uji=true hanya menghitung.
 */
function migrasiCocokkan_(p, user) {
  var target = driveById_(p.id_drive || DRIVE_UTAMA);
  var utama = target.id_drive === DRIVE_UTAMA;
  var root = utama ? fotoRoot_() : folderById_(folderIdOf_(target));
  if (!root) fail_('DRIVE_LINK', 'Folder tujuan tidak bisa dibuka. Periksa link dan pembagiannya di Manajemen Google Drive.', 'id_drive');
  var idx = indeksFolder_(root, 240000);
  var did = utama ? '' : target.id_drive;
  var hasil = { file_di_folder: idx.total, dipindah: 0, sudah: 0, tidak_ditemukan: 0, contoh: [], belum_selesai: !idx.selesai, uji: p.uji === true };
  var dipakai = {};

  var aktifProyek = readAll_('perencanaan');
  [['laporan_foto', 'laporan', []], ['sampah_laporan_foto', 'sampah_laporan', readAll_('sampah_perencanaan')]].forEach(function (t) {
    var fotos = readAll_(t[0]), laps = {}, prjs = {}, jumlahNama = {}, ubah = false;
    readAll_(t[1]).forEach(function (l) { laps[l.id_laporan] = l; });
    t[2].concat(aktifProyek).forEach(function (x) { prjs[x.id_perencanaan] = x; });
    fotos.forEach(function (f) { jumlahNama[f.nama_file] = (jumlahNama[f.nama_file] || 0) + 1; });
    fotos.forEach(function (f) {
      if (viaPenghubung_(f)) return;
      var lap = laps[f.id_laporan], prj = lap && prjs[lap.id_perencanaan];
      if (!lap || !prj) return;
      var kunci = projectFolderName_(prj, lap) + '/' + dayFolderName_(lap) + '/' + f.nama_file;
      var calon = (idx.peta[kunci] || []).filter(function (i) { return !dipakai[i.id]; });
      var pilih = calon.filter(function (i) { return i.id === f.file_id; })[0] || calon[0];
      if (!pilih) {
        // Cadangan: nama file unik di seluruh folder dan di spreadsheet.
        var alt = (idx.nama[f.nama_file] || []).filter(function (i) { return !dipakai[i.id]; });
        if (alt.length === 1 && (idx.nama[f.nama_file] || []).length === 1 && jumlahNama[f.nama_file] === 1) pilih = alt[0];
      }
      if (!pilih) {
        hasil.tidak_ditemukan++;
        if (hasil.contoh.length < 8) hasil.contoh.push(kunci);
        return;
      }
      dipakai[pilih.id] = true;
      if (pilih.id === f.file_id && (f.drive_id || '') === did) { hasil.sudah++; return; }
      hasil.dipindah++;
      if (p.uji !== true) { f.file_id = pilih.id; f.drive_id = did; ubah = true; }
    });
    if (ubah) replaceAll_(t[0], fotos);
  });
  if (p.uji !== true && hasil.dipindah && utama) lepasFolderId_();
  if (p.uji !== true) audit_(user, 'update', 'drive', target.id_drive, 'Migrasi foto: ' + hasil.dipindah + ' dicocokkan, ' + hasil.tidak_ditemukan + ' belum ketemu');
  return hasil;
}
