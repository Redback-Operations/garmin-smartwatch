import Toybox.Graphics;
import Toybox.WatchUi;
import Toybox.Lang;

class SettingsView extends WatchUi.View {

    private var _selectedIndex = 0;

    private var _options as Array<String> = [
        "Set Cadence",
        "Profile",
        "Post Feedback",
        "Line Chart",
        "Summary",
        "Reset Settings"
    ];

    function initialize() {
        View.initialize();
    }

        function onUpdate(dc as Dc) as Void {

        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        var screenW = dc.getWidth();
        var screenH = dc.getHeight();
        var centerX = screenW / 2;
        var isCompact = screenW < 300;

        var titleFont = isCompact ? Graphics.FONT_SMALL : Graphics.FONT_MEDIUM;

        var titleY = (screenH * 0.20).toNumber();
        var rowYs = [
            (screenH * 0.36).toNumber(),
            (screenH * 0.51).toNumber(),
            (screenH * 0.66).toNumber()
        ];
        var hintY = (screenH * 0.80).toNumber();
        var textX = (screenW * 0.22).toNumber();


        var fonts = [Graphics.FONT_SMALL, Graphics.FONT_TINY, Graphics.FONT_XTINY];
        var maxTextW = (screenW * 0.88).toNumber() - textX;
        var itemFont = Graphics.FONT_XTINY;
        for (var f = 0; f < fonts.size(); f++) {
            var fits = true;
            for (var o = 0; o < _options.size(); o++) {
                if (dc.getTextWidthInPixels(_options[o], fonts[f]) > maxTextW) {
                    fits = false;
                    break;
                }
            }
            if (fits) {
                itemFont = fonts[f];
                break;
            }
        }

  
        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            centerX, titleY, titleFont, "Settings",
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );


        var fontH = dc.getFontHeight(itemFont);
        var slashH = (fontH * 0.8).toNumber();
        var lean = (slashH * 0.3).toNumber();
        var slashRight = textX - (screenW * 0.03).toNumber();
        var penW = (screenW * 0.012).toNumber();
        if (penW < 3) { penW = 3; }

  
        var pageStart = (_selectedIndex / 3) * 3;

        for (var i = 0; i < 3; i++) {
            var index = pageStart + i;
            if (index >= _options.size()) { break; }
            var rowY = rowYs[i];

            if (index == _selectedIndex) {
                dc.setColor(0x42C8BC, Graphics.COLOR_TRANSPARENT);
                dc.setPenWidth(penW);
                dc.drawLine(
                    slashRight - lean, rowY + slashH / 2,
                    slashRight,        rowY - slashH / 2
                );
                dc.setPenWidth(1);
            }

            dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
            dc.drawText(
                textX, rowY, itemFont, _options[index],
                Graphics.TEXT_JUSTIFY_LEFT | Graphics.TEXT_JUSTIFY_VCENTER
            );
        }

        dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            centerX, hintY, Graphics.FONT_XTINY, "press START to confirm",
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }

    function moveSelectionUp() {
        _selectedIndex =
            (_selectedIndex + _options.size() - 1)
            % _options.size();

        WatchUi.requestUpdate();
    }

    function moveSelectionDown() {
        _selectedIndex =
            (_selectedIndex + 1) % _options.size();

        WatchUi.requestUpdate();
    }

    function getSelectedIndex() {
        return _selectedIndex;
    }
}
