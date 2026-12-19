"""Structured SQLite database layer for SandiLokal — Bahasa Nusantara.

Implements all 11 core Nusantara tables plus the legacy analysis_logs table:
1. data_sources
2. languages
3. language_variants
4. dialects
5. translations
6. vocabulary
7. example_sentences
8. translation_history
9. user_favorites
10. translation_feedback
11. dataset_validation
"""

import json
import sqlite3
import uuid
from contextlib import contextmanager
from pathlib import Path
from typing import Generator
from typing import Any, Dict, List, Optional

from . import config


def get_db_path() -> Path:
    return config.DB_PATH


@contextmanager
def connect() -> Generator[sqlite3.Connection, None, None]:
    """Open a SQLite connection, commit on success, rollback on error, and ALWAYS close."""
    path = get_db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 10000")
    conn.execute("PRAGMA journal_mode = WAL")
    try:
        yield conn
        if conn.in_transaction:
            conn.commit()
    except Exception:
        if conn.in_transaction:
            conn.rollback()
        raise
    finally:
        conn.close()


def init_db() -> None:
    with connect() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS schema_migrations (
                version TEXT PRIMARY KEY,
                description TEXT NOT NULL,
                applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS data_sources (
                source_id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                url TEXT,
                license TEXT NOT NULL,
                notes TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS languages (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                alt_names TEXT NOT NULL DEFAULT '[]',
                iso_639_3 TEXT,
                glottocode TEXT,
                family TEXT,
                region TEXT NOT NULL,
                provinces TEXT NOT NULL DEFAULT '[]',
                writing_system TEXT,
                support_status TEXT NOT NULL CHECK (
                    support_status IN ('FULLY_SUPPORTED','BETA','DICTIONARY_ONLY','CATALOG_ONLY','NOT_AVAILABLE')
                ),
                native_validation_status TEXT NOT NULL DEFAULT 'unverified',
                tts_supported INTEGER NOT NULL DEFAULT 0,
                tts_locale TEXT,
                stt_supported INTEGER NOT NULL DEFAULT 0,
                stt_locale TEXT,
                is_popular INTEGER NOT NULL DEFAULT 0,
                description TEXT,
                cultural_note TEXT,
                source_id TEXT REFERENCES data_sources(source_id),
                license TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_languages_region ON languages(region);
            CREATE INDEX IF NOT EXISTS idx_languages_status ON languages(support_status);

            CREATE TABLE IF NOT EXISTS language_variants (
                id TEXT PRIMARY KEY,
                language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                register_level TEXT,
                notes TEXT,
                source_id TEXT REFERENCES data_sources(source_id),
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS dialects (
                id TEXT PRIMARY KEY,
                language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
                name TEXT NOT NULL,
                register TEXT,
                area TEXT,
                notes TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_dialects_lang ON dialects(language_id);

            CREATE TABLE IF NOT EXISTS translations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                source_language TEXT NOT NULL REFERENCES languages(id),
                target_language TEXT NOT NULL REFERENCES languages(id),
                dialect TEXT,
                source_text TEXT NOT NULL,
                translated_text TEXT NOT NULL,
                literal_meaning TEXT,
                context_note TEXT,
                source_reference TEXT,
                license TEXT,
                validation_status TEXT NOT NULL DEFAULT 'demo',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_translations_pair ON translations(source_language, target_language);

            CREATE TABLE IF NOT EXISTS vocabulary (
                id TEXT PRIMARY KEY,
                language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
                dialect TEXT,
                word TEXT NOT NULL,
                indonesian_translation TEXT NOT NULL,
                literal_meaning TEXT,
                context_note TEXT,
                pronunciation TEXT,
                formality TEXT,
                category TEXT DEFAULT 'Kosakata Dasar',
                region TEXT,
                source_reference TEXT,
                license TEXT,
                validation_status TEXT NOT NULL DEFAULT 'demo',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_vocab_lang ON vocabulary(language_id);
            CREATE INDEX IF NOT EXISTS idx_vocab_word ON vocabulary(word);

            CREATE TABLE IF NOT EXISTS example_sentences (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                vocabulary_id TEXT REFERENCES vocabulary(id) ON DELETE CASCADE,
                language_id TEXT NOT NULL REFERENCES languages(id) ON DELETE CASCADE,
                dialect TEXT,
                sentence_text TEXT NOT NULL,
                translation_id TEXT NOT NULL,
                context_note TEXT,
                validation_status TEXT NOT NULL DEFAULT 'demo',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS translation_history (
                id TEXT PRIMARY KEY,
                device_id TEXT,
                source_language TEXT NOT NULL,
                target_language TEXT NOT NULL,
                dialect TEXT,
                source_text TEXT NOT NULL,
                translated_text TEXT NOT NULL,
                literal_meaning TEXT,
                context_note TEXT,
                pivot_language TEXT,
                method TEXT NOT NULL,
                validation_status TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_trans_hist_created ON translation_history(created_at DESC);

            CREATE TABLE IF NOT EXISTS user_favorites (
                id TEXT PRIMARY KEY,
                device_id TEXT,
                item_type TEXT NOT NULL CHECK (item_type IN ('translation','language','dictionary')),
                reference_id TEXT,
                source_language TEXT,
                target_language TEXT,
                dialect TEXT,
                source_text TEXT,
                translated_text TEXT,
                note TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS translation_feedback (
                id TEXT PRIMARY KEY,
                history_id TEXT,
                source_language TEXT NOT NULL,
                target_language TEXT NOT NULL,
                dialect TEXT,
                source_text TEXT NOT NULL,
                suggested_correction TEXT,
                is_helpful INTEGER,
                comment TEXT,
                contributor_role TEXT DEFAULT 'pengguna',
                review_status TEXT NOT NULL DEFAULT 'pending_review',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS dataset_validation (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                entity_type TEXT NOT NULL,
                entity_id TEXT NOT NULL,
                validator_name TEXT,
                status TEXT NOT NULL,
                notes TEXT,
                validated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );

            CREATE TABLE IF NOT EXISTS analysis_logs (
                analysis_id TEXT PRIMARY KEY,
                mode TEXT NOT NULL,
                profile TEXT NOT NULL,
                original_text TEXT NOT NULL,
                normalized_text TEXT NOT NULL,
                risk_level TEXT NOT NULL,
                risk_color TEXT NOT NULL,
                detected_tone TEXT NOT NULL,
                highlighted_phrases TEXT NOT NULL DEFAULT '[]',
                cultural_explanation TEXT NOT NULL,
                suggestions TEXT NOT NULL DEFAULT '[]',
                matched_glossary TEXT NOT NULL DEFAULT '[]',
                analysis_method TEXT NOT NULL,
                latency_ms INTEGER NOT NULL,
                is_helpful INTEGER NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            CREATE INDEX IF NOT EXISTS idx_analysis_logs_created_at
                ON analysis_logs(created_at DESC);

            INSERT OR IGNORE INTO schema_migrations (version, description)
            VALUES ('001_initial_nusantara_schema', 'Initial 11 Nusantara tables + legacy analysis_logs');
            INSERT OR IGNORE INTO schema_migrations (version, description)
            VALUES ('002_wal_and_language_detector', 'WAL concurrency mode and safe migration tracking');
            """
        )
        _migrate_device_scope(conn)


def _column_exists(conn: sqlite3.Connection, table: str, column: str) -> bool:
    return any(row["name"] == column for row in conn.execute(f"PRAGMA table_info({table})").fetchall())


def _migrate_device_scope(conn: sqlite3.Connection) -> None:
    """Idempotent migration: scope history & favorites per device.

    Rows created before this migration have device_id NULL. They were shared across
    all users, so they are intentionally NOT shown to any device afterwards.
    """
    for table in ("translation_history", "user_favorites"):
        if not _column_exists(conn, table, "device_id"):
            conn.execute(f"ALTER TABLE {table} ADD COLUMN device_id TEXT")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_trans_hist_device ON translation_history(device_id, created_at DESC)")
    conn.execute("CREATE INDEX IF NOT EXISTS idx_favorites_device ON user_favorites(device_id, created_at DESC)")
    conn.execute(
        """
        INSERT OR IGNORE INTO schema_migrations (version, description)
        VALUES ('003_device_scoped_user_data', 'History and favorites are scoped per device_id')
        """
    )


def _row_to_lang_summary(row: sqlite3.Row) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "alt_names": json.loads(row["alt_names"] or "[]"),
        "iso_639_3": row["iso_639_3"],
        "glottocode": row["glottocode"],
        "family": row["family"],
        "region": row["region"],
        "provinces": json.loads(row["provinces"] or "[]"),
        "writing_system": row["writing_system"],
        "support_status": row["support_status"],
        "native_validation_status": row["native_validation_status"],
        "tts_supported": bool(row["tts_supported"]),
        "tts_locale": row["tts_locale"],
        "stt_supported": bool(row["stt_supported"]),
        "stt_locale": row["stt_locale"],
        "is_popular": bool(row["is_popular"]),
        "description": row["description"],
        "cultural_note": row["cultural_note"],
        "source_id": row["source_id"],
        "license": row["license"],
        "dialect_count": int(row["dialect_count"]) if "dialect_count" in row.keys() else 0,
    }


def list_languages(
    region: Optional[str] = None,
    support_status: Optional[str] = None,
    q: Optional[str] = None,
    popular_only: bool = False,
) -> List[Dict[str, Any]]:
    clauses: List[str] = []
    params: List[Any] = []
    if region and region.strip() and region.casefold() != "semua":
        clauses.append("LOWER(l.region) = LOWER(?)")
        params.append(region.strip())
    if support_status and support_status.strip() and support_status.casefold() != "semua":
        clauses.append("l.support_status = ?")
        params.append(support_status.strip())
    if popular_only:
        clauses.append("l.is_popular = 1")
    if q and q.strip():
        like = f"%{q.strip().casefold()}%"
        clauses.append(
            "(LOWER(l.name) LIKE ? OR LOWER(l.alt_names) LIKE ? OR LOWER(l.region) LIKE ? "
            "OR LOWER(l.provinces) LIKE ? OR LOWER(COALESCE(l.iso_639_3,'')) LIKE ?)"
        )
        params.extend([like, like, like, like, like])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"""
        SELECT l.*, COUNT(d.id) AS dialect_count
        FROM languages l
        LEFT JOIN dialects d ON d.language_id = l.id
        {where_sql}
        GROUP BY l.id
        ORDER BY l.is_popular DESC,
            CASE l.support_status
                WHEN 'FULLY_SUPPORTED' THEN 1
                WHEN 'BETA' THEN 2
                WHEN 'DICTIONARY_ONLY' THEN 3
                WHEN 'CATALOG_ONLY' THEN 4
                ELSE 5
            END,
            l.name ASC
    """
    with connect() as conn:
        rows = conn.execute(sql, params).fetchall()
    return [_row_to_lang_summary(row) for row in rows]


def get_language(language_id: str) -> Optional[Dict[str, Any]]:
    with connect() as conn:
        row = conn.execute(
            """
            SELECT l.*, COUNT(d.id) AS dialect_count
            FROM languages l
            LEFT JOIN dialects d ON d.language_id = l.id
            WHERE l.id = ?
            GROUP BY l.id
            """,
            (language_id,),
        ).fetchone()
        if not row:
            return None
        lang = _row_to_lang_summary(row)
        dialects = conn.execute(
            "SELECT id, language_id, name, register, area, notes FROM dialects WHERE language_id = ? ORDER BY name",
            (language_id,),
        ).fetchall()
        lang["dialects"] = [dict(d) for d in dialects]
        src = None
        if row["source_id"]:
            s_row = conn.execute(
                "SELECT source_id, name, url, license, notes FROM data_sources WHERE source_id = ?",
                (row["source_id"],),
            ).fetchone()
            src = dict(s_row) if s_row else None
        lang["source"] = src
        v_count = conn.execute(
            "SELECT COUNT(*) AS cnt FROM vocabulary WHERE language_id = ?", (language_id,)
        ).fetchone()
        lang["vocabulary_count"] = int(v_count["cnt"]) if v_count else 0
        return lang


def get_dialects(language_id: str) -> List[Dict[str, Any]]:
    with connect() as conn:
        rows = conn.execute(
            "SELECT id, language_id, name, register, area, notes FROM dialects WHERE language_id = ? ORDER BY name",
            (language_id,),
        ).fetchall()
    return [dict(r) for r in rows]


def lookup_exact_translation(
    source_language: str, target_language: str, text: str, dialect: Optional[str] = None
) -> Optional[Dict[str, Any]]:
    normalized = text.strip().casefold().rstrip("?.!")
    with connect() as conn:
        if dialect:
            row = conn.execute(
                """
                SELECT * FROM translations
                WHERE source_language = ? AND target_language = ?
                  AND LOWER(COALESCE(dialect,'')) LIKE ?
                  AND (LOWER(TRIM(source_text)) = ? OR RTRIM(LOWER(TRIM(source_text)), '?.!') = ?)
                ORDER BY CASE validation_status WHEN 'reviewed' THEN 1 ELSE 2 END
                LIMIT 1
                """,
                (source_language, target_language, f"%{dialect.casefold()}%", text.strip().casefold(), normalized),
            ).fetchone()
            if row:
                return dict(row)

        row = conn.execute(
            """
            SELECT * FROM translations
            WHERE source_language = ? AND target_language = ?
              AND (LOWER(TRIM(source_text)) = ? OR RTRIM(LOWER(TRIM(source_text)), '?.!') = ?)
            ORDER BY CASE validation_status WHEN 'reviewed' THEN 1 ELSE 2 END
            LIMIT 1
            """,
            (source_language, target_language, text.strip().casefold(), normalized),
        ).fetchone()
        if row:
            return dict(row)

        # Fallback: check vocabulary table for single words / short phrases
        if source_language == "id":
            v_row = conn.execute(
                """
                SELECT v.*, l.name AS language_name FROM vocabulary v
                JOIN languages l ON l.id = v.language_id
                WHERE v.language_id = ?
                  AND (LOWER(TRIM(v.indonesian_translation)) = ? OR RTRIM(LOWER(TRIM(v.indonesian_translation)), '?.!') = ?)
                ORDER BY CASE v.validation_status WHEN 'reviewed' THEN 1 ELSE 2 END
                LIMIT 1
                """,
                (target_language, text.strip().casefold(), normalized),
            ).fetchone()
            if v_row:
                return {
                    "translated_text": v_row["word"],
                    "literal_meaning": v_row["literal_meaning"],
                    "context_note": v_row["context_note"],
                    "dialect": v_row["dialect"],
                    "validation_status": v_row["validation_status"],
                    "source_reference": v_row["source_reference"],
                    "from_vocabulary": True,
                }
        elif target_language == "id":
            v_row = conn.execute(
                """
                SELECT v.*, l.name AS language_name FROM vocabulary v
                JOIN languages l ON l.id = v.language_id
                WHERE v.language_id = ?
                  AND (LOWER(TRIM(v.word)) = ? OR RTRIM(LOWER(TRIM(v.word)), '?.!') = ?)
                ORDER BY CASE v.validation_status WHEN 'reviewed' THEN 1 ELSE 2 END
                LIMIT 1
                """,
                (source_language, text.strip().casefold(), normalized),
            ).fetchone()
            if v_row:
                return {
                    "translated_text": v_row["indonesian_translation"],
                    "literal_meaning": v_row["literal_meaning"],
                    "context_note": v_row["context_note"],
                    "dialect": v_row["dialect"],
                    "validation_status": v_row["validation_status"],
                    "source_reference": v_row["source_reference"],
                    "from_vocabulary": True,
                }
    return None


def search_dictionary(
    q: Optional[str] = None,
    language_id: Optional[str] = None,
    region: Optional[str] = None,
    category: Optional[str] = None,
    limit: int = 50,
) -> List[Dict[str, Any]]:
    clauses: List[str] = []
    params: List[Any] = []
    if language_id and language_id.strip():
        clauses.append("v.language_id = ?")
        params.append(language_id.strip())
    if region and region.strip() and region.casefold() != "semua":
        clauses.append("LOWER(COALESCE(v.region, l.region)) = LOWER(?)")
        params.append(region.strip())
    if category and category.strip() and category.casefold() != "semua":
        clauses.append("LOWER(COALESCE(v.category,'')) = LOWER(?)")
        params.append(category.strip())
    if q and q.strip():
        like = f"%{q.strip().casefold()}%"
        clauses.append(
            "(LOWER(v.word) LIKE ? OR LOWER(v.indonesian_translation) LIKE ? "
            "OR LOWER(COALESCE(v.context_note,'')) LIKE ? OR LOWER(l.name) LIKE ? "
            "OR LOWER(COALESCE(v.region,'')) LIKE ?)"
        )
        params.extend([like, like, like, like, like])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"""
        SELECT v.*, l.name AS language_name,
               (SELECT e.sentence_text FROM example_sentences e WHERE e.vocabulary_id = v.id LIMIT 1) AS example_sentence,
               (SELECT e.translation_id FROM example_sentences e WHERE e.vocabulary_id = v.id LIMIT 1) AS example_translation
        FROM vocabulary v
        JOIN languages l ON l.id = v.language_id
        {where_sql}
        ORDER BY l.name ASC, v.word ASC
        LIMIT ?
    """
    params.append(max(1, min(limit, 200)))
    with connect() as conn:
        rows = conn.execute(sql, params).fetchall()
    return [dict(r) for r in rows]


def get_dictionary_entry(entry_id: str) -> Optional[Dict[str, Any]]:
    with connect() as conn:
        row = conn.execute(
            """
            SELECT v.*, l.name AS language_name,
                   (SELECT e.sentence_text FROM example_sentences e WHERE e.vocabulary_id = v.id LIMIT 1) AS example_sentence,
                   (SELECT e.translation_id FROM example_sentences e WHERE e.vocabulary_id = v.id LIMIT 1) AS example_translation
            FROM vocabulary v
            JOIN languages l ON l.id = v.language_id
            WHERE v.id = ?
            """,
            (entry_id,),
        ).fetchone()
    return dict(row) if row else None


def save_translation_history(item: Dict[str, Any], device_id: Optional[str] = None) -> str:
    history_id = str(uuid.uuid4())
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO translation_history (
                id, device_id, source_language, target_language, dialect,
                source_text, translated_text, literal_meaning,
                context_note, pivot_language, method, validation_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                history_id,
                device_id,
                item["source_language"],
                item["target_language"],
                item.get("dialect"),
                item["source_text"],
                item["translated_text"],
                item.get("literal_meaning"),
                item.get("context_note"),
                item.get("pivot_language"),
                item["method"],
                item["validation_status"],
            ),
        )
    return history_id


def get_translation_history(
    device_id: str, q: Optional[str] = None, language_id: Optional[str] = None, limit: int = 50
) -> List[Dict[str, Any]]:
    clauses: List[str] = ["device_id = ?"]
    params: List[Any] = [device_id]
    if language_id and language_id.strip():
        clauses.append("(source_language = ? OR target_language = ?)")
        params.extend([language_id.strip(), language_id.strip()])
    if q and q.strip():
        like = f"%{q.strip().casefold()}%"
        clauses.append("(LOWER(source_text) LIKE ? OR LOWER(translated_text) LIKE ?)")
        params.extend([like, like])
    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    sql = f"SELECT id, source_language, target_language, dialect, source_text, translated_text, literal_meaning, context_note, pivot_language, method, validation_status, created_at FROM translation_history {where_sql} ORDER BY created_at DESC, rowid DESC LIMIT ?"
    params.append(max(1, min(limit, 200)))
    with connect() as conn:
        rows = conn.execute(sql, params).fetchall()
    return [dict(r) for r in rows]


def clear_translation_history(device_id: str) -> int:
    with connect() as conn:
        cur = conn.execute("DELETE FROM translation_history WHERE device_id = ?", (device_id,))
        return int(cur.rowcount or 0)


_FAVORITE_COLUMNS = (
    "id, item_type, reference_id, source_language, target_language, "
    "dialect, source_text, translated_text, note, created_at"
)


def list_favorites(device_id: str, item_type: Optional[str] = None) -> List[Dict[str, Any]]:
    with connect() as conn:
        if item_type and item_type.strip():
            rows = conn.execute(
                f"SELECT {_FAVORITE_COLUMNS} FROM user_favorites WHERE device_id = ? AND item_type = ? "
                "ORDER BY created_at DESC, rowid DESC",
                (device_id, item_type.strip()),
            ).fetchall()
        else:
            rows = conn.execute(
                f"SELECT {_FAVORITE_COLUMNS} FROM user_favorites WHERE device_id = ? "
                "ORDER BY created_at DESC, rowid DESC",
                (device_id,),
            ).fetchall()
    return [dict(r) for r in rows]


def add_favorite(device_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
    fav_id = str(uuid.uuid4())
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO user_favorites (
                id, device_id, item_type, reference_id, source_language, target_language,
                dialect, source_text, translated_text, note
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                fav_id,
                device_id,
                payload["item_type"],
                payload.get("reference_id"),
                payload.get("source_language"),
                payload.get("target_language"),
                payload.get("dialect"),
                payload.get("source_text"),
                payload.get("translated_text"),
                payload.get("note"),
            ),
        )
        row = conn.execute(f"SELECT {_FAVORITE_COLUMNS} FROM user_favorites WHERE id = ?", (fav_id,)).fetchone()
    return dict(row)


def delete_favorite(device_id: str, favorite_id: str) -> bool:
    with connect() as conn:
        cur = conn.execute(
            "DELETE FROM user_favorites WHERE id = ? AND device_id = ?", (favorite_id, device_id)
        )
        return (cur.rowcount or 0) > 0


def clear_favorites(device_id: str) -> int:
    """Hapus semua favorit milik satu perangkat. Mengembalikan jumlah baris yang dihapus."""
    with connect() as conn:
        cur = conn.execute("DELETE FROM user_favorites WHERE device_id = ?", (device_id,))
        return int(cur.rowcount or 0)


def prune_old_history(retention_days: int) -> int:
    """Hapus riwayat terjemahan yang lebih tua dari retention_days hari (0 = nonaktif)."""
    if retention_days <= 0:
        return 0
    with connect() as conn:
        cur = conn.execute(
            "DELETE FROM translation_history WHERE created_at < datetime('now', ?)",
            (f"-{int(retention_days)} days",),
        )
        return int(cur.rowcount or 0)


def save_translation_feedback(payload: Dict[str, Any]) -> Dict[str, Any]:
    fb_id = str(uuid.uuid4())
    is_helpful = None
    if payload.get("is_helpful") is not None:
        is_helpful = 1 if payload["is_helpful"] else 0
    with connect() as conn:
        conn.execute(
            """
            INSERT INTO translation_feedback (
                id, history_id, source_language, target_language, dialect,
                source_text, suggested_correction, is_helpful, comment,
                contributor_role, review_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_review')
            """,
            (
                fb_id,
                payload.get("history_id"),
                payload["source_language"],
                payload["target_language"],
                payload.get("dialect"),
                payload["source_text"],
                payload.get("suggested_correction"),
                is_helpful,
                payload.get("comment"),
                payload.get("contributor_role") or "pengguna",
            ),
        )
    return {
        "id": fb_id,
        "review_status": "pending_review",
        "message": "Terima kasih! Koreksi Anda disimpan untuk ditinjau sebelum masuk dataset tervalidasi.",
    }


def get_catalog_stats() -> Dict[str, Any]:
    with connect() as conn:
        total_langs = conn.execute("SELECT COUNT(*) AS c FROM languages").fetchone()["c"]
        total_vocab = conn.execute("SELECT COUNT(*) AS c FROM vocabulary").fetchone()["c"]
        total_dialects = conn.execute("SELECT COUNT(*) AS c FROM dialects").fetchone()["c"]
        total_trans = conn.execute("SELECT COUNT(*) AS c FROM translations").fetchone()["c"]
        status_rows = conn.execute(
            "SELECT support_status, COUNT(*) AS c FROM languages GROUP BY support_status"
        ).fetchall()
    return {
        "total_languages": int(total_langs),
        "total_dialects": int(total_dialects),
        "total_vocabulary": int(total_vocab),
        "total_reference_translations": int(total_trans),
        "by_status": {r["support_status"]: int(r["c"]) for r in status_rows},
    }
