# Dashboard Hasil Asesmen PPDB — Integrasi Langsung Apps Script + GitHub Pages

## Arsitektur
Google Spreadsheet → Google Apps Script Web App URL → HTML di GitHub Pages.

Tidak menggunakan Vercel Functions, Node.js API, atau API Token yang ditanam di browser.

## Isi folder
- `index.html` — frontend pencarian nama lengkap + nomor pendaftaran dan tampilan hasil lengkap.
- `Code.gs` — Apps Script backend yang membaca spreadsheet dan mengembalikan JSONP.
- `logo-sda.webp` — logo horizontal.
- `logo-sda-emblem.webp` — lambang sekolah.
- `DATA_QUALITY_CHECK.md` — pemeriksaan struktur data.

## Struktur spreadsheet
ID spreadsheet telah ditulis pada Code.gs:
`13iCN5LjpzDEbzgQhSzDzjzW4HxgwLpfuAztfBSAGmoU`

Nama sheet dan struktur yang dipakai:
1. `1. Psikomotorik Halus`: data mulai baris 6; A No, B Nama, C:F komponen, H deskripsi.
2. `2. Psikomotorik Kasar`: data mulai baris 5; A No, B Nama, C:D komponen aktivitas, E:F nilai motorik/numerasi, H deskripsi.
3. `3. Asesmen BTQ`: data mulai baris 5; A No, B Nama, C:E komponen, G deskripsi.
4. `4. Rekapitulasi Hasil`: header baris 4, data mulai baris 5; A No, B Nama, C Nomor Pendaftaran, D Halus, E Kasar, F BTQ, G Indeks Total, H Kategori, I Peringkat, J Deskripsi.

Pastikan nomor pendaftaran pada kolom C terisi dan unik. Nama pada tiga sheet asesmen harus konsisten dengan rekapitulasi.

## Langkah 1 — Pasang Apps Script
1. Buka spreadsheet.
2. Pilih Ekstensi → Apps Script.
3. Ganti isi `Code.gs` dengan file Code.gs dari paket ini.
4. Simpan.
5. Tidak perlu membuat Script Properties dan tidak perlu API_TOKEN untuk versi JSONP ini.

## Langkah 2 — Deploy Web App
1. Klik Deploy → New deployment.
2. Pilih jenis Web app.
3. Execute as: Me.
4. Who has access: Anyone.
5. Klik Deploy dan selesaikan otorisasi.
6. Salin URL Web App yang berakhir `/exec`.

Karena endpoint dipanggil langsung dari browser, Web App harus dapat diakses publik. Spreadsheet tetap tidak perlu dibagikan kepada publik; Apps Script berjalan sebagai pemilik.

## Langkah 3 — Masukkan URL ke HTML
1. Buka `index.html` dengan Notepad atau editor teks.
2. Cari baris:
   `const APPS_SCRIPT_URL = 'TEMPEL_URL_WEB_APP_APPS_SCRIPT_DI_SINI';`
3. Ganti teks di antara tanda petik dengan URL `/exec` hasil deployment, misalnya:
   `const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfy.../exec';`
4. Simpan file.

URL Web App bukan token rahasia. Jangan menaruh password Google atau kredensial lain di HTML.

## Langkah 4 — Upload ke GitHub Pages
1. Buat repository GitHub, misalnya `dashboard-asesmen-ppdb`.
2. Untuk informasi hasil asesmen anak, repository public dapat memudahkan hosting GitHub Pages; jangan unggah spreadsheet atau data peserta ke repository.
3. Upload isi folder ini ke root repository: `index.html`, `Code.gs` (boleh disimpan sebagai source), dua file logo, dan dokumen panduan. Folder `api` dan `vercel.json` tidak diperlukan.
4. Buka Settings → Pages.
5. Pada Build and deployment pilih Deploy from a branch.
6. Branch `main`, folder `/(root)`, lalu Save.
7. Tunggu alamat GitHub Pages muncul. Buka alamat tersebut dan uji.

GitHub Pages untuk repository public tersedia pada plan GitHub Free. Jika repository private, ketersediaan Pages bergantung pada plan/organisasi.

## Mengapa JSONP, bukan CORS?
Apps Script ContentService tidak menyediakan kontrol header CORS bebas yang lazim pada server API. Karena itu frontend memanggil Web App melalui elemen `<script>` dengan callback JSONP. Browser mengizinkan pemuatan script lintas domain, sehingga respons dapat diterima tanpa `fetch()` CORS.

JSONP bukan pengaturan CORS dan bukan mekanisme keamanan. Endpoint menghasilkan JavaScript yang memanggil callback. Kode hanya menerima nama callback berformat `cb_...` yang ketat untuk mengurangi risiko injeksi.

## Risiko keamanan yang harus dipahami
1. Endpoint Web App dapat dipanggil siapa pun yang mengetahui URL. Tidak ada API token rahasia karena kode frontend GitHub dapat dilihat publik.
2. Nama lengkap dan nomor pendaftaran dikirim sebagai parameter GET. Nilai tersebut dapat tersimpan pada log URL layanan, riwayat developer tools, atau infrastruktur perantara. `referrerPolicy=no-referrer` mengurangi pengiriman referrer, tetapi tidak menghilangkan pencatatan URL pada endpoint.
3. Nomor pendaftaran berurutan (misalnya 2026-001) mudah ditebak. Kombinasi nama + nomor pendaftaran bukan autentikasi kuat.
4. JSONP memberi akses lintas domain berdasarkan desain. Endpoint harus mengembalikan hanya satu hasil peserta yang cocok, tidak boleh memiliki fungsi daftar semua siswa atau pencarian nama tanpa nomor.
5. Pembatasan percobaan berdasarkan IP tidak tersedia secara andal dari Apps Script Web App standar. Jangan menganggap URL tersembunyi sebagai perlindungan.
6. Data asesmen anak adalah data pribadi. Sebelum dibuka ke publik, sekolah perlu menyetujui risikonya dan sebaiknya menggunakan kode akses acak yang dibagikan secara pribadi atau login terautentikasi bila kerahasiaan wajib dijaga.

## Pengujian
- Nama lengkap + nomor benar → satu hasil peserta.
- Nama benar + nomor salah → ditolak.
- Nama salah + nomor benar → ditolak.
- Uji Barra Alfareziq dengan nomor pendaftaran aktual.
- Cocokkan nilai dan deskripsi dengan sumber.
- Uji Cetak / Simpan PDF; kop logo harus tampil.

## Catatan
Peringkat tidak ditampilkan. Nilai bidang dan deskripsi diambil dari sheet asesmen masing-masing, sedangkan indeks dan kategori diambil dari rekapitulasi. Tombol cetak menggunakan dialog print browser; pilih Save as PDF.


## URL Apps Script yang telah dipasang
URL Web App sudah dimasukkan ke `index.html`:
`https://script.google.com/macros/s/AKfycbyIwJ0RV8IG7azJbqaEdGiTSCme3_Qw3gy5VIdUyBumaNjC3dfNsD2laSMGSUE-XDs/exec`
