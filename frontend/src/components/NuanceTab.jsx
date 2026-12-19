"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CircleHelp,
  Copy,
  FileText,
  MessageCircle,
  MessageSquareText,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { api, copyText } from "@/lib/api";
import { cx, riskMeta, RISK_META } from "@/lib/format";
import { Card, ErrorNote, Eyebrow, inputClass, selectClass } from "./ui";

const MAX_TEXT_LENGTH = 1000;

const PROFILES = [
  "Dosen / Senior",
  "Rekan Kerja Jawa",
  "Rekan Kerja Sunda",
  "Teman Tongkrongan",
  "Pasangan / Keluarga",
];

const EXAMPLES = [
  "Nggih pak, aman kok.",
  "Yaudah terserah deh.",
  "Punten, izin bertanya soal jadwal besok.",
];

const RISK_ICON = { red: ShieldAlert, yellow: AlertCircle, green: CheckCircle2 };

export default function NuanceTab({ notify, onAnalysisChanged }) {
  const [mode, setMode] = useState("cek_kirim");
  const [profile, setProfile] = useState(PROFILES[0]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [copiedIndex, setCopiedIndex] = useState(null);
  const [feedbackSent, setFeedbackSent] = useState(null);
  const [feedbackLoading, setFeedbackLoading] = useState(false);

  const handleAnalyze = async (event) => {
    event.preventDefault();
    const clean = text.trim();
    if (!clean) {
      setError("Tulis pesan terlebih dahulu sebelum dianalisis.");
      return;
    }
    if (clean.length > MAX_TEXT_LENGTH) {
      setError(`Pesan maksimal ${MAX_TEXT_LENGTH} karakter.`);
      return;
    }
    setLoading(true);
    setError("");
    setResult(null);
    setFeedbackSent(null);
    setCopiedIndex(null);
    try {
      const data = await api.analyze({ text: clean, mode, profile });
      setResult(data);
      onAnalysisChanged?.();
    } catch (requestError) {
      setError(requestError.message || "Analisis gagal diproses.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async (value, index) => {
    const ok = await copyText(value);
    if (!ok) {
      notify("Browser menolak akses clipboard. Salin teks secara manual.");
      return;
    }
    setCopiedIndex(index);
    notify("Saran berhasil disalin.");
    setTimeout(() => setCopiedIndex(null), 1800);
  };

  const handleFeedback = async (isHelpful) => {
    if (!result || feedbackSent !== null || feedbackLoading) return;
    setFeedbackLoading(true);
    try {
      await api.submitAnalysisFeedback({ analysis_id: result.analysis_id, is_helpful: isHelpful });
      setFeedbackSent(isHelpful);
      notify("Terima kasih. Masukanmu tersimpan untuk evaluasi.");
      onAnalysisChanged?.();
    } catch (requestError) {
      notify(requestError.message || "Feedback gagal dikirim.");
    } finally {
      setFeedbackLoading(false);
    }
  };

  return (
    <div className="animate-fadeUp">
      <div className="mb-6">
        <Eyebrow>Fitur sekunder</Eyebrow>
        <h2 className="mt-1.5 text-2xl font-black tracking-tight text-brand-navy sm:text-3xl">
          Analisis nuansa pesan
        </h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-stone-500">
          Bantu membaca kemungkinan nuansa, konteks lokal, dan tingkat formalitas dalam komunikasi
          lintas budaya maupun generasi.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <Card as="section" className="min-w-0 p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Eyebrow>01 / Input pesan</Eyebrow>
              <h3 className="mt-1 text-xl font-extrabold tracking-tight text-brand-navy">Mulai dari percakapan</h3>
              <p className="mt-1 text-xs leading-5 text-stone-500">Pilih tujuan analisis dan siapa penerima pesannya.</p>
            </div>
            <div className="hidden h-10 w-10 items-center justify-center rounded-2xl bg-clay-soft text-clay sm:flex">
              <FileText className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2 rounded-2xl bg-sand-100 p-1.5">
            {[
              { id: "cek_kirim", title: "Cek sebelum kirim", sub: "Evaluasi draf pesanmu", icon: Send },
              { id: "pahami_masuk", title: "Pahami pesan masuk", sub: "Baca kemungkinan maksudnya", icon: MessageSquareText },
            ].map(({ id, title, sub, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => { setMode(id); setResult(null); setFeedbackSent(null); }}
                className={cx(
                  "rounded-xl px-3 py-2.5 text-left transition",
                  mode === id ? "bg-white text-brand-navy shadow-sm ring-1 ring-sand-200" : "text-stone-500 hover:text-brand-navy"
                )}
              >
                <span className="flex items-center gap-1.5 text-xs font-extrabold"><Icon className="h-3.5 w-3.5" /> {title}</span>
                <span className="mt-0.5 block text-[10px] opacity-75">{sub}</span>
              </button>
            ))}
          </div>

          <form onSubmit={handleAnalyze} className="mt-5 space-y-4">
            <div>
              <label htmlFor="nuance-profile" className="mb-1.5 block text-xs font-bold text-stone-700">
                Siapa lawan bicaramu?
              </label>
              <select
                id="nuance-profile"
                value={profile}
                onChange={(event) => { setProfile(event.target.value); setResult(null); setFeedbackSent(null); }}
                className={selectClass}
              >
                {PROFILES.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label htmlFor="nuance-text" className="text-xs font-bold text-stone-700">
                  {mode === "cek_kirim" ? "Tulis draf pesan" : "Tempel pesan yang kamu terima"}
                </label>
                <span className={cx("text-[11px] font-semibold tabular-nums", text.length > MAX_TEXT_LENGTH ? "text-rose-600" : "text-stone-400")}>
                  {text.length}/{MAX_TEXT_LENGTH}
                </span>
              </div>
              <textarea
                id="nuance-text"
                rows={6}
                maxLength={MAX_TEXT_LENGTH}
                value={text}
                onChange={(event) => { setText(event.target.value); setResult(null); setFeedbackSent(null); setError(""); }}
                placeholder={mode === "cek_kirim" ? "Contoh: Nggih Pak, aman kok. Nanti saya kabari lagi." : "Tempel pesan yang ingin kamu pahami nuansanya…"}
                className="w-full resize-y rounded-2xl border border-sand-200 bg-sand-50 px-4 py-3.5 text-sm leading-6 text-brand-navy outline-none transition placeholder:text-stone-400 focus:border-brand-light focus:bg-white focus:ring-4 focus:ring-brand-soft"
              />
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[10px] font-semibold text-stone-400">Coba contoh:</span>
                {EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => { setText(example); setResult(null); setFeedbackSent(null); }}
                    className="rounded-full border border-sand-200 bg-white px-2.5 py-1 text-[11px] font-medium text-stone-600 transition hover:border-brand-light hover:bg-brand-soft hover:text-brand-navy"
                  >
                    {example.length > 28 ? `${example.slice(0, 27)}…` : example}
                  </button>
                ))}
              </div>
            </div>

            <ErrorNote>{error}</ErrorNote>

            <button
              type="submit"
              disabled={loading || !text.trim()}
              className="group flex w-full items-center justify-center gap-2 rounded-xl bg-brand-navy px-4 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-brand-navy/25 transition hover:-translate-y-0.5 hover:bg-brand-light disabled:translate-y-0 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none"
            >
              {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {loading ? "Membaca nuansa pesan…" : "Analisis nuansa pesan"}
              {!loading ? <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" /> : null}
            </button>
          </form>
          <div className="mt-4 flex items-start gap-2 rounded-xl bg-sand-50 px-3.5 py-3 text-[11px] leading-5 text-stone-500">
            <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-stone-400" />
            Pesan dianalisis sebagai konteks komunikasi. Hindari memasukkan kata sandi, nomor identitas, atau informasi pribadi sensitif.
          </div>
        </Card>

        <Card as="section" className="flex min-h-[520px] min-w-0 flex-col p-4 sm:p-6">
          <div className="flex items-start justify-between gap-3 border-b border-sand-100 pb-4">
            <div>
              <Eyebrow>02 / Hasil pembacaan</Eyebrow>
              <h3 className="mt-1 text-xl font-extrabold tracking-tight text-brand-navy">Peta nuansa pesan</h3>
            </div>
            {result ? (
              <span className="rounded-full bg-sand-100 px-2.5 py-1 text-[10px] font-bold text-stone-500">{result.latency_ms} ms</span>
            ) : null}
          </div>

          {!result && !loading ? (
            <div className="flex flex-1 flex-col items-center justify-center px-4 py-12 text-center">
              <div className="relative mb-5 flex h-20 w-20 items-center justify-center rounded-[26px] bg-gradient-to-br from-clay-soft to-gold-soft text-clay">
                <MessageCircle className="h-9 w-9" />
                <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-xl bg-white text-gold shadow-md">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
              </div>
              <h4 className="text-lg font-extrabold text-brand-navy">Hasil analisismu muncul di sini</h4>
              <p className="mt-2 max-w-sm text-sm leading-6 text-stone-500">
                Kirim satu pesan untuk melihat tingkat risiko, kemungkinan tone, istilah lokal yang terdeteksi, dan alternatif kalimat.
              </p>
            </div>
          ) : null}

          {loading ? (
            <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-soft text-brand-navy">
                <RefreshCw className="h-7 w-7 animate-spin" />
              </div>
              <h4 className="font-bold text-brand-navy">Sedang membaca konteks…</h4>
              <p className="mt-2 text-xs text-stone-500">Memeriksa pilihan kata, istilah lokal, dan profil lawan bicara.</p>
            </div>
          ) : null}

          {result && !loading ? (() => {
            const meta = RISK_META[result.risk_color] || riskMeta(result.risk_level);
            const Icon = RISK_ICON[result.risk_color] || CheckCircle2;
            return (
              <div className="animate-fadeUp space-y-5 pt-5">
                <div className={cx("flex items-center justify-between gap-3 rounded-2xl border p-4", meta.panel)}>
                  <div className="flex items-center gap-3">
                    <div className={cx("flex h-11 w-11 items-center justify-center rounded-xl bg-white", meta.text)}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className={cx("text-sm font-extrabold", meta.text)}>{meta.label}</p>
                      <p className="mt-0.5 text-[11px] text-stone-600">Kategori: {result.risk_level}</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/80 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-stone-500">
                    {result.analysis_method || "Analisis"}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-2xl border border-sand-200 bg-sand-50 p-4">
                    <Eyebrow>Deteksi tone</Eyebrow>
                    <p className="mt-2 text-sm font-extrabold leading-5 text-brand-navy">{result.detected_tone}</p>
                  </div>
                  <div className="rounded-2xl border border-sand-200 bg-sand-50 p-4">
                    <Eyebrow>Metode</Eyebrow>
                    <p className="mt-2 text-sm font-extrabold leading-5 text-brand-navy">{result.analysis_method || "Belum diketahui"}</p>
                    <p className="mt-1 text-[10px] text-stone-500">
                      {result.analysis_method === "Gemini AI" ? "Dibantu model bahasa." : "Pola lokal dan glosarium."}
                    </p>
                  </div>
                </div>

                {result.highlighted_phrases?.length > 0 ? (
                  <div>
                    <Eyebrow>Frasa yang perlu dicermati</Eyebrow>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {result.highlighted_phrases.map((phrase, index) => (
                        <span key={`${phrase}-${index}`} className="rounded-lg border border-clay/25 bg-clay-soft px-3 py-1.5 text-xs font-semibold text-clay">
                          “{phrase}”
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="rounded-2xl border border-brand-soft bg-brand-soft/70 p-4">
                  <div className="flex items-center gap-2 text-brand-navy">
                    <CircleHelp className="h-4 w-4" />
                    <Eyebrow>Kenapa bisa ditafsirkan begitu?</Eyebrow>
                  </div>
                  <p className="mt-2 text-xs leading-6 text-stone-700">{result.cultural_explanation}</p>
                </div>

                {result.matched_glossary?.length > 0 ? (
                  <div>
                    <Eyebrow>Istilah dari SandiPedia</Eyebrow>
                    <div className="mt-2 space-y-2">
                      {result.matched_glossary.map((item) => (
                        <div key={item.term} className="rounded-xl border border-sand-200 p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-brand-navy">{item.term}</span>
                            <span className="text-[10px] font-semibold text-stone-400">{item.region_or_group}</span>
                          </div>
                          <p className="mt-1 text-[11px] leading-5 text-stone-600">{item.pragmatic_meaning}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Eyebrow>{mode === "cek_kirim" ? "Alternatif pesan" : "Contoh respons"}</Eyebrow>
                    <span className="text-[10px] text-stone-400">Salin sekali ketuk</span>
                  </div>
                  <div className="mt-2 space-y-2">
                    {(result.suggestions || []).map((suggestion, index) => (
                      <div key={`${index}-${suggestion}`} className="flex items-start gap-3 rounded-xl border border-sand-200 bg-white p-3.5 transition hover:border-brand-light hover:bg-brand-soft/30">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-soft text-[10px] font-extrabold text-brand-navy">
                          {index + 1}
                        </span>
                        <p className="flex-1 text-xs leading-6 text-stone-700">{suggestion}</p>
                        <button
                          type="button"
                          onClick={() => handleCopy(suggestion, index)}
                          aria-label="Salin saran"
                          className="rounded-lg border border-sand-200 p-2 text-stone-500 transition hover:border-brand-light hover:text-brand-navy"
                        >
                          {copiedIndex === index ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-sand-100 pt-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold text-stone-700">Apakah hasil ini membantu?</p>
                      <p className="mt-0.5 text-[10px] text-stone-400">Feedback digunakan untuk evaluasi prototipe.</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={feedbackSent !== null || feedbackLoading}
                        onClick={() => handleFeedback(true)}
                        className={cx(
                          "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed",
                          feedbackSent === true
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-sand-200 bg-white text-stone-600 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
                        )}
                      >
                        <ThumbsUp className="h-3.5 w-3.5" /> Membantu
                      </button>
                      <button
                        type="button"
                        disabled={feedbackSent !== null || feedbackLoading}
                        onClick={() => handleFeedback(false)}
                        className={cx(
                          "flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-bold transition disabled:cursor-not-allowed",
                          feedbackSent === false
                            ? "border-rose-600 bg-rose-600 text-white"
                            : "border-sand-200 bg-white text-stone-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                        )}
                      >
                        <ThumbsDown className="h-3.5 w-3.5" /> Kurang tepat
                      </button>
                    </div>
                  </div>
                  {feedbackSent !== null ? (
                    <p className="mt-2 text-[10px] font-semibold text-emerald-700">Feedback sudah tercatat. Terima kasih!</p>
                  ) : null}
                </div>
                <p className="text-[11px] leading-5 text-stone-400">
                  Catatan: kategori risiko adalah indikasi awal, bukan penilaian objektif atas niat seseorang. Hasil perlu dibaca bersama konteks percakapan.
                </p>
              </div>
            );
          })() : null}
        </Card>
      </div>
    </div>
  );
}
