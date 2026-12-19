"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  Check,
  ClipboardPaste,
  Copy,
  Flag,
  Heart,
  Info,
  Languages,
  ShieldCheck,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { api, copyText } from "@/lib/api";
import { cx, languageName, speakText, stopSpeaking, SUPPORT_STATUS } from "@/lib/format";
import { Card, EmptyState, ErrorNote, Eyebrow, inputClass, LoadingRow, selectClass } from "./ui";

const MAX_TEXT = 2000;
const POPULAR_TARGETS = [
  { id: "jv", label: "Jawa" },
  { id: "su", label: "Sunda" },
  { id: "ban", label: "Bali" },
  { id: "min", label: "Minang" },
  { id: "mad", label: "Madura" },
  { id: "bug", label: "Bugis" },
  { id: "bjn", label: "Banjar" },
];

const EXAMPLES_ID = ["Terima kasih", "Apa kabar?", "Selamat pagi", "Maaf"];
const EXAMPLES_REGIONAL = {
  jv: ["matur nuwun", "nggih", "piye kabare"],
  su: ["hatur nuhun", "punten", "kumaha damang"],
  ban: ["suksma", "punapi gatra", "rahajeng semeng"],
  min: ["tarimo kasih", "baa kaba", "salamaik pagi"],
  mad: ["sakalangkong", "baramma"],
  bug: ["kurru sumange'", "aga kareba"],
  bjn: ["tarima kasih", "apa habar"],
};

