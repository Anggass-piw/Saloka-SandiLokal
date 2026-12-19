# Laporan Audit Dataset — SandiLokal v2.1

Audit menyeluruh dilakukan terhadap **49 entri bahasa/varietas** di `datasets/languages_catalog.json` dan **32 entri kamus** di `datasets/dictionary_entries.json`.

## Perbaikan Kode ISO 639-3 & Glottocode (Terverifikasi via Glottolog 5.4)
| Sebelum (v2.0) | Sesudah (v2.1) | Bahasa | Bukti Referensi |
|---|---|---|---|
| `id: kzx`, `iso: kzf`, `glottocode: kaya1328` | `id: xay`, `iso: xay`, `glottocode: kaya1324` | Dayak Kayan (Kayan Mahakam) | Glottolog `kaya1324` / ISO 639-3 `xay` |
| `id: txm`, `iso: tnt`, `glottocode: tont1239` | `id: tnt`, `iso: tnt`, `glottocode: tont1239` | Minahasa (Tontemboan) | Glottolog `tont1239` / ISO 639-3 `tnt` |
| `id: tes_banten`, `iso: jav` | `id: jav_banten`, `iso: jav` | Jawa Banten (Varietas Serang) | Varietas regional Jawa (ISO `jav`) |

## Ringkasan Status Validasi
- Seluruh 3 entri warisan SandiPedia yang telah diperiksa sebelumnya tetap berstatus `reviewed`.
- Penambahan 4 entri salam pagi (Jawa Krama Inggil, Sunda Lemes, Bali Alus, Minangkabau) di v2.1 diberi label eksplisit `demo_pending_native_review` dan **tidak** diklaim tervalidasi penutur asli.
- Tidak ada lisensi yang diklaim tanpa sumber: setiap entri merujuk ke salah satu dari 4 sumber di `data_sources`.
