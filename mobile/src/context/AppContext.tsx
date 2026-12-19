import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { api } from '../services/api';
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

  const refreshData = useCallback(async () => {
    setSyncStatus('syncing');
    try {
      const [langs, dict] = await Promise.all([api.getLanguages(), api.getDictionary()]);
      setLanguages(langs);
      setDictionary(dict);
      await Promise.all([localStorage.saveCatalog(langs), localStorage.saveDictionary(dict)]);
      setSyncStatus('synced');
      setIsOnline(true);
    } catch {
      setSyncStatus('offline');
    }
  }, []);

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
      if (!online) setSyncStatus('offline');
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
      // Tetap hapus riwayat lokal saat offline
    }
  }, []);

  /** Hapus riwayat DAN favorit milik kode perangkat ini, baik di perangkat maupun di server. */
  const clearAllServerData = useCallback(async () => {
    setHistory([]);
    setFavorites([]);
    await Promise.all([localStorage.saveHistory([]), localStorage.saveFavorites([])]);
    try {
      await api.clearHistory();
    } catch {
      // Tetap lanjut menghapus favorit walau salah satu permintaan gagal
    }
    try {
      await api.clearFavorites();
    } catch {
      // Offline: data lokal sudah terhapus
    }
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
        try {
          await api.deleteFavorite(existing.id);
        } catch {
          // Offline friendly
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
        // Simpan secara lokal jika backend tidak terjangkau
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
