"""Persistent SQLite storage for local SandiLokal development.

The PostgreSQL schema in database/schema.sql remains the deployment target.
This lightweight store keeps the prototype usable without requiring Supabase.
"""

import json
import os
import sqlite3
from contextlib import contextmanager
from pathlib import Path
from typing import Generator
from typing import Any, Dict, List, Optional

DEFAULT_DB_PATH = Path(__file__).resolve().parents[1] / "data" / "sandilokal.sqlite3"
DB_PATH = Path(os.getenv("SANDILOKAL_DB_PATH", str(DEFAULT_DB_PATH))).expanduser()


@contextmanager
def _connect() -> Generator[sqlite3.Connection, None, None]:
    """Open SQLite connection with guaranteed commit/rollback and explicit close."""
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(DB_PATH, timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    connection.execute("PRAGMA busy_timeout = 10000")
    connection.execute("PRAGMA journal_mode = WAL")
    try:
        yield connection
        if connection.in_transaction:
            connection.commit()
    except Exception:
        if connection.in_transaction:
            connection.rollback()
        raise
    finally:
        connection.close()


def init_store() -> None:
    with _connect() as connection:
        connection.executescript(
            """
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
            """
        )


def save_analysis(result: Dict[str, Any], mode: str, profile: str) -> None:
    with _connect() as connection:
        connection.execute(
            """
            INSERT INTO analysis_logs (
                analysis_id, mode, profile, original_text, normalized_text,
                risk_level, risk_color, detected_tone, highlighted_phrases,
                cultural_explanation, suggestions, matched_glossary,
                analysis_method, latency_ms
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                result["analysis_id"], mode, profile, result["original_text"],
                result["normalized_text"], result["risk_level"], result["risk_color"],
                result["detected_tone"], json.dumps(result["highlighted_phrases"], ensure_ascii=False),
                result["cultural_explanation"], json.dumps(result["suggestions"], ensure_ascii=False),
                json.dumps(result["matched_glossary"], ensure_ascii=False),
                result["analysis_method"], result["latency_ms"],
            ),
        )


def _metrics(connection: sqlite3.Connection) -> Dict[str, int]:
    row = connection.execute(
        """
        SELECT COUNT(*) AS total_rated,
               COALESCE(SUM(CASE WHEN is_helpful = 1 THEN 1 ELSE 0 END), 0) AS helpful_count
        FROM analysis_logs
        WHERE is_helpful IS NOT NULL
        """
    ).fetchone()
    return {"total_rated": int(row["total_rated"]), "helpful_count": int(row["helpful_count"])}


def get_metrics() -> Dict[str, int]:
    with _connect() as connection:
        return _metrics(connection)


def submit_feedback(analysis_id: str, is_helpful: bool) -> Dict[str, Any]:
    with _connect() as connection:
        connection.execute("BEGIN IMMEDIATE")
        row = connection.execute(
            "SELECT is_helpful FROM analysis_logs WHERE analysis_id = ?", (analysis_id,)
        ).fetchone()
        if row is None:
            connection.rollback()
            return {"status": "not_found"}
        if row["is_helpful"] is not None:
            connection.rollback()
            return {"status": "already_rated", "is_helpful": bool(row["is_helpful"])}

        connection.execute(
            "UPDATE analysis_logs SET is_helpful = ? WHERE analysis_id = ? AND is_helpful IS NULL",
            (1 if is_helpful else 0, analysis_id),
        )
        metrics = _metrics(connection)
        connection.commit()
        return {"status": "saved", "metrics": metrics}


def get_history(limit: int = 20) -> List[Dict[str, Any]]:
    with _connect() as connection:
        rows = connection.execute(
            "SELECT * FROM analysis_logs ORDER BY created_at DESC, rowid DESC LIMIT ?",
            (max(1, min(limit, 100)),),
        ).fetchall()

    items: List[Dict[str, Any]] = []
    for row in rows:
        item = dict(row)
        for field in ("highlighted_phrases", "suggestions", "matched_glossary"):
            item[field] = json.loads(item[field] or "[]")
        item["profile"] = item.pop("profile")
        item["mode"] = item.pop("mode")
        item["is_helpful"] = None if item["is_helpful"] is None else bool(item["is_helpful"])
        items.append(item)
    return items
