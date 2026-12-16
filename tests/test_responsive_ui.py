import unittest
import xml.etree.ElementTree as ET
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
VIEWS = ROOT / "source" / "Views"
SETTINGS_VIEWS = VIEWS / "SettingsViews"


def source(path):
    return path.read_text(encoding="utf-8")


class ResponsiveUiTests(unittest.TestCase):
    def test_all_declared_products_are_covered_by_compact_or_large_layouts(self):
        manifest = ET.parse(ROOT / "manifest.xml")
        namespace = {"iq": "http://www.garmin.com/xml/connectiq"}
        products = {
            product.attrib["id"]
            for product in manifest.findall(".//iq:product", namespace)
        }

        compact = {
            "fenix7", "fenix7pro", "fenix7s", "fr245", "fr245m", "fr255",
            "fr255m", "fr255s", "fr255sm", "fr745", "fr955",
        }
        large = {"fr165", "fr165m", "fr265", "fr265s", "vivoactive5"}
        self.assertEqual(products, compact | large)

    def test_main_screen_selects_compact_metric_icons(self):
        text = source(VIEWS / "SimpleView.mc")
        self.assertIn("var compact = dc.getWidth() < 300;", text)
        for resource in (
            "PaceIconCompact",
            "MainHeartRateIconCompact",
            "MainVibrationOnIconCompact",
            "MainVibrationOffIconCompact",
        ):
            self.assertIn(resource, text)
        self.assertIn("var iconWidth = icon.getWidth();", text)
        self.assertIn("var iconHeight = icon.getHeight();", text)


    def test_settings_list_uses_responsive_layout(self):
        text = source(VIEWS / "SettingsView.mc")

        # Screen dimensions and compact display detection
        self.assertIn("var screenW = dc.getWidth();", text)
        self.assertIn("var screenH = dc.getHeight();", text)
        self.assertIn("var centerX = screenW / 2;", text)
        self.assertIn("var isCompact = screenW < 300;", text)

        # Responsive title font
        self.assertIn("var titleFont = isCompact", text)
        self.assertIn("Graphics.FONT_SMALL", text)
        self.assertIn("Graphics.FONT_MEDIUM", text)

        # Responsive vertical and horizontal positioning
        self.assertIn("(screenH * 0.20).toNumber()", text)
        self.assertIn("var rowYs = [", text)
        self.assertIn("(screenH * 0.36).toNumber()", text)
        self.assertIn("(screenH * 0.51).toNumber()", text)
        self.assertIn("(screenH * 0.66).toNumber()", text)
        self.assertIn("(screenH * 0.80).toNumber()", text)
        self.assertIn("(screenW * 0.22).toNumber()", text)
        self.assertIn("var rowY = rowYs[i];", text)

        # Dynamic font sizing and text width detection
        self.assertIn(
            "var fonts = [Graphics.FONT_SMALL, "
            "Graphics.FONT_TINY, Graphics.FONT_XTINY];",
            text
        )
        self.assertIn(
            "var maxTextW = (screenW * 0.88).toNumber() - textX;",
            text
        )
        self.assertIn("var itemFont = Graphics.FONT_XTINY;", text)
        self.assertIn(
            "dc.getTextWidthInPixels(_options[o], fonts[f]) > maxTextW",
            text
        )
        self.assertIn("if (fits)", text)
        self.assertIn("itemFont = fonts[f];", text)

        # Responsive menu pagination
        self.assertIn(
            "var pageStart = (_selectedIndex / 3) * 3;",
            text
        )
        self.assertIn("var index = pageStart + i;", text)
        self.assertIn("if (index >= _options.size())", text)

        # Menu rendering
        self.assertIn("dc.drawText(", text)
        self.assertIn(
            "textX, rowY, itemFont, _options[index]",
            text
        )

    def test_activity_and_summary_screens_have_compact_paths(self):
        cases = {
            VIEWS / "CadenceQualityView.mc": "FeedbackHeartRateIconCompact",
            VIEWS / "FeedbackSummaryView.mc": "FeedbackHeartRateIconCompact",
            VIEWS / "StartConfirmView.mc": "RecIconCompact",
            SETTINGS_VIEWS / "ResetSettingsView.mc": "ResetIconCompact",
            SETTINGS_VIEWS / "SummarySettingsMenuView.mc": "SummaryIconCompact",
        }
        for path, expected in cases.items():
            with self.subTest(path=path.name):
                text = source(path)
                self.assertIn("< 300", text)
                self.assertIn(expected, text)

    def test_main_layout_uses_relative_positions(self):
        layout = source(ROOT / "resources" / "layouts" / "layout.xml")
        main = layout.split("</layout>", 1)[0]
        for label_id in (
            "time_text",
            "cadence_text",
            "cadence_percent",
            "cadence_zone",
            "cadence_range",
            "heartrate_text",
            "distance_text",
            "pace_text",
        ):
            self.assertIn(f'id="{label_id}"', main)
        self.assertNotRegex(main, r'[xy]="\d+"')


if __name__ == "__main__":
    unittest.main()
