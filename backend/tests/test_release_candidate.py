import concurrent.futures
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app import config, database, language_detector, main, seed_importer, store


class ReleaseCandidateTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_db = config.DB_PATH
        self.orig_store_db = store.DB_PATH
        db_file = Path(self.tmp.name) / "release_candidate_test.sqlite3"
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

    def test_detect_supported_regional_languages_and_dialects(self):
        id_res = language_detector.detect_language("Selamat pagi, saya mau pergi besok")
        self.assertEqual(id_res["detected_language"], "id")

        jv_ngoko = language_detector.detect_language("Piye kabare rek? Wes mangan?")
        self.assertEqual(jv_ngoko["detected_language"], "jv")
        self.assertEqual(jv_ngoko["dialect_hint"], "Ngoko")

        jv_krama = language_detector.detect_language("Sugeng enjang Pak, pripun kabaripun?")
        self.assertEqual(jv_krama["detected_language"], "jv")
        self.assertEqual(jv_krama["dialect_hint"], "Krama Inggil")

        su_res = language_detector.detect_language("Punten kang, hatur nuhun pisan")
        self.assertEqual(su_res["detected_language"], "su")

        ban_res = language_detector.detect_language("Rahajeng semeng, punapi gatra?")
        self.assertEqual(ban_res["detected_language"], "ban")

        bug_res = language_detector.detect_language("Aga kareba daeng?")
        self.assertEqual(bug_res["detected_language"], "bug")

        min_res = language_detector.detect_language("Baa kaba dunsanak sadonyo?")
        self.assertEqual(min_res["detected_language"], "min")

    def test_never_defaults_to_indonesian_on_unknown_or_short_text(self):
        unknown = language_detector.detect_language("Lorem ipsum dolor sit amet")
        self.assertEqual(unknown["status"], "unrecognized")
        self.assertIsNone(unknown["detected_language"])
        self.assertIn("Bahasa belum dapat dikenali", unknown["message"])
        self.assertTrue(unknown["manual_selection_required"])

        short_ambig = language_detector.detect_language("ok")
        self.assertEqual(short_ambig["status"], "unrecognized")
        self.assertIsNone(short_ambig["detected_language"])

    def test_detects_mixed_and_ambiguous_texts(self):
        mixed = language_detector.detect_language("Selamat pagi punten kang hatur nuhun")
        self.assertTrue(mixed["is_mixed"])
        self.assertTrue(mixed["manual_selection_required"])

        tie = language_detector.detect_language("suksma punten")
        self.assertEqual(tie["status"], "ambiguous")
        self.assertTrue(tie["is_ambiguous"])
        self.assertIsNone(tie["detected_language"])

    def test_detect_language_endpoint_and_translate_auto_refusal(self):
        api_res = self.client.post("/detect-language", json={"text": "Baa kaba dunsanak?"})
        self.assertEqual(api_res.status_code, 200)
        self.assertEqual(api_res.json()["detected_language"], "min")

        tr_unknown = self.client.post(
            "/translate",
            json={"text": "xyzqwerty unknown text", "source_language": "auto", "target_language": "jv"},
        )
        self.assertEqual(tr_unknown.status_code, 200)
        self.assertFalse(tr_unknown.json()["supported"])
        self.assertEqual(tr_unknown.json()["validation_status"], "unrecognized_source_language")

    def test_wal_mode_migrations_and_concurrent_writes(self):
        with database.connect() as conn:
            mode = conn.execute("PRAGMA journal_mode").fetchone()[0]
            self.assertEqual(mode.lower(), "wal")
            migs = conn.execute("SELECT COUNT(*) FROM schema_migrations").fetchone()[0]
            self.assertGreaterEqual(migs, 3)

        # Re-running init_db must be safe and idempotent
        database.init_db()

        def write_fav(idx: int) -> str:
            fav = database.add_favorite(
                "test-device-aaaaaaaaaaaaaaaa",
                {
                    "item_type": "translation",
                    "source_language": "id",
                    "target_language": "jv",
                    "source_text": f"Uji konkuren {idx}",
                    "translated_text": f"Tes {idx}",
                },
            )
            return fav["id"]

        with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
            ids = list(pool.map(write_fav, range(12)))
        self.assertEqual(len(set(ids)), 12)
        self.assertEqual(len(database.list_favorites("test-device-aaaaaaaaaaaaaaaa", "translation")), 12)

    def test_health_reports_configured_version(self):
        h = self.client.get("/health")
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.json()["version"], config.APP_VERSION)


if __name__ == "__main__":
    unittest.main()
