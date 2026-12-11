import Toybox.Graphics;
import Toybox.WatchUi;

class SummarySettingsMenuView extends WatchUi.View {

    private var _screenState;
    private var _selectedButton;

    function initialize() {
        View.initialize();

        _screenState = 0;
        _selectedButton = 0; // 0 = YES, 1 = NO
    }

    // 0 = Question Screen
    // 1 = Summary Screen

    // function onUpdate(dc as Dc) as Void {

    //     // Makes screen black and clears it
    //     dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
    //     dc.clear();

    //     var centerX = dc.getWidth() / 2;
    //     var height = dc.getHeight();

    //     var icon = WatchUi.loadResource(Rez.Drawables.SummaryIcon);
    //     dc.drawBitmap(centerX - (icon.getWidth() / 2), (height * 0.25).toNumber(), icon);

    //     dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
    //     dc.drawText(
    //         centerX,
    //         (height * 0.57).toNumber(),
    //         Graphics.FONT_MEDIUM,
    //         "Summary",
    //         Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
    //     );

    //     dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
    //     dc.drawText(
    //         centerX,
    //         (height * 0.72).toNumber(),
    //         Graphics.FONT_XTINY,
    //         "START to open",
    //         Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
    //     );
    // }

        function onUpdate(dc as Dc) {
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        if (_screenState == 0) {
            drawSummaryOpenScreen(dc);
        } else if (_screenState == 1) {
            drawSummaryConfirmScreen(dc);
        }
    }

        function openConfirmScreen() {
        _screenState = 1;
        _selectedButton = 0;
        WatchUi.requestUpdate();
    }

        function drawSummaryConfirmScreen(dc as Dc) {
        var screenW = dc.getWidth();
        var screenH = dc.getHeight();

        var centerX = screenW / 2;

        // Question block
        var questionTop = (screenH * 0.19).toNumber();

        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);

        dc.drawText(
            centerX,
            questionTop,
            Graphics.FONT_SMALL,
            "Do you",
            Graphics.TEXT_JUSTIFY_CENTER
        );

        dc.drawText(
            centerX,
            questionTop + (screenH * 0.10).toNumber(),
            Graphics.FONT_SMALL,
            "want to view",
            Graphics.TEXT_JUSTIFY_CENTER
        );

        dc.drawText(
            centerX,
            questionTop + (screenH * 0.20).toNumber(),
            Graphics.FONT_SMALL,
            "summary",
            Graphics.TEXT_JUSTIFY_CENTER
        );

        drawButtons(dc, (screenH * 0.55).toNumber());
    }


function drawButtons(dc as Dc, startY) {
    var centerX = dc.getWidth() / 2;
    var buttonW = (dc.getWidth() * 0.38).toNumber();
    var buttonH = (dc.getHeight() * 0.12).toNumber();
    var radius = 8;
    var spacing = 15;

    var yesX = centerX - buttonW - (spacing / 2);
    var noX = centerX + (spacing / 2);
    var buttonY = startY;

    drawButton(
        dc,
        yesX,
        buttonY,
        buttonW,
        buttonH,
        radius,
        _selectedButton == 0 ? Graphics.COLOR_GREEN : Graphics.COLOR_DK_GRAY,
        _selectedButton == 0 ? Graphics.COLOR_BLACK : Graphics.COLOR_WHITE,
        "YES"
    );

    drawButton(
        dc,
        noX,
        buttonY,
        buttonW,
        buttonH,
        radius,
        _selectedButton == 1 ? Graphics.COLOR_GREEN : Graphics.COLOR_DK_GRAY,
        _selectedButton == 1 ? Graphics.COLOR_BLACK : Graphics.COLOR_WHITE,
        "NO"
    );
}



    function moveSelectionUp() {
        if (_screenState == 1) {
            _selectedButton = 0;
            WatchUi.requestUpdate();
        }
    }

    function moveSelectionDown() {
        if (_screenState == 1) {
            _selectedButton = 1;
            WatchUi.requestUpdate();
        }
    }

    function selectCurrentOption() {

    if (_screenState == 0) {
        openConfirmScreen();
        return;
    }

    if (_screenState == 1) {

        if (_selectedButton == 0) {

            ReleaseLogger.debug("[BUTTON 0]");

            WatchUi.pushView(
                new WorkOutSummarySettingsView(),
                new WorkOutSummarySettingsViewDelegate(),
                WatchUi.SLIDE_DOWN
            );

        } else {

            ReleaseLogger.debug("[BUTTON 1]");

            WatchUi.popView(WatchUi.SLIDE_RIGHT);
        }

        return;
    }
}



   function handleBack() {
    WatchUi.popView(WatchUi.SLIDE_RIGHT);
}

    function drawSummaryOpenScreen(dc as Dc) {
        // Makes screen black and clears it
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        var centerX = dc.getWidth() / 2;
        var height = dc.getHeight();

        var icon = WatchUi.loadResource(
            dc.getWidth() < 300
                ? Rez.Drawables.SummaryIconCompact
                : Rez.Drawables.SummaryIcon
        );
        dc.drawBitmap(centerX - (icon.getWidth() / 2), (height * 0.25).toNumber(), icon);

        dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            centerX,
            (height * 0.57).toNumber(),
            dc.getWidth() < 300 ? Graphics.FONT_SMALL : Graphics.FONT_MEDIUM,
            "Summary",
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );

        dc.setColor(Graphics.COLOR_LT_GRAY, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            centerX,
            (height * 0.72).toNumber(),
            Graphics.FONT_XTINY,
            "START to open",
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }

    function drawButton(dc as Dc, x, y, w, h, r, fillColor, textColor, label) {
        dc.setColor(fillColor, Graphics.COLOR_TRANSPARENT);
        dc.fillRoundedRectangle(x, y, w, h, r);

        dc.setColor(textColor, Graphics.COLOR_TRANSPARENT);

        // Text is slightly adjusted to sit visually centered inside the button.
        dc.drawText(
            x + (w / 2),
            y + (h / 2),
            Graphics.FONT_XTINY,
            label,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );
    }

    function isOpenScreen() {
        return _screenState == 0;
    }

    function isConfirmScreen() {
        return _screenState == 1;
    }
}
