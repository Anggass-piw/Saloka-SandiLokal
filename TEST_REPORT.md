# Laporan Pengujian — SandiLokal — Bahasa Nusantara

## Hasil verifikasi yang dijalankan

- **Backend:** seluruh unit dan integration test lulus dengan `python -W error::ResourceWarning -m unittest discover -s tests -v` (Python 3.12, `google-genai` 1.75.0), termasuk test baru: hapus favorit per perangkat, retensi riwayat, parsing respons Gemini tiruan (mock), dan konsistensi versi.
- **Mobile:** unit test util lulus dengan `npm test` (Node 24, type stripping bawaan; 7 test untuk validasi kode perangkat, URL backend, validasi teks, dan aturan auto-detect). `npm run typecheck` tidak dijalankan ulang di lingkungan ini karena dependensi Expo tidak dipasang.
- **Smoke test server sungguhan (uvicorn + curl):** `/history` tanpa `X-Device-Id` → 400; riwayat perangkat A tidak terlihat perangkat B; B menghapus riwayat tidak menghapus milik A; teks campuran dengan sumber `auto` ditolak.
- **Mobile typecheck:** `npx tsc --noEmit` exit code 0 (sebelumnya gagal dengan 2 error TypeScript).
- **Versi dependensi mobile:** seluruh paket yang terdaftar di `expo/bundledNativeModules.json` (Expo SDK 52) sesuai dengan versi terpasang (0 ketidaksesuaian).
- **`expo-doctor`:** 15 dari 18 check lulus. 3 check lainnya (skema `app.json`, versi native module, React Native Directory) memerlukan koneksi ke server Expo dan tidak dapat dijalankan di lingkungan pengujian ini.
- **Katalog:** 49 bahasa. **Kamus:** 317 entri (32 entri awal + 285 entri tambahan 2026-12-19 berstatus `needs_native_review`, sumber CC BY-SA 4.0; belum divalidasi penutur asli). **Sampel evaluasi:** 7.

## Belum dapat diverifikasi di lingkungan ini

- APK/AAB belum dibangun (butuh EAS CLI, akun EAS, dan Android build service).
- Belum ada pengujian pada perangkat Android/iOS fisik, termasuk pembuatan ID perangkat dengan `expo-crypto` dan alur deteksi otomatis di layar.
- Panggilan nyata ke Gemini (terjemahan AI dan speech-to-text) belum diuji karena tidak ada `GEMINI_API_KEY`. Yang teruji: pembuatan client dengan timeout dan tanda tangan fungsi `google-genai` 1.75.0 yang dipakai kode.
- Migrasi Postgres/Supabase (`database/schema.sql` dan `migrations/002`) belum dijalankan pada database Postgres. Migrasi SQLite sudah diuji, termasuk database lama.
- Workflow GitHub Actions belum dijalankan (sintaks YAML valid).
- Web `frontend/` (Next.js): `npm run build` lulus dan alur utama (terjemah, deteksi otomatis, katalog, detail bahasa, kamus, favorit, riwayat, analisis nuansa, usulan koreksi) dicoba langsung di browser pada lebar mobile dan desktop. Pengujian otomatis browser (Playwright/E2E) belum ditambahkan.
- Aplikasi mobile native (Expo) belum dijalankan ulang setelah perubahan backend ini; typecheck mobile tidak dijalankan di lingkungan ini karena dependensi Expo tidak dipasang.

## Catatan rilis

- Backend dan aplikasi mobile harus di-deploy bersamaan: aplikasi mobile lama (tanpa `X-Device-Id`) tidak akan dapat memuat riwayat/favorit dari backend baru, sedangkan aplikasi baru tetap bisa menerjemahkan ke backend lama.
- Riwayat/favorit lama di server (tanpa pemilik) tidak lagi ditampilkan; data tidak dihapus dari database.
- Sebelum merilis build baru ke Play Store, naikkan Android `versionCode` di `mobile/app.json`.
- `.env` mobile harus berisi `EXPO_PUBLIC_API_URL` yang dapat diakses perangkat. Jangan memasukkan `GEMINI_API_KEY` ke aplikasi mobile.
