# SandiLokal — Bahasa Nusantara

> *"Satukan Nusantara Melalui Bahasa."*

SandiLokal telah berevolusi dari prototipe analisis nuansa komunikasi menjadi fondasi aplikasi mobile penerjemah bahasa daerah Indonesia berbasis **React Native (Expo + TypeScript + Expo Router)** dan backend **Python FastAPI + SQLite/PostgreSQL**.

Fitur analisis nuansa budaya/pragmatik dari versi sebelumnya tetap dipertahankan sebagai fitur sekunder (`/analyze` dan layar **Analisis Nuansa** di aplikasi mobile).

## Struktur Proyek

```text
SandiLokal-Nusantara-Mobile/
├── mobile/                  # Aplikasi mobile React Native + Expo + TypeScript
│   ├── app/                 # Expo Router screens (5 tab + modal/detail)
│   ├── src/                 # Theme, types, API client, offline AsyncStorage, components
│   ├── app.json             # Konfigurasi Android & iOS
│   ├── eas.json             # Profil build APK (preview) & AAB (production)
│   └── .env.example         # Hanya EXPO_PUBLIC_API_URL (tanpa API key!)
├── backend/                 # Python FastAPI
│   ├── app/
│   │   ├── main.py          # Endpoint REST v2 + legacy /analyze, /glossary, /feedback
│   │   ├── config.py        # Konfigurasi environment, CORS, rate limit
│   │   ├── database.py      # SQLite terstruktur (11 tabel Nusantara + analysis_logs)
│   │   ├── seed_importer.py # Seeder idempotent & importer dataset JSON/CSV
│   │   ├── translation_engine.py # Mesin penerjemahan modular 6-langkah
│   │   ├── engine.py        # Dipertahankan: analisis nuansa budaya legacy
│   │   ├── store.py         # Dipertahankan: penyimpanan analisis legacy
│   │   ├── glossary_data.py # Dipertahankan: glosarium & normalisasi slang legacy
│   │   └── rate_limit.py    # Rate limiting thread-safe per IP
│   ├── tests/               # 46 unit & integration test otomatis
│   └── .env.example         # GEMINI_API_KEY hanya disimpan di sini!
├── database/
│   ├── schema.sql           # Skema PostgreSQL/Supabase untuk deployment
│   └── migrations/
│       └── 001_initial_nusantara_schema.sql
├── datasets/
│   ├── languages_catalog.json   # Katalog 49 bahasa daerah (7 wilayah, 70 dialek)
│   ├── dictionary_entries.json  # 317 entri Kamus Nusantara (32 awal DEMO/seed + 285 entri riset needs_native_review)
│   ├── REVIEW_QUEUE.md          # Antrean tinjauan penutur asli & kandidat yang tidak dimasukkan
│   ├── evaluation_samples.json  # Sampel evaluasi terpisah
│   ├── example_import_template.json
│   └── example_import_template.csv
├── docs/
│   ├── DATASET_SOURCES.md
│   ├── INSTALLATION.md
│   └── BUILD_APK_AAB.md
├── frontend/                # Aplikasi web Next.js 14 responsif (mobile & desktop): Terjemah, Jelajah, SandiPedia, Analisis, Riwayat
├── CHANGELOG.md
└── TEST_REPORT.md
```

## Status Dukungan Bahasa (Transparan)

SandiLokal **tidak mengklaim seluruh bahasa Indonesia sudah bisa diterjemahkan penuh**. Setiap bahasa di katalog memiliki status eksplisit:

| Status | Jumlah | Keterangan |
|---|---|---|
| `FULLY_SUPPORTED` | 1 | Bahasa Indonesia (`id`) sebagai bahasa sumber, tujuan, dan pivot |
| `BETA` | 7 | Jawa, Sunda, Bali, Madura, Minangkabau, Bugis, Banjar (kamus lokal + AI Gemini bila aktif; perlu validasi penutur asli) |
| `DICTIONARY_ONLY` | 8 | Betawi, Aceh, Batak Toba, Sasak, Dayak Ngaju, Makassar, Melayu Ambon, Melayu Papua |
| `CATALOG_ONLY` | 32 | Metadata linguistik (ISO 639-3 / Glottolog, rumpun, dialek, wilayah) tersedia untuk dieksplorasi |
| `NOT_AVAILABLE` | 1 | Asmat Pusat (tercatat di katalog, korpus digital belum memadai) |

> **Prinsip Kejujuran:** Apabila `GEMINI_API_KEY` belum dikonfigurasi atau bahasa berstatus `CATALOG_ONLY`/`NOT_AVAILABLE`, backend menolak mengarang terjemahan dan hanya mengembalikan data yang benar-benar ada di Kamus Nusantara lokal.
>
> **Status kamus:** 317 entri — 32 entri awal (seed/demo) dan 285 entri tambahan (2026-12-19) dari sumber berlisensi terbuka CC BY-SA 4.0 (Wikivoyage, Wiktionary/Wikikamus, Wikipedia, Wikibooks). Seluruh entri tambahan berstatus `needs_native_review`: **belum divalidasi penutur asli**. Kandidat yang meragukan tidak dimasukkan dan dicatat di `datasets/REVIEW_QUEUE.md`.

## Deteksi Bahasa Otomatis

