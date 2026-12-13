import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def read(relative_path):
    return (ROOT / relative_path).read_text(encoding="utf-8")


class FitContributorTests(unittest.TestCase):

    def test_manifest_has_fit_contributor_permission(self):
        manifest = read("manifest.xml")
        self.assertIn(
            '<iq:uses-permission id="FitContributor"/>',
            manifest,
        )

    def test_target_cadence_field_is_created(self):
        app = read("source/GarminApp.mc")
        self.assertIn("import Toybox.FitContributor;", app)
        self.assertRegex(
            app,
            r'createField\(\s*"target_cadence",\s*0,\s*'
            r'FitContributor.DATA_TYPE_UINT16',
        )

    def test_feedback_visible_field_is_created(self):
        app = read("source/GarminApp.mc")
        self.assertRegex(
            app,
            r'createField\(\s*"feedback_visible",\s*1,\s*'
            r'FitContributor.DATA_TYPE_UINT8',
        )

    def test_target_cadence_field_is_updated(self):
        app = read("source/GarminApp.mc")
        self.assertIn(
            "_fitTargetCadenceField.setData(getTargetCadence());",
            app,
        )

    def test_feedback_visibility_is_updated(self):
        app = read("source/GarminApp.mc")
        self.assertRegex(
            app,
            r"_fitFeedbackVisibleField\.setData\(\s*"
            r"isFeedbackHidden\(\)\s*\?\s*0\s*:\s*1\s*\)",
        )

    def test_fit_fields_are_cleared_after_session(self):
        app = read("source/GarminApp.mc")

        for method in (
            "saveSession",
            "discardSession",
            "cleanupFailedSession",
        ):
            with self.subTest(method=method):
                start = app.index("function " + method + "(")
                end = app.find("\n    function ", start + 1)
                body = app[start:end] if end != -1 else app[start:]

                self.assertIn(
                    "_fitTargetCadenceField = null;", body
                )
                self.assertIn(
                    "_fitFeedbackVisibleField = null;", body
                )


if __name__ == "__main__":
    unittest.main()