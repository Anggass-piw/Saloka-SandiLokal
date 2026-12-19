import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { ApiError, api } from '../services/api';
import { localStorage } from '../services/storage';
import { BUNDLED_DICTIONARY, BUNDLED_LANGUAGES } from '../data/bundledCatalog';
import type { DictionaryEntry, FavoriteItem, HistoryItem, LanguageSummary } from '../types/api';

interface AppContextValue {
  languages: LanguageSummary[];
  dictionary: DictionaryEntry[];
  favorites: FavoriteItem[];
  history: HistoryItem[];
  recentLanguageIds: string[];
  speechRate: number;
  deviceId: string;
  isOnline: boolean;
  syncStatus: 'idle' | 'syncing' | 'synced' | 'offline';
  sourceLanguage: string;
  targetLanguage: string;
  selectedDialect: string | null;
  setSourceLanguage: (id: string) => void;
  setTargetLanguage: (id: string) => void;
  setSelectedDialect: (d: string | null) => void;
  swapLanguages: () => void;
  setSpeechRate: (rate: number) => void;
  addHistoryEntry: (item: HistoryItem) => void;
  clearAllHistory: () => Promise<void>;
  clearAllServerData: () => Promise<void>;
  toggleFavorite: (item: Omit<FavoriteItem, 'id' | 'created_at'>) => Promise<void>;
  isFavorited: (sourceText: string, itemType: FavoriteItem['item_type']) => boolean;
  refreshData: () => Promise<void>;
  getLanguageName: (id: string) => string;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [languages, setLanguages] = useState<LanguageSummary[]>(BUNDLED_LANGUAGES);
  const [dictionary, setDictionary] = useState<DictionaryEntry[]>(BUNDLED_DICTIONARY);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [recentLanguageIds, setRecentLanguageIds] = useState<string[]>(['id', 'jv', 'su']);
  const [speechRate, setSpeechRateState] = useState<number>(0.9);
  const [deviceId, setDeviceId] = useState<string>('');
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'offline'>('idle');
  const syncingUserDataRef = useRef(false);
  const wasOfflineRef = useRef(false);

  const [sourceLanguage, setSourceLangState] = useState<string>('id');
  const [targetLanguage, setTargetLangState] = useState<string>('jv');
  const [selectedDialect, setSelectedDialect] = useState<string | null>(null);

  const trackRecent = useCallback(async (id: string) => {
    setRecentLanguageIds((prev) => {
      const next = [id, ...prev.filter((item) => item !== id)].slice(0, 6);
      localStorage.saveRecentLanguages(next);
      return next;
    });
  }, []);

  const setSourceLanguage = useCallback(
    (id: string) => {
      setSourceLangState(id);
      if (id !== 'auto') trackRecent(id);
    },
    [trackRecent]
  );

  const setTargetLanguage = useCallback(
    (id: string) => {
      setTargetLangState(id);
      setSelectedDialect(null);
      trackRecent(id);
    },
    [trackRecent]
  );

  const swapLanguages = useCallback(() => {
    if (sourceLanguage === 'auto') return;
    setSourceLangState(targetLanguage);
    setTargetLangState(sourceLanguage);
    setSelectedDialect(null);
  }, [sourceLanguage, targetLanguage]);

  const setSpeechRate = useCallback((rate: number) => {
    setSpeechRateState(rate);
    localStorage.saveSpeechRate(rate);
  }, []);

  /**
   * Sinkronkan riwayat & favorit dengan server untuk kode perangkat ini.
   * Urutan: selesaikan operasi offline yang tertunda, kirim favorit lokal, lalu gabungkan data server.
   */
  const syncUserData = useCallback(async () => {
    if (syncingUserDataRef.current) return;
    syncingUserDataRef.current = true;
    try {
      const pending = await localStorage.getPendingSync();

      // 1) Hapus favorit di server yang sempat gagal dihapus saat offline.
      const remainingDeletes: string[] = [];
      for (const id of pending.favoriteDeletes) {
        try {
          await api.deleteFavorite(id);
        } catch (err) {
          if (!(err instanceof ApiError && err.status === 404)) remainingDeletes.push(id);
        }
      }
      if (remainingDeletes.length !== pending.favoriteDeletes.length) {
        pending.favoriteDeletes = remainingDeletes;
        await localStorage.savePendingSync(pending);
      }

      // 2) Selesaikan permintaan "hapus semua data" yang gagal saat offline.
      if (pending.historyClear) {
        try {
          await api.clearHistory();
          pending.historyClear = false;
          await localStorage.savePendingSync(pending);
        } catch {
          // Coba lagi pada sinkronisasi berikutnya
        }
      }
      if (pending.favoritesClear) {
        try {
          await api.clearFavorites();
          pending.favoritesClear = false;
          await localStorage.savePendingSync(pending);
        } catch {
          // Coba lagi pada sinkronisasi berikutnya
        }
      }

      // 3) Kirim favorit yang dibuat saat offline (id lokal) ke server.
      const cachedFavs = await localStorage.getFavorites();
      const nextFavs = [...cachedFavs];
      for (let i = 0; i < nextFavs.length; i += 1) {
        const fav = nextFavs[i];
        if (!fav.id.startsWith('local_')) continue;
        try {
          nextFavs[i] = await api.addFavorite({
            item_type: fav.item_type,
            reference_id: fav.reference_id,
            source_language: fav.source_language,
            target_language: fav.target_language,
            dialect: fav.dialect,
            source_text: fav.source_text,
            translated_text: fav.translated_text,
            note: fav.note,
          });
        } catch {
          // Tetap lokal sampai koneksi stabil
        }
      }

      // 4) Ambil data server lalu gabungkan dengan item lokal yang belum terkirim.
      const [serverHistory, serverFavorites] = await Promise.all([
        api.getHistory({ limit: 100 }),
        api.getFavorites(),
      ]);

      const mergedHistory = [
        ...serverHistory.items,
        ...(await localStorage.getHistory()).filter((h) => h.id.startsWith('local_')),
      ]
        .filter((item, index, arr) => arr.findIndex((other) => other.id === item.id) === index)
        .sort((a, b) => b.created_at.localeCompare(a.created_at))
        .slice(0, 100);

      const mergedFavorites = [
        ...serverFavorites,
        ...nextFavs.filter((f) => f.id.startsWith('local_')),
      ]
        .filter((item, index, arr) => arr.findIndex((other) => other.id === item.id) === index)
        .sort((a, b) => b.created_at.localeCompare(a.created_at));

      setHistory(mergedHistory);
      setFavorites(mergedFavorites);
      await Promise.all([
        localStorage.saveHistory(mergedHistory),
        localStorage.saveFavorites(mergedFavorites),
      ]);
    } finally {
      syncingUserDataRef.current = false;
    }
  }, []);

  const refreshData = useCallback(async () => {
    setSyncStatus('syncing');
    try {
      const [langs, dict] = await Promise.all([api.getLanguages(), api.getDictionary()]);
      setLanguages(langs);
      setDictionary(dict);
      await Promise.all([localStorage.saveCatalog(langs), localStorage.saveDictionary(dict)]);
      await syncUserData();
      setSyncStatus('synced');
      setIsOnline(true);
    } catch {
      setSyncStatus('offline');
    }
  }, [syncUserData]);

  useEffect(() => {
    (async () => {
      const [cachedLangs, cachedDict, cachedFavs, cachedHist, cachedRecent, cachedRate] =
        await Promise.all([
          localStorage.getCatalog(),
          localStorage.getDictionary(),
          localStorage.getFavorites(),
          localStorage.getHistory(),
          localStorage.getRecentLanguages(),
          localStorage.getSpeechRate(),
        ]);
      if (cachedLangs.length) setLanguages(cachedLangs);
      if (cachedDict.length) setDictionary(cachedDict);
      setFavorites(cachedFavs);
      setHistory(cachedHist);
      setRecentLanguageIds(cachedRecent);
      setSpeechRateState(cachedRate);
      await refreshData();
    })();

    localStorage.getDeviceId().then(setDeviceId).catch(() => {
      // ID tetap dibuat ulang saat permintaan pertama jika gagal dimuat di sini
    });

    const unsub = NetInfo.addEventListener((state) => {
      const online = Boolean(state.isConnected && state.isInternetReachable !== false);
      setIsOnline(online);
      if (!online) {
        setSyncStatus('offline');
        wasOfflineRef.current = true;
      } else if (wasOfflineRef.current) {
        wasOfflineRef.current = false;
        refreshData();
      }
    });
    return () => unsub();
  }, [refreshData]);

