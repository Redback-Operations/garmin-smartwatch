import Toybox.Graphics;
import Toybox.WatchUi;
import Toybox.Activity;
import Toybox.Lang;
import Toybox.Timer;
import Toybox.System;
import Toybox.Attention;

class CadenceAlertView extends WatchUi.View {

    private const POPUP_DURATION_MS = 3000;
    // Start-to-start delay of the two "decrease" pulses (200 ms pulse + 40 ms gap).
    private const SECOND_PULSE_DELAY_MS = 240;

    private var _message as String;
    private var _vibrationEnabled as Boolean;
    private var _closeTimer as Timer.Timer?;
    private var _secondPulsePending as Boolean;
    private var _shownAt as Number = 0;

    function initialize(message as String, vibrationEnabled as Boolean, view as String) {
        View.initialize();
        _message = message;
        _vibrationEnabled = vibrationEnabled;
        _closeTimer = null;
        // AdvancedView keeps its single buzz; only SimpleView has the double.
        _secondPulsePending = vibrationEnabled
            && view.equals("SimpleView")
            && message.equals("Decrease Cadence");
    }

    function onShow() as Void {
        _closeTimer = new Timer.Timer();
        _shownAt = System.getTimer();
        // One timer serves both steps: the app has very few timer slots.
        if (_secondPulsePending) {
            _closeTimer.start(method(:onSecondPulse), SECOND_PULSE_DELAY_MS, false);
        } else {
            _closeTimer.start(method(:dismissPopup), POPUP_DURATION_MS, false);
        }
    }

    function onHide() as Void {
        _secondPulsePending = false;
        if (_closeTimer != null) {
            _closeTimer.stop();
            _closeTimer = null;
        }
    }

    function onSecondPulse() as Void {
        _secondPulsePending = false;
        // A popup that was already hidden has no timer: nothing left to do.
        if (_closeTimer == null) { return; }

        // Measure what is left, so a late callback does not lengthen the popup.
        var remaining = POPUP_DURATION_MS - (System.getTimer() - _shownAt);
        if (remaining <= 0) {
            dismissPopup();
            return;
        }

        if (Attention has :vibrate) {
            Attention.vibrate([new Attention.VibeProfile(50, 200)]);
        }
        if (remaining < 50) { remaining = 50; } // shortest timer delay
        _closeTimer.start(method(:dismissPopup), remaining, false);
    }

    function dismissPopup() as Void {
        ReleaseLogger.debug("[ALERT] Cadence popup dismissed");
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
    }

    function onUpdate(dc as Dc) as Void {
        var isIncrease = _message.equals("Increase Cadence");
        // Yellow/black = step faster, dark red/white = step slower.
        var background = isIncrease ? 0xFFFF00 : 0xAA0000;
        var foreground = isIncrease ? Graphics.COLOR_BLACK : Graphics.COLOR_WHITE;

        dc.setColor(foreground, background);
        dc.clear();

        var width = dc.getWidth();
        var height = dc.getHeight();
        var centerX = width / 2;

        // Elapsed time, deliberately small
        var timeStr = "--:--:--";
        var info = Activity.getActivityInfo();
        if (info != null && info.timerTime != null) {
            var seconds = info.timerTime / 1000;
            var h = seconds / 3600;
            var m = (seconds % 3600) / 60;
            var s = seconds % 60;
            timeStr = h.format("%02d") + ":" + m.format("%02d") + ":" + s.format("%02d");
        }
        dc.setColor(foreground, Graphics.COLOR_TRANSPARENT);
        dc.drawText(
            centerX,
            (height * 0.11).toNumber(),
            Graphics.FONT_XTINY,
            timeStr,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );

        drawArrow(dc, isIncrease);

        // Instruction: use the larger font only if it fits
        var instruction = isIncrease ? "MORE STEPS" : "FEWER STEPS";
        var font = Graphics.FONT_MEDIUM;
        if (dc.getTextWidthInPixels(instruction, font) > width * 0.80) {
            font = Graphics.FONT_SMALL;
        }
        dc.drawText(
            centerX,
            (height * 0.72).toNumber(),
            font,
            instruction,
            Graphics.TEXT_JUSTIFY_CENTER | Graphics.TEXT_JUSTIFY_VCENTER
        );

        // Vibration icon
        drawVibrationIcon(dc, centerX, (height * 0.87).toNumber(), foreground);
    }

    function drawArrow(dc as Dc, pointsUp as Boolean) as Void {
        var width = dc.getWidth();
        var height = dc.getHeight();
        var centerX = width / 2;
        var headHalf = (width * 0.25).toNumber();
        var stemHalf = (width * 0.10).toNumber();
        var top = (height * 0.20).toNumber();
        var bottom = (height * 0.60).toNumber();
        var headLength = (height * 0.21).toNumber();

        var tipY = pointsUp ? top : bottom;
        var tailY = pointsUp ? bottom : top;
        var neckY = pointsUp ? top + headLength : bottom - headLength;

        dc.fillPolygon([
            [centerX, tipY],
            [centerX + headHalf, neckY],
            [centerX + stemHalf, neckY],
            [centerX + stemHalf, tailY],
            [centerX - stemHalf, tailY],
            [centerX - stemHalf, neckY],
            [centerX - headHalf, neckY]
        ]);
    }

    function drawVibrationIcon(dc as Dc, centreX as Number, centreY as Number, color as Number) as Void {
        var radius = (dc.getWidth() * 0.035).toNumber();
        dc.setColor(color, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(centreX, centreY, radius);
        if (_vibrationEnabled) {
            dc.drawCircle(centreX, centreY, radius + 4);
        } else {
            dc.drawLine(
                centreX - radius - 4,
                centreY + radius + 4,
                centreX + radius + 4,
                centreY - radius - 4
            );
        }
    }
}

class CadenceAlertDelegate extends WatchUi.BehaviorDelegate {

    function initialize() {
        BehaviorDelegate.initialize();
    }

    function onSelect() as Boolean {
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
        return true;
    }

    function onBack() as Boolean {
        return true;
    }
}
