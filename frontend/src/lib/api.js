// Klien API SandiLokal. Semua panggilan memakai header X-Device-Id agar riwayat
// dan favorit milik perangkat ini saja.

const CONFIGURED_BASE = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "");
export const API_BASE = CONFIGURED_BASE || "/api";

const DEVICE_KEY = "sandilokal_device_id";
const REQUEST_TIMEOUT_MS = 25000;

export function getDeviceId() {
  try {
    let id = window.localStorage.getItem(DEVICE_KEY);
    if (!id || !/^[A-Za-z0-9_-]{16,64}$/.test(id)) {
      if (window.crypto?.randomUUID) {
        id = window.crypto.randomUUID();
      } else {
        const rand = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
        id = `sl-${Date.now().toString(36)}-${rand}`.slice(0, 48);
      }
      window.localStorage.setItem(DEVICE_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

/** Ganti kode perangkat (mis. untuk memulihkan akses ke riwayat setelah ganti browser). */
export function setDeviceId(value) {
  const clean = (value || "").trim();
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(clean)) return false;
  try {
    window.localStorage.setItem(DEVICE_KEY, clean);
    return true;
  } catch {
    return false;
  }
}

export class ApiError extends Error {
  constructor(message, { status = 0, network = false } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.network = network;
  }
}

function extractDetail(payload, status) {
  if (Array.isArray(payload?.detail)) {
    return payload.detail
      .map((item) => (typeof item === "string" ? item : item?.msg))
      .filter(Boolean)
      .join("; ");
  }
  return payload?.detail || payload?.message || `Permintaan gagal (${status}).`;
}

export async function apiRequest(path, options = {}, base = API_BASE) {
  const deviceId = typeof window !== "undefined" ? getDeviceId() : "";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${base}${path}`, {
      cache: "no-store",
      ...options,
      signal: controller.signal,
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(deviceId ? { "X-Device-Id": deviceId } : {}),
        ...options.headers,
      },
    });
  } catch (error) {
    const aborted = error?.name === "AbortError";
    throw new ApiError(
      aborted
        ? "Koneksi ke server melewati batas waktu. Coba lagi."
        : "Backend belum terhubung. Pastikan server FastAPI berjalan.",
      { network: true }
    );
  } finally {
    clearTimeout(timer);
  }

  let payload = {};
  try {
    payload = await response.json();
  } catch {
    payload = {};
  }

  if (!response.ok) {
    throw new ApiError(extractDetail(payload, response.status), { status: response.status });
  }
  return payload;
}

function query(params) {
  const qs = new URLSearchParams();
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== "Semua") {
      qs.set(key, String(value));
    }
  });
  const text = qs.toString();
  return text ? `?${text}` : "";
}

export const api = {
  health: () => apiRequest("/health"),
  root: () => apiRequest("/"),

  getLanguages: (params) => apiRequest(`/languages${query(params)}`),
  getLanguageDetail: (id) => apiRequest(`/languages/${encodeURIComponent(id)}`),

  detectLanguage: (text) =>
    apiRequest("/detect-language", { method: "POST", body: JSON.stringify({ text }) }),

  translate: (payload) =>
    apiRequest("/translate", { method: "POST", body: JSON.stringify(payload) }),

  getDictionary: (params) => apiRequest(`/dictionary${query({ limit: 60, ...params })}`),

  getHistory: (params) => apiRequest(`/history${query({ limit: 50, ...params })}`),
  clearHistory: () => apiRequest("/history", { method: "DELETE" }),

  // Favorit disimpan di Prisma Postgres lewat route handler Next.js (/api/favorites).
  getFavorites: (itemType) =>
    apiRequest(`/favorites${query({ item_type: itemType })}`, {}, "/api"),
  addFavorite: (payload) =>
    apiRequest("/favorites", { method: "POST", body: JSON.stringify(payload) }, "/api"),
  clearFavorites: () => apiRequest("/favorites", { method: "DELETE" }, "/api"),
  deleteFavorite: (id) =>
    apiRequest(`/favorites/${encodeURIComponent(id)}`, { method: "DELETE" }, "/api"),

  submitTranslationFeedback: (payload) =>
    apiRequest("/translation-feedback", { method: "POST", body: JSON.stringify(payload) }),

  analyze: (payload) => apiRequest("/analyze", { method: "POST", body: JSON.stringify(payload) }),
  getGlossary: (q) => apiRequest(`/glossary${query({ q })}`),
  getAnalysisHistory: () => apiRequest("/analysis-history"),
  submitAnalysisFeedback: (payload) =>
    apiRequest("/feedback", { method: "POST", body: JSON.stringify(payload) }),
};

export async function copyText(value) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(value);
      return true;
    } catch {
      // lanjut ke fallback
    }
  }
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}
