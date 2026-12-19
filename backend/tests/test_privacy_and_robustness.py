"""Tests: isolasi data per perangkat, deteksi teks campuran, migrasi, rate limiter, timeout AI."""

import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from fastapi import HTTPException
from fastapi.testclient import TestClient

from app import config, database, main, rate_limit, seed_importer, store, translation_engine

DEV_A = {"X-Device-Id": "device-a-aaaaaaaaaaaaaaaa"}
DEV_B = {"X-Device-Id": "device-b-bbbbbbbbbbbbbbbb"}
MIXED_TEXT = "piye kabare, saya mau pergi besok"


class PrivacyAndRobustnessTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_db = config.DB_PATH
        self.orig_store_db = store.DB_PATH
        db_file = Path(self.tmp.name) / "privacy_test.sqlite3"
        config.DB_PATH = db_file
        store.DB_PATH = db_file
        database.init_db()
        store.init_store()
        seed_importer.seed_from_catalog()
        main.rate_limiter.reset()
        self.client = TestClient(main.app)

    def tearDown(self):
        config.DB_PATH = self.orig_db
        store.DB_PATH = self.orig_store_db
        self.tmp.cleanup()

    # ── Deteksi otomatis: teks campuran tidak boleh diterjemahkan diam-diam ──
    def test_auto_detect_mixed_text_is_not_translated_by_engine(self):
        res = translation_engine.translate_text(MIXED_TEXT, "auto", "id", save_history=False)
        self.assertFalse(res["supported"])
        self.assertEqual(res["validation_status"], "unrecognized_source_language")
        self.assertIsNone(res["translated_text"])

    def test_auto_detect_mixed_text_is_not_translated_by_api(self):
        res = self.client.post(
            "/translate", json={"text": MIXED_TEXT, "source_language": "auto", "target_language": "id"}
        )
        self.assertEqual(res.status_code, 200)
        self.assertFalse(res.json()["supported"])

    def test_auto_detect_clear_text_still_translates(self):
        res = translation_engine.translate_text("matur nuwun", "auto", "id", save_history=False)
        self.assertTrue(res["supported"])
        self.assertEqual(res["source_language"], "jv")

    # ── Isolasi data per perangkat ──
    def test_history_and_favorites_require_device_id(self):
        for method, path in [("get", "/history"), ("delete", "/history"), ("get", "/favorites")]:
            r = getattr(self.client, method)(path)
            self.assertEqual(r.status_code, 400, f"{method} {path}")
        bad = self.client.get("/history", headers={"X-Device-Id": "pendek"})
        self.assertEqual(bad.status_code, 400)
        post = self.client.post("/favorites", json={"item_type": "language", "reference_id": "jv"})
        self.assertEqual(post.status_code, 400)

    def test_translate_without_device_id_does_not_store_history(self):
        res = self.client.post(
            "/translate", json={"text": "Terima kasih", "source_language": "id", "target_language": "jv"}
        )
        self.assertEqual(res.status_code, 200)
        self.assertIsNone(res.json()["history_id"])

    def test_history_is_isolated_between_devices(self):
        self.client.post(
            "/translate",
            json={"text": "Terima kasih", "source_language": "id", "target_language": "jv"},
            headers=DEV_A,
        )
        self.assertEqual(self.client.get("/history", headers=DEV_A).json()["count"], 1)
        self.assertEqual(self.client.get("/history", headers=DEV_B).json()["count"], 0)

        # Perangkat B menghapus riwayatnya tidak boleh menghapus riwayat A
        self.client.delete("/history", headers=DEV_B)
        self.assertEqual(self.client.get("/history", headers=DEV_A).json()["count"], 1)

        self.client.delete("/history", headers=DEV_A)
        self.assertEqual(self.client.get("/history", headers=DEV_A).json()["count"], 0)

    def test_favorites_are_isolated_between_devices(self):
        fav = self.client.post(
            "/favorites", json={"item_type": "language", "reference_id": "jv"}, headers=DEV_A
        )
        self.assertEqual(fav.status_code, 201)
        fav_id = fav.json()["id"]
        self.assertNotIn("device_id", fav.json())

        self.assertEqual(len(self.client.get("/favorites", headers=DEV_B).json()), 0)
        # B tidak bisa menghapus favorit milik A
        self.assertEqual(self.client.delete(f"/favorites/{fav_id}", headers=DEV_B).status_code, 404)
        self.assertEqual(len(self.client.get("/favorites", headers=DEV_A).json()), 1)
        self.assertEqual(self.client.delete(f"/favorites/{fav_id}", headers=DEV_A).status_code, 200)

    def test_cors_preflight_allows_device_header(self):
        origin = config.get_allowed_origins()[0]
        r = self.client.options(
            "/history",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "GET",
                "Access-Control-Request-Headers": "x-device-id",
            },
        )
        self.assertEqual(r.status_code, 200)
        self.assertIn("x-device-id", r.headers["access-control-allow-headers"].lower())

    # ── Migrasi database lama ──
    def test_legacy_database_is_migrated_and_old_shared_rows_are_hidden(self):
        legacy = Path(self.tmp.name) / "legacy.sqlite3"
        conn = sqlite3.connect(legacy)
        conn.executescript(
            """
            CREATE TABLE translation_history (
                id TEXT PRIMARY KEY, source_language TEXT NOT NULL, target_language TEXT NOT NULL,
                dialect TEXT, source_text TEXT NOT NULL, translated_text TEXT NOT NULL,
                literal_meaning TEXT, context_note TEXT, pivot_language TEXT,
                method TEXT NOT NULL, validation_status TEXT NOT NULL,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            INSERT INTO translation_history (id, source_language, target_language, source_text,
                translated_text, method, validation_status)
            VALUES ('old1', 'id', 'jv', 'halo', 'halo', 'Kamus', 'demo');
            CREATE TABLE user_favorites (
                id TEXT PRIMARY KEY, item_type TEXT NOT NULL, reference_id TEXT, source_language TEXT,
                target_language TEXT, dialect TEXT, source_text TEXT, translated_text TEXT, note TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            );
            """
        )
        conn.commit()
        conn.close()

        config.DB_PATH = legacy
        database.init_db()
        database.init_db()  # idempoten
        with database.connect() as c:
            for table in ("translation_history", "user_favorites"):
                cols = [r["name"] for r in c.execute(f"PRAGMA table_info({table})")]
                self.assertIn("device_id", cols)
            total = c.execute("SELECT COUNT(*) FROM translation_history").fetchone()[0]
        self.assertEqual(total, 1)  # data lama tidak dihapus
        self.assertEqual(database.get_translation_history("device-a-aaaaaaaaaaaaaaaa"), [])

    # ── Rate limiter ──
    def test_rate_limiter_ignores_spoofed_forwarded_header_by_default(self):
        req = mock.Mock()
        req.headers = {"x-forwarded-for": "1.2.3.4"}
        req.client.host = "10.0.0.9"
        with mock.patch.object(config, "TRUST_PROXY_HEADERS", False):
            self.assertEqual(rate_limit.client_key_from_request(req), "10.0.0.9")
        with mock.patch.object(config, "TRUST_PROXY_HEADERS", True):
            self.assertEqual(rate_limit.client_key_from_request(req), "1.2.3.4")

    def test_rate_limiter_blocks_and_sweeps_idle_clients(self):
        limiter = rate_limit.RateLimiter(max_requests=2, window_seconds=60)
        limiter.check("x")
        limiter.check("x")
        with self.assertRaises(HTTPException) as ctx:
            limiter.check("x")
        self.assertEqual(ctx.exception.status_code, 429)

        sweeper = rate_limit.RateLimiter(max_requests=5, window_seconds=0.01)
        for i in range(1100):
            sweeper.check(f"ip-{i}")
        import time

        time.sleep(0.05)
        sweeper.check("fresh")
        self.assertLess(len(sweeper._hits), 50)

    # ── Timeout layanan AI ──
    def test_gemini_client_gets_request_timeout(self):
        try:
            from google.genai import types  # noqa: F401
        except ImportError:  # pragma: no cover
            self.skipTest("google-genai tidak terpasang")
        with mock.patch.object(config, "get_gemini_api_key", return_value="dummy-key"):
            client = config.make_gemini_client()
        self.assertEqual(client._api_client._http_options.timeout, config.GEMINI_TIMEOUT_SECONDS * 1000)


if __name__ == "__main__":
    unittest.main()
