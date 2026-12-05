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

        dc.setColor(
            Graphics.COLOR_BLACK,
            Graphics.COLOR_BLACK
        );
        dc.clear();

        var screenW = dc.getWidth();
        var screenH = dc.getHeight();
        var centerX = screenW / 2;
        var isCompact = dc.getWidth() < 300;

        var titleFont = isCompact
            ? Graphics.FONT_SMALL
            : Graphics.FONT_MEDIUM;

        var itemFont = isCompact
            ? Graphics.FONT_XTINY
            : Graphics.FONT_SMALL;

        // Settings title
        dc.setColor(
            Graphics.COLOR_WHITE,
            Graphics.COLOR_TRANSPARENT
        );

        dc.drawText(
            centerX,
            (screenH * 0.20).toNumber(),
            titleFont,
            "Settings",
            Graphics.TEXT_JUSTIFY_CENTER
        );

        // Display three options per page
        var pageStart = (_selectedIndex / 3) * 3;

        var textX = (screenW * 0.25).toNumber();
        var startY = (screenH * 0.36).toNumber();
        var rowGap = isCompact
            ? (screenH * 0.12).toNumber()
            : (screenH * 0.14).toNumber();

        for (var i = 0; i < 3; i++) {

            var index = pageStart + i;
            var rowY = startY + (i * rowGap);

            if (index == _selectedIndex) {

                dc.setColor(
                    0x42C8BC,
                    Graphics.COLOR_TRANSPARENT
                );

                dc.setPenWidth(3);

                dc.drawLine(
                    textX - 8,
                    rowY,
                    textX - 14,
                    rowY + 16
                );

                dc.setPenWidth(1);
            }

            dc.setColor(
                Graphics.COLOR_WHITE,
                Graphics.COLOR_TRANSPARENT
            );

            dc.drawText(
                 textX,
                 rowY,
                 itemFont,
                 _options[index],
                  Graphics.TEXT_JUSTIFY_LEFT
         );
        }

        // Footer instruction
        dc.setColor(
            Graphics.COLOR_LT_GRAY,
            Graphics.COLOR_TRANSPARENT
        );

        dc.drawText(
            centerX,
            (screenH * 0.80).toNumber(),
            Graphics.FONT_XTINY,
            "press START to confirm",
            Graphics.TEXT_JUSTIFY_CENTER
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
