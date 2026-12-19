// Modul server-only: satu Pool bersama per proses server untuk fitur favorit.
import pg from "pg";

const { Pool } = pg;

const globalForDb = globalThis;

export function getPool() {
  if (!globalForDb.__sandilokalFavoritesPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL belum diatur. Fitur favorit memerlukan koneksi Postgres.");
    }
    globalForDb.__sandilokalFavoritesPool = new Pool({ connectionString });
  }
  return globalForDb.__sandilokalFavoritesPool;
}
