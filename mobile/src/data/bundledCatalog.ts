import type { DictionaryEntry, LanguageSummary } from '../types/api';

// Snapshot ringkas untuk memastikan katalog & kamus dasar tetap tampil saat pertama kali offline.
export const BUNDLED_LANGUAGES: LanguageSummary[] = [
  {
    id: 'id', name: 'Bahasa Indonesia', alt_names: ['Indonesian'], iso_639_3: 'ind', glottocode: 'indo1316',
    family: 'Austronesia > Melayo-Polinesia', region: 'Nasional', provinces: ['Seluruh Provinsi Indonesia'],
    writing_system: 'Latin', support_status: 'FULLY_SUPPORTED', native_validation_status: 'verified_reference',
    tts_supported: true, tts_locale: 'id-ID', stt_supported: true, stt_locale: 'id-ID', is_popular: true,
    description: 'Bahasa resmi dan bahasa persatuan Republik Indonesia.', cultural_note: 'Berfungsi sebagai bahasa sumber, tujuan, dan perantara (pivot).',
    dialect_count: 2,
  },
  {
    id: 'jv', name: 'Jawa', alt_names: ['Basa Jawa'], iso_639_3: 'jav', glottocode: 'java1254',
    family: 'Austronesia > Jawa', region: 'Jawa', provinces: ['Jawa Tengah', 'DI Yogyakarta', 'Jawa Timur'],
    writing_system: 'Latin, Aksara Jawa', support_status: 'BETA', native_validation_status: 'needs_native_review',
    tts_supported: false, stt_supported: false, is_popular: true,
    description: 'Bahasa daerah terbesar di Indonesia dengan tingkat tutur Ngoko, Madya, dan Krama.',
    cultural_note: 'Pemilihan tingkat tutur mencerminkan kesopanan dan kedekatan.', dialect_count: 6,
  },
  {
    id: 'su', name: 'Sunda', alt_names: ['Basa Sunda'], iso_639_3: 'sun', glottocode: 'sund1252',
    family: 'Austronesia > Sunda', region: 'Jawa', provinces: ['Jawa Barat', 'Banten'],
    writing_system: 'Latin, Aksara Sunda', support_status: 'BETA', native_validation_status: 'needs_native_review',
    tts_supported: false, stt_supported: false, is_popular: true,
    description: 'Bahasa daerah utama di Jawa Barat dan Banten dengan undak-usuk basa.',
    cultural_note: "Sapaan 'punten' dan 'mangga' mencerminkan kerendahan hati.", dialect_count: 3,
  },
  {
    id: 'ban', name: 'Bali', alt_names: ['Basa Bali'], iso_639_3: 'ban', glottocode: 'bali1278',
    family: 'Austronesia > Bali-Sasak-Sumbawa', region: 'Bali dan Nusa Tenggara', provinces: ['Bali'],
    writing_system: 'Latin, Aksara Bali', support_status: 'BETA', native_validation_status: 'needs_native_review',
    tts_supported: false, stt_supported: false, is_popular: true,
    description: 'Bahasa daerah utama di Pulau Bali dengan tingkatan Sor-Singgih Basa.',
    cultural_note: "Ungkapan 'suksma' lazim digunakan sebagai tanda terima kasih.", dialect_count: 3,
  },
  {
    id: 'min', name: 'Minangkabau', alt_names: ['Baso Minang'], iso_639_3: 'min', glottocode: 'mina1268',
    family: 'Austronesia > Melayik', region: 'Sumatra', provinces: ['Sumatera Barat'],
    writing_system: 'Latin', support_status: 'BETA', native_validation_status: 'needs_native_review',
    tts_supported: false, stt_supported: false, is_popular: true,
    description: 'Bahasa daerah masyarakat Minangkabau.', cultural_note: 'Kaya tradisi Kato Nan Ampek.', dialect_count: 2,
  },
  {
    id: 'bug', name: 'Bugis', alt_names: ['Basa Ugi'], iso_639_3: 'bug', glottocode: 'bugi1244',
    family: 'Austronesia > Sulawesi Selatan', region: 'Sulawesi', provinces: ['Sulawesi Selatan'],
    writing_system: 'Latin, Aksara Lontara', support_status: 'BETA', native_validation_status: 'needs_native_review',
    tts_supported: false, stt_supported: false, is_popular: true,
    description: 'Bahasa daerah suku Bugis dengan sastra Lontara.', cultural_note: "Menjunjung Siri' na Pacce.", dialect_count: 3,
  },
];

export const BUNDLED_DICTIONARY: DictionaryEntry[] = [
  {
    id: 'dict_jv_001', language_id: 'jv', language_name: 'Jawa', dialect: 'Ngoko',
    word: 'piye kabare?', indonesian_translation: 'apa kabar?', literal_meaning: 'bagaimana kabarnya?',
    context_note: 'Sapaan akrab untuk teman sebaya.', pronunciation: 'pi-yé ka-ba-ré',
    formality: 'Informal / Akrab', category: 'Salam & Sapaan', region: 'Jawa',
    example_sentence: 'Halo Rek, piye kabare saiki?', example_translation: 'Halo teman, apa kabarnya sekarang?',
    validation_status: 'demo',
  },
  {
    id: 'dict_su_001', language_id: 'su', language_name: 'Sunda', dialect: 'Lemes',
    word: 'punten', indonesian_translation: 'permisi / maaf', literal_meaning: 'maaf / permisi',
    context_note: 'Kata pembuka sopan untuk meminta izin atau menyela.', pronunciation: 'pun-tén',
    formality: 'Formal / Sopan', category: 'Salam & Sapaan', region: 'Jawa',
    example_sentence: 'Punten Kang, bade tumaros alamat.', example_translation: 'Permisi Kak, mau bertanya alamat.',
    validation_status: 'reviewed',
  },
  {
    id: 'dict_ban_001', language_id: 'ban', language_name: 'Bali', dialect: 'Alus',
    word: 'suksma', indonesian_translation: 'terima kasih', literal_meaning: 'terima kasih',
    context_note: 'Ungkapan terima kasih sopan dalam bahasa Bali.', pronunciation: 'suks-ma',
    formality: 'Formal / Sopan', category: 'Salam & Sapaan', region: 'Bali dan Nusa Tenggara',
    example_sentence: 'Matur suksma sampun rawuh.', example_translation: 'Terima kasih sudah hadir.',
    validation_status: 'demo',
  },
];
