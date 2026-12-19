import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app import config, database, main, seed_importer, store


DEVICE = {"X-Device-Id": "test-device-aaaaaaaaaaaaaaaa"}


class ApiTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_db = config.DB_PATH
        self.orig_store_db = store.DB_PATH
        db_file = Path(self.tmp.name) / "api_test.sqlite3"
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

    def test_health_and_languages_endpoints(self):
        h = self.client.get("/health")
        self.assertEqual(h.status_code, 200)
        self.assertEqual(h.json()["status"], "healthy")
        self.assertGreaterEqual(h.json()["catalog"]["total_languages"], 40)

        langs = self.client.get("/languages?region=Sulawesi")
        self.assertEqual(langs.status_code, 200)
        self.assertGreaterEqual(len(langs.json()), 5)

        jv = self.client.get("/languages/jv")
        self.assertEqual(jv.status_code, 200)
        self.assertEqual(jv.json()["iso_639_3"], "jav")

        dialects = self.client.get("/languages/jv/dialects")
        self.assertEqual(dialects.status_code, 200)
        self.assertGreaterEqual(len(dialects.json()), 4)

        missing = self.client.get("/languages/nonexistent_xyz")
        self.assertEqual(missing.status_code, 404)

    def test_translate_and_conversation_endpoints(self):
        tr = self.client.post(
            "/translate",
            json={"text": "Terima kasih", "source_language": "id", "target_language": "su"},
        )
        self.assertEqual(tr.status_code, 200)
        data = tr.json()
        self.assertTrue(data["supported"])
        self.assertEqual(data["translated_text"], "hatur nuhun")

        conv = self.client.post(
            "/translate/conversation",
            json={
                "text": "punten",
                "speaker_language": "su",
                "listener_language": "id",
                "speaker_role": "A",
            },
        )
        self.assertEqual(conv.status_code, 200)
        self.assertEqual(conv.json()["speaker_role"], "A")
        self.assertTrue(conv.json()["translation"]["supported"])

    def test_dictionary_favorites_history_and_feedback(self):
        d = self.client.get("/dictionary?q=suksma")
        self.assertEqual(d.status_code, 200)
        entries = d.json()
        self.assertEqual(len(entries), 1)

        entry = self.client.get(f"/dictionary/{entries[0]['id']}")
        self.assertEqual(entry.status_code, 200)
        self.assertEqual(entry.json()["language_id"], "ban")

        fav = self.client.post(
            "/favorites",
            json={"item_type": "dictionary", "reference_id": entries[0]["id"], "source_text": "suksma"},
            headers=DEVICE,
        )
        self.assertEqual(fav.status_code, 201)
        fav_id = fav.json()["id"]

        favs = self.client.get("/favorites", headers=DEVICE)
        self.assertEqual(len(favs.json()), 1)

        del_fav = self.client.delete(f"/favorites/{fav_id}", headers=DEVICE)
        self.assertEqual(del_fav.status_code, 200)

        self.client.post(
            "/translate",
            json={"text": "Terima kasih", "source_language": "id", "target_language": "ban"},
            headers=DEVICE,
        )
        hist = self.client.get("/history", headers=DEVICE)
        self.assertEqual(hist.status_code, 200)
        self.assertGreaterEqual(hist.json()["count"], 1)

        cleared = self.client.delete("/history", headers=DEVICE)
        self.assertEqual(cleared.status_code, 200)
        self.assertEqual(self.client.get("/history", headers=DEVICE).json()["count"], 0)

        fb = self.client.post(
            "/translation-feedback",
            json={
                "source_language": "id",
                "target_language": "ban",
                "source_text": "Terima kasih",
                "suggested_correction": "Matur suksma",
                "is_helpful": True,
            },
        )
        self.assertEqual(fb.status_code, 200)
        self.assertEqual(fb.json()["review_status"], "pending_review")

    def test_legacy_nuance_analysis_preserved(self):
        an = self.client.post(
            "/analyze",
            json={"text": "Nggih Pak, aman kok.", "mode": "cek_kirim", "profile": "Dosen / Senior"},
        )
        self.assertEqual(an.status_code, 200)
        self.assertIn("risk_level", an.json())

        gl = self.client.get("/glossary?q=nggih")
        self.assertEqual(gl.status_code, 200)
        self.assertGreaterEqual(len(gl.json()), 1)

        hist = self.client.get("/analysis-history")
        self.assertEqual(hist.status_code, 200)
        body = hist.json()
        self.assertEqual(body["count"], 1)
        self.assertEqual(body["items"][0]["original_text"], "Nggih Pak, aman kok.")
        self.assertEqual(body["metrics"]["satisfaction_rate_percent"], 0.0)


if __name__ == "__main__":
    unittest.main()
