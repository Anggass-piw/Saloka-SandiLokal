/**
 * Pure helpers (tanpa dependensi React Native) agar bisa diuji dengan `npm test`.
 */

export const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;

/** ID perangkat harus 16–64 karakter huruf, angka, garis bawah, atau tanda hubung. */
export function isValidDeviceId(value: unknown): value is string {
  return typeof value === 'string' && DEVICE_ID_PATTERN.test(value);
}

/** Rapikan alamat backend: buang spasi dan garis miring di akhir. */
export function normalizeBackendUrl(raw: string | null | undefined): string {
  return (raw || '').trim().replace(/\/+$/, '');
}

/** Backend dianggap siap jika URL http(s) valid dan bukan placeholder. */
export function isUsableBackendUrl(url: string | null | undefined): boolean {
  const cleaned = normalizeBackendUrl(url);
  if (!cleaned || cleaned.includes('example.com')) return false;
  if (!cleaned.startsWith('http://') && !cleaned.startsWith('https://')) return false;
  return true;
}

export function getBackendConfigMessage(url: string | null | undefined): string | null {
  const cleaned = normalizeBackendUrl(url);
  if (!cleaned) {
    return (
      'Alamat backend (EXPO_PUBLIC_API_URL) belum dikonfigurasi. ' +
      'Mode offline aktif untuk katalog, kamus lokal, favorit, dan riwayat.'
    );
  }
  if (cleaned.includes('example.com')) {
    return (
      'Alamat backend masih berupa placeholder. ' +
      'Atur EXPO_PUBLIC_API_URL ke server FastAPI Anda yang aktif.'
    );
  }
  if (!isUsableBackendUrl(cleaned)) {
    return 'Alamat backend harus diawali http:// atau https://.';
  }
  return null;
}

export const MAX_TRANSLATE_TEXT = 2000;

/** Validasi teks sebelum dikirim ke /translate. Mengembalikan pesan galat atau null. */
export function validateTranslateInput(text: string): string | null {
  const clean = text.trim();
  if (!clean) return 'Tulis teks terlebih dahulu sebelum diterjemahkan.';
  if (clean.length > MAX_TRANSLATE_TEXT) {
    return `Teks maksimal ${MAX_TRANSLATE_TEXT} karakter.`;
  }
  return null;
}

/**
 * Deteksi bahasa hanya boleh diteruskan jika status `detected` dan ada bahasa yang dikenali.
 * Teks campuran/ambigu/tidak dikenali wajib memilih bahasa manual.
 */
export function canAutoTranslateWith<
  T extends { status: string; detected_language: string | null },
>(detection: T): detection is T & { status: 'detected'; detected_language: string } {
  return detection.status === 'detected' && Boolean(detection.detected_language);
}
