export const SUPPORT_STATUS = {
  FULLY_SUPPORTED: {
    label: "Didukung penuh",
    short: "Penuh",
    pill: "border-emerald-200 bg-emerald-50 text-emerald-800",
    dot: "bg-emerald-500",
  },
  BETA: {
    label: "Beta — perlu validasi penutur",
    short: "Beta",
    pill: "border-sky-200 bg-sky-50 text-sky-800",
    dot: "bg-sky-500",
  },
  DICTIONARY_ONLY: {
    label: "Hanya kamus",
    short: "Kamus",
    pill: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
  },
  CATALOG_ONLY: {
    label: "Hanya katalog",
    short: "Katalog",
    pill: "border-stone-200 bg-stone-100 text-stone-600",
    dot: "bg-stone-400",
  },
  NOT_AVAILABLE: {
    label: "Belum tersedia",
    short: "Belum ada",
    pill: "border-rose-200 bg-rose-50 text-rose-700",
    dot: "bg-rose-500",
  },
};

export const TRANSLATABLE = new Set(["FULLY_SUPPORTED", "BETA"]);

export const REGIONS = [
  "Semua",
  "Nasional",
  "Sumatra",
  "Jawa",
  "Bali dan Nusa Tenggara",
  "Kalimantan",
  "Sulawesi",
  "Maluku",
  "Papua",
];

export const FORMALITY_OPTIONS = [
  { value: "", label: "Alami sesuai konteks" },
  { value: "Formal / Sopan", label: "Formal / Sopan" },
  { value: "Semi-formal", label: "Semi-formal" },
  { value: "Santai / Akrab", label: "Santai / Akrab" },
];

export function supportMeta(status) {
  return SUPPORT_STATUS[status] || SUPPORT_STATUS.CATALOG_ONLY;
}

export function cx(...values) {
  return values.filter(Boolean).join(" ");
}

export function formatDate(value) {
  if (!value) return "Waktu tidak tersedia";
  const date = new Date(value.includes("T") ? value : `${value.replace(" ", "T")}Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function languageName(languages, id, fallback) {
  if (!id) return fallback || "";
  if (id === "auto") return "Deteksi otomatis";
  const found = (languages || []).find((lang) => lang.id === id);
  return found?.name || fallback || id.toUpperCase();
}

export const RISK_META = {
  red: {
    label: "Perlu kehati-hatian",
    pill: "border-rose-200 bg-rose-50 text-rose-700",
    panel: "border-rose-200 bg-rose-50/80",
    text: "text-rose-700",
    bar: "bg-rose-500",
  },
  yellow: {
    label: "Bisa bermakna ganda",
    pill: "border-amber-200 bg-amber-50 text-amber-800",
    panel: "border-amber-200 bg-amber-50/80",
    text: "text-amber-800",
    bar: "bg-amber-500",
  },
  green: {
    label: "Aman / wajar",
    pill: "border-emerald-200 bg-emerald-50 text-emerald-700",
    panel: "border-emerald-200 bg-emerald-50/80",
    text: "text-emerald-700",
    bar: "bg-emerald-500",
  },
};

export function riskMeta(levelOrColor) {
  if (levelOrColor === "red" || levelOrColor === "Tinggi") return RISK_META.red;
  if (levelOrColor === "yellow" || levelOrColor === "Sedang") return RISK_META.yellow;
  return RISK_META.green;
}

/** Dengarkan teks dengan suara perangkat (hanya dipakai jika backend menandai tts_supported). */
export function speakText(text, locale, onDone) {
  try {
    if (typeof window === "undefined" || !window.speechSynthesis) return false;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale || "id-ID";
    utterance.rate = 0.95;
    utterance.onend = onDone;
    utterance.onerror = onDone;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // abaikan
  }
}
