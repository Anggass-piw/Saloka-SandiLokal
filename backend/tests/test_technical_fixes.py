import base64
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from app import config, database, main, seed_importer, store


class TechnicalFixTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_db = config.DB_PATH
        self.orig_store_db = store.DB_PATH
        db_file = Path(self.tmp.name) / "technical_test.sqlite3"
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

    def test_database_connection_closes_explicitly(self):
        with database.connect() as conn:
            conn.execute("SELECT 1").fetchone()
        # After exiting context manager, executing on conn must raise ProgrammingError (closed)
        import sqlite3
        with self.assertRaises(sqlite3.ProgrammingError):
            conn.execute("SELECT 1")

    def test_store_connection_closes_explicitly(self):
        import sqlite3
        with store._connect() as conn:
            conn.execute("SELECT 1").fetchone()
        with self.assertRaises(sqlite3.ProgrammingError):
            conn.execute("SELECT 1")

    def test_dataset_audit_iso_corrections(self):
        xay = database.get_language("xay")
        self.assertIsNotNone(xay)
        self.assertEqual(xay["iso_639_3"], "xay")
        self.assertEqual(xay["glottocode"], "kaya1324")

        tnt = database.get_language("tnt")
        self.assertIsNotNone(tnt)
        self.assertEqual(tnt["iso_639_3"], "tnt")
        self.assertEqual(tnt["glottocode"], "tont1239")

        jav_banten = database.get_language("jav_banten")
        self.assertIsNotNone(jav_banten)
        self.assertIsNone(database.get_language("tes_banten"))
        self.assertIsNone(database.get_language("kzx"))
        self.assertIsNone(database.get_language("txm"))

    def test_stt_rejects_unsupported_regional_language_honestly(self):
        fake_audio = base64.b64encode(b"0" * 500).decode("ascii")
        res = self.client.post(
            "/stt/transcribe",
            json={"audio_base64": fake_audio, "mime_type": "audio/m4a", "language_id": "jv"},
        )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertFalse(body["supported"])
        self.assertIsNone(body["transcript"])
        self.assertIn("belum didukung", body["message"])

    def test_stt_rejects_invalid_and_short_audio(self):
        bad = self.client.post(
            "/stt/transcribe",
            json={"audio_base64": "not-valid-base64!!!", "mime_type": "audio/m4a", "language_id": "id"},
        )
        self.assertFalse(bad.json()["supported"])

        short = base64.b64encode(b"a" * 30).decode("ascii")
        res_short = self.client.post(
            "/stt/transcribe",
            json={"audio_base64": short, "mime_type": "audio/m4a", "language_id": "id"},
        )
        self.assertFalse(res_short.json()["supported"])
        self.assertIn("terlalu pendek", res_short.json()["message"])

    def test_stt_honest_fallback_without_gemini_key(self):
        fake_audio = base64.b64encode(b"x" * 600).decode("ascii")
        with patch.object(config, "get_gemini_api_key", return_value=""):
            res = self.client.post(
                "/stt/transcribe",
                json={"audio_base64": fake_audio, "mime_type": "audio/m4a", "language_id": "id"},
            )
        self.assertEqual(res.status_code, 200)
        body = res.json()
        self.assertFalse(body["supported"])
        self.assertIn("GEMINI_API_KEY", body["message"])

    def test_health_reports_version(self):
        h = self.client.get("/health")
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.json()["version"], config.APP_VERSION)


if __name__ == "__main__":
    unittest.main()
