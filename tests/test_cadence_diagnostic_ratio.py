import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP_PATH = ROOT / "source" / "GarminApp.mc"


class CadenceDiagnosticRatioTests(unittest.TestCase):

    def test_diagnostic_uses_total_valid_samples(self):
        source = APP_PATH.read_text(encoding="utf-8")
        start = source.index("function writeDiagnosticLog()")
        end = source.index("function getSessionState", start)
        diagnostic = " ".join(source[start:end].split())

        self.assertIn(
            '"Cadence samples collected: " + _validCadenceSampleCount.toString()',
            diagnostic
        )
        self.assertIn(
            "var totalSamples = _validCadenceSampleCount + _missingCadenceCount;",
            diagnostic
        )
        self.assertIn(
            "(_validCadenceSampleCount.toFloat() / totalSamples.toFloat()) * 100",
            diagnostic
        )
        self.assertIn("if (totalSamples > 0)", diagnostic)
        self.assertNotIn("_cadenceCount", diagnostic)


if __name__ == "__main__":
    unittest.main()