export default function TranslateTab({
  languages,
  translateForm,
  setTranslateForm,
  result,
  setResult,
  favorites,
  reloadFavorites,
  notify,
  goTo,
  onHistoryChanged,
  aiConfigured = false,
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detection, setDetection] = useState(null);
  const [detectionNotice, setDetectionNotice] = useState(null);
  const [dialects, setDialects] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [correctionOpen, setCorrectionOpen] = useState(false);
  const [correctionText, setCorrectionText] = useState("");
  const [correctionComment, setCorrectionComment] = useState("");
  const [correctionLoading, setCorrectionLoading] = useState(false);
  const [correctionSent, setCorrectionSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const resultRef = useRef(null);

  const { source, target, text, dialect, formality } = translateForm;

  const updateForm = (patch, { clearResult = true } = {}) => {
    setTranslateForm((prev) => ({ ...prev, ...patch }));
    if (clearResult) {
      setResult(null);
      setDetection(null);
      setDetectionNotice(null);
      setCorrectionOpen(false);
      setCorrectionSent(false);
      setError("");
    }
  };

  // Muat dialek bahasa tujuan
  useEffect(() => {
    let cancelled = false;
    if (!target) return undefined;
    api
      .getLanguageDetail(target)
      .then((detail) => {
        if (!cancelled) setDialects(Array.isArray(detail.dialects) ? detail.dialects : []);
      })
      .catch(() => {
        if (!cancelled) setDialects([]);
      });
    return () => {
      cancelled = true;
    };
  }, [target]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  useEffect(() => {
    if (result && resultRef.current) {
      resultRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [result]);

  const examples = useMemo(() => {
    if (source === "id" || source === "auto") return EXAMPLES_ID;
    return EXAMPLES_REGIONAL[source] || ["nggih", "hatur nuhun", "suksma"];
  }, [source]);

  const targetMeta = languages.find((lang) => lang.id === target);
  const targetLocale = targetMeta?.tts_locale || "id-ID";

  const favoriteForResult =
    result &&
    favorites.find(
      (fav) =>
        fav.item_type === "translation" &&
        fav.source_text === result.source_text &&
        fav.target_language === result.target_language &&
        fav.translated_text === (result.translated_text || "")
    );

  const resetResultState = () => {
    stopSpeaking();
    setSpeaking(false);
    setDetection(null);
    setDetectionNotice(null);
    setCorrectionOpen(false);
    setCorrectionText("");
    setCorrectionComment("");
    setCorrectionSent(false);
    setCopied(false);
  };

  const handleSwap = () => {
    resetResultState();
    setError("");
    if (source === "auto") {
      setTranslateForm((prev) => ({ ...prev, source: prev.target, target: "id", dialect: "" }));
    } else {
      setTranslateForm((prev) => ({ ...prev, source: prev.target, target: prev.source, dialect: "" }));
    }
    setResult(null);
  };

  const handleTranslate = async (event) => {
    event?.preventDefault();
    const clean = text.trim();
    if (!clean) {
      setError("Tulis teks terlebih dahulu sebelum diterjemahkan.");
      return;
    }
    if (clean.length > MAX_TEXT) {
      setError(`Teks maksimal ${MAX_TEXT} karakter.`);
      return;
    }

    resetResultState();
    setError("");
    setResult(null);
    setLoading(true);

    try {
      let resolvedSource = source;
      if (source === "auto") {
        const detected = await api.detectLanguage(clean);
        if (detected.status !== "detected" || !detected.detected_language) {
          setDetection(detected);
          return;
        }
        setDetectionNotice(
          `Terdeteksi: ${detected.detected_language_name}${
            detected.dialect_hint ? ` · ${detected.dialect_hint}` : ""
          }`
        );
        resolvedSource = detected.detected_language;
      }

      const payload = {
        text: clean,
        source_language: resolvedSource,
        target_language: target,
      };
      if (dialect) payload.dialect = dialect;
      if (formality) payload.formality = formality;

      const res = await api.translate(payload);
      setResult(res);
      if (res.supported && res.translated_text) onHistoryChanged?.();
    } catch (requestError) {
      setError(requestError.message || "Terjemahan gagal diproses.");
    } finally {
      setLoading(false);
    }
  };

  const handlePaste = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) updateForm({ text: clip.slice(0, MAX_TEXT) });
      else notify("Clipboard kosong.");
    } catch {
      notify("Browser tidak mengizinkan akses clipboard. Tempel dengan menekan lama lalu Paste.");
    }
  };

  const handleCopy = async (value, label = "Terjemahan disalin.") => {
    const ok = await copyText(value);
    if (!ok) {
      notify("Browser menolak akses clipboard. Salin teks secara manual.");
      return;
    }
    setCopied(true);
    notify(label);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleSpeak = () => {
    if (!result?.translated_text) return;
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const started = speakText(result.translated_text, targetLocale, () => setSpeaking(false));
    if (started) setSpeaking(true);
    else notify("Browser ini tidak mendukung suara. Coba perangkat lain.");
  };

  const handleToggleFavorite = async () => {
    if (!result) return;
    try {
      if (favoriteForResult) {
        await api.deleteFavorite(favoriteForResult.id);
        await reloadFavorites();
        notify("Dihapus dari favorit.");
      } else {
        await api.addFavorite({
          item_type: "translation",
          reference_id: result.history_id || null,
          source_language: result.source_language,
          target_language: result.target_language,
          dialect: result.dialect || null,
          source_text: result.source_text,
          translated_text: result.translated_text || "",
          note: result.context_note ? result.context_note.slice(0, 480) : null,
        });
        await reloadFavorites();
        notify("Disimpan ke favorit.");
      }
    } catch (requestError) {
      notify(requestError.message || "Gagal memperbarui favorit.");
    }
  };

  const handleSubmitCorrection = async (event) => {
    event.preventDefault();
    if (!result || correctionLoading) return;
    if (!correctionText.trim() && !correctionComment.trim()) {
      notify("Tulis usulan perbaikan atau komentar terlebih dahulu.");
      return;
    }
    setCorrectionLoading(true);
    try {
      const res = await api.submitTranslationFeedback({
        history_id: result.history_id || null,
        source_language: result.source_language,
        target_language: result.target_language,
        dialect: result.dialect || null,
        source_text: result.source_text,
        suggested_correction: correctionText.trim() || undefined,
        comment: correctionComment.trim() || undefined,
        is_helpful: false,
      });
      setCorrectionSent(true);
      notify(res.message || "Terima kasih, laporan koreksi tersimpan.");
    } catch (requestError) {
      notify(requestError.message || "Gagal mengirim koreksi.");
    } finally {
      setCorrectionLoading(false);
    }
  };

  const pickDetectedCandidate = (candidate) => {
    const hint = candidate.dialect_hint || "";
    const matchingDialect = dialects.find((d) => hint && d.name.toLowerCase().includes(hint.toLowerCase()));
    updateForm({ source: candidate.language_id, dialect: matchingDialect?.name || dialect });
    notify(`Bahasa sumber diatur ke ${candidate.language_name}. Tekan Terjemahkan lagi.`);
  };

  return (
    <div className="animate-fadeUp">
      {/* Banner */}
      <section className="pattern-nusantara relative mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-navy via-brand-navy to-brand-light px-5 py-6 text-white shadow-lift sm:px-8 sm:py-8">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-sky-100 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              PENERJEMAH BAHASA NUSANTARA
            </div>
            <h2 className="mt-3 max-w-2xl text-2xl font-black leading-tight tracking-tight sm:text-3xl lg:text-4xl">
              Satukan Nusantara melalui bahasa.
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-sky-100/90">
              Terjemahkan teks Indonesia dan bahasa daerah, jelajahi katalog bahasa, dan lihat
              tingkat keandalannya secara jujur.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <PopularChip label="Jawa" onClick={() => updateForm({ target: "jv", dialect: "" })} active={target === "jv"} />
            <PopularChip label="Sunda" onClick={() => updateForm({ target: "su", dialect: "" })} active={target === "su"} />
            <PopularChip label="Bali" onClick={() => updateForm({ target: "ban", dialect: "" })} active={target === "ban"} />
            <PopularChip label="Minang" onClick={() => updateForm({ target: "min", dialect: "" })} active={target === "min"} />
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        {/* Input */}
        <Card as="section" className="min-w-0 p-4 sm:p-6" aria-label="Form terjemahan">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Eyebrow>01 / Teks sumber</Eyebrow>
              <h3 className="mt-1 text-xl font-extrabold tracking-tight text-brand-navy">
                Apa yang ingin diterjemahkan?
              </h3>
            </div>
            <div className="hidden h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand-navy sm:flex">
              <Languages className="h-5 w-5" />
            </div>
          </div>

          <form onSubmit={handleTranslate} className="mt-5 space-y-4">
            {/* Pemilih bahasa */}
            <div className="rounded-2xl border border-sand-200 bg-sand-50 p-3">
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2">
                <div className="min-w-0">
                  <label htmlFor="source-language" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Dari
                  </label>
                  <select
                    id="source-language"
                    value={source}
                    onChange={(event) => updateForm({ source: event.target.value })}
                    className={cx(selectClass, "w-full min-w-0 bg-white font-bold text-brand-navy")}
                    aria-label="Bahasa sumber"
                  >
                    <option value="auto">Deteksi otomatis</option>
                    {languages.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.name} ({lang.id.toUpperCase()})
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={handleSwap}
                  aria-label="Tukar bahasa sumber dan tujuan"
                  title="Tukar bahasa"
                  className="mb-0.5 flex h-10 w-10 items-center justify-center rounded-full bg-clay text-white shadow-md shadow-clay/25 transition hover:-translate-y-0.5 hover:bg-clay/90 active:translate-y-0"
                >
                  <ArrowLeftRight className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <label htmlFor="target-language" className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">
                    Ke
                  </label>
                  <select
                    id="target-language"
                    value={target}
                    onChange={(event) => updateForm({ target: event.target.value, dialect: "" })}
                    className={cx(selectClass, "w-full min-w-0 bg-white font-bold text-brand-navy")}
                    aria-label="Bahasa tujuan"
                  >
                    {languages.map((lang) => (
                      <option key={lang.id} value={lang.id}>
                        {lang.name} ({lang.id.toUpperCase()}) — {SUPPORT_STATUS[lang.support_status]?.short || lang.support_status}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {targetMeta ? (
                <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[11px] text-stone-500">
                  <span className={cx("h-1.5 w-1.5 rounded-full", SUPPORT_STATUS[targetMeta.support_status]?.dot)} />
                  <span>
                    {targetMeta.name}: <strong className="font-semibold text-stone-600">{SUPPORT_STATUS[targetMeta.support_status]?.label}</strong>
                  </span>
                  {!targetMeta.tts_supported ? <span>· suara asli belum tersedia</span> : <span>· suara tersedia</span>}
                </div>
              ) : null}

              <div className="scrollbar-none mt-3 flex items-center gap-1.5 overflow-x-auto">
                <span className="mr-0.5 shrink-0 text-[10px] font-semibold text-stone-400">Cepat:</span>
                {POPULAR_TARGETS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => updateForm({ target: item.id, dialect: "" })}
                    className={cx(
                      "shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition",
                      target === item.id
                        ? "border-brand-navy bg-brand-navy text-white"
                        : "border-sand-200 bg-white text-stone-600 hover:border-brand-light hover:text-brand-navy"
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Teks */}
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="translate-text" className="text-xs font-bold text-stone-700">
                  Tulis teks
                </label>
                <span className={cx("text-[11px] font-semibold tabular-nums", text.length > MAX_TEXT ? "text-rose-600" : "text-stone-400")}>
                  {text.length}/{MAX_TEXT}
                </span>
              </div>
              <textarea
                id="translate-text"
                rows={5}
                maxLength={MAX_TEXT}
                value={text}
                onChange={(event) => updateForm({ text: event.target.value })}
                onKeyDown={(event) => {
                  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
                    event.preventDefault();
                    handleTranslate();
                  }
                }}
                placeholder={
                  source === "id" || source === "auto"
                    ? "Contoh: Terima kasih, apa kabar?"
                    : "Contoh: matur nuwun, piye kabare?"
                }
                className="w-full resize-y rounded-2xl border border-sand-200 bg-sand-50 px-4 py-3.5 text-[15px] leading-7 text-brand-navy outline-none transition placeholder:text-stone-400 focus:border-brand-light focus:bg-white focus:ring-4 focus:ring-brand-soft sm:text-base"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10px] font-semibold text-stone-400">Contoh:</span>
                {examples.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => updateForm({ text: example })}
                    className="rounded-full border border-sand-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 transition hover:border-brand-light hover:bg-brand-soft hover:text-brand-navy"
                  >
                    {example}
                  </button>
                ))}
              </div>
            </div>

            {/* Opsi lanjutan */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="dialect-select" className="mb-1.5 block text-xs font-bold text-stone-700">
                  Dialek / tingkat tutur <span className="font-normal text-stone-400">(opsional)</span>
                </label>
                <select
                  id="dialect-select"
                  value={dialect}
                  onChange={(event) => updateForm({ dialect: event.target.value })}
                  disabled={dialects.length === 0}
                  className={cx(selectClass, "disabled:cursor-not-allowed disabled:opacity-60")}
                >
                  <option value="">{dialects.length ? "Umum / standar" : "Belum ada data dialek"}</option>
                  {dialects.map((item) => (
                    <option key={item.id} value={item.name}>
                      {item.name}{item.register ? ` · ${item.register}` : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="formality-select" className="mb-1.5 block text-xs font-bold text-stone-700">
                  Gaya bahasa <span className="font-normal text-stone-400">(opsional)</span>
                </label>
                <select
                  id="formality-select"
                  value={formality}
                  onChange={(event) => updateForm({ formality: event.target.value })}
                  className={selectClass}
                >
                  <option value="">Alami sesuai konteks</option>
                  <option value="Formal / Sopan">Formal / Sopan</option>
                  <option value="Semi-formal">Semi-formal</option>
                  <option value="Santai / Akrab">Santai / Akrab</option>
                </select>
              </div>
            </div>

            <ErrorNote>{error}</ErrorNote>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={handlePaste}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-sand-200 bg-white px-4 py-3 text-xs font-bold text-stone-600 transition hover:border-brand-light hover:text-brand-navy sm:w-auto"
              >
                <ClipboardPaste className="h-4 w-4" /> Tempel
              </button>
              {text ? (
                <button
                  type="button"
                  onClick={() => updateForm({ text: "" })}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-sand-200 bg-white px-4 py-3 text-xs font-bold text-stone-600 transition hover:border-rose-200 hover:text-rose-600 sm:w-auto"
                >
                  <X className="h-4 w-4" /> Hapus
                </button>
              ) : null}
              <button
                type="submit"
                disabled={loading || !text.trim()}
                className="group inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-navy px-5 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-brand-navy/25 transition hover:-translate-y-0.5 hover:bg-brand-light disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
              >
                {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {loading ? "Menerjemahkan…" : "Terjemahkan"}
                {!loading ? <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /> : null}
              </button>
            </div>
            <div className="flex flex-col gap-1 text-center text-[11px] leading-5 text-stone-400 sm:text-left">
              <p>
                Tekan <kbd className="rounded border border-sand-200 bg-sand-50 px-1.5 py-0.5 font-sans text-[10px] font-bold text-stone-500">Ctrl</kbd> +{" "}
                <kbd className="rounded border border-sand-200 bg-sand-50 px-1.5 py-0.5 font-sans text-[10px] font-bold text-stone-500">Enter</kbd> untuk menerjemahkan cepat.
              </p>
              <p className="flex items-start justify-center gap-1.5 sm:justify-start">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {aiConfigured
                  ? "Layanan AI Gemini aktif: teks yang kamu terjemahkan dikirim ke Google Gemini. Jangan masukkan data pribadi sensitif."
                  : "Mode kamus lokal: teks hanya diproses di server SandiLokal ini dan tidak dikirim ke layanan pihak ketiga."}
              </p>
            </div>
          </form>
        </Card>

        {/* Hasil */}
        <Card as="section" className="flex min-h-[520px] min-w-0 flex-col p-4 sm:p-6" aria-label="Hasil terjemahan">
          <div className="flex items-start justify-between gap-3 border-b border-sand-100 pb-4">
            <div>
              <Eyebrow>02 / Hasil</Eyebrow>
              <h3 className="mt-1 text-xl font-extrabold tracking-tight text-brand-navy">Terjemahan</h3>
            </div>
            {result ? (
              <span className="rounded-full bg-sand-100 px-2.5 py-1 text-[10px] font-bold text-stone-500">
                {result.latency_ms} ms
              </span>
            ) : null}
          </div>

          {detectionNotice && result === null && !detection ? (
            <div className="mt-4 flex items-center gap-2 rounded-2xl border border-brand-soft bg-brand-soft px-3.5 py-2.5 text-xs font-semibold text-brand-navy">
              <Sparkles className="h-4 w-4 shrink-0" /> {detectionNotice}
            </div>
          ) : null}

          {detection ? (
            <div className="mt-4 animate-fadeUp rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                  <div>
                    <p className="text-sm font-extrabold text-amber-900">
                      {detection.status === "mixed"
                        ? "Teks terdeteksi campuran"
                        : detection.status === "ambiguous"
                          ? "Bahasa belum pasti"
                          : "Bahasa belum dikenali"}
                    </p>
                    <p className="mt-1 text-xs leading-6 text-amber-900/80">{detection.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDetection(null)}
                  aria-label="Tutup peringatan deteksi"
                  className="rounded-lg p-1 text-amber-700/70 hover:bg-amber-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {detection.candidates?.length > 0 ? (
                <div className="mt-3">
                  <p className="text-[11px] font-bold text-amber-900/70">Pilih bahasa sumber secara manual:</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {detection.candidates.slice(0, 4).map((candidate) => (
                      <button
                        key={candidate.language_id}
                        type="button"
                        onClick={() => pickDetectedCandidate(candidate)}
                        className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-bold text-amber-900 transition hover:bg-amber-100"
                      >
                        {candidate.language_name}
                        {candidate.dialect_hint ? ` · ${candidate.dialect_hint}` : ""}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-[11px] text-amber-900/70">
                  Pilih bahasa sumber lewat menu <strong>Dari</strong> di samping kiri.
                </p>
              )}
            </div>
          ) : null}

          {loading ? (
            <LoadingRow label="Mencari padanan di kamus & mesin terjemahan…" />
          ) : null}

          {!result && !loading && !detection ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
              <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-[26px] bg-gradient-to-br from-brand-soft to-clay-soft text-brand-navy">
                <Languages className="h-9 w-9" />
                <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-xl bg-white text-clay shadow-md">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
              </div>
              <h4 className="text-lg font-extrabold text-brand-navy">Hasil muncul di sini</h4>
              <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
                Hasil dari Kamus Nusantara atau mesin AI akan tampil lengkap dengan catatan konteks
                dan tingkat keandalannya.
              </p>
              <div className="mt-6 grid w-full max-w-sm grid-cols-3 gap-2 text-center">
                {[
                  { icon: BookOpen, label: "Kamus lokal" },
                  { icon: Sparkles, label: "AI (beta)" },
                  { icon: Info, label: "Catatan budaya" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="rounded-2xl border border-sand-200 bg-sand-50 p-3">
                    <Icon className="mx-auto h-4 w-4 text-brand-light" />
                    <span className="mt-2 block text-[10px] font-semibold text-stone-500">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {result && !loading ? (
            <div ref={resultRef} className="animate-fadeUp space-y-4 pt-5">
              {/* Header hasil */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[11px] font-bold text-brand-navy">
                  {result.source_language_name}
                  {result.dialect ? ` · ${result.dialect}` : ""}
                  <ArrowRight className="h-3 w-3" />
                  {result.target_language_name}
                </span>
                <span
                  className={cx(
                    "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold",
                    result.supported
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  )}
                >
                  {result.reliability_label}
                </span>
              </div>

              {result.supported && result.translated_text ? (
                <>
                  <div className="relative overflow-hidden rounded-2xl border border-sand-200 bg-gradient-to-br from-sand-50 to-white p-4 sm:p-5">
                    <span className={cx("absolute inset-y-0 left-0 w-1.5", result.support_status === "FULLY_SUPPORTED" ? "bg-emerald-500" : "bg-clay")} />
                    <p className="pl-1 text-[11px] font-bold uppercase tracking-wider text-stone-400">Hasil</p>
                    <p className="mt-1.5 whitespace-pre-wrap break-words pl-1 text-xl font-extrabold leading-snug text-brand-navy sm:text-2xl">
                      {result.translated_text}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2 pl-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(result.translated_text)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-light"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? "Tersalin" : "Salin"}
                      </button>
                      {result.tts_supported ? (
                        <button
                          type="button"
                          onClick={handleSpeak}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3.5 py-2 text-xs font-bold text-brand-navy transition hover:border-brand-light hover:bg-brand-soft"
                        >
                          {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                          {speaking ? "Hentikan" : "Dengarkan"}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={handleToggleFavorite}
                        aria-pressed={Boolean(favoriteForResult)}
                        className={cx(
                          "inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition",
                          favoriteForResult
                            ? "border-clay bg-clay text-white"
                            : "border-sand-200 bg-white text-brand-navy hover:border-clay hover:bg-clay-soft"
                        )}
                      >
                        <Heart className={cx("h-3.5 w-3.5", favoriteForResult && "fill-current")} />
                        {favoriteForResult ? "Tersimpan" : "Favorit"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setCorrectionOpen((open) => !open)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3.5 py-2 text-xs font-bold text-stone-600 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-800"
                      >
                        <Flag className="h-3.5 w-3.5" /> Usul koreksi
                      </button>
                    </div>
                  </div>

                  {result.literal_meaning ? (
                    <InfoRow label="Makna harfiah">{result.literal_meaning}</InfoRow>
                  ) : null}

                  {result.alternatives?.length > 0 ? (
                    <div>
                      <Eyebrow>Alternatif</Eyebrow>
                      <div className="mt-2 space-y-2">
                        {result.alternatives.map((alternative, index) => (
                          <div key={`${index}-${alternative}`} className="flex items-start justify-between gap-3 rounded-xl border border-sand-200 bg-white px-3.5 py-2.5">
                            <p className="text-sm leading-6 text-brand-navy">{alternative}</p>
                            <button
                              type="button"
                              onClick={() => handleCopy(alternative, "Alternatif disalin.")}
                              aria-label="Salin alternatif"
                              className="rounded-lg border border-sand-200 p-1.5 text-stone-500 transition hover:border-brand-light hover:text-brand-navy"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {result.ambiguity_warning ? (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-6 text-amber-900">
                      <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
                      <span><strong>Perhatian:</strong> {result.ambiguity_warning}</span>
                    </div>
                  ) : null}

                  {result.pivot_notice ? (
                    <div className="flex items-start gap-2.5 rounded-2xl border border-sky-200 bg-sky-50 px-3.5 py-3 text-xs leading-6 text-sky-900">
                      <Info className="mt-1 h-4 w-4 shrink-0 text-sky-600" />
                      <span>{result.pivot_notice}</span>
                    </div>
                  ) : null}

                  <InfoRow label="Catatan konteks">{result.context_note}</InfoRow>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-400">
                    <span>Metode: <strong className="font-semibold text-stone-500">{result.method}</strong></span>
                    <span>·</span>
                    <span>{result.tts_notice}</span>
                  </div>
                </>
              ) : (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600">
                      <AlertTriangle className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-amber-900">Terjemahan belum tersedia</p>
                      <p className="mt-1.5 text-xs leading-6 text-stone-700">{result.context_note}</p>
                      {result.pivot_notice ? (
                        <p className="mt-2 text-xs leading-6 text-stone-500">{result.pivot_notice}</p>
                      ) : null}
                    </div>
                  </div>
                  {result.validation_status !== "unrecognized_source_language" ? (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {["DICTIONARY_ONLY", "BETA", "FULLY_SUPPORTED"].includes(result.support_status) ? (
                        <button
                          type="button"
                          onClick={() =>
                            goTo("explore", {
                              section: "dictionary",
                              languageId: result.target_language,
                              query: result.source_text,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-light"
                        >
                          <BookOpen className="h-3.5 w-3.5" /> Cari di Kamus {result.target_language_name}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() =>
                          goTo("explore", { section: "catalog", languageId: result.target_language })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3.5 py-2 text-xs font-bold text-brand-navy transition hover:border-brand-light"
                      >
                        Lihat profil bahasa
                      </button>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Form koreksi */}
              {correctionOpen && result.supported ? (
                <form onSubmit={handleSubmitCorrection} className="animate-fadeUp rounded-2xl border border-sand-200 bg-sand-50 p-4">
                  {correctionSent ? (
                    <div className="flex items-start gap-2 text-xs leading-6 text-emerald-800">
                      <Check className="mt-1 h-4 w-4 shrink-0 text-emerald-600" />
                      Terima kasih! Usulan koreksi tersimpan dan akan ditinjau sebelum masuk dataset tervalidasi.
                    </div>
                  ) : (
                    <>
                      <p className="text-xs font-extrabold text-brand-navy">Bantu perbaiki terjemahan ini</p>
                      <p className="mt-1 text-[11px] leading-5 text-stone-500">
                        Tulis padanan yang menurut Anda lebih tepat (misalnya sebagai penutur asli).
                      </p>
                      <input
                        value={correctionText}
                        onChange={(event) => setCorrectionText(event.target.value)}
                        maxLength={2000}
                        placeholder="Usulan terjemahan yang lebih tepat…"
                        className={cx(inputClass, "mt-3 bg-white")}
                      />
                      <input
                        value={correctionComment}
                        onChange={(event) => setCorrectionComment(event.target.value)}
                        maxLength={1000}
                        placeholder="Catatan tambahan (opsional), mis. dialek atau tingkat tutur…"
                        className={cx(inputClass, "mt-2 bg-white")}
                      />
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="submit"
                          disabled={correctionLoading}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-navy px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-light disabled:opacity-60"
                        >
                          {correctionLoading ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Flag className="h-3.5 w-3.5" />}
                          Kirim usulan
                        </button>
                        <button
                          type="button"
                          onClick={() => setCorrectionOpen(false)}
                          className="rounded-xl border border-sand-200 bg-white px-3.5 py-2 text-xs font-bold text-stone-600 transition hover:text-brand-navy"
                        >
                          Batal
                        </button>
                      </div>
                    </>
                  )}
                </form>
              ) : null}

              <p className="text-[11px] leading-5 text-stone-400">
                Catatan: SandiLokal tidak mengarang terjemahan. Bila kosakata belum ada di kamus dan
                layanan AI tidak aktif, aplikasi akan memberi tahu secara terbuka. Hasil AI berstatus
                beta dan perlu konfirmasi penutur asli.
              </p>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  );
}

function PopularChip({ label, onClick, active }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "rounded-full border px-3.5 py-1.5 text-xs font-bold transition",
        active
          ? "border-white bg-white text-brand-navy"
          : "border-white/20 bg-white/10 text-white backdrop-blur hover:bg-white/20"
      )}
    >
      {label}
    </button>
  );
}

function InfoRow({ label, children }) {
  return (
    <div className="rounded-2xl border border-sand-200 bg-sand-50 p-4">
      <Eyebrow>{label}</Eyebrow>
      <p className="mt-1.5 text-[13px] leading-6 text-stone-700">{children}</p>
    </div>
  );
}
