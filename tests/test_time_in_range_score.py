
import unittest

from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class TimeInRangeScoreTests(unittest.TestCase):

    def setUp(self):

        self.app = (ROOT / "source/GarminApp.mc").read_text(encoding="utf-8")

    def test_score_uses_time_in_range_only(self):

        start = self.app.index("function computeCadenceQualityScore()")

        end = self.app.index("function computeCQConfidence()", start)

        method = self.app[start:end]

        self.assertIn("return computeLiveTimeInZonePercentage();", method)

        self.assertNotIn("smoothness", method.lower())

        self.assertNotIn("MIN_CQ_SAMPLES", method)

    def test_range_boundaries_are_inclusive(self):

        self.assertIn("c >= minZone && c <= maxZone", self.app)

    def test_main_screen_distinguishes_missing_data(self):

        view = (ROOT / "source/Views/SimpleView.mc").read_text(encoding="utf-8")

        self.assertIn('cadenceQuality < 0 ? "--%"', view)

    def test_summary_uses_frozen_score(self):

        view = (ROOT / "source/Views/SummaryView.mc").read_text(encoding="utf-8")

        self.assertIn("app.getFinalCadenceQuality()", view)

        self.assertIn("var timeInZone = cq != null ? cq : -1;", view)

if __name__ == "__main__":

    unittest.main()
