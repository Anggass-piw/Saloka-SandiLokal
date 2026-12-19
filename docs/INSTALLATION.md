# Panduan Instalasi & Konfigurasi

## Prasyarat
- Python 3.10+ (diuji pada Python 3.11.2)
- Node.js 18+ atau 20 LTS
- npm 9+
- Expo Go (opsional untuk uji cepat di HP fisik)

## 1. Instalasi Backend (FastAPI)

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\Activate.ps1
pip install -r requirements.txt
cp .env.example .env
```

Isi `backend/.env`:
```env
GEMINI_API_KEY=isi_api_key_gemini_anda
GEMINI_MODEL=gemini-2.5-flash
CORS_ORIGINS=http://localhost:3000,http://localhost:8081
SANDILOKAL_DB_PATH=./data/sandilokal.sqlite3
RATE_LIMIT_PER_MINUTE=60
GEMINI_TIMEOUT_SECONDS=20
TRUST_PROXY_HEADERS=false
```

Jalankan server:
```bash
uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

Database SQLite dan katalog awal otomatis dibuat serta diisi saat server pertama kali dijalankan.

### Import Dataset Terjemahan Tambahan (JSON/CSV)
```bash
cd backend
python3 -m app.seed_importer --import-translations ../datasets/example_import_template.json
```

## 2. Aplikasi Web Responsif (mobile & desktop)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Buka `http://localhost:3000`. Secara default frontend meneruskan `/api/*` ke `http://localhost:8000`.
Ubah `BACKEND_URL` di `frontend/.env` jika backend berjalan di alamat/port lain, lalu jalankan ulang `npm run dev` (atau `npm run build` + `npm start` untuk mode produksi).

Fitur yang tersedia di web:
- **Terjemah** — teks Indonesia ↔ bahasa daerah, deteksi bahasa otomatis, pilihan dialek & gaya bahasa, salin, suara perangkat (bila didukung), favorit, dan usulan koreksi.
- **Jelajah** — katalog 49 bahasa (filter wilayah/status/pencarian, detail dialek & catatan budaya) dan Kamus Nusantara.
- **SandiPedia** — glosarium makna pragmatis istilah lokal.
- **Analisis** — analisis nuansa pesan (fitur sekunder).
- **Riwayat** — riwayat terjemahan, favorit, dan riwayat analisis nuansa per perangkat/browser.

## 3. Aplikasi Mobile Native (Expo, opsional)

```bash
cd mobile
npm install
cp .env.example .env
```

Arahkan `EXPO_PUBLIC_API_URL` ke:
- **Produksi / HP Fisik**: URL HTTPS backend yang sudah di-deploy (mis. `https://api.domain-anda.com`).
- **Pengujian LAN lokal**: IP komputer di jaringan Wi-Fi yang sama (mis. `http://192.168.1.10:8000`). **Jangan gunakan `localhost`** saat menjalankan di HP fisik.

Jalankan aplikasi:
```bash
npx expo start
```
