"""Kontrol data pengguna: hapus semua favorit per perangkat dan retensi riwayat."""

import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app import config, database, main, seed_importer, store

DEV_A = {"X-Device-Id": "device-a-aaaaaaaaaaaaaaaa"}
DEV_B = {"X-Device-Id": "device-b-bbbbbbbbbbbbbbbb"}


class DataControlTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_db = config.DB_PATH
        self.orig_store_db = store.DB_PATH
        db_file = Path(self.tmp.name) / "data_control_test.sqlite3"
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

    def test_delete_favorites_clears_only_requesting_device(self):
        for device in (DEV_A, DEV_A, DEV_B):
            res = self.client.post(
                "/favorites", json={"item_type": "language", "reference_id": "jv"}, headers=device
            )
            self.assertEqual(res.status_code, 201)

        missing = self.client.delete("/favorites")
        self.assertEqual(missing.status_code, 400)

        cleared = self.client.delete("/favorites", headers=DEV_A)
        self.assertEqual(cleared.status_code, 200)
        self.assertEqual(cleared.json()["deleted"], 2)
        self.assertEqual(self.client.get("/favorites", headers=DEV_A).json(), [])
        self.assertEqual(len(self.client.get("/favorites", headers=DEV_B).json()), 1)

    def test_prune_old_history_removes_only_rows_past_retention(self):
        for text in ("riwayat lama", "riwayat baru"):
            database.save_translation_history(
                {
                    "source_language": "id",
                    "target_language": "jv",
                    "source_text": text,
                    "translated_text": "contoh",
                    "method": "Kamus Nusantara Lokal",
                    "validation_status": "demo",
                },
                device_id="device-a-aaaaaaaaaaaaaaaa",
            )
        with database.connect() as conn:
            conn.execute(
                "UPDATE translation_history SET created_at = datetime('now', '-100 days') WHERE source_text = ?",
                ("riwayat lama",),
            )

        self.assertEqual(database.prune_old_history(0), 0)
        self.assertEqual(database.prune_old_history(90), 1)
        remaining = database.get_translation_history("device-a-aaaaaaaaaaaaaaaa")
        self.assertEqual([row["source_text"] for row in remaining], ["riwayat baru"])


if __name__ == "__main__":
    unittest.main()
