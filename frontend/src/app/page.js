"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Compass,
  History,
  Languages,
  RefreshCw,
  Sparkles,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { cx } from "@/lib/format";
import ExploreTab from "@/components/ExploreTab";
import GlossaryTab from "@/components/GlossaryTab";
import HistoryTab from "@/components/HistoryTab";
import NuanceTab from "@/components/NuanceTab";
import TranslateTab from "@/components/TranslateTab";

const NAV_ITEMS = [
  { id: "translate", label: "Terjemah", short: "Terjemah", icon: Languages },
  { id: "explore", label: "Jelajah", short: "Jelajah", icon: Compass },
  { id: "glossary", label: "SandiPedia", short: "SandiPedia", icon: BookOpen },
  { id: "nuance", label: "Analisis", short: "Analisis", icon: Sparkles },
  { id: "history", label: "Riwayat", short: "Riwayat", icon: History },
];

// Daftar cadangan agar formulir tetap tampil saat backend belum terhubung.
const FALLBACK_LANGUAGES = [
  { id: "id", name: "Bahasa Indonesia", support_status: "FULLY_SUPPORTED", tts_supported: true, tts_locale: "id-ID" },
  { id: "jv", name: "Jawa", support_status: "BETA", tts_supported: false },
  { id: "su", name: "Sunda", support_status: "BETA", tts_supported: false },
  { id: "ban", name: "Bali", support_status: "BETA", tts_supported: false },
  { id: "min", name: "Minangkabau", support_status: "BETA", tts_supported: false },
  { id: "mad", name: "Madura", support_status: "BETA", tts_supported: false },
  { id: "bug", name: "Bugis", support_status: "BETA", tts_supported: false },
  { id: "bjn", name: "Banjar", support_status: "BETA", tts_supported: false },
];

const INITIAL_TRANSLATE_FORM = {
  source: "id",
  target: "jv",
  text: "",
  dialect: "",
  formality: "",
};

