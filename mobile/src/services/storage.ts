import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import type { DictionaryEntry, FavoriteItem, HistoryItem, LanguageSummary } from '../types/api';
import { isValidDeviceId } from '../utils/validation';

const KEYS = {
  catalog: '@sandilokal/catalog_cache_v2',
  dictionary: '@sandilokal/dictionary_cache_v2',
  favorites: '@sandilokal/favorites_local_v2',
  history: '@sandilokal/history_local_v2',
  recentLangs: '@sandilokal/recent_langs_v2',
  speechRate: '@sandilokal/speech_rate_v2',
  deviceId: '@sandilokal/device_id_v1',
  pendingSync: '@sandilokal/pending_sync_v1',
};

/** Operasi server yang gagal saat offline dan harus diselesaikan pada sinkronisasi berikutnya. */
export interface PendingSync {
  favoriteDeletes: string[];
  historyClear: boolean;
  favoritesClear: boolean;
}

let cachedDeviceId: string | null = null;

async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Abaikan kegagalan cache lokal agar UI tetap responsif
  }
}

/** ID acak per instalasi (UUID). Dibuat sekali, disimpan lokal, dikirim sebagai X-Device-Id. */
async function getDeviceId(): Promise<string> {
  if (cachedDeviceId) return cachedDeviceId;
  try {
    const stored = await AsyncStorage.getItem(KEYS.deviceId);
    if (isValidDeviceId(stored)) {
      cachedDeviceId = stored;
      return stored;
    }
  } catch {
    // lanjut membuat ID baru
  }
  const fresh = Crypto.randomUUID();
  cachedDeviceId = fresh;
  try {
    await AsyncStorage.setItem(KEYS.deviceId, fresh);
  } catch {
    // ID tetap dipakai selama sesi berjalan
  }
  return fresh;
}

export const localStorage = {
  getDeviceId,

  getCatalog: () => readJson<LanguageSummary[]>(KEYS.catalog, []),
  saveCatalog: (items: LanguageSummary[]) => writeJson(KEYS.catalog, items),

  getDictionary: () => readJson<DictionaryEntry[]>(KEYS.dictionary, []),
  saveDictionary: (items: DictionaryEntry[]) => writeJson(KEYS.dictionary, items),

  getFavorites: () => readJson<FavoriteItem[]>(KEYS.favorites, []),
  saveFavorites: (items: FavoriteItem[]) => writeJson(KEYS.favorites, items),

  getHistory: () => readJson<HistoryItem[]>(KEYS.history, []),
  saveHistory: (items: HistoryItem[]) => writeJson(KEYS.history, items),

  getRecentLanguages: () => readJson<string[]>(KEYS.recentLangs, ['id', 'jv', 'su']),
  saveRecentLanguages: (ids: string[]) => writeJson(KEYS.recentLangs, ids.slice(0, 6)),

  getSpeechRate: () => readJson<number>(KEYS.speechRate, 0.9),
  saveSpeechRate: (rate: number) => writeJson(KEYS.speechRate, rate),

  getPendingSync: async (): Promise<PendingSync> => {
    const stored = await readJson<Partial<PendingSync>>(KEYS.pendingSync, {});
    return {
      favoriteDeletes: Array.isArray(stored.favoriteDeletes)
        ? stored.favoriteDeletes.filter((id): id is string => typeof id === 'string')
        : [],
      historyClear: stored.historyClear === true,
      favoritesClear: stored.favoritesClear === true,
    };
  },
  savePendingSync: (pending: PendingSync) => writeJson(KEYS.pendingSync, pending),
};
