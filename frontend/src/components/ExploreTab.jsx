"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  Globe2,
  Heart,
  Info,
  Languages,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { api, copyText } from "@/lib/api";
import { cx, languageName, REGIONS, SUPPORT_STATUS, TRANSLATABLE } from "@/lib/format";
import {
  Card,
  EmptyState,
  ErrorNote,
  Eyebrow,
  inputClass,
  LoadingRow,
  Modal,
  PageHeading,
  SectionTabs,
  selectClass,
  StatusPill,
} from "./ui";

const SECTIONS = [
  { id: "catalog", label: "Katalog Bahasa", icon: Globe2 },
  { id: "dictionary", label: "Kamus Nusantara", icon: BookOpen },
];

const STATUS_FILTERS = [
  { value: "Semua", label: "Semua status" },
  { value: "FULLY_SUPPORTED", label: "Didukung penuh" },
  { value: "BETA", label: "Beta" },
  { value: "DICTIONARY_ONLY", label: "Hanya kamus" },
  { value: "CATALOG_ONLY", label: "Hanya katalog" },
  { value: "NOT_AVAILABLE", label: "Belum tersedia" },
];

export default function ExploreTab({
  languages,
  goTo,
  favorites,
  reloadFavorites,
  notify,
  request,
}) {
  const [section, setSection] = useState("catalog");

  // Katalog
  const [catalogQuery, setCatalogQuery] = useState("");
  const [region, setRegion] = useState("Semua");
  const [status, setStatus] = useState("Semua");
  const [catalogItems, setCatalogItems] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");

  // Detail bahasa
  const [detailId, setDetailId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  // Kamus
  const [dictQuery, setDictQuery] = useState("");
  const [dictLang, setDictLang] = useState("");
  const [entries, setEntries] = useState([]);
  const [dictLoading, setDictLoading] = useState(false);
  const [dictError, setDictError] = useState("");
  const [copiedId, setCopiedId] = useState(null);

  const requestRef = useRef(request);
  requestRef.current = request;

  // Permintaan lintas-tab (mis. "Cari di Kamus Sunda")
  useEffect(() => {
    if (!request) return;
    if (request.section === "dictionary") {
      setSection("dictionary");
      setDictLang(request.languageId || "");
      setDictQuery(request.query || "");
    } else if (request.section === "catalog") {
      setSection("catalog");
      if (request.languageId) setDetailId(request.languageId);
    }
  }, [request]);

  // Ambil katalog dari API (dengan debounce pencarian)
  useEffect(() => {
    let cancelled = false;
    setCatalogLoading(true);
    setCatalogError("");
    const timer = setTimeout(() => {
      api
        .getLanguages({ q: catalogQuery.trim(), region, support_status: status })
        .then((data) => {
          if (cancelled) return;
          setCatalogItems(Array.isArray(data) ? data : []);
        })
        .catch((error) => {
          if (cancelled) return;
          setCatalogItems([]);
          setCatalogError(error.message || "Gagal memuat katalog bahasa.");
        })
        .finally(() => {
          if (!cancelled) setCatalogLoading(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [catalogQuery, region, status]);

  // Ambil detail bahasa
  useEffect(() => {
    let cancelled = false;
    if (!detailId) {
      setDetail(null);
      return undefined;
    }
    setDetail(null);
    setDetailError("");
    setDetailLoading(true);
    api
      .getLanguageDetail(detailId)
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch((error) => {
        if (!cancelled) setDetailError(error.message || "Detail bahasa tidak dapat dimuat.");
      })
      .finally(() => {
        if (!cancelled) setDetailLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [detailId]);

  // Ambil kamus
  useEffect(() => {
    if (section !== "dictionary") return undefined;
    let cancelled = false;
    setDictLoading(true);
    setDictError("");
    const timer = setTimeout(() => {
      api
        .getDictionary({ q: dictQuery.trim(), language_id: dictLang })
        .then((data) => {
          if (!cancelled) setEntries(Array.isArray(data) ? data : []);
        })
        .catch((error) => {
          if (!cancelled) {
            setEntries([]);
            setDictError(error.message || "Gagal memuat Kamus Nusantara.");
          }
        })
        .finally(() => {
          if (!cancelled) setDictLoading(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [section, dictQuery, dictLang]);

  const dictionaryLanguages = useMemo(
    () =>
      languages
        .filter((lang) => lang.support_status !== "CATALOG_ONLY" && lang.support_status !== "NOT_AVAILABLE")
        .concat(languages.filter((lang) => lang.support_status === "CATALOG_ONLY" || lang.support_status === "NOT_AVAILABLE")),
    [languages]
  );

  const handleCopy = async (value, id) => {
    const ok = await copyText(value);
    if (!ok) {
      notify("Browser menolak akses clipboard.");
      return;
    }
    setCopiedId(id);
    notify("Kata disalin.");
    setTimeout(() => setCopiedId(null), 1600);
  };

  const isFavorite = (type, referenceId, fallback = {}) =>
    favorites.some(
      (fav) =>
        fav.item_type === type &&
        (fav.reference_id === referenceId ||
          (!fav.reference_id &&
            fav.source_text &&
            fav.source_text === fallback.source_text &&
            fav.target_language === fallback.target_language))
    );

  const toggleFavorite = async (payload, existing) => {
    try {
      if (existing) {
        await api.deleteFavorite(existing.id);
        await reloadFavorites();
        notify("Dihapus dari favorit.");
      } else {
        await api.addFavorite(payload);
        await reloadFavorites();
        notify("Disimpan ke favorit.");
      }
    } catch (error) {
      notify(error.message || "Gagal memperbarui favorit.");
    }
  };

  const resetCatalogFilters = () => {
    setCatalogQuery("");
    setRegion("Semua");
    setStatus("Semua");
  };

  const languageFav = detail ? favorites.find((fav) => fav.item_type === "language" && fav.reference_id === detail.id) : null;

  return (
    <div className="animate-fadeUp">
      <PageHeading
        eyebrow="Jelajahi Nusantara"
        title="Katalog bahasa & kamus"
        description="49 bahasa daerah dengan status dukungan yang transparan, dilengkapi Kamus Nusantara untuk kosakata sehari-hari."
        right={
          <SectionTabs items={SECTIONS} value={section} onChange={setSection} className="w-full sm:w-auto" />
        }
      />

      {section === "catalog" ? (
        <>
          {/* Filter */}
          <Card className="mb-5 p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 focus-within:border-brand-light focus-within:bg-white focus-within:ring-4 focus-within:ring-brand-soft">
                <Search className="h-4 w-4 shrink-0 text-stone-400" />
                <input
                  value={catalogQuery}
                  onChange={(event) => setCatalogQuery(event.target.value)}
                  placeholder="Cari nama bahasa, kode ISO, provinsi…"
                  className="w-full bg-transparent text-sm font-medium text-brand-navy outline-none placeholder:text-stone-400"
                  aria-label="Cari bahasa"
                />
                {catalogQuery ? (
                  <button type="button" onClick={() => setCatalogQuery("")} aria-label="Hapus pencarian" className="rounded-lg p-1 text-stone-400 hover:bg-sand-100 hover:text-brand-navy">
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <select
                value={status}
                onChange={(event) => setStatus(event.target.value)}
                className={cx(selectClass, "bg-sand-50 lg:w-52")}
                aria-label="Filter status dukungan"
              >
                {STATUS_FILTERS.map((item) => (
                  <option key={item.value} value={item.value}>{item.label}</option>
                ))}
              </select>
            </div>
            <div className="scrollbar-none -mx-1 mt-3 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
              {REGIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRegion(item)}
                  className={cx(
                    "shrink-0 rounded-full border px-3 py-1.5 text-[11px] font-bold transition",
                    region === item
                      ? "border-brand-navy bg-brand-navy text-white"
                      : "border-sand-200 bg-white text-stone-600 hover:border-brand-light hover:text-brand-navy"
                  )}
                >
                  {item}
                </button>
              ))}
            </div>
          </Card>

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-stone-500">
            <span>{catalogLoading ? "Memuat katalog…" : `${catalogItems.length} bahasa ditampilkan`}</span>
            {(catalogQuery || region !== "Semua" || status !== "Semua") ? (
              <button type="button" onClick={resetCatalogFilters} className="text-brand-light underline-offset-2 hover:underline">
                Reset filter
              </button>
            ) : null}
          </div>

          <ErrorNote className="mb-4">{catalogError}</ErrorNote>

          {catalogLoading && catalogItems.length === 0 ? (
            <LoadingRow label="Memuat katalog bahasa…" />
          ) : catalogItems.length === 0 && !catalogError ? (
            <EmptyState
              icon={Search}
              title="Bahasa tidak ditemukan"
              description="Coba kata kunci lain atau reset filter wilayah dan status."
              action={
                <button type="button" onClick={resetCatalogFilters} className="rounded-xl bg-brand-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-light">
                  Reset filter
                </button>
              }
            />
          ) : (
            <div className={cx("grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3", catalogLoading && "opacity-60")}>
              {catalogItems.map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() => setDetailId(lang.id)}
                  className="group flex flex-col rounded-2xl border border-sand-200/80 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-brand-light hover:shadow-lift sm:p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="truncate text-base font-black tracking-tight text-brand-navy">{lang.name}</h4>
                      <p className="mt-0.5 text-[11px] font-semibold text-stone-400">
                        {lang.iso_639_3 ? `ISO ${lang.iso_639_3}` : "ISO —"}
                        {lang.dialect_count ? ` · ${lang.dialect_count} dialek` : ""}
                      </p>
                    </div>
                    <StatusPill status={lang.support_status} short />
                  </div>
                  <p className="mt-3 flex items-center gap-1.5 text-xs font-medium text-stone-500">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-clay" /> {lang.region}
                  </p>
                  {lang.description ? (
                    <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-stone-500">{lang.description}</p>
                  ) : null}
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="text-[11px] font-bold text-brand-light opacity-0 transition group-hover:opacity-100">
                      Lihat detail
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-brand-navy transition group-hover:bg-brand-navy group-hover:text-white">
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          {/* Kamus */}
          <Card className="mb-5 p-4 sm:p-5">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="flex flex-1 items-center gap-2.5 rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5 focus-within:border-brand-light focus-within:bg-white focus-within:ring-4 focus-within:ring-brand-soft">
                <Search className="h-4 w-4 shrink-0 text-stone-400" />
                <input
                  value={dictQuery}
                  onChange={(event) => setDictQuery(event.target.value)}
                  placeholder="Cari kata daerah atau arti Indonesia… (mis. suksma, terima kasih)"
                  className="w-full bg-transparent text-sm font-medium text-brand-navy outline-none placeholder:text-stone-400"
                  aria-label="Cari di kamus"
                />
                {dictQuery ? (
                  <button type="button" onClick={() => setDictQuery("")} aria-label="Hapus pencarian" className="rounded-lg p-1 text-stone-400 hover:bg-sand-100 hover:text-brand-navy">
                    <X className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <select
                value={dictLang}
                onChange={(event) => setDictLang(event.target.value)}
                className={cx(selectClass, "bg-sand-50 lg:w-60")}
                aria-label="Filter bahasa kamus"
              >
                <option value="">Semua bahasa</option>
                {dictionaryLanguages.map((lang) => (
                  <option key={lang.id} value={lang.id}>{lang.name}</option>
                ))}
              </select>
            </div>
            <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-stone-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
              Kamus berisi data awal (DEMO) yang masih perlu validasi penutur asli. Kamu bisa membantu lewat tombol “Usul koreksi” setelah menerjemahkan.
            </p>
          </Card>

          <div className="mb-3 text-xs font-semibold text-stone-500">
            {dictLoading ? "Memuat kamus…" : `${entries.length} entri ditampilkan${entries.length >= 60 ? " (maksimal 60, persempit pencarian)" : ""}`}
          </div>

          <ErrorNote className="mb-4">{dictError}</ErrorNote>

          {dictLoading && entries.length === 0 ? (
            <LoadingRow label="Memuat Kamus Nusantara…" />
          ) : entries.length === 0 && !dictError ? (
            <EmptyState
              icon={BookOpen}
              title="Belum ada entri yang cocok"
              description="Coba kata lain, atau hapus filter bahasa untuk mencari di seluruh Kamus Nusantara."
              action={
                <button
                  type="button"
                  onClick={() => { setDictQuery(""); setDictLang(""); }}
                  className="rounded-xl bg-brand-navy px-4 py-2.5 text-xs font-bold text-white hover:bg-brand-light"
                >
                  Lihat semua entri
                </button>
              }
            />
          ) : (
            <div className={cx("grid gap-3.5 md:grid-cols-2", dictLoading && "opacity-60")}>
              {entries.map((entry) => {
                const fav = favorites.find(
                  (item) =>
                    item.item_type === "dictionary" &&
                    (item.reference_id === entry.id ||
                      (!item.reference_id && item.source_text === entry.word && item.target_language === entry.language_id))
                );
                return (
                  <article key={entry.id} className="flex flex-col rounded-2xl border border-sand-200/80 bg-white p-4 shadow-sm transition hover:border-brand-light sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <h4 className="text-lg font-black tracking-tight text-brand-navy">{entry.word}</h4>
                          {entry.pronunciation ? (
                            <span className="text-[11px] font-medium text-stone-400">/{entry.pronunciation}/</span>
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-xs font-semibold text-stone-500">
                          {entry.language_name || languageName(languages, entry.language_id)}
                          {entry.dialect ? ` · ${entry.dialect}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <StatusPill status={languages.find((lang) => lang.id === entry.language_id)?.support_status || "DICTIONARY_ONLY"} short />
                        <button
                          type="button"
                          aria-label={fav ? "Hapus dari favorit" : "Simpan ke favorit"}
                          aria-pressed={Boolean(fav)}
                          onClick={() =>
                            toggleFavorite(
                              {
                                item_type: "dictionary",
                                reference_id: entry.id,
                                source_language: "id",
                                target_language: entry.language_id,
                                dialect: entry.dialect || null,
                                source_text: entry.word,
                                translated_text: entry.indonesian_translation,
                                note: `${entry.language_name || ""}${entry.dialect ? ` · ${entry.dialect}` : ""}`.trim(),
                              },
                              fav
                            )
                          }
                          className={cx(
                            "rounded-xl border p-2 transition",
                            fav
                              ? "border-clay bg-clay text-white"
                              : "border-sand-200 bg-white text-stone-400 hover:border-clay hover:text-clay"
                          )}
                        >
                          <Heart className={cx("h-4 w-4", fav && "fill-current")} />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 rounded-xl bg-brand-soft/70 px-3.5 py-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-brand-light/70">Bahasa Indonesia</p>
                      <p className="mt-0.5 text-sm font-extrabold text-brand-navy">{entry.indonesian_translation}</p>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {[entry.category, entry.formality, entry.literal_meaning && entry.literal_meaning !== entry.indonesian_translation ? `Harfiah: ${entry.literal_meaning}` : null]
                        .filter(Boolean)
                        .map((tag) => (
                          <span key={tag} className="rounded-full border border-sand-200 bg-sand-50 px-2.5 py-1 text-[10px] font-semibold text-stone-600">
                            {tag}
                          </span>
                        ))}
                    </div>

                    {entry.context_note ? (
                      <p className="mt-3 text-xs leading-6 text-stone-600">{entry.context_note}</p>
                    ) : null}

                    {entry.example_sentence ? (
                      <div className="mt-3 rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Contoh pemakaian</p>
                        <p className="mt-1 text-xs font-semibold leading-5 text-brand-navy">“{entry.example_sentence}”</p>
                        {entry.example_translation ? (
                          <p className="mt-0.5 text-[11px] leading-5 text-stone-500">{entry.example_translation}</p>
                        ) : null}
                      </div>
                    ) : null}

                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-4">
                      <button
                        type="button"
                        onClick={() => goTo("translate", { source: "id", target: entry.language_id, text: entry.indonesian_translation })}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-light"
                      >
                        <Sparkles className="h-3.5 w-3.5" /> Terjemahkan kata ini
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(entry.word, entry.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3.5 py-2 text-xs font-bold text-stone-600 transition hover:border-brand-light hover:text-brand-navy"
                      >
                        {copiedId === entry.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                        Salin
                      </button>
                      <span className="ml-auto text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                        {entry.validation_status === "reviewed" ? "Tervalidasi" : "Data awal · DEMO"}
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Modal detail bahasa */}
      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title={detail?.name || languageName(languages, detailId, "Detail bahasa")}
        footer={
          detail ? (
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={() => { goTo("translate", { target: detail.id, dialect: "" }); setDetailId(null); }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-light"
              >
                <Languages className="h-4 w-4" /> Terjemahkan ke {detail.name}
              </button>
              <button
                type="button"
                onClick={() => { goTo("translate", { source: detail.id, dialect: "" }); setDetailId(null); }}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-sand-200 bg-white px-4 py-2.5 text-xs font-bold text-brand-navy transition hover:border-brand-light"
              >
                Jadikan bahasa sumber
              </button>
              <button
                type="button"
                onClick={() =>
                  toggleFavorite(
                    {
                      item_type: "language",
                      reference_id: detail.id,
                      target_language: detail.id,
                      source_text: detail.name,
                      note: detail.region,
                    },
                    languageFav
                  )
                }
                className={cx(
                  "inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold transition",
                  languageFav
                    ? "border-clay bg-clay text-white"
                    : "border-sand-200 bg-white text-stone-600 hover:border-clay hover:text-clay"
                )}
              >
                <Heart className={cx("h-4 w-4", languageFav && "fill-current")} />
                {languageFav ? "Tersimpan" : "Favorit"}
              </button>
            </div>
          ) : null
        }
      >
        {detailLoading ? (
          <LoadingRow label="Memuat detail bahasa…" />
        ) : detailError ? (
          <ErrorNote>{detailError}</ErrorNote>
        ) : detail ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusPill status={detail.support_status} />
              {detail.is_popular ? (
                <span className="rounded-full border border-clay/30 bg-clay-soft px-2.5 py-1 text-[10px] font-bold text-clay">Populer</span>
              ) : null}
              {detail.alt_names?.length > 0 ? (
                <span className="text-xs text-stone-500">Juga disebut: {detail.alt_names.join(", ")}</span>
              ) : null}
            </div>

            {detail.description ? (
              <p className="text-sm leading-7 text-stone-700">{detail.description}</p>
            ) : null}

            {detail.cultural_note ? (
              <div className="rounded-2xl border border-clay/20 bg-clay-soft/70 p-4">
                <Eyebrow className="text-clay/70">Catatan budaya</Eyebrow>
                <p className="mt-1.5 text-xs leading-6 text-stone-700">{detail.cultural_note}</p>
              </div>
            ) : null}

            <div className="grid gap-2.5 sm:grid-cols-2">
              <MetaItem label="Rumpun bahasa" value={detail.family || "—"} />
              <MetaItem label="Wilayah" value={detail.region} />
              <MetaItem label="Kode ISO 639-3" value={detail.iso_639_3 || "—"} />
              <MetaItem label="Glottocode" value={detail.glottocode || "—"} />
              <MetaItem label="Sistem tulisan" value={detail.writing_system || "—"} />
              <MetaItem label="Kosakata di kamus" value={`${detail.vocabulary_count || 0} entri`} />
              <MetaItem label="Provinsi" value={detail.provinces?.length ? detail.provinces.join(", ") : "—"} className="sm:col-span-2" />
              <MetaItem
                label="Dukungan suara"
                value={`${detail.tts_supported ? "TTS tersedia" : "TTS belum tersedia"} · ${detail.stt_supported ? "STT tersedia" : "STT belum tersedia"}`}
                className="sm:col-span-2"
              />
            </div>

            <div>
              <Eyebrow>Dialek & tingkat tutur ({detail.dialects?.length || 0})</Eyebrow>
              {detail.dialects?.length ? (
                <div className="mt-2 space-y-2">
                  {detail.dialects.map((item) => (
                    <div key={item.id} className="rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-brand-navy">{item.name}</p>
                        {item.register ? (
                          <span className="rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-stone-500 ring-1 ring-sand-200">{item.register}</span>
                        ) : null}
                      </div>
                      {item.area ? <p className="mt-1 text-[11px] text-stone-500">{item.area}</p> : null}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-stone-500">Belum ada data dialek untuk bahasa ini.</p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-400">
              {detail.license ? <span>Lisensi: {detail.license}</span> : null}
              {detail.source?.name ? <span>· Sumber: {detail.source.name}</span> : null}
            </div>

            {!TRANSLATABLE.has(detail.support_status) ? (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-6 text-amber-900">
                <Info className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Bahasa ini berstatus <strong>{SUPPORT_STATUS[detail.support_status]?.label}</strong>. Terjemahan kalimat penuh belum tersedia;
                  yang tersedia hanya data katalog{detail.vocabulary_count ? " dan sebagian kosakata kamus" : ""}.
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}

function MetaItem({ label, value, className }) {
  return (
    <div className={cx("rounded-xl border border-sand-200 bg-sand-50 px-3.5 py-2.5", className)}>
      <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{label}</p>
      <p className="mt-0.5 text-xs font-semibold leading-5 text-brand-navy">{value}</p>
    </div>
  );
}