export default function SandiLokalApp() {
  const [tab, setTab] = useState("translate");
  const [apiStatus, setApiStatus] = useState("checking");
  const [health, setHealth] = useState(null);
  const [languages, setLanguages] = useState(FALLBACK_LANGUAGES);
  const [languagesFromApi, setLanguagesFromApi] = useState(false);
  const [languagesError, setLanguagesError] = useState("");

  const [translateForm, setTranslateForm] = useState(INITIAL_TRANSLATE_FORM);
  const [translateResult, setTranslateResult] = useState(null);
  const [favorites, setFavorites] = useState([]);

  const [exploreRequest, setExploreRequest] = useState(null);
  const [historyRequest, setHistoryRequest] = useState(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  const [toast, setToast] = useState("");

  const notify = useCallback((message) => setToast(message), []);

  const loadFavorites = useCallback(async () => {
    try {
      const data = await api.getFavorites();
      setFavorites(Array.isArray(data) ? data : []);
    } catch {
      // Backend offline: biarkan daftar favorit yang ada.
    }
  }, []);

  const loadLanguages = useCallback(async () => {
    try {
      const data = await api.getLanguages();
      if (Array.isArray(data) && data.length > 0) {
        setLanguages(data);
        setLanguagesFromApi(true);
        setLanguagesError("");
      }
    } catch (error) {
      setLanguagesError(error.message || "Katalog bahasa belum dapat dimuat.");
    }
  }, []);

  const bootstrap = useCallback(async () => {
    setApiStatus("checking");
    try {
      const info = await api.health();
      setHealth(info);
      setApiStatus("online");
    } catch {
      setHealth(null);
      setApiStatus("offline");
    }
    await Promise.all([loadLanguages(), loadFavorites()]);
  }, [loadLanguages, loadFavorites]);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const goTo = useCallback((nextTab, payload) => {
    if (nextTab === "translate") {
      if (payload) {
        setTranslateForm((prev) => ({
          ...prev,
          ...(payload.source !== undefined ? { source: payload.source } : {}),
          ...(payload.target !== undefined ? { target: payload.target } : {}),
          ...(payload.text !== undefined ? { text: payload.text } : {}),
          ...(payload.dialect !== undefined ? { dialect: payload.dialect } : {}),
          ...(payload.formality !== undefined ? { formality: payload.formality } : {}),
        }));
        if (payload.source !== undefined || payload.target !== undefined || payload.text !== undefined) {
          setTranslateResult(null);
        }
      }
    } else if (nextTab === "explore") {
      setExploreRequest({ ...(payload || {}), ts: Date.now() });
    } else if (nextTab === "history") {
      setHistoryRequest({ ...(payload || {}), ts: Date.now() });
    }
    setTab(nextTab);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);


  return (
    <div className="flex min-h-screen flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-sand-200/70 bg-sand-50/90 backdrop-blur-md">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => goTo("translate")}
              className="flex items-center gap-3 text-left"
              aria-label="SandiLokal — ke beranda"
            >
              <span className="relative flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-navy text-white shadow-lg shadow-brand-navy/20">
                <Languages className="h-5 w-5" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-sand-50 bg-clay" />
              </span>
              <span>
                <span className="block text-lg font-black leading-tight tracking-tight text-brand-navy">
                  SandiLokal
                </span>
                <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-stone-500 sm:text-[11px]">
                  Bahasa Nusantara
                </span>
              </span>
            </button>

            <div className="flex items-center gap-2">
              {apiStatus === "online" && health ? (
                <span
                  className={cx(
                    "hidden items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-bold sm:inline-flex",
                    health.ai_configured
                      ? "border-clay/25 bg-clay-soft text-clay"
                      : "border-sand-200 bg-white text-stone-500"
                  )}
                  title={
                    health.ai_configured
                      ? "Backend terhubung dan layanan AI Gemini aktif."
                      : "Backend terhubung. Penerjemahan memakai Kamus Nusantara lokal; isi GEMINI_API_KEY di backend untuk mengaktifkan AI."
                  }
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {health.ai_configured ? "AI Gemini aktif" : "Mode kamus lokal"}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-2 rounded-full border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-600 shadow-sm">
                <span
                  className={cx(
                    "h-2 w-2 rounded-full",
                    apiStatus === "online" ? "bg-emerald-500" : apiStatus === "offline" ? "bg-rose-500" : "animate-pulse bg-amber-400"
                  )}
                />
                <span className="inline">
                  {apiStatus === "online" ? "Backend terhubung" : apiStatus === "offline" ? "Backend offline" : "Memeriksa koneksi"}
                </span>
              </span>
            </div>
          </div>

          {/* Navigasi desktop */}
          <nav className="hidden md:flex items-center gap-1 pb-3" aria-label="Navigasi utama">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => goTo(id)}
                  aria-current={active ? "page" : undefined}
                  className={cx(
                    "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-[13px] font-bold transition",
                    active
                      ? "bg-brand-navy text-white shadow-md shadow-brand-navy/20"
                      : "text-stone-500 hover:bg-white hover:text-brand-navy"
                  )}
                >
                  <Icon className="h-4 w-4" /> {label}
                  {id === "history" && favorites.length > 0 ? (
                    <span className={cx("rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none", active ? "bg-white/20" : "bg-clay-soft text-clay")}>
                      {favorites.length}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Isi */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-6 sm:px-6 md:pb-14 lg:px-8">
        {apiStatus === "offline" ? (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 text-xs leading-6 text-amber-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
              <div>
                <p className="font-extrabold">Backend SandiLokal belum terhubung</p>
                <p className="text-amber-900/80">
                  Jalankan backend FastAPI di port 8000 (<code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px]">uvicorn app.main:app --port 8000</code> di folder <code className="rounded bg-white/70 px-1.5 py-0.5 font-mono text-[11px]">backend</code>), lalu muat ulang koneksi.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={bootstrap}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-navy px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-brand-light"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Coba lagi
            </button>
          </div>
        ) : null}

        {apiStatus === "online" && languagesError ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs font-semibold text-amber-900">
            <span>{languagesError}</span>
            <button type="button" onClick={loadLanguages} className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100">
              Muat ulang katalog
            </button>
          </div>
        ) : null}

        {tab === "translate" ? (
          <TranslateTab
            languages={languages}
            translateForm={translateForm}
            setTranslateForm={setTranslateForm}
            result={translateResult}
            setResult={setTranslateResult}
            favorites={favorites}
            reloadFavorites={loadFavorites}
            notify={notify}
            goTo={goTo}
            onHistoryChanged={() => setHistoryRefreshKey((key) => key + 1)}
            aiConfigured={Boolean(health?.ai_configured)}
          />
        ) : null}

        {tab === "explore" ? (
          <ExploreTab
            languages={languagesFromApi ? languages : FALLBACK_LANGUAGES}
            goTo={goTo}
            favorites={favorites}
            reloadFavorites={loadFavorites}
            notify={notify}
            request={exploreRequest}
          />
        ) : null}

        {tab === "glossary" ? <GlossaryTab /> : null}

        {tab === "nuance" ? (
          <NuanceTab notify={notify} onAnalysisChanged={() => setHistoryRefreshKey((key) => key + 1)} />
        ) : null}

        {tab === "history" ? (
          <HistoryTab
            languages={languages}
            favorites={favorites}
            reloadFavorites={loadFavorites}
            goTo={goTo}
            notify={notify}
            request={historyRequest}
            refreshKey={historyRefreshKey}
            aiConfigured={Boolean(health?.ai_configured)}
          />
        ) : null}
      </main>

      <footer className="border-t border-sand-200/70 bg-white/40 py-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-1 px-4 text-center text-[11px] leading-5 text-stone-400 sm:px-6 lg:px-8">
          <p className="font-bold text-stone-500">SandiLokal · Bahasa Nusantara</p>
          <p>“Satukan Nusantara Melalui Bahasa.” — Teknologi bantu memahami konteks, bukan menggantikan klarifikasi antarmanusia.</p>
        </div>
      </footer>

      {/* Navigasi bawah (mobile) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-sand-200 bg-white/95 px-2 pb-[max(env(safe-area-inset-bottom),8px)] pt-1.5 shadow-[0_-8px_30px_-20px_rgba(22,50,79,0.35)] backdrop-blur md:hidden"
        aria-label="Navigasi utama"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ id, short, icon: Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => goTo(id)}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "relative flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-[10px] font-bold transition",
                  active ? "bg-brand-navy text-white shadow-md shadow-brand-navy/20" : "text-stone-500 hover:bg-sand-100 hover:text-brand-navy"
                )}
              >
                <Icon className="h-[18px] w-[18px]" />
                {short}
                {id === "history" && favorites.length > 0 ? (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-clay ring-2 ring-white" />
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast */}
      {toast ? (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-[80] flex max-w-[calc(100%-2rem)] -translate-x-1/2 animate-fadeUp items-center gap-2 rounded-2xl bg-brand-navy px-4 py-3 text-xs font-semibold text-white shadow-xl md:bottom-8"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          <span>{toast}</span>
          <button type="button" onClick={() => setToast("")} aria-label="Tutup notifikasi" className="ml-1 text-white/60 hover:text-white">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
