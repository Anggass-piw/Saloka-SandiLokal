import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from app import config, database, seed_importer, translation_engine


class TranslationEngineTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.orig_db = config.DB_PATH
        config.DB_PATH = Path(self.tmp.name) / "test_engine.sqlite3"
        database.init_db()
        seed_importer.seed_from_catalog()

    def tearDown(self):
        config.DB_PATH = self.orig_db
        self.tmp.cleanup()

    def test_exact_dictionary_match_id_to_jv(self):
        res = translation_engine.translate_text("Terima kasih", "id", "jv", device_id="test-device-aaaaaaaaaaaaaaaa")
        self.assertTrue(res["supported"])
        self.assertEqual(res["translated_text"], "matur nuwun")
        self.assertEqual(res["method"], "Kamus Nusantara Lokal")
        self.assertIsNotNone(res["history_id"])

    def test_exact_reverse_match_jv_to_id(self):
        res = translation_engine.translate_text("nggih", "jv", "id")
        self.assertTrue(res["supported"])
        self.assertEqual(res["translated_text"], "iya")
        self.assertIn("harmoni", res["context_note"].lower())

    def test_auto_detect_supported_language(self):
        self.assertEqual(translation_engine.detect_supported_language("Punten kang, hatur nuhun"), "su")
        self.assertEqual(translation_engine.detect_supported_language("Aga kareba daeng?"), "bug")
        self.assertEqual(translation_engine.detect_supported_language("Selamat sore semuanya"), "id")

    def test_unsupported_catalog_only_language_never_hallucinates(self):
        res = translation_engine.translate_text("Selamat pagi dunia", "id", "bhw")
        self.assertFalse(res["supported"])
        self.assertIsNone(res["translated_text"])
        self.assertEqual(res["support_status"], "CATALOG_ONLY")

    def test_not_available_language_refuses_honestly(self):
        res = translation_engine.translate_text("Halo", "id", "cns")
        self.assertFalse(res["supported"])
        self.assertIsNone(res["translated_text"])
        self.assertEqual(res["support_status"], "NOT_AVAILABLE")

    def test_pivot_notice_for_regional_to_regional_pair(self):
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}):
            res = translation_engine.translate_text("Kalimat panjang yang belum ada di kamus", "jv", "su")
        self.assertEqual(res["pivot_language"], "id")
        self.assertIsNotNone(res["pivot_notice"])
        self.assertFalse(res["supported"])  # Honest fallback when Gemini key missing

    def test_gemini_success_response_is_parsed_and_labeled_as_ai_draft(self):
        class FakeResponse:
            text = (
                '```json\n{"translated_text": "Sesuk rapat jam sanga", '
                '"literal_meaning": null, "context_note": "Rapat dijadwalkan besok pagi.", '
                '"alternatives": ["Sesuk rapate jam sanga"], "ambiguity_warning": null}\n```'
            )

        class FakeModels:
            def generate_content(self, model, contents):
                self.model = model
                self.contents = contents
                return FakeResponse()

        class FakeClient:
            models = FakeModels()

        with (
            patch.object(config, "get_gemini_api_key", return_value="dummy-key"),
            patch.object(config, "make_gemini_client", return_value=FakeClient()),
        ):
            res = translation_engine.translate_text("Besok kita rapat jam sembilan", "id", "jv")

        self.assertTrue(res["supported"])
        self.assertEqual(res["translated_text"], "Sesuk rapat jam sanga")
        self.assertEqual(res["alternatives"], ["Sesuk rapate jam sanga"])
        self.assertEqual(res["method"], "Gemini AI (BETA)")
        self.assertEqual(res["validation_status"], "ai_generated_unverified")
        self.assertIn("Draf AI", res["reliability_label"])

    def test_gemini_failure_falls_back_honestly(self):
        with patch.object(
            translation_engine,
            "_call_gemini_translation",
            return_value=(None, "Koneksi ke layanan AI gagal (TimeoutError)."),
        ):
            res = translation_engine.translate_text("Besok kita rapat jam sembilan", "id", "jv")
        self.assertFalse(res["supported"])
        self.assertIsNone(res["translated_text"])
        self.assertEqual(res["validation_status"], "service_unavailable")


if __name__ == "__main__":
    unittest.main()
