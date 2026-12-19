"""Versi rilis harus sama di seluruh titik yang dibaca orang/tools."""

import json
import unittest

from app import config


class VersionConsistencyTests(unittest.TestCase):
    def test_version_matches_all_app_manifests(self):
        project_root = config.PROJECT_ROOT
        app_json = json.loads((project_root / "mobile" / "app.json").read_text(encoding="utf-8"))
        mobile_pkg = json.loads((project_root / "mobile" / "package.json").read_text(encoding="utf-8"))
        web_pkg = json.loads((project_root / "frontend" / "package.json").read_text(encoding="utf-8"))

        self.assertEqual(app_json["expo"]["version"], config.APP_VERSION)
        self.assertEqual(mobile_pkg["version"], config.APP_VERSION)
        self.assertEqual(web_pkg["version"], config.APP_VERSION)


if __name__ == "__main__":
    unittest.main()
