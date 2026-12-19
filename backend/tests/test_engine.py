import unittest

from app.engine import normalize_text, match_glossary, fallback_rule_analysis


class EngineTests(unittest.TestCase):
    def test_normalization_preserves_punctuation(self):
        self.assertEqual(normalize_text("gw, gk tau!"), "saya, tidak tau!")

    def test_glossary_matches_phrases_without_partial_word_false_positive(self):
        found = match_glossary("Aku bilang terserah, bukan kata terserahh.", "Aku bilang terserah, bukan kata terserahh.")
        self.assertIn("terserah", [item["term"] for item in found])
        self.assertNotIn("terserahh", [item["term"] for item in found])

    def test_fallback_detects_risky_phrase(self):
        result = fallback_rule_analysis("Yaudah terserah deh.", "Yaudah terserah deh.", "cek_kirim", "Teman Tongkrongan", [])
        self.assertEqual(result["risk_level"], "Tinggi")
        self.assertTrue(result["highlighted_phrases"])

    def test_incoming_message_suggests_clarification(self):
        result = fallback_rule_analysis("Yaudah terserah deh.", "Yaudah terserah deh.", "pahami_masuk", "Teman Tongkrongan", [])
        self.assertIn("memastikan maksud", result["suggestions"][0])


if __name__ == "__main__":
    unittest.main()
