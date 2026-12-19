import type {
  AnalyzeResponse,
  DialectItem,
  DictionaryEntry,
  FavoriteItem,
  HistoryItem,
  LanguageDetail,
  LanguageDetectResponse,
  LanguageSummary,
  TranslateResponse,
} from '../types/api';

import { API_BASE_URL, IS_BACKEND_CONFIGURED, getBackendStatusMessage } from '../config/env';
import { localStorage } from './storage';

export { API_BASE_URL, IS_BACKEND_CONFIGURED };

const REQUEST_TIMEOUT_MS = 15000;

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export interface SttResponse {
  supported: boolean;
  language_id: string;
  language_name: string;
  transcript: string | null;
  method: string;
  message: string;
  latency_ms: number;
}

async function fetchJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!IS_BACKEND_CONFIGURED) {
    throw new Error(
      getBackendStatusMessage() ||
        'Backend belum dikonfigurasi. Atur EXPO_PUBLIC_API_URL terlebih dahulu.'
    );
  }
  // Identitas anonim per instalasi: memisahkan riwayat & favorit antar pengguna di server.
  const deviceId = await localStorage.getDeviceId();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': deviceId,
        ...(options.headers || {}),
      },
    });
    if (!res.ok) {
      let detail = `Gagal menghubungi server (${res.status}).`;
      try {
        const body = await res.json();
        if (body?.detail) detail = String(body.detail);
      } catch {
        // biarkan pesan default
      }
      throw new ApiError(detail, res.status);
    }
    return (await res.json()) as T;
  } catch (err: unknown) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error('Koneksi ke server melewati batas waktu. Periksa jaringan Anda.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

export const api = {
  health: () => fetchJson<{ status: string; ai_configured: boolean; version: string }>('/health'),

  getLanguages: (params?: { region?: string; support_status?: string; q?: string; popular?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.region && params.region !== 'Semua') qs.set('region', params.region);
    if (params?.support_status && params.support_status !== 'Semua') qs.set('support_status', params.support_status);
    if (params?.q) qs.set('q', params.q);
    if (params?.popular) qs.set('popular', 'true');
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<LanguageSummary[]>(`/languages${query}`);
  },

  getLanguageDetail: (id: string) => fetchJson<LanguageDetail>(`/languages/${encodeURIComponent(id)}`),

  getDialects: (id: string) => fetchJson<DialectItem[]>(`/languages/${encodeURIComponent(id)}/dialects`),

  detectLanguage: (text: string) =>
    fetchJson<LanguageDetectResponse>('/detect-language', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  translate: (payload: {
    text: string;
    source_language: string;
    target_language: string;
    dialect?: string | null;
    formality?: string | null;
  }) =>
    fetchJson<TranslateResponse>('/translate', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  translateConversation: (payload: {
    text: string;
    speaker_language: string;
    listener_language: string;
    speaker_role: 'A' | 'B';
    dialect?: string | null;
  }) =>
    fetchJson<{ speaker_role: 'A' | 'B'; translation: TranslateResponse }>('/translate/conversation', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  transcribeSpeech: (payload: {
    audio_base64: string;
    mime_type: string;
    language_id: string;
  }) =>
    fetchJson<SttResponse>('/stt/transcribe', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getDictionary: (params?: { q?: string; language_id?: string; region?: string; category?: string }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.language_id) qs.set('language_id', params.language_id);
    if (params?.region && params.region !== 'Semua') qs.set('region', params.region);
    if (params?.category && params.category !== 'Semua') qs.set('category', params.category);
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<DictionaryEntry[]>(`/dictionary${query}`);
  },

  getHistory: (params?: { q?: string; language_id?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.language_id) qs.set('language_id', params.language_id);
    if (params?.limit) qs.set('limit', String(params.limit));
    const query = qs.toString() ? `?${qs.toString()}` : '';
    return fetchJson<{ items: HistoryItem[]; count: number }>(`/history${query}`);
  },

  clearHistory: () => fetchJson<{ deleted: number; message: string }>('/history', { method: 'DELETE' }),

  getFavorites: (itemType?: string) =>
    fetchJson<FavoriteItem[]>(`/favorites${itemType ? `?item_type=${encodeURIComponent(itemType)}` : ''}`),

  addFavorite: (payload: Omit<FavoriteItem, 'id' | 'created_at'>) =>
    fetchJson<FavoriteItem>('/favorites', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteFavorite: (id: string) =>
    fetchJson<{ deleted: boolean }>(`/favorites/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  clearFavorites: () =>
    fetchJson<{ deleted: number; message: string }>('/favorites', { method: 'DELETE' }),

  submitTranslationFeedback: (payload: {
    history_id?: string | null;
    source_language: string;
    target_language: string;
    dialect?: string | null;
    source_text: string;
    suggested_correction?: string;
    is_helpful?: boolean;
    comment?: string;
  }) =>
    fetchJson<{ id: string; review_status: string; message: string }>('/translation-feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  analyzeNuance: (payload: { text: string; mode: 'cek_kirim' | 'pahami_masuk'; profile: string }) =>
    fetchJson<AnalyzeResponse>('/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
