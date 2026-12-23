import Toybox.Activity;
import Toybox.Application;
import Toybox.Graphics;
import Toybox.Timer;
import Toybox.WatchUi;

// WCH-14: text-free bars-only prototype.
class TextFreeCadenceView extends WatchUi.View {

    private var _refreshTimer = null;

    function initialize() {
        View.initialize();
    }

    function onShow() as Void {
        _refreshTimer = new Timer.Timer();
        _refreshTimer.start(method(:refreshScreen), 1000, true);
        WatchUi.requestUpdate();
    }

    function onHide() as Void {
        if (_refreshTimer != null) {
            _refreshTimer.stop();
            _refreshTimer = null;
        }
    }

    function refreshScreen() as Void {
        WatchUi.requestUpdate();
    }

    function onUpdate(dc as Dc) as Void {
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        var app = Application.getApp() as GarminApp;

        if (app.isFeedbackHidden()) {
            return;
        }

        var info = Activity.getActivityInfo();
        var cadence = null;
        var heartRate = null;
        var distance = null;

        if (info != null) {
            if (info.currentCadence != null) {
                cadence = info.currentCadence.toNumber();
            }
            heartRate = info.currentHeartRate;
            distance = info.elapsedDistance;
        }

        var w = dc.getWidth();
        var h = dc.getHeight();

        var left = (w * 0.14).toNumber();
        var barWidth = (w * 0.72).toNumber();
        var barHeight = (h * 0.055).toNumber();
        var spacing = (h * 0.105).toNumber();
        var startY = (h * 0.19).toNumber();

        // Cadence target range and current cadence marker.
        var minCadence = app.getCalculatedMinCadence();
        var maxCadence = app.getCalculatedMaxCadence();
        var scaleMin = minCadence - 20;
        var scaleMax = maxCadence + 20;
        var scaleSpan = scaleMax - scaleMin;

        drawTrack(dc, left, startY, barWidth, barHeight);

        if (scaleSpan > 0) {
            var zoneStart = left +
                (((minCadence - scaleMin) * barWidth) / scaleSpan).toNumber();
            var zoneEnd = left +
                (((maxCadence - scaleMin) * barWidth) / scaleSpan).toNumber();

            dc.setColor(Graphics.COLOR_BLUE, Graphics.COLOR_BLUE);
            dc.fillRectangle(
                zoneStart, startY, zoneEnd - zoneStart, barHeight
            );

            if (cadence != null) {
                var current = cadence;
                if (current < scaleMin) { current = scaleMin; }
                if (current > scaleMax) { current = scaleMax; }

                var markerX = left +
                    (((current - scaleMin) * barWidth) / scaleSpan).toNumber();

                dc.setColor(Graphics.COLOR_WHITE, Graphics.COLOR_WHITE);
                dc.fillRectangle(
                    markerX - 2, startY - 5, 4, barHeight + 10
                );
            }
        }

        // Heart rate bar.
        drawMetricBar(
            dc, left, startY + spacing, barWidth, barHeight,
            heartRate, 220, Graphics.COLOR_RED
        );

        // Distance bar (prototype scale: 5 km).
        var distanceKm = null;
        if (distance != null) {
            distanceKm = distance / 1000.0;
        }

        drawMetricBar(
            dc, left, startY + spacing * 2, barWidth, barHeight,
            distanceKm, 5, Graphics.COLOR_PURPLE
        );

        // Time-in-target score bar.
        var score = app.computeLiveTimeInZonePercentage();

        drawMetricBar(
            dc, left, startY + spacing * 3, barWidth, barHeight,
            score < 0 ? null : score, 100, Graphics.COLOR_GREEN
        );
    }

    function drawTrack(
        dc as Dc,
        x,
        y,
        width,
        height
    ) as Void {
        dc.setColor(Graphics.COLOR_DK_GRAY, Graphics.COLOR_DK_GRAY);
        dc.fillRoundedRectangle(x, y, width, height, 4);
    }

    function drawMetricBar(
        dc as Dc,
        x,
        y,
        width,
        height,
        value,
        maximum,
        color
    ) as Void {
        drawTrack(dc, x, y, width, height);

        if (value != null && value > 0 && maximum > 0) {
            var amount = value;

            if (amount > maximum) {
                amount = maximum;
            }

            var fillWidth = ((amount * width) / maximum).toNumber();

            if (fillWidth > 0) {
                dc.setColor(color, color);
                dc.fillRoundedRectangle(
                    x, y, fillWidth, height, 4
                );
            }
        }
    }
}
