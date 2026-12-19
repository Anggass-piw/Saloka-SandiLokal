# Antrean Tinjauan Penutur Asli (REVIEW_QUEUE)

Semua entri kamus hasil riset tanggal 2026-12-19 (285 entri, lihat `dictionary_entries.json`) berstatus
`needs_native_review`. Belum ada satu pun yang divalidasi penutur asli. File ini mencatat (1) kandidat
yang **tidak dimasukkan** ke dataset karena ragu atau tidak terverifikasi, dan (2) entri yang sudah
masuk tetapi **keyakinannya sedang** atau catatannya perlu ditinjau.

Sumber yang dipakai hanya sumber berlisensi terbuka CC BY-SA 4.0 (Wikivoyage, Wiktionary/Wikikamus,
Wikipedia, Wikibooks); rincian di `docs/DATASET_SOURCES.md`.

## 1. Kandidat yang TIDAK dimasukkan (tidak terverifikasi / diragukan)

| Bahasa | Kandidat / topik | Alasan tidak dimasukkan |
|---|---|---|
| jv | Ejaan berdiakritik `å` (limå, sångå, månggå, åpå, såpå, såkå, lungå) | Dinormalkan ke ejaan Latin standar (lima, sanga, mangga, apa, sapa, saka, lunga); perlu konfirmasi penutur asli apakah ejaan `å` layak dicantumkan sebagai varian. |
| su | "Bantosan" sebagai padanan tolong | Sumber Wikivoyage mencantumkannya, tetapi saya ragu apakah bentuk paling umum di ragam hormat; tetap dimasukkan sebagai `medium` (lihat bagian 2). |
| ban | `sabiji` (satu), `datang` | Tidak ditemukan verifikasi pada halaman sumber yang dibuka; tidak dimasukkan. |
| ban | Angka 2–9 (`dua, talu, ampat, lima, anam, tujuh, walu, sanga`) | Belum diverifikasi per kata dari sumber yang dibuka; hanya `asa` dan `sapuluh` yang dimasukkan. |
| mad | Angka 1–10 (`settong, duwâ', tello', empa', lèma', ennem, pettong, bellu', sanga', sapolo`) | Tidak ada di halaman Wikivoyage yang dibuka dan belum diverifikasi ulang; sengaja tidak dimasukkan. |
| mad | `kalangkong` vs `sakalangkong` | `kalangkong` dimasukkan (tertulis di Wikivoyage); status `sakalangkong` yang sudah ada (demo) tidak diubah. |
| bug | `mange` / `mattang` (datang) | Tidak terverifikasi; tidak dimasukkan. |
| bug | Ejaan `aruwa'`, `asera'`, `seppulo`, `séddi` | Ditandai `medium`; ejaan dan pelafalan perlu dikonfirmasi penutur asli. |
| bjn | `sabiji`, `talu`, `ampat`, `anam`, `walu`, `sanga` | `sabiji` tidak terverifikasi; angka lain belum dicek dari sumber yang dibuka. |
| ace | `Peuë haba?` | Tidak dimasukkan sebagai entri baru karena sudah ada `peu haba?` (dict_ace_001); perlu diputuskan penutur asli varian ejaan yang dipakai. |
| ace | Diakritik `ê/ô/ë/è` (ulôn, lôn, lhèë, tujôh, siplôh, peuë) | Dipertahankan sesuai halaman Wiktionary sumber; perlu dikonfirmasi apakah ejaan tanpa diakritik lebih lazim. |
| bbc | `mange`/kemungkinan variasi dialek Toba lain | Tidak terverifikasi; tidak dimasukkan. |
| sas | `sket` (sedikit), `limu` (lima) | Ditandai `medium`; Wikivoyage menulis `limu`, tetapi ragam umum Sasak mengenal `lima`. |
| sas | Angka 1, 6–10 dan "selamat pagi/malam" | Tidak ditemukan di halaman sumber yang dibuka; tidak dimasukkan. |
| mak | `mange` / `battu` (datang) | Tidak terverifikasi; tidak dimasukkan. |
| mak | `mange`/angka 6–10 | Tidak terverifikasi dari sumber yang dibuka. |
| bew | "selamat pagi" / "selamat malam", "berapa" | Tidak ditemukan di halaman sumber yang dibuka; tidak dimasukkan. |
| bew | `ane` (saya) | Ditandai `medium`; bentuk lazim Betawi Tengah perlu konfirmasi penutur asli. |
| nij | `huma`, `mihup/mihop`, `dumah`, `kueh`, `aran`, `bahalap` | Terlihat di halaman yang dibuka tetapi tidak dimasukkan agar fokus 10 entri inti; kandidat untuk putaran berikutnya. |
| nij | "selamat pagi/malam", "maaf", "tolong", "nasi" | Tidak ditemukan di halaman sumber yang dibuka; tidak dimasukkan. |
| abs | "selamat pagi/malam", "maaf" satu kata, "tolong", angka 1–5, "rumah", "nasi" | Tidak ditemukan di halaman sumber yang dibuka; `Jang mira e` (maaf/permisi) baru dicatat di context_note `jang`. |
| abs | `aer` dan `pi` | Dimasukkan sebagai `high` di sumber etimologi/bentuk; pelafalan dan pemakaian perlu konfirmasi penutur asli. |
| pmy | "satu", "tiga", "empat", "selamat pagi/malam", "maaf", "tolong", "rumah", "nasi" | Tidak ditemukan sebagai entri di halaman sumber yang dibuka; tidak dimasukkan. |
| ban | "suksma mewali" (sama-sama) | Sengaja tidak dimasukkan: kata kunci `suksma` dipakai test API dan sudah dimiliki `dict_ban_001`; perlu keputusan terpisah bila ingin ditambah. |

