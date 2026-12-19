"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  Copy,
  FileText,
  Globe2,
  Heart,
  History,
  Languages,
  MessageCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  X,
} from "lucide-react";
import { api, copyText, getDeviceId, setDeviceId } from "@/lib/api";
import { cx, formatDate, languageName, riskMeta, RISK_META } from "@/lib/format";
import {
  Card,
  EmptyState,
  ErrorNote,
  Eyebrow,
  inputClass,
  LoadingRow,
  PageHeading,
  SectionTabs,
} from "./ui";

const SECTIONS = [
  { id: "translations", label: "Terjemahan", icon: Languages },
  { id: "favorites", label: "Favorit", icon: Heart },
  { id: "analyses", label: "Analisis Nuansa", icon: Sparkles },
];

const FAVORITE_FILTERS = [
  { id: "all", label: "Semua" },
  { id: "translation", label: "Terjemahan" },
  { id: "language", label: "Bahasa" },
  { id: "dictionary", label: "Kamus" },
];

export default function HistoryTab({
  languages,
  favorites,
  reloadFavorites,
  goTo,
  notify,
  request,
  refreshKey,
  aiConfigured = false,
}) {
  const [section, setSection] = useState("translations");

  // Data & privasi
  const [deviceCode, setDeviceCode] = useState("");
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreValue, setRestoreValue] = useState("");
  const [confirmWipe, setConfirmWipe] = useState(false);
  const [wiping, setWiping] = useState(false);

  // Riwayat terjemahan
  const [query, setQuery] = useState("");
  const [items, setItems] = useState([]);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Favorit
  const [favFilter, setFavFilter] = useState("all");
  const [favBusyId, setFavBusyId] = useState(null);

  // Analisis nuansa
  const [analyses, setAnalyses] = useState([]);
  const [analysisMetrics, setAnalysisMetrics] = useState({ total_rated: 0, helpful_count: 0, satisfaction_rate_percent: 0 });
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState("");

  useEffect(() => {
    if (request?.section) setSection(request.section);
  }, [request]);

  const fetchHistory = useCallback(async (q = "") => {
    setListLoading(true);
    setListError("");
    try {
      const data = await api.getHistory({ q: q.trim() });
      setItems(Array.isArray(data.items) ? data.items : []);
    } catch (error) {
      setItems([]);
      setListError(error.message || "Riwayat belum dapat dimuat.");
    } finally {
      setListLoading(false);
    }
  }, []);

  useEffect(() => {
    if (section !== "translations") return undefined;
    const timer = setTimeout(() => fetchHistory(query), 220);
    return () => clearTimeout(timer);
  }, [section, query, refreshKey, fetchHistory]);

  const fetchAnalyses = useCallback(async () => {
    setAnalysisLoading(true);
    setAnalysisError("");
    try {
      const data = await api.getAnalysisHistory();
      setAnalyses(Array.isArray(data.items) ? data.items : []);
      if (data.metrics) setAnalysisMetrics(data.metrics);
    } catch (error) {
      setAnalyses([]);
      setAnalysisError(error.message || "Riwayat analisis belum dapat dimuat.");
    } finally {
      setAnalysisLoading(false);
    }
  }, []);

  useEffect(() => {
    if (section === "analyses") fetchAnalyses();
  }, [section, refreshKey, fetchAnalyses]);

  useEffect(() => {
    setDeviceCode(getDeviceId());
  }, []);

  const handleCopyDeviceCode = async () => {
    if (!deviceCode) return;
    const ok = await copyText(deviceCode);
    notify(ok ? "Kode perangkat disalin. Simpan di tempat aman." : "Browser menolak akses clipboard.");
  };

  const handleRestoreDeviceCode = async () => {
    if (!setDeviceId(restoreValue)) {
      notify("Kode perangkat tidak valid (16–64 karakter huruf, angka, _ atau -).");
      return;
    }
    setDeviceCode(getDeviceId());
    setRestoreOpen(false);
    setRestoreValue("");
    await reloadFavorites();
    fetchHistory(query);
    notify("Kode perangkat dipulihkan. Data milik kode ini dimuat ulang.");
  };

  const handleWipeAllData = async () => {
    if (!confirmWipe) {
      setConfirmWipe(true);
      return;
    }
    setWiping(true);
    try {
      await api.clearHistory();
      await api.clearFavorites();
      await reloadFavorites();
      setItems([]);
      setConfirmWipe(false);
      notify("Riwayat dan favorit perangkat ini sudah dihapus dari server dan browser.");
    } catch (error) {
      notify(error.message || "Gagal menghapus data.");
    } finally {
      setWiping(false);
    }
  };

  const handleCopy = async (value, id, label = "Teks disalin.") => {
    const ok = await copyText(value);
    if (!ok) {
      notify("Browser menolak akses clipboard.");
      return;
    }
    setCopiedId(id);
    notify(label);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleClearHistory = async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setClearing(true);
    try {
      const res = await api.clearHistory();
      notify(res.message || "Riwayat terjemahan berhasil dihapus.");
      setConfirmClear(false);
      fetchHistory(query);
    } catch (error) {
      notify(error.message || "Gagal menghapus riwayat.");
    } finally {
      setClearing(false);
    }
  };

  const handleDeleteFavorite = async (id) => {
    setFavBusyId(id);
    try {
      await api.deleteFavorite(id);
      await reloadFavorites();
      notify("Dihapus dari favorit.");
    } catch (error) {
      notify(error.message || "Gagal menghapus favorit.");
    } finally {
      setFavBusyId(null);
    }
  };

  const visibleFavorites = favFilter === "all" ? favorites : favorites.filter((fav) => fav.item_type === favFilter);

  const helpfulRate = analysisMetrics.satisfaction_rate_percent ?? 0;

  return (
    <div className="animate-fadeUp">
      <PageHeading
        eyebrow="Catatan penggunaan"
        title="Riwayat & favorit"
        description="Riwayat dan favorit tersimpan khusus untuk perangkat/browser ini, tidak dibagikan ke pengguna lain."
        right={<SectionTabs items={SECTIONS} value={section} onChange={setSection} className="w-full sm:w-auto" />}
      />

      <Card className="mb-5 p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-brand-navy" />
          <p className="text-sm font-extrabold text-brand-navy">Data &amp; privasi</p>
        </div>
        <p className="mt-2 text-xs leading-6 text-stone-500">
          Riwayat dan favorit disimpan di server SandiLokal dan diikat ke <strong>kode perangkat acak</strong> di browser ini (bukan akun).
          Kode ini adalah kunci rahasia: siapa pun yang tahu kodenya bisa membaca data ini, jadi jangan dibagikan.
          Kode juga hilang jika data browser dihapus — salin kodenya untuk memulihkan akses.
        </p>
        <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-6 text-stone-500">
          <Sparkles className="mt-1 h-3.5 w-3.5 shrink-0 text-clay" />
          <span>
            {aiConfigured
              ? "Layanan AI Gemini aktif: teks yang kamu terjemahkan dikirim ke Google Gemini untuk diproses."
              : "Layanan AI Gemini tidak aktif: terjemahan hanya memakai Kamus Nusantara lokal di server SandiLokal."}{" "}
            Riwayat di server dihapus otomatis mengikuti masa retensi yang diatur pengelola server.
          </span>
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <code
            className="max-w-full truncate rounded-lg border border-sand-200 bg-sand-50 px-2.5 py-1.5 font-mono text-[11px] text-stone-600"
            title={deviceCode}
          >
            {deviceCode || "…"}
          </code>
          <button
            type="button"
            onClick={handleCopyDeviceCode}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-600 transition hover:border-brand-light hover:text-brand-navy"
          >
            <Copy className="h-3.5 w-3.5" /> Salin kode
          </button>
          <button
            type="button"
            onClick={() => setRestoreOpen((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-600 transition hover:border-brand-light hover:text-brand-navy"
          >
            <Languages className="h-3.5 w-3.5" /> {restoreOpen ? "Tutup" : "Pulihkan kode"}
          </button>
          <button
            type="button"
            onClick={handleWipeAllData}
            onBlur={() => setConfirmWipe(false)}
            disabled={wiping}
            className={cx(
              "inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-bold transition disabled:opacity-60",
              confirmWipe
                ? "border-rose-600 bg-rose-600 text-white"
                : "border-sand-200 bg-white text-stone-600 hover:border-rose-300 hover:text-rose-600"
            )}
          >
            {wiping ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            {confirmWipe ? "Yakin hapus semua data?" : "Hapus semua data saya"}
          </button>
        </div>
        {restoreOpen ? (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              value={restoreValue}
              onChange={(event) => setRestoreValue(event.target.value)}
              placeholder="Tempel kode perangkat (16–64 karakter)…"
              aria-label="Kode perangkat untuk dipulihkan"
              className={cx(inputClass, "bg-white sm:flex-1")}
            />
            <button
              type="button"
              onClick={handleRestoreDeviceCode}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-light"
            >
              Muat data kode ini
            </button>
          </div>
        ) : null}
      </Card>

      {/* ── Riwayat terjemahan ── */}
      {section === "translations" ? (
        <>
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex flex-1 items-center gap-2.5 rounded-2xl border border-sand-200 bg-white px-4 py-3 shadow-sm focus-within:border-brand-light focus-within:ring-4 focus-within:ring-brand-soft">
              <Search className="h-4 w-4 shrink-0 text-stone-400" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari teks sumber atau hasil terjemahan…"
                className="w-full bg-transparent text-sm font-medium text-brand-navy outline-none placeholder:text-stone-400"
                aria-label="Cari riwayat terjemahan"
              />
              {query ? (
                <button type="button" onClick={() => setQuery("")} aria-label="Hapus pencarian" className="rounded-lg p-1 text-stone-400 hover:bg-sand-100 hover:text-brand-navy">
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fetchHistory(query)}
                disabled={listLoading}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-sand-200 bg-white px-3.5 py-3 text-xs font-bold text-stone-600 shadow-sm transition hover:border-brand-light hover:text-brand-navy disabled:opacity-60"
              >
                <RefreshCw className={cx("h-3.5 w-3.5", listLoading && "animate-spin")} /> Perbarui
              </button>
              {items.length > 0 || confirmClear ? (
                <button
                  type="button"
                  onClick={handleClearHistory}
                  onBlur={() => setConfirmClear(false)}
                  disabled={clearing}
                  className={cx(
                    "inline-flex items-center justify-center gap-2 rounded-2xl border px-3.5 py-3 text-xs font-bold shadow-sm transition disabled:opacity-60",
                    confirmClear
                      ? "border-rose-600 bg-rose-600 text-white"
                      : "border-sand-200 bg-white text-stone-600 hover:border-rose-300 hover:text-rose-600"
                  )}
                >
                  {clearing ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                  {confirmClear ? "Yakin hapus semua?" : "Hapus riwayat"}
                </button>
              ) : null}
            </div>
          </div>

          <ErrorNote className="mb-4">{listError}</ErrorNote>

          {listLoading && items.length === 0 ? (
            <LoadingRow label="Memuat riwayat terjemahan…" />
          ) : items.length === 0 && !listError ? (
            <EmptyState
              icon={History}
              title={query ? "Tidak ada riwayat yang cocok" : "Belum ada riwayat terjemahan"}
              description={
                query
                  ? "Coba kata kunci lain atau hapus pencarian."
                  : "Setelah kamu menerjemahkan teks, riwayatnya akan tersimpan di sini."
              }
              action={
                <button
                  type="button"
                  onClick={() => goTo("translate", { focus: true })}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-light"
                >
                  Mulai menerjemahkan <ArrowRight className="h-3.5 w-3.5" />
                </button>
              }
            />
          ) : (
            <div className={cx("space-y-3", listLoading && "opacity-60")}>
              {items.map((item) => (
                <Card key={item.id} as="article" className="p-4 shadow-sm sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[11px] font-bold text-brand-navy">
                      {languageName(languages, item.source_language, item.source_language)}
                      <ArrowRight className="h-3 w-3" />
                      {languageName(languages, item.target_language, item.target_language)}
                    </span>
                    {item.dialect ? (
                      <span className="rounded-full border border-sand-200 bg-sand-50 px-2.5 py-1 text-[10px] font-semibold text-stone-500">{item.dialect}</span>
                    ) : null}
                    <span className="rounded-full border border-sand-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-stone-500">{item.method}</span>
                    <span className="ml-auto flex items-center gap-1.5 text-[10px] text-stone-400">
                      <Clock3 className="h-3 w-3" /> {formatDate(item.created_at)}
                    </span>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <div className="min-w-0 rounded-xl bg-sand-50 px-3.5 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Sumber</p>
                      <p className="mt-1 break-words text-sm font-semibold leading-6 text-stone-700">{item.source_text}</p>
                    </div>
                    <div className="min-w-0 rounded-xl bg-brand-soft/60 px-3.5 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-brand-light/70">Hasil</p>
                      <p className="mt-1 break-words text-sm font-extrabold leading-6 text-brand-navy">{item.translated_text}</p>
                    </div>
                  </div>
                  {item.context_note ? (
                    <p className="mt-2.5 text-xs leading-6 text-stone-500">{item.context_note}</p>
                  ) : null}
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        goTo("translate", {
                          source: item.source_language,
                          target: item.target_language,
                          dialect: item.dialect || "",
                          text: item.source_text,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-brand-navy transition hover:border-brand-light hover:bg-brand-soft"
                    >
                      <Languages className="h-3.5 w-3.5" /> Muat ke penerjemah
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(item.translated_text, `${item.id}-result`, "Terjemahan disalin.")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-600 transition hover:border-brand-light hover:text-brand-navy"
                    >
                      {copiedId === `${item.id}-result` ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                      Salin hasil
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      ) : null}

      {/* ── Favorit ── */}
      {section === "favorites" ? (
        <>
          <div className="scrollbar-none mb-4 flex gap-1.5 overflow-x-auto pb-0.5">
            {FAVORITE_FILTERS.map((filter) => {
              const count = filter.id === "all" ? favorites.length : favorites.filter((fav) => fav.item_type === filter.id).length;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setFavFilter(filter.id)}
                  className={cx(
                    "shrink-0 rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition",
                    favFilter === filter.id
                      ? "border-brand-navy bg-brand-navy text-white"
                      : "border-sand-200 bg-white text-stone-600 hover:border-brand-light hover:text-brand-navy"
                  )}
                >
                  {filter.label} <span className="opacity-70">({count})</span>
                </button>
              );
            })}
          </div>

          {visibleFavorites.length === 0 ? (
            <EmptyState
              icon={Heart}
              title="Belum ada favorit"
              description="Simpan terjemahan, bahasa, atau kata dari kamus dengan menekan tombol hati. Favorit akan tampil di sini."
            />
          ) : (
            <div className="grid gap-3.5 md:grid-cols-2">
              {visibleFavorites.map((fav) => {
                const busy = favBusyId === fav.id;
                return (
                  <Card key={fav.id} as="article" className="flex flex-col p-4 shadow-sm sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={cx(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold",
                            fav.item_type === "translation" && "bg-brand-soft text-brand-navy",
                            fav.item_type === "language" && "bg-clay-soft text-clay",
                            fav.item_type === "dictionary" && "bg-gold-soft text-amber-800"
                          )}
                        >
                          {fav.item_type === "translation" ? <Languages className="h-3 w-3" /> : fav.item_type === "language" ? <Globe2 className="h-3 w-3" /> : <BookOpen className="h-3 w-3" />}
                          {fav.item_type === "translation" ? "Terjemahan" : fav.item_type === "language" ? "Bahasa" : "Kamus"}
                        </span>
                        <span className="text-[10px] text-stone-400">{formatDate(fav.created_at)}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteFavorite(fav.id)}
                        disabled={busy}
                        aria-label="Hapus dari favorit"
                        className="rounded-xl border border-sand-200 p-2 text-stone-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        {busy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
                      </button>
                    </div>

                    {fav.item_type === "translation" ? (
                      <>
                        <div className="mt-3 space-y-2">
                          <div className="rounded-xl bg-sand-50 px-3.5 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">
                              {languageName(languages, fav.source_language, fav.source_language)}
                              {fav.dialect ? ` · ${fav.dialect}` : ""}
                            </p>
                            <p className="mt-1 break-words text-sm font-semibold leading-6 text-stone-700">{fav.source_text}</p>
                          </div>
                          <div className="rounded-xl bg-brand-soft/60 px-3.5 py-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-brand-light/70">
                              {languageName(languages, fav.target_language, fav.target_language)}
                            </p>
                            <p className="mt-1 break-words text-sm font-extrabold leading-6 text-brand-navy">{fav.translated_text}</p>
                          </div>
                        </div>
                        {fav.note ? <p className="mt-2.5 text-xs leading-6 text-stone-500">{fav.note}</p> : null}
                        <div className="mt-auto flex flex-wrap gap-2 pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              goTo("translate", {
                                source: fav.source_language || "id",
                                target: fav.target_language || "jv",
                                dialect: fav.dialect || "",
                                text: fav.source_text || "",
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-brand-navy transition hover:border-brand-light hover:bg-brand-soft"
                          >
                            <Languages className="h-3.5 w-3.5" /> Buka di penerjemah
                          </button>
                          {fav.translated_text ? (
                            <button
                              type="button"
                              onClick={() => handleCopy(fav.translated_text, fav.id, "Terjemahan disalin.")}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-600 transition hover:border-brand-light hover:text-brand-navy"
                            >
                              {copiedId === fav.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                              Salin
                            </button>
                          ) : null}
                        </div>
                      </>
                    ) : null}

                    {fav.item_type === "language" ? (
                      <>
                        <h4 className="mt-3 text-lg font-black tracking-tight text-brand-navy">{fav.source_text || languageName(languages, fav.reference_id)}</h4>
                        {fav.note ? <p className="mt-0.5 text-xs font-semibold text-stone-500">{fav.note}</p> : null}
                        <div className="mt-auto flex flex-wrap gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() => goTo("explore", { section: "catalog", languageId: fav.reference_id })}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-brand-navy transition hover:border-brand-light hover:bg-brand-soft"
                          >
                            <Globe2 className="h-3.5 w-3.5" /> Lihat profil bahasa
                          </button>
                          <button
                            type="button"
                            onClick={() => goTo("translate", { target: fav.reference_id || fav.target_language, dialect: "" })}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-brand-light"
                          >
                            <Languages className="h-3.5 w-3.5" /> Terjemahkan ke bahasa ini
                          </button>
                        </div>
                      </>
                    ) : null}

                    {fav.item_type === "dictionary" ? (
                      <>
                        <div className="mt-3 flex items-baseline gap-2">
                          <h4 className="text-lg font-black tracking-tight text-brand-navy">{fav.source_text}</h4>
                          {fav.note ? <span className="text-xs font-semibold text-stone-500">{fav.note}</span> : null}
                        </div>
                        <p className="mt-1 text-sm font-bold text-clay">{fav.translated_text}</p>
                        <div className="mt-auto flex flex-wrap gap-2 pt-4">
                          <button
                            type="button"
                            onClick={() =>
                              goTo("translate", {
                                source: fav.target_language || "id",
                                target: "id",
                                dialect: "",
                                text: fav.source_text || "",
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-brand-navy transition hover:border-brand-light hover:bg-brand-soft"
                          >
                            <Languages className="h-3.5 w-3.5" /> Terjemahkan kata ini
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(fav.source_text || "", fav.id, "Kata disalin.")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-[11px] font-bold text-stone-600 transition hover:border-brand-light hover:text-brand-navy"
                          >
                            {copiedId === fav.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                            Salin
                          </button>
                        </div>
                      </>
                    ) : null}
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : null}

      {/* ── Riwayat analisis nuansa ── */}
      {section === "analyses" ? (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <MetricCard label="Total analisis" value={analyses.length} hint="Maksimal 50 catatan terbaru" icon={FileText} />
            <MetricCard label="Feedback masuk" value={analysisMetrics.total_rated} hint="Respons yang sudah dinilai" icon={MessageCircle} iconClass="text-sky-500" />
            <MetricCard
              label="Penilaian membantu"
              value={
                <>
                  {helpfulRate}
                  <span className="text-lg">%</span>
                </>
              }
              hint="Dari feedback yang diterima"
              icon={ThumbsUp}
              iconClass="text-emerald-500"
            />
          </div>

          <div className="mb-4 flex justify-end">
            <button
              type="button"
              onClick={fetchAnalyses}
              disabled={analysisLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-sand-200 bg-white px-3.5 py-2.5 text-xs font-bold text-stone-600 shadow-sm transition hover:border-brand-light hover:text-brand-navy disabled:opacity-60"
            >
              <RefreshCw className={cx("h-3.5 w-3.5", analysisLoading && "animate-spin")} /> Perbarui
            </button>
          </div>

          <ErrorNote className="mb-4">{analysisError}</ErrorNote>

          {analysisLoading && analyses.length === 0 ? (
            <LoadingRow label="Memuat riwayat analisis…" />
          ) : analyses.length === 0 && !analysisError ? (
            <EmptyState
              icon={Sparkles}
              title="Belum ada riwayat analisis"
              description="Setelah kamu menganalisis nuansa pesan di tab Analisis, catatannya akan tersimpan di sini."
              action={
                <button
                  type="button"
                  onClick={() => goTo("nuance")}
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-light"
                >
                  Buka Analisis Nuansa <ArrowRight className="h-3.5 w-3.5" />
                </button>
              }
            />
          ) : (
            <div className={cx("space-y-3", analysisLoading && "opacity-60")}>
              {analyses.map((item) => {
                const meta = RISK_META[item.risk_color] || riskMeta(item.risk_level);
                return (
                  <Card key={item.analysis_id} as="article" className="p-4 shadow-sm sm:p-5">
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={cx("rounded-full border px-2.5 py-1 text-[10px] font-bold", meta.pill)}>{item.risk_level}</span>
                          <span className="rounded-full bg-sand-100 px-2.5 py-1 text-[10px] font-semibold text-stone-500">{item.profile}</span>
                          <span className="text-[10px] text-stone-400">
                            {item.mode === "cek_kirim" ? "Cek sebelum kirim" : "Pahami pesan masuk"}
                          </span>
                        </div>
                        <p className="mt-3 break-words text-sm font-semibold leading-6 text-stone-800">“{item.original_text}”</p>
                        <p className="mt-1.5 text-xs text-stone-500">{item.detected_tone}</p>
                        <p className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] text-stone-400">
                          <Clock3 className="h-3 w-3" /> {formatDate(item.created_at)} <span>·</span> {item.latency_ms} ms <span>·</span> {item.analysis_method}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold">
                        {item.is_helpful === true ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-2 text-emerald-700"><ThumbsUp className="h-3 w-3" /> Membantu</span>
                        ) : item.is_helpful === false ? (
                          <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-2 text-rose-700"><ThumbsDown className="h-3 w-3" /> Kurang tepat</span>
                        ) : (
                          <span className="rounded-lg bg-sand-50 px-2.5 py-2 text-stone-400">Belum dinilai</span>
                        )}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

function MetricCard({ label, value, hint, icon: Icon, iconClass = "text-brand-light" }) {
  return (
    <Card className="p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{label}</span>
        <Icon className={cx("h-4 w-4", iconClass)} />
      </div>
      <p className="mt-2 text-3xl font-black tracking-tight text-brand-navy">{value}</p>
      <p className="mt-1 text-[10px] text-stone-400">{hint}</p>
    </Card>
  );
}
