# Sumber Data Katalog Bahasa & Lisensi

Katalog awal SandiLokal memuat **49 entri bahasa/varietas** yang dikelompokkan dalam 7 wilayah geografis Indonesia ditambah Bahasa Indonesia (`id`) sebagai bahasa nasional dan bahasa perantara (*pivot*).

| ID Sumber | Nama Sumber | URL Referensi | Lisensi / Penggunaan |
|---|---|---|---|
| `src_peta_bahasa` | Peta Bahasa — Badan Pengembangan dan Pembinaan Bahasa (Kemendikdasmen RI) | https://petabahasa.kemdikbud.go.id/ | Informasi Publik Pemerintah RI (rujukan metadata nama bahasa, provinsi, dan sebaran) |
| `src_iso_639_3` | ISO 639-3 Code Tables (SIL International) | https://iso639-3.sil.org/ | Referensi kode bahasa standar tiga huruf internasional |
| `src_glottolog` | Glottolog (Max Planck Institute for Evolutionary Anthropology) | https://glottolog.org/ | CC BY 4.0 (rujukan klasifikasi rumpun dan Glottocode) |
| `src_sandilokal_demo` | SandiLokal Initial Seed & Demo Corpus | Internal proyek | MIT (contoh awal berstatus `demo` / `reviewed` awal; wajib divalidasi penutur asli untuk produksi) |
| `src_wikivoyage` | Wikivoyage — phrasebook bahasa daerah (Jawa, Sunda, Madura, Bali, Minangkabau, Bugis, Banjar, Sasak, Makassar, Betawi) | https://en.wikivoyage.org/ | CC BY-SA 4.0 (fakta leksikal: kata, terjemahan, tabel angka/warna/hari/arah) |
| `src_wiktionary` | Wiktionary / Wikikamus — entri leksikal & `Lampiran:Daftar Swadesh` | https://en.wiktionary.org/ , https://id.wiktionary.org/ | CC BY-SA 4.0 |
| `src_wikipedia` | Wikipedia (en/id) — artikel bahasa, tata bahasa, dan templat kamus | https://en.wikipedia.org/ , https://id.wikipedia.org/ | CC BY-SA 4.0 |
| `src_wikibooks` | Wikibooks — Adikamus Sunda-Indonesia | https://id.wikibooks.org/wiki/Adikamus_Sunda-Indonesia | CC BY-SA 4.0 |

### Sumber kosakata kamus (entri `needs_native_review`)

Entri kamus hasil riset 2026-12-19 (285 entri) diverifikasi silang dari halaman berikut (semua CC BY-SA 4.0) dan seluruhnya berstatus `needs_native_review` (belum divalidasi penutur asli):

- **Wikivoyage**: `Javanese_phrasebook`, `Sundanese_phrasebook`, `Madurese_phrasebook`, `Balinese_phrasebook`, `Minangkabau_phrasebook`, `Bugis_phrasebook`, `Banjar_phrasebook`, `Sasak_phrasebook`, `Makassar_phrasebook`, `Betawi_phrasebook` (`https://en.wikivoyage.org/wiki/<Nama>_phrasebook`).
- **Wiktionary/Wikikamus**: `https://en.wiktionary.org/wiki/Appendix:Sundanese_Swadesh_list`; `https://id.wiktionary.org/wiki/Lampiran:Daftar_Swadesh_bahasa_Bugis`, `.../Batak_Toba`, `.../Betawi`; halaman kata `https://en.wiktionary.org/wiki/peu%C3%AB`, `ul%C3%B4n`, `l%C3%B4n`, `lh%C3%A8%C3%AB`, `tuj%C3%B4h`, `sipl%C3%B4h`, `aer`, `torang`, `brapa`, `pigi`, `ambo`, `inyo`, `aia`.
- **Wikipedia**: `https://id.wikipedia.org/wiki/Bahasa_Banjar`, `Bahasa_Madura`, `Bahasa_Makassar`, `Bahasa_Betawi`, `Bahasa_Ngaju`, `Templat:Kamus_Ngaju`, `Bahasa_Melayu_Ambon`, `Bahasa_Melayu_Papua`; `https://en.wikipedia.org/wiki/Madurese_language`, `Horas`, `Ambonese_Malay`, `Papuan_Malay`.
- **Wikibooks**: `https://id.wikibooks.org/wiki/Adikamus_Sunda-Indonesia/H` dan `/B`.

Kewajiban lisensi: karena sumber berlisensi CC BY-SA 4.0, atribusi dicantumkan di field `source_reference` setiap entri dan dataset turunan wajib memakai lisensi yang kompatibel (ShareAlike). Hanya fakta leksikal (kata, padanan, contoh singkat) yang diambil; prosa sumber tidak disalin. Kandidat yang meragukan tidak dimasukkan dan dicatat di `datasets/REVIEW_QUEUE.md`.

## Prinsip Linguistik Katalog
1. **Tidak menyamakan satu pulau/etnis menjadi satu bahasa**:
   - Bahasa Dayak dipisahkan menjadi Dayak Ngaju (`nij`), Dayak Iban (`iba`), Dayak Ma'anyan (`mhy`), Dayak Kayan (`kzf`), dan Dayak Kendayan/Kanayatn (`knx`).
   - Bahasa Batak dipisahkan menjadi Batak Toba (`bbc`), Batak Karo (`btx`), Batak Mandailing (`btm`), dan Batak Simalungun (`bts`).
   - Varietas Melayu dibedakan: Melayu Riau, Melayu Palembang (Musi), Melayu Manado, Melayu Ambon, dan Melayu Papua.
   - Bahasa Papua Non-Austronesia dipisahkan dari Melayu Papua (`pmy`): Sentani, Dani Lembah Baliem, Mee (Ekari), Asmat Pusat.
2. **Pemisahan data evaluasi**: `datasets/evaluation_samples.json` dipisahkan dari kamus referensi agar pengujian terukur tidak bias.
