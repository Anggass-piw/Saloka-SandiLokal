import csv
import json
import tempfile
import unittest
from pathlib import Path

from app import config, database, seed_importer


class DatabaseTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_db = config.DB_PATH
        config.DB_PATH = Path(self.tmp.name) / "test_nusantara.sqlite3"
        database.init_db()
        seed_importer.seed_from_catalog()

    def tearDown(self):
        config.DB_PATH = self.orig_db
        self.tmp.cleanup()

    def test_seed_is_idempotent_and_populates_regions(self):
        first = database.get_catalog_stats()
        seed_importer.seed_from_catalog()
        second = database.get_catalog_stats()
        self.assertEqual(first["total_languages"], second["total_languages"])
        self.assertGreaterEqual(first["total_languages"], 40)
        self.assertGreater(first["total_dialects"], 50)
        self.assertGreater(first["total_vocabulary"], 20)

    def test_language_filtering_and_search(self):
        sumatra = database.list_languages(region="Sumatra")
        self.assertTrue(len(sumatra) >= 10)
        dayak = database.list_languages(q="Dayak")
        # Dayak varieties must be distinct entries, not merged into one language
        self.assertGreaterEqual(len(dayak), 4)

    def test_import_translations_json_and_csv(self):
        json_path = Path(self.tmp.name) / "sample.json"
        json_path.write_text(
            json.dumps(
                [
                    {
                        "source_language": "id",
                        "target_language": "jv",
                        "dialect": "Ngoko",
                        "source_text": "Selamat pagi",
                        "translated_text": "Sugeng enjang",
                        "literal_meaning": "Pagi yang sejahtera",
                        "context_note": "Contoh uji DEMO",
                        "source_reference": "DEMO",
                        "license": "MIT",
                        "validation_status": "demo",
                    }
                ]
            ),
            encoding="utf-8",
        )
        self.assertEqual(seed_importer.import_translations_file(json_path), 1)

        csv_path = Path(self.tmp.name) / "sample.csv"
        with csv_path.open("w", encoding="utf-8", newline="") as f:
            writer = csv.DictWriter(
                f,
                fieldnames=[
                    "source_language", "target_language", "dialect",
                    "source_text", "translated_text", "validation_status",
                ],
            )
            writer.writeheader()
            writer.writerow(
                {
                    "source_language": "id", "target_language": "su", "dialect": "Lemes",
                    "source_text": "Selamat malam", "translated_text": "Wilujeng wengi",
                    "validation_status": "demo",
                }
            )
        self.assertEqual(seed_importer.import_translations_file(csv_path), 1)

        match = database.lookup_exact_translation("id", "jv", "Selamat pagi", "Ngoko")
        self.assertIsNotNone(match)
        self.assertEqual(match["translated_text"], "Sugeng enjang")

    def test_favorites_history_and_feedback_queue(self):
        device = "test-device-aaaaaaaaaaaaaaaa"
        fav = database.add_favorite(
            device,
            {
                "item_type": "translation",
                "source_language": "id",
                "target_language": "jv",
                "source_text": "Apa kabar?",
                "translated_text": "Piye kabare?",
            },
        )
        self.assertEqual(len(database.list_favorites(device, "translation")), 1)
        self.assertTrue(database.delete_favorite(device, fav["id"]))
        self.assertEqual(len(database.list_favorites(device, "translation")), 0)

        fb = database.save_translation_feedback(
            {
                "source_language": "id",
                "target_language": "jv",
                "source_text": "Apa kabar?",
                "suggested_correction": "Pripun kabare?",
                "contributor_role": "penutur_asli",
            }
        )
        self.assertEqual(fb["review_status"], "pending_review")


if __name__ == "__main__":
    unittest.main()
