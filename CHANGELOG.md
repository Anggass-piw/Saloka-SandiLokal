# Changelog

## Penutupan celah privasi, reproduksibilitas, dan kebersihan kode
### Privasi & kontrol data
- **Endpoint `DELETE /favorites`** untuk menghapus semua favorit milik satu perangkat; `DELETE /history` tetap ada. Keduanya hanya menyentuh data perangkat peminta.
- **Retensi riwayat**: konfigurasi `HISTORY_RETENTION_DAYS` (default 90, `0` = tanpa batas) menghapus riwayat lama saat server dimulai.
- **Web**: kartu **Data & privasi** di tab Riwayat berisi penjelasan kode perangkat (kunci rahasia), tombol salin kode, pulihkan kode di browser lain, dan **Hapus semua data saya** (riwayat + favorit). Tab Terjemah menampilkan pemberitahuan apakah teks dikirim ke Google Gemini atau hanya diproses lokal.
- **Mobile**: layar Pengaturan kini menampilkan kode perangkat (bisa disalin), penjelasan privasi & retensi, dan tombol **Hapus Riwayat & Favorit Saya di Server**.
- Rate limit di memori satu proses didokumentasikan di README dan `.env.example` (perlu reverse proxy/Redis untuk banyak worker).

### Reproduksibilitas & pengujian
- Menambahkan `package-lock.json` untuk `mobile/` dan `frontend/`; CI memakai `npm ci`.
- Mobile kini punya unit test otomatis (`npm test`, Node 22.6+): validasi kode perangkat, alamat backend, validasi teks, dan aturan deteksi bahasa otomatis di `mobile/src/utils/validation.test.ts`.
- Test backend baru: hapus favorit per perangkat, retensi riwayat, parsing respons Gemini tiruan (mock), dan konsistensi versi di `config.py`, `mobile/app.json`, `mobile/package.json`, `frontend/package.json`.

### Kebersihan kode
- File test `test_v21_fixes.py` → `test_technical_fixes.py` dan `test_v22_release_candidate.py` → `test_release_candidate.py`; label versi lama di docstring/komentar dihapus.

## Aplikasi web lengkap & tampilan baru (mobile + desktop)
### Yang berubah
- **Frontend web (`frontend/`) dibangun ulang** menjadi aplikasi responsif satu halaman dengan 5 bagian: **Terjemah**, **Jelajah** (katalog 49 bahasa + detail dialek/budaya + Kamus Nusantara), **SandiPedia**, **Analisis Nuansa**, dan **Riwayat** (riwayat terjemahan, favorit, riwayat analisis + metrik feedback).
- **Tampilan baru** mengikuti identitas visual aplikasi mobile (navy Nusantara, terakota, latar krem): banner gradient berpola, kartu bersih, navigasi tab di desktop dan navigasi bawah di mobile, modal detail bahasa (bottom sheet di mobile, dialog di desktop), toast, dan dukungan `prefers-reduced-motion`.
- **Proxy `/api/*` ke backend** lewat Next.js rewrites (`BACKEND_URL`, default `http://localhost:8000`) sehingga `npm run dev` langsung terhubung tanpa mengatur CORS. `NEXT_PUBLIC_API_URL` tetap didukung.
- **Alur terjemahan**: pilihan bahasa sumber/tujuan dengan status dukungan, tombol tukar, deteksi bahasa otomatis (menampilkan pilihan manual bila teks campuran/ambigu/tidak dikenali), pilihan dialek & gaya bahasa, salin, suara perangkat (hanya bila `tts_supported`), simpan favorit, dan form usulan koreksi.
- **Perbaikan bug**: tab riwayat lama membaca field `metrics` yang tidak ada di `/history`, sehingga angka feedback selalu nol; modal detail kini dirender lewat portal (tidak terpotong animasi tab); overflow horizontal di layar kecil diperbaiki.
- **Backend**: endpoint baru `GET /analysis-history` (riwayat analisis nuansa + metrik feedback) dan asersi pengujiannya.

## Perbaikan keamanan, kebenaran, dan stabilitas
### Bug yang diperbaiki
- **Backend**: `POST /translate` dengan sumber `auto` sebelumnya meloloskan teks campuran (contoh: `piye kabare, saya mau pergi besok`) dan memperlakukannya sebagai Bahasa Indonesia. Kini hanya status `detected` yang diterjemahkan; teks campuran/ambigu ditolak dengan `unrecognized_source_language`.
- **Mobile**: tipe `LanguageDetectResponse` tidak punya field `candidates` sehingga `tsc` gagal dengan 2 error. Tipe kini lengkap dan dipakai bersama di `api.ts`.
- **Mobile**: `react-native` (0.76.3 → 0.76.9) dan `react-native-screens` (4.1.0 → ~4.4.0) disesuaikan dengan Expo SDK 52.

