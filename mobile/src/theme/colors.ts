export const COLORS = {
  // Brand — Identitas Visual Nusantara Modern
  indigo: '#16324F',
  indigoLight: '#234B75',
  indigoSoft: '#EAF0F6',
  terracotta: '#B55B34',
  gold: '#C48A2C',
  goldSoft: '#FBF3E2',
  emerald: '#1E6B52',
  emeraldSoft: '#E6F4EF',

  // Surfaces
  background: '#FBF8F3',
  surface: '#FFFFFF',
  surfaceMuted: '#F3EFE8',
  border: '#E5DDD0',

  // Text
  textPrimary: '#1A2433',
  textSecondary: '#5A6675',
  textMuted: '#8893A2',
  textOnDark: '#FFFFFF',

  // Status
  statusFullyBg: '#E6F4EF',
  statusFullyText: '#145A43',
  statusBetaBg: '#E8F1FA',
  statusBetaText: '#1A4E82',
  statusDictBg: '#FBF3E2',
  statusDictText: '#8A5A10',
  statusCatalogBg: '#F2EFEA',
  statusCatalogText: '#5A626D',
  statusUnavailableBg: '#FBECEB',
  statusUnavailableText: '#8E2B25',

  danger: '#B43832',
  warning: '#B57414',
  warningBg: '#FFF7E6',
  infoBg: '#EDF4FB',
  infoText: '#1D4D7B',
} as const;

export const REGIONS = [
  'Semua',
  'Sumatra',
  'Jawa',
  'Bali dan Nusa Tenggara',
  'Kalimantan',
  'Sulawesi',
  'Maluku',
  'Papua',
] as const;

export const STATUS_LABELS: Record<string, { label: string; short: string; bg: string; text: string }> = {
  FULLY_SUPPORTED: {
    label: 'Didukung Penuh',
    short: 'PENUH',
    bg: COLORS.statusFullyBg,
    text: COLORS.statusFullyText,
  },
  BETA: {
    label: 'Beta (Perlu Validasi)',
    short: 'BETA',
    bg: COLORS.statusBetaBg,
    text: COLORS.statusBetaText,
  },
  DICTIONARY_ONLY: {
    label: 'Hanya Kamus',
    short: 'KAMUS',
    bg: COLORS.statusDictBg,
    text: COLORS.statusDictText,
  },
  CATALOG_ONLY: {
    label: 'Hanya Katalog',
    short: 'KATALOG',
    bg: COLORS.statusCatalogBg,
    text: COLORS.statusCatalogText,
  },
  NOT_AVAILABLE: {
    label: 'Belum Tersedia',
    short: 'BELUM ADA',
    bg: COLORS.statusUnavailableBg,
    text: COLORS.statusUnavailableText,
  },
};
