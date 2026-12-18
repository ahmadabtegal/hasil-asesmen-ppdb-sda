/**
 * API JSONP - Dashboard Hasil Asesmen PPDB SD Aisyiyah Slawi
 *
 * Arsitektur:
 * Google Spreadsheet -> Apps Script Web App -> GitHub Pages HTML
 *
 * Tidak memakai API_TOKEN karena browser memanggil URL Web App secara langsung.
 * Endpoint hanya mengembalikan satu hasil jika NAMA LENGKAP dan NOMOR PENDAFTARAN
 * cocok persis (setelah normalisasi).
 *
 * Catatan: JSONP bukan mekanisme autentikasi dan bukan CORS. Lihat README.
 *
 * Struktur:
 * Rekapitulasi: A No, B Nama, C Nomor Pendaftaran, D Halus, E Kasar,
 * F BTQ, G Indeks, H Kategori, I Peringkat, J Deskripsi.
 */
function doGet(e) {
  var callback = String((e && e.parameter && e.parameter.callback) || '');
  // Hanya izinkan callback sederhana yang dibuat frontend; cegah injeksi JavaScript.
  if (!/^cb_[A-Za-z0-9_]{8,80}$/.test(callback)) {
    return ContentService.createTextOutput('/* invalid callback */')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }

  var result;
  try {
    var p = (e && e.parameter) || {};
    if (p.action !== 'lookup') {
      result = { ok: false, message: 'Permintaan tidak dikenal.' };
    } else {
      var name = normalizeName_(p.name);
      var reg = normalizeReg_(p.registrationNo);
      if (!name || !reg || name.length > 120 || reg.length > 40) {
        result = { ok: false, message: 'Nama lengkap dan nomor pendaftaran wajib diisi.' };
      } else {
        result = lookup_(name, reg);
      }
    }
  } catch (err) {
    console.error(err && err.stack ? err.stack : err);
    result = { ok: false, message: 'Layanan sedang mengalami kendala. Silakan coba kembali.' };
  }

  return ContentService.createTextOutput(callback + '(' + JSON.stringify(result) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function lookup_(name, reg) {
  var id = '13iCN5LjpzDEbzgQhSzDzjzW4HxgwLpfuAztfBSAGmoU';
  var ss = SpreadsheetApp.openById(id);

  var summary = read_(ss, '4. Rekapitulasi Hasil', 5, 10);
  var matches = summary.filter(function(r) {
    return normalizeName_(r[1]) === name && normalizeReg_(r[2]) === reg;
  });
  if (matches.length !== 1) {
    return { ok: false, message: 'Data tidak ditemukan. Periksa kembali nama lengkap dan nomor pendaftaran.' };
  }

  var s = matches[0], no = String(s[0]), canonicalName = normalizeName_(s[1]);
  var fineRows = read_(ss, '1. Psikomotorik Halus', 6, 8);
  var grossRows = read_(ss, '2. Psikomotorik Kasar', 5, 8);
  var btqRows = read_(ss, '3. Asesmen BTQ', 5, 7);
  var fine = oneByNo_(fineRows, no), gross = oneByNo_(grossRows, no), btq = oneByNo_(btqRows, no);

  if (!fine || !gross || !btq) {
    return { ok: false, message: 'Data asesmen belum lengkap. Silakan hubungi panitia.', code: 'DATA_INCOMPLETE' };
  }
  if ([fine, gross, btq].some(function(r) { return normalizeName_(r[1]) !== canonicalName; })) {
    return { ok: false, message: 'Nama peserta belum konsisten pada seluruh sheet. Silakan hubungi panitia.', code: 'DATA_MISMATCH' };
  }

  var fineMetrics = [
    metric_('Koordinasi mata & tangan', fine[2], 5),
    metric_('Ketepatan', fine[3], 5),
    metric_('Literasi huruf', fine[4], 5),
    metric_('Literasi kata', fine[5], 5)
  ];
  var grossMetrics = [
    metric_('Bola masuk', gross[2], 5),
    metric_('Lompat arah', gross[3], 5),
    metric_('Nilai motorik', gross[4], 4),
    metric_('Nilai numerasi', gross[5], 4)
  ];
  var btqMetrics = [
    metric_('Koordinasi mata & tangan', btq[2], 5),
    metric_('Ketepatan huruf', btq[3], 5),
    metric_('Fokus', btq[4], 5)
  ];

  var values = [s[3], s[4], s[5], s[6]]
    .concat(fineMetrics.map(function(x) { return x.value; }))
    .concat(grossMetrics.map(function(x) { return x.value; }))
    .concat(btqMetrics.map(function(x) { return x.value; }));

  if (!values.every(function(v) { return typeof v === 'number' && isFinite(v); })) {
    return { ok: false, message: 'Sebagian nilai asesmen belum terisi. Silakan hubungi panitia.', code: 'SCORE_INCOMPLETE' };
  }

  return {
    ok: true,
    student: { name: String(s[1]).trim(), registrationNo: String(s[2]).trim() },
    summary: {
      fineScore: s[3],
      grossScore: s[4],
      btqScore: s[5],
      total: s[6],
      category: String(s[7] || '')
    },
    areas: [
      { title: 'Psikomotorik Halus', score: s[3], maxScore: 5, metrics: fineMetrics, description: String(fine[7] || '') },
      { title: 'Psikomotorik Kasar', score: s[4], maxScore: 4, metrics: grossMetrics, description: String(gross[7] || '') },
      { title: 'Baca Tulis Al-Qur’an (BTQ)', score: s[5], maxScore: 5, metrics: btqMetrics, description: String(btq[6] || '') }
    ],
    overallDescription: String(s[9] || '')
  };
}

function read_(ss, sheetName, startRow, width) {
  var sh = ss.getSheetByName(sheetName);
  if (!sh) throw new Error('Sheet tidak ditemukan: ' + sheetName);
  var last = sh.getLastRow();
  if (last < startRow) return [];
  return sh.getRange(startRow, 1, last - startRow + 1, width).getValues()
    .filter(function(r) { return r[0] !== '' && r[0] !== null; });
}
function oneByNo_(rows, no) {
  var found = rows.filter(function(r) { return String(r[0]) === String(no); });
  return found.length === 1 ? found[0] : null;
}
function metric_(label, value, max) { return { label: label, value: value, max: max }; }
function normalizeName_(v) {
  return String(v || '').normalize('NFKC').toLocaleLowerCase('id-ID')
    .replace(/[^\p{L}\p{N} ]/gu, ' ').replace(/\s+/g, ' ').trim();
}
function normalizeReg_(v) {
  return String(v || '').normalize('NFKC').toUpperCase().replace(/[\s-]/g, '').trim();
}