## 2. Entri yang SUDAH dimasukkan dengan keyakinan SEDANG (`medium`)

Semua entri berikut tetap berstatus `needs_native_review` dan wajib dicek penutur asli:

| ID | Bahasa | Kata | Catatan keraguan |
|---|---|---|---|
| dict_jv_042 | jv | `tindak` | Krama Inggil untuk "pergi"; pemakaian sebagai kata kerja orang dihormati perlu konfirmasi. |
| dict_ban_004 | ban | `satunggal` | Angka ragam tinggi; sumber tidak mencantumkan label ragam per kata. |
| dict_ban_005 | ban | `kalih` | Angka ragam tinggi; idem. |
| dict_ban_019 | ban | `inggih` | Ragam halus "iya"; kemungkinan variasi ejaan ng/gg. |
| dict_ban_022 | ban | `kuda` | Kata tanya harga/jumlah; sumber hanya memberi frasa `Ajikuda niki?`. |
| dict_bew_005 | bew | `ane` | Bentuk persona pertama Betawi Tengah. |
| dict_bug_005 | bug | `tega bola ta?` | Frasa "mau ke mana?"; susunan dan ejaan perlu dicek. |
| dict_bug_013 | bug | `aruwa'` | Angka 8; ejaan. |
| dict_bug_014 | bug | `asera'` | Angka 9; ejaan. |
| dict_bug_015 | bug | `seppulo` | Angka 10; ejaan. |
| dict_min_007 | min | `salamaik patang` | Sapaan petang/sore; sumber Wikivoyage. |
| dict_min_008 | min | `lai aman` | Arti harfiah "semoga aman"; makna "hati-hati" perlu konfirmasi. |
| dict_min_023 | min | `awak` | Pronomina kedua; juga berarti badan. |
| dict_min_024 | min | `ang` | Bentuk pendek `awak`. |
| dict_min_029 | min | `bali` | "pulang" dalam Minang; pastikan bukan hanya ragam tertentu. |
| dict_sas_003 | sas | `sket` | "sedikit"; ejaan. |
| dict_sas_007 | sas | `limu` | "lima" menurut Wikivoyage; ragam lain memakai `lima`. |
| dict_ace_005 | ace | `kah` | Pronomina kedua akrab; pelafalan/ejaan. |

## 3. Catatan kalimat contoh

- Kalimat contoh untuk banyak entri berasal langsung dari frasa/kalimat di halaman sumber
  (mis. `Narai kabar tuh pahari samandiai?`, `Ose su tau Ahmad pung maitua?`).
- Untuk entri kata tunggal yang halaman sumbernya tidak menyediakan kalimat, periset menyusun
  kalimat pendek sederhana (mis. deret angka `Siji, loro, telu, papat, lima.` atau
  `Kalambhi celleng.` = "Baju hitam."). Kalimat contoh jenis ini tetap perlu ditinjau penutur asli
  dan tidak boleh dianggap sebagai kutipan sumber.

## 4. Catatan ejaan

- **Jawa**: diakritik `å` Wikivoyage dinormalkan menjadi `a` umum.
- **Madura**: diakritik `â`, `è`, `é` dipertahankan sesuai Wikivoyage (mis. `bâ'na`, `sapèdâ`).
- **Aceh**: diakritik `ô`, `è`, `ë` dipertahankan sesuai Wiktionary.
- **Bugis/Sasak/Banjar**: tanda apostrof (`'`) dipertahankan sesuai sumber.
- **Dayak Ngaju, Melayu Ambon, Melayu Papua**: ejaan mengikuti halaman Wikipedia/Wiktionary sumber.