  const addHistoryEntry = useCallback((item: HistoryItem) => {
    setHistory((prev) => {
      const next = [item, ...prev.filter((h) => h.id !== item.id)].slice(0, 100);
      localStorage.saveHistory(next);
      return next;
    });
  }, []);

  const clearAllHistory = useCallback(async () => {
    setHistory([]);
    await localStorage.saveHistory([]);
    try {
      await api.clearHistory();
    } catch {
      // Offline: tandai agar riwayat di server ikut dihapus saat sinkronisasi berikutnya
      const pending = await localStorage.getPendingSync();
      pending.historyClear = true;
      await localStorage.savePendingSync(pending);
    }
  }, []);

  /** Hapus riwayat DAN favorit milik kode perangkat ini, baik di perangkat maupun di server. */
  const clearAllServerData = useCallback(async () => {
    setHistory([]);
    setFavorites([]);
    await Promise.all([localStorage.saveHistory([]), localStorage.saveFavorites([])]);
    const pending = await localStorage.getPendingSync();
    pending.favoriteDeletes = [];
    try {
      await api.clearHistory();
    } catch {
      // Offline: selesaikan pada sinkronisasi berikutnya
      pending.historyClear = true;
    }
    try {
      await api.clearFavorites();
    } catch {
      // Offline: selesaikan pada sinkronisasi berikutnya
      pending.favoritesClear = true;
    }
    await localStorage.savePendingSync(pending);
  }, []);

  const toggleFavorite = useCallback(
    async (payload: Omit<FavoriteItem, 'id' | 'created_at'>) => {
      const key = payload.source_text || payload.reference_id || '';
      const existing = favorites.find(
        (f) => f.item_type === payload.item_type && (f.source_text === key || f.reference_id === key)
      );
      if (existing) {
        const next = favorites.filter((f) => f.id !== existing.id);
        setFavorites(next);
        await localStorage.saveFavorites(next);
        // Favorit ber-id lokal belum pernah ada di server.
        if (existing.id.startsWith('local_')) return;
        try {
          await api.deleteFavorite(existing.id);
        } catch (err) {
          // Selain 404 (sudah terhapus di server), catat agar dihapus saat sinkronisasi berikutnya.
          if (!(err instanceof ApiError && err.status === 404)) {
            const pending = await localStorage.getPendingSync();
            if (!pending.favoriteDeletes.includes(existing.id)) {
              pending.favoriteDeletes.push(existing.id);
              await localStorage.savePendingSync(pending);
            }
          }
        }
        return;
      }

      let created: FavoriteItem = {
        ...payload,
        id: `local_${Date.now()}`,
        created_at: new Date().toISOString(),
      };
      try {
        created = await api.addFavorite(payload);
      } catch {
        // Simpan lokal dulu; sinkronisasi berikutnya mengirimnya ke server
      }
      const next = [created, ...favorites];
      setFavorites(next);
      await localStorage.saveFavorites(next);
    },
    [favorites]
  );

  const isFavorited = useCallback(
    (sourceTextOrId: string, itemType: FavoriteItem['item_type']) =>
      favorites.some(
        (f) =>
          f.item_type === itemType &&
          (f.source_text === sourceTextOrId || f.reference_id === sourceTextOrId)
      ),
    [favorites]
  );

  const getLanguageName = useCallback(
    (id: string) => {
      if (id === 'auto') return 'Deteksi Otomatis';
      return languages.find((l) => l.id === id)?.name || id.toUpperCase();
    },
    [languages]
  );

  return (
    <AppContext.Provider
      value={{
        languages,
        dictionary,
        favorites,
        history,
        recentLanguageIds,
        speechRate,
        deviceId,
        isOnline,
        syncStatus,
        sourceLanguage,
        targetLanguage,
        selectedDialect,
        setSourceLanguage,
        setTargetLanguage,
        setSelectedDialect,
        swapLanguages,
        setSpeechRate,
        addHistoryEntry,
        clearAllHistory,
        clearAllServerData,
        toggleFavorite,
        isFavorited,
        refreshData,
        getLanguageName,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