### Keamanan & privasi
- Riwayat dan favorit sebelumnya global: siapa pun bisa membaca riwayat semua pengguna dan `DELETE /history` menghapus milik semua orang. Kini dipisah per perangkat lewat header `X-Device-Id` (kolom `device_id`, migrasi SQLite otomatis, migrasi Postgres `002`). Data lama tanpa pemilik tidak ditampilkan ke siapa pun.
- Rate limiter tidak lagi mempercayai `X-Forwarded-For` secara default (`TRUST_PROXY_HEADERS`) dan membersihkan entri klien yang idle agar memori tidak membengkak.
- `POST /favorites` kini terkena rate limit.
- `google-genai` dinaikkan dari 0.3.0 (sudah ditarik dari PyPI) ke 1.75.0; panggilan Gemini memakai timeout (`GEMINI_TIMEOUT_SECONDS`).

### Pengujian & dokumentasi
- 12 test baru (isolasi perangkat, teks campuran, CORS header perangkat, migrasi database lama, rate limiter, timeout). Total 46 test.
- Test versi tidak lagi menulis angka versi secara hardcode; membaca `config.APP_VERSION`.
- Menambahkan CI GitHub Actions (backend test + typecheck mobile).
- README: jumlah entri kamus dikoreksi (32), ditambah bagian Privasi & Keamanan. Label versi pada judul/komentar dihapus.

## Integrasi deteksi otomatis di mobile
- Connected the mobile translation flow to the backend `/detect-language` endpoint when source language is set to automatic detection.
- Detected language and dialect are shown before the translation result.
- Ambiguous, mixed, and unrecognized text now stops safely and offers manual language selection; it is never silently treated as Indonesian.

Laporan Perubahan (CHANGELOG)

## v2.2.0 — Mobile Release Candidate & Full Technical Improvement (2026-12-18)
### File Diubah & Ditambahkan
- **Baru**: `backend/app/language_detector.py` — Detektor bahasa aman tanpa fallback otomatis ke Bahasa Indonesia, mendukung indikasi dialek (Ngoko/Krama Inggil/Lemes/Alus), deteksi teks campuran & ambigu, serta pesan eksplisit `"Bahasa belum dapat dikenali"`.
- **Baru**: `backend/tests/test_v22_release_candidate.py` — 6 pengujian otomatis deteksi bahasa, WAL concurrency, migrasi idempotent, dan versi rilis.
- **Baru**: `mobile/assets/icon.png`, `mobile/assets/adaptive-icon.png`, `mobile/assets/splash-icon.png` (1024×1024 PNG bermotif geometris Nusantara).
- **Diubah**: `backend/app/database.py` & `backend/app/store.py` — Penambahan `PRAGMA journal_mode = WAL`, `PRAGMA busy_timeout = 10000`, dan tabel `schema_migrations` idempotent.
- **Diubah**: `backend/app/translation_engine.py`, `backend/app/main.py`, `backend/app/schemas.py` — Integrasi `language_detector` dan endpoint baru `POST /detect-language`.
- **Diubah**: `mobile/src/components/TranslationCard.tsx` — Toggle Play/Stop TTS (`isSpeaking` + callback `onDone`/`onStopped`/`onError`).
- **Diubah**: `mobile/src/services/api.ts` — Menambahkan metode `detectLanguage()`.
- **Diubah**: `mobile/app.json` (`version: 2.2.0`, `versionCode: 3`, wiring ikon & splash), `mobile/package.json` (`2.2.0`), `backend/app/config.py` (`2.2.0`), `README.md`.

### Bug yang Diperbaiki
1. Fallback buta ke Bahasa Indonesia (`return "id"`) saat bahasa tidak dikenali di `translation_engine.py`.
2. Ketiadaan aset ikon & splash Android di `mobile/assets/` yang dibutuhkan EAS Build.
3. Ketiadaan mode WAL & `busy_timeout` pada SQLite untuk request konkuren.
4. Tombol TTS belum memiliki status berhenti (`Stop`) saat sedang berbicara.
5. Ketidakselarasan nomor versi antara `README.md` (`2.0.0`) dan `config.py`/`app.json` (`2.1.0`).

### Fitur yang Belum Selesai / Kendala Tersisa
- Compile APK/AAB Android melalui EAS Build dan `npm install`/`tsc --noEmit` belum dijalankan langsung di Linux sandbox (tidak ada registri npm, Android SDK/Gradle, atau login Expo EAS).
- Evaluasi akurasi penutur asli dan Gemini live memerlukan `GEMINI_API_KEY` dan validasi komunitas penutur daerah.

## v2.1.0 — Technical Fix & Mobile Completion
- Explicit SQLite connection closing (`@contextmanager`), zero `ResourceWarning`.
- Speech-to-Text endpoint `POST /stt/transcribe` & `SpeechRecorderModal.tsx`.
- Environment separation (`mobile/src/config/env.ts`) tanpa URL placeholder.
- Audit kode ISO 639-3 / Glottolog 5.4 (`xay`, `tnt`, `jav_banten`).

## v2.0.0 — Full Restructuring & Mobile App
- Transformasi awal dari aplikasi web analisis nuansa menjadi aplikasi mobile penerjemah bahasa daerah Indonesia.