Pada layar terjemahan, pilih **Dari → Deteksi Otomatis**. Saat tombol Terjemahkan ditekan, aplikasi memanggil endpoint `POST /detect-language`. Jika bahasa terdeteksi dengan cukup bukti, bahasa sumber dan petunjuk dialek ditampilkan lalu proses terjemahan dilanjutkan. Jika teks ambigu, campuran, terlalu pendek, atau tidak dikenali, aplikasi menghentikan proses dan meminta pemilihan bahasa manual—tidak menganggap teks sebagai Bahasa Indonesia secara otomatis. Deteksi ini masih berbasis penanda leksikal/kamus dan berstatus beta; hasilnya perlu dikonfirmasi untuk teks pendek atau ragam bahasa yang belum tercakup. Perilaku yang sama berlaku di backend: `POST /translate` dengan sumber `auto` menolak teks campuran/ambigu, bukan menerjemahkannya diam-diam.

## Privasi & Keamanan

- **Riwayat & favorit dipisah per perangkat.** Aplikasi membuat ID acak (UUID) saat pertama dibuka dan mengirimnya lewat header `X-Device-Id`. Endpoint `/history` dan `/favorites` mewajibkan header ini; data satu perangkat tidak terlihat atau terhapus oleh perangkat lain. `/translate` tanpa header ini tetap berfungsi tetapi tidak menyimpan riwayat. ID ini bukan akun login, jadi tidak ada sinkronisasi antar perangkat.
- **ID perangkat adalah kunci rahasia, bukan login.** Siapa pun yang tahu ID tersebut dapat membaca riwayat & favoritnya. Di web, kode perangkat bisa disalin dan dipulihkan di tab **Riwayat → Data & privasi** (berguna setelah ganti browser). Menghapus data aplikasi/browser atau uninstal aplikasi mobile akan menghapus ID-nya, sehingga riwayat di server tidak bisa diakses lagi dari perangkat itu.
- **Hak hapus data.** Web: **Riwayat → Hapus semua data saya** (riwayat + favorit). Mobile: **Pengaturan → Hapus Riwayat & Favorit Saya di Server**. Backend menyediakan `DELETE /history` dan `DELETE /favorites` yang hanya menghapus data milik perangkat peminta.
- **Retensi riwayat.** `HISTORY_RETENTION_DAYS` (default 90 hari) menghapus riwayat terjemahan yang lebih tua saat server dimulai. Isi `0` untuk menyimpan tanpa batas waktu.
- **Data ke Google Gemini.** Teks yang diterjemahkan dikirim ke Google Gemini hanya jika `GEMINI_API_KEY` diisi di backend (dan untuk STT). Tanpa kunci itu, teks hanya diproses di server SandiLokal. Web dan mobile menampilkan pemberitahuan privasi ini; hindari mengirim data pribadi sensitif.
- **Rate limit** memakai IP koneksi langsung. Header `X-Forwarded-For` hanya dipercaya jika `TRUST_PROXY_HEADERS=true` (set hanya di belakang reverse proxy tepercaya). Penghitung rate limit disimpan di memori **satu proses**; jika backend dijalankan dengan beberapa worker, batas efektif menjadi N kali lipat — gunakan rate limit di reverse proxy atau penyimpanan bersama (mis. Redis) untuk batas global.
- **Timeout Gemini** dapat diatur lewat `GEMINI_TIMEOUT_SECONDS` (default 20 detik).
- `GEMINI_API_KEY` hanya ada di backend, tidak pernah di aplikasi mobile.

## Quick Start

### 1. Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt          # tambahkan requirements-dev.txt untuk menjalankan test
cp .env.example .env        # Isi GEMINI_API_KEY jika ingin mengaktifkan penerjemahan AI
uvicorn app.main:app --reload --port 8000
```

Dokumentasi Swagger tersedia di `http://localhost:8000/docs`.

### 2. Aplikasi Web (mobile & desktop)

Aplikasi web di folder `frontend/` adalah antarmuka lengkap SandiLokal yang bisa langsung dipakai di browser HP maupun komputer: terjemah (termasuk deteksi bahasa otomatis), jelajah katalog 49 bahasa, Kamus Nusantara, SandiPedia, analisis nuansa, riwayat, dan favorit.

```bash
cd frontend
npm install
cp .env.example .env        # default sudah meneruskan /api ke http://localhost:8000
npm run dev                 # buka http://localhost:3000
```

Semua panggilan `/api/*` diteruskan ke backend lewat proxy Next.js (`BACKEND_URL`), sehingga tidak perlu mengatur CORS untuk pengembangan lokal. Jika backend berada di alamat lain, ubah `BACKEND_URL` di `frontend/.env`. Untuk produksi, jalankan `npm run build` lalu `npm start`.

### 3. Mobile Native (Expo, opsional)

```bash
cd mobile
npm install
cp .env.example .env        # Arahkan EXPO_PUBLIC_API_URL ke backend deployment / IP LAN
npx expo start
```

### 4. Menjalankan Pengujian Otomatis

```bash
cd backend
python3 -m unittest discover -s tests -v

cd ../mobile
npm test                    # unit test util (Node 22.6+)
npm run typecheck

cd ../frontend
npm run build
```

Lockfile (`package-lock.json`) tersedia di `mobile/` dan `frontend/`; CI memakai `npm ci` agar versi dependensi selalu sama.

Pengujian yang sama dijalankan otomatis oleh GitHub Actions (`.github/workflows/ci.yml`).

## Dokumentasi Lengkap

- [Panduan Instalasi & Konfigurasi](./docs/INSTALLATION.md)
- [Panduan Build Android APK & AAB](./docs/BUILD_APK_AAB.md)
- [Sumber Dataset & Lisensi](./docs/DATASET_SOURCES.md)
- [Laporan Perubahan (Changelog)](./CHANGELOG.md)
- [Laporan Pengujian](./TEST_REPORT.md)
