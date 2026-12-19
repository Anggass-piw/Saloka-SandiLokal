import tempfile
import unittest
from pathlib import Path

from app import store


class StoreTests(unittest.TestCase):
    def setUp(self):
        self.temp_dir = tempfile.TemporaryDirectory()
        self.original_db_path = store.DB_PATH
        store.DB_PATH = Path(self.temp_dir.name) / "sandilokal-test.sqlite3"
        store.init_store()

    def tearDown(self):
        store.DB_PATH = self.original_db_path
        self.temp_dir.cleanup()

    def sample_result(self):
        return {
            "analysis_id": "test-analysis-001",
            "original_text": "Nggih, aman.",
            "normalized_text": "Nggih, aman.",
            "risk_level": "Sedang",
            "risk_color": "yellow",
            "detected_tone": "Kontekstual",
            "highlighted_phrases": ["nggih"],
            "cultural_explanation": "Makna bergantung konteks.",
            "suggestions": ["Boleh aku memastikan maksudnya?"],
            "matched_glossary": [],
            "analysis_method": "Rule-based lokal",
            "latency_ms": 3,
        }

    def test_history_persists_and_feedback_is_one_time(self):
        store.save_analysis(self.sample_result(), "cek_kirim", "Dosen / Senior")
        first = store.submit_feedback("test-analysis-001", True)
        second = store.submit_feedback("test-analysis-001", False)

        self.assertEqual(first["status"], "saved")
        self.assertEqual(second["status"], "already_rated")
        self.assertEqual(store.get_metrics(), {"total_rated": 1, "helpful_count": 1})

        # Reinitializing the store simulates a backend restart; rows must remain.
        store.init_store()
        history = store.get_history()
        self.assertEqual(len(history), 1)
        self.assertEqual(history[0]["analysis_id"], "test-analysis-001")
        self.assertTrue(history[0]["is_helpful"])

    def test_feedback_for_unknown_analysis_is_not_saved(self):
        result = store.submit_feedback("missing-analysis", True)
        self.assertEqual(result["status"], "not_found")
        self.assertEqual(store.get_metrics(), {"total_rated": 0, "helpful_count": 0})


if __name__ == "__main__":
    unittest.main()
