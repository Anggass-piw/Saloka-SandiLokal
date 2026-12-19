/**
 * Konfigurasi lingkungan aplikasi mobile SandiLokal.
 *
 * ATURAN KEAMANAN: Jangan pernah menaruh GEMINI_API_KEY di aplikasi mobile.
 * Semua permintaan AI melewati backend FastAPI di EXPO_PUBLIC_API_URL.
 */

import {
  getBackendConfigMessage,
  isUsableBackendUrl,
  normalizeBackendUrl,
} from '../utils/validation';

export type AppEnvironment = 'development' | 'preview' | 'production';

const rawEnv = (process.env.EXPO_PUBLIC_APP_ENV || (__DEV__ ? 'development' : 'production')).trim();

export const APP_ENV: AppEnvironment =
  rawEnv === 'development' || rawEnv === 'preview' || rawEnv === 'production'
    ? rawEnv
    : __DEV__
      ? 'development'
      : 'production';

export const API_BASE_URL: string = normalizeBackendUrl(process.env.EXPO_PUBLIC_API_URL || '');

export const IS_BACKEND_CONFIGURED: boolean = isUsableBackendUrl(API_BASE_URL);

export function getBackendStatusMessage(): string | null {
  return getBackendConfigMessage(API_BASE_URL);
}
