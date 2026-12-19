// Operasi server-side untuk fitur favorit (disimpan di Prisma Postgres).
import { randomUUID } from "node:crypto";
import { getPool } from "./db";

const DEVICE_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FAVORITE_TYPES = new Set(["translation", "language", "dictionary"]);
const FAVORITE_COLUMNS =
  "id, item_type, reference_id, source_language, target_language, dialect, source_text, translated_text, note, created_at";
const TEXT_FIELDS = {
  reference_id: 120,
  source_language: 32,
  target_language: 32,
  dialect: 100,
  source_text: 2000,
  translated_text: 2000,
  note: 500,
};

export class FavoriteApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = "FavoriteApiError";
    this.status = status;
  }
}

export function requireDeviceId(request) {
  const raw = (request.headers.get("x-device-id") || "").trim();
  if (!DEVICE_ID_PATTERN.test(raw)) {
    throw new FavoriteApiError(
      400,
      "Header X-Device-Id (16-64 karakter huruf/angka/_/-) diperlukan untuk riwayat dan favorit."
    );
  }
  return raw;
}

export function validateFavoritePayload(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new FavoriteApiError(422, "Format data favorit tidak valid.");
  }
  if (typeof payload.item_type !== "string" || !FAVORITE_TYPES.has(payload.item_type)) {
    throw new FavoriteApiError(422, "item_type harus translation, language, atau dictionary.");
  }

  const values = {};
  for (const [field, maxLength] of Object.entries(TEXT_FIELDS)) {
    const value = payload[field];
    if (value === undefined || value === null) {
      values[field] = null;
      continue;
    }
    if (typeof value !== "string") {
      throw new FavoriteApiError(422, `Kolom ${field} harus berupa teks.`);
    }
    if (value.length > maxLength) {
      throw new FavoriteApiError(422, `Kolom ${field} maksimal ${maxLength} karakter.`);
    }
    values[field] = value;
  }

  return { item_type: payload.item_type, ...values };
}

export function favoriteErrorResponse(error, NextResponse) {
  if (error instanceof FavoriteApiError) {
    return NextResponse.json({ detail: error.message }, { status: error.status });
  }
  console.error("Favorites API error:", error);
  return NextResponse.json(
    { detail: "Fitur favorit belum dapat diakses. Coba lagi." },
    { status: 500 }
  );
}

export async function listFavorites(deviceId, itemType) {
  const pool = getPool();
  if (itemType && itemType.trim()) {
    const { rows } = await pool.query(
      `SELECT ${FAVORITE_COLUMNS} FROM user_favorites WHERE device_id = $1 AND item_type = $2 ` +
        "ORDER BY created_at DESC, id DESC",
      [deviceId, itemType.trim()]
    );
    return rows;
  }
  const { rows } = await pool.query(
    `SELECT ${FAVORITE_COLUMNS} FROM user_favorites WHERE device_id = $1 ORDER BY created_at DESC, id DESC`,
    [deviceId]
  );
  return rows;
}

export async function createFavorite(deviceId, payload) {
  const favorite = validateFavoritePayload(payload);
  const id = randomUUID();
  const { rows } = await getPool().query(
    `INSERT INTO user_favorites (
       id, device_id, item_type, reference_id, source_language, target_language,
       dialect, source_text, translated_text, note
     ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
     RETURNING ${FAVORITE_COLUMNS}`,
    [
      id,
      deviceId,
      favorite.item_type,
      favorite.reference_id,
      favorite.source_language,
      favorite.target_language,
      favorite.dialect,
      favorite.source_text,
      favorite.translated_text,
      favorite.note,
    ]
  );
  return rows[0];
}

export async function deleteFavorite(deviceId, favoriteId) {
  if (!UUID_PATTERN.test(favoriteId || "")) return false;
  const { rowCount } = await getPool().query(
    "DELETE FROM user_favorites WHERE id = $1 AND device_id = $2",
    [favoriteId, deviceId]
  );
  return (rowCount || 0) > 0;
}

export async function clearFavorites(deviceId) {
  const { rowCount } = await getPool().query(
    "DELETE FROM user_favorites WHERE device_id = $1",
    [deviceId]
  );
  return rowCount || 0;
}
