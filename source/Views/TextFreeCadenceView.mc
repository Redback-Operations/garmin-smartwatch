import Toybox.Activity;
import Toybox.Application;
import Toybox.Graphics;
import Toybox.Lang;
import Toybox.Math;
import Toybox.System;
import Toybox.Timer;
import Toybox.WatchUi;

// WCH-14: text-free activity dashboard, built around one question first.
//
//   top rim        cadence position; the target range is centred at 12 o'clock
//   centre         what to do: tick = hold, chevrons up/down = step faster/slower
//   centre ring    time in zone (consistency), notched at each quarter
//   lower left     heart rate: pulse at the measured BPM, angled trend arrow
//   lower right    speed against the recent average, sideways chevrons
//
// Grey or dashed means "no data", never "poor performance".
class TextFreeCadenceView extends WatchUi.View {

    // All geometry is in design units on a 390 x 390 grid and scaled to the dc.
    private const DESIGN_SIZE = 390.0;
    private const RIM_RADIUS = 176;
    private const RIM_START = 200;  // degrees, counter-clockwise from 3 o'clock
    private const RIM_SWEEP = 220;
    private const CHANGE_HALO_MS = 3000;

    // Speed dial display scale. These are not performance targets.
    private const SPEED_FULL_SCALE = 0.15; // needle end stop: 15% from average
    private const SPEED_LEVEL_BAND = 0.03; // within 3% reads as "level"
    private const SPEED_STRONG_BAND = 0.10; // beyond 10% shows two chevrons

    private const BLUE = 0x2F8CFF;
    private const BLUE_DIM = 0x0B3A75;
    private const RED = 0xFF2D3F;
    private const RED_MID = 0xA81D29;
    private const RED_DIM = 0x4A0D12;
    private const PURPLE = 0xB56BFF;
    private const GREEN = 0x2EE66B;
    private const GREEN_DIM = 0x0F3D22;
    private const WHITE = 0xFFFFFF;
    private const GREY = 0x6E6E6E;
    private const TRACK = 0x2A2A2A;

    private const TREND_RISING = 1;
    private const TREND_STABLE = 0;
    private const TREND_FALLING = -1;

    // Heart-rate trend display settings. These are not health thresholds.
    private const TREND_WINDOW = 30;      // earlier one-second readings kept
    private const TREND_MIN_SAMPLES = 10; // readings needed before comparing
    private const TREND_LEVEL_BPM = 3;    // within 3 bpm reads as "level"

    private const SLOW_FRAME_MS = 1000;
    private const PULSE_FRAME_MS = 100;

    private var _refreshTimer = null;
    private var _framePeriod = 1000;
    private var _pulsePhase = 0.0;  // 0 to 1 through one pulse
    private var _lastFrameTime = 0;
    private var _lastSampleTime = null;
    private var _heartHistory = [];
    private var _heartTrend = null; // a TREND_ value, or null if unknown
    private var _cadenceState = null; // -1 below, 0 in range, 1 above
    private var _cadenceChangedAt = null;
    private var _timeInZone = -1;
    private var _scale = 1.0;

    function initialize() {
        View.initialize();
    }

    function onShow() as Void {
        stopRefreshTimer();
        resetHeartTrend();
        _lastSampleTime = null;
        _lastFrameTime = System.getTimer();
        _pulsePhase = 0.0;
        _cadenceState = null;
        _cadenceChangedAt = null;
        startRefreshTimer(SLOW_FRAME_MS);
        WatchUi.requestUpdate();
    }

    function onHide() as Void {
        stopRefreshTimer();
    }

    private function startRefreshTimer(period) as Void {
        _framePeriod = period;
        _refreshTimer = new Timer.Timer();
        _refreshTimer.start(method(:refreshScreen), period, true);
    }

    function stopRefreshTimer() as Void {
        if (_refreshTimer != null) {
            _refreshTimer.stop();
            _refreshTimer = null;
        }
    }

    function refreshScreen() as Void {
        var app = Application.getApp() as GarminApp;
        var info = Activity.getActivityInfo();
        var animate = info != null
            && positiveOrNull(info.currentHeartRate) != null
            && app.isRecording()
            && !app.isFeedbackHidden();

        // Redraw quickly only while there is a pulse to animate.
        var period = animate ? PULSE_FRAME_MS : SLOW_FRAME_MS;
        if (period != _framePeriod) {
            stopRefreshTimer();
            startRefreshTimer(period);
        }
        WatchUi.requestUpdate();
    }

    // Advance the pulse by real elapsed time, so its tempo follows the BPM.
    private function advancePulse(heartRate, recording) as Void {
        var now = System.getTimer();
        var elapsed = now - _lastFrameTime;
        _lastFrameTime = now;

        if (heartRate == null || !recording) {
            _pulsePhase = 0.0;
            return;
        }
        if (elapsed > 0 && elapsed <= SLOW_FRAME_MS) {
            _pulsePhase += elapsed * heartRate / 60000.0;
            _pulsePhase -= _pulsePhase.toNumber();
        }
    }

    // Once a second: refresh the slow values, whatever the frame rate.
    private function sampleIfDue(app as GarminApp, heartRate, recording) as Void {
        var now = System.getTimer();
        if (_lastSampleTime != null && now - _lastSampleTime < 950) {
            return;
        }
        _lastSampleTime = now;
        _timeInZone = app.computeLiveTimeInZonePercentage();

        if (heartRate == null || !recording) {
            resetHeartTrend();
            return;
        }

        var count = _heartHistory.size();
        if (count >= TREND_MIN_SAMPLES) {
            var total = 0;
            for (var i = 0; i < count; i++) {
                total += _heartHistory[i];
            }
            var change = heartRate - total.toFloat() / count;

            _heartTrend = TREND_STABLE;
            if (change > TREND_LEVEL_BPM) {
                _heartTrend = TREND_RISING;
            } else if (change < -TREND_LEVEL_BPM) {
                _heartTrend = TREND_FALLING;
            }
        }

        _heartHistory.add(heartRate);
        if (_heartHistory.size() > TREND_WINDOW) {
            _heartHistory = _heartHistory.slice(1, null);
        }
    }

    private function resetHeartTrend() as Void {
        _heartHistory = [];
        _heartTrend = null;
    }

    function onUpdate(dc as Dc) as Void {
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_BLACK);
        dc.clear();

        if (dc has :setAntiAlias) {
            dc.setAntiAlias(true);
        }

        var width = dc.getWidth();
        var height = dc.getHeight();
        _scale = (width < height ? width : height) / DESIGN_SIZE;

        var app = Application.getApp() as GarminApp;

        if (app.isFeedbackHidden()) {
            resetHeartTrend();
            _cadenceState = null;
            _cadenceChangedAt = null;
            drawHiddenEye(dc);
            return;
        }

        var info = Activity.getActivityInfo();
        var cadence = null;
        var heartRate = null;
        var speed = null;

        if (info != null) {
            cadence = positiveOrNull(info.currentCadence);
            heartRate = positiveOrNull(info.currentHeartRate);
            speed = positiveOrNull(info.currentSpeed);
        }

        var recording = app.isRecording();
        var halted = app.isPaused() || app.isStopped();

        advancePulse(heartRate, recording);
        sampleIfDue(app, heartRate, recording);

        drawCadence(dc, cadence,
            app.getCalculatedMinCadence(), app.getCalculatedMaxCadence(),
            recording, halted);
        drawConsistencyRing(dc, 195, 145, _timeInZone);
        drawHeart(dc, 122, 268, heartRate, recording);

        // The recent-speed buffer only fills while recording, so comparing
        // against it in any other state would use stale samples.
        var average = recording ? positiveOrNull(app.getAverageRecentSpeed()) : null;
        drawSpeed(dc, 268, 282, speed, average);

        if (app.isPaused()) {
            drawPauseGlyph(dc);
        } else if (app.isStopped()) {
            drawStopGlyph(dc);
        }
    }

    // Null, zero, negative and NaN all count as "no usable reading".
    private function positiveOrNull(value) {
        if (value == null || !(value > 0)) {
            return null;
        }
        return value;
    }

    // ---- Cadence: rim position and centre instruction ----------------------

    private function drawCadence(dc as Dc, cadence, min, max, recording, halted) as Void {
        var rangeValid = min != null && max != null && min > 0 && max > min;
        var available = cadence != null && rangeValid;

        var state = null;
        if (available && !halted) {
            state = 0;
            if (cadence < min) {
                state = -1;
            } else if (cadence > max) {
                state = 1;
            }
        }
        noteCadenceState(recording ? state : null);

        if (available) {
            drawRimArc(dc, 0.0, 1.0, TRACK, 10);
        } else {
            for (var i = 0; i < 17; i++) {
                drawRimArc(dc, i / 17.0, (i + 0.5) / 17.0, TRACK, 10);
            }
        }

        // The target range is always the middle third of the rim.
        if (rangeValid) {
            drawRimArc(dc, 0.333, 0.667, (state == 0) ? BLUE : BLUE_DIM, 18);
            drawRimTick(dc, 0.333);
            drawRimTick(dc, 0.667);
        }

        drawFootsteps(dc, 195, 118, (available && !halted) ? BLUE : GREY);

        if (!available) {
            return;
        }

        var span = max - min;
        var fraction = clamp((cadence - (min - span)).toFloat() / (span * 3));
        var degrees = RIM_START - RIM_SWEEP * fraction;
        var x = polarX(195, RIM_RADIUS, degrees);
        var y = polarY(195, RIM_RADIUS, degrees);
        var changed = _cadenceChangedAt != null
            && System.getTimer() - _cadenceChangedAt < CHANGE_HALO_MS;

        if (changed) {
            dc.setColor(WHITE, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(px(x), px(y), px(19));
        }
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(px(x), px(y), px(16));
        dc.setColor(halted ? GREY : WHITE, Graphics.COLOR_TRANSPARENT);
        dc.fillCircle(px(x), px(y), px(12));

        if (state == null) {
            return;
        }
        if (state == 0) {
            drawCheck(dc, 195, 176);
        } else {
            // Under range: chevrons up. Over range: chevrons down.
            var direction = (state < 0) ? -1 : 1;
            drawChevron(dc, 195, 164, 0, direction, 30, BLUE, 10);
            drawChevron(dc, 195, 186, 0, direction, 30, BLUE, 10);
        }
    }

    // Remember when the runner crossed a target boundary, for a brief halo.
    private function noteCadenceState(state) as Void {
        if (state != null && _cadenceState != null && state != _cadenceState) {
            _cadenceChangedAt = System.getTimer();
        }
        if (state == null) {
            _cadenceChangedAt = null;
        }
        _cadenceState = state;
    }

    private function drawFootsteps(dc as Dc, cx, cy, color) as Void {
        dc.setColor(color, Graphics.COLOR_TRANSPARENT);
        // Left foot sits lower, right foot higher: a stride in progress.
        dc.fillEllipse(px(cx - 12), px(cy + 1), px(8), px(12));
        dc.fillCircle(px(cx - 12), px(cy + 20), px(6));
        dc.fillEllipse(px(cx + 12), px(cy - 17), px(8), px(12));
        dc.fillCircle(px(cx + 12), px(cy + 2), px(6));
    }

    private function drawCheck(dc as Dc, cx, cy) as Void {
        dc.setColor(BLUE, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(11));
        dc.drawLine(px(cx - 27), px(cy - 2), px(cx - 8), px(cy + 16));
        dc.drawLine(px(cx - 8), px(cy + 16), px(cx + 28), px(cy - 18));
        dc.setPenWidth(1);
    }

    private function drawRimArc(dc as Dc, from, to, color, pen) as Void {
        var start = (RIM_START - RIM_SWEEP * from).toNumber();
        var end = (RIM_START - RIM_SWEEP * to).toNumber();
        if (start == end) {
            return; // equal angles would draw a full circle
        }
        dc.setColor(color, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(pen));
        dc.drawArc(px(195), px(195), px(RIM_RADIUS), Graphics.ARC_CLOCKWISE,
            (start + 360) % 360, (end + 360) % 360);
        dc.setPenWidth(1);
    }

    private function drawRimTick(dc as Dc, fraction) as Void {
        var degrees = RIM_START - RIM_SWEEP * fraction;
        dc.setColor(WHITE, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(5));
        dc.drawLine(
            px(polarX(195, RIM_RADIUS - 15, degrees)),
            px(polarY(195, RIM_RADIUS - 15, degrees)),
            px(polarX(195, RIM_RADIUS + 13, degrees)),
            px(polarY(195, RIM_RADIUS + 13, degrees)));
        dc.setPenWidth(1);
    }

    // ---- Consistency ring (time in zone) ---------------------------------

    private function drawConsistencyRing(dc as Dc, cx, cy, percent) as Void {
        var available = percent != null && percent >= 0 && percent <= 100;
        var radius = 70;

        dc.setPenWidth(px(10));
        if (!available) {
            dc.setColor(TRACK, Graphics.COLOR_TRANSPARENT);
            for (var a = 0; a < 360; a += 30) {
                dc.drawArc(px(cx), px(cy), px(radius),
                    Graphics.ARC_COUNTER_CLOCKWISE, a, a + 16);
            }
            dc.setPenWidth(1);
            return;
        }

        dc.setColor(GREEN_DIM, Graphics.COLOR_TRANSPARENT);
        dc.drawCircle(px(cx), px(cy), px(radius));

        dc.setColor(GREEN, Graphics.COLOR_TRANSPARENT);
        var sweep = (percent * 360) / 100;
        if (sweep >= 360) {
            dc.drawCircle(px(cx), px(cy), px(radius));
        } else if (sweep > 0) {
            dc.drawArc(px(cx), px(cy), px(radius),
                Graphics.ARC_CLOCKWISE, 90, (450 - sweep) % 360);
        }

        // Quarter notches make low, middling and high easier to tell apart.
        dc.setColor(Graphics.COLOR_BLACK, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(5));
        for (var d = 0; d < 360; d += 90) {
            dc.drawLine(
                px(polarX(cx, radius - 8, d)), px(polarY(cy, radius - 8, d)),
                px(polarX(cx, radius + 8, d)), px(polarY(cy, radius + 8, d)));
        }
        dc.setPenWidth(1);
    }

    // ---- Heart rate ------------------------------------------------------

    private function drawHeart(dc as Dc, cx, cy, heartRate, recording) as Void {
        if (heartRate == null) {
            drawDashedHeart(dc, heartPoints(cx, cy, 2.4));
            return;
        }

        // Ring tempo follows the measured rate. It is not an ECG and is not
        // synchronised to individual heartbeats.
        var size = 2.4;
        if (recording) {
            drawPulseRing(dc, cx, cy, _pulsePhase);
            if (_pulsePhase < 0.3) {
                size = 2.55;
            }
        }

        dc.setColor(RED, Graphics.COLOR_TRANSPARENT);
        dc.fillPolygon(heartPoints(cx, cy, size));

        if (recording && _heartTrend != null) {
            drawTrendArrow(dc, cx, cy + 60, _heartTrend);
        }
    }

    private function drawPulseRing(dc as Dc, cx, cy, phase) as Void {
        var color = RED;
        var pen = 6;
        if (phase > 0.66) {
            color = RED_DIM;
            pen = 2;
        } else if (phase > 0.33) {
            color = RED_MID;
            pen = 4;
        }

        dc.setColor(color, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(pen));
        dc.drawArc(px(cx), px(cy), px(50 + 10 * phase),
            Graphics.ARC_CLOCKWISE, 225, 315);
        dc.setPenWidth(1);
    }

    // Angled up = rising, flat = stable, angled down = falling.
    private function drawTrendArrow(dc as Dc, cx, cy, trend) as Void {
        var ux = (trend == TREND_STABLE) ? 1.0 : 0.82;
        var uy = -0.57 * trend;
        var tipX = cx + 22 * ux;
        var tipY = cy + 22 * uy;
        var baseX = cx + 4 * ux;
        var baseY = cy + 4 * uy;

        dc.setColor(RED, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(7));
        dc.drawLine(px(cx - 20 * ux), px(cy - 20 * uy), px(baseX), px(baseY));
        dc.setPenWidth(1);
        dc.fillPolygon([
            [px(tipX), px(tipY)],
            [px(baseX - 12 * uy), px(baseY + 12 * ux)],
            [px(baseX + 12 * uy), px(baseY - 12 * ux)]
        ]);
    }

    private function heartPoints(cx, cy, size) {
        var count = 48;
        var points = new [count];

        for (var i = 0; i < count; i++) {
            var t = (i * 2 * Math.PI) / count;
            var s = Math.sin(t);
            var x = 16 * s * s * s;
            var y = 13 * Math.cos(t) - 5 * Math.cos(2 * t)
                - 2 * Math.cos(3 * t) - Math.cos(4 * t);
            points[i] = [px(cx + x * size), px(cy - (y + 2.5) * size)];
        }
        return points;
    }

    private function drawDashedHeart(dc as Dc, points) as Void {
        dc.setColor(GREY, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(5));

        var count = points.size();
        for (var i = 0; i < count; i++) {
            if (i % 4 < 2) {
                var a = points[i];
                var b = points[(i + 1) % count];
                dc.drawLine(a[0], a[1], b[0], b[1]);
            }
        }
        dc.setPenWidth(1);
    }

    // ---- Speed -----------------------------------------------------------

    private function drawSpeed(dc as Dc, cx, cy, speed, average) as Void {
        var available = speed != null && average != null;
        var radius = 42;

        dc.setPenWidth(px(9));
        dc.setColor(TRACK, Graphics.COLOR_TRANSPARENT);
        if (available) {
            dc.drawArc(px(cx), px(cy), px(radius), Graphics.ARC_CLOCKWISE, 180, 0);
        } else {
            for (var a = 0; a < 180; a += 36) {
                dc.drawArc(px(cx), px(cy), px(radius),
                    Graphics.ARC_COUNTER_CLOCKWISE, a, a + 22);
            }
        }

        var delta = 0.0;
        var degrees = 90;
        if (available) {
            delta = (speed - average).toFloat() / average;
            var fraction = clamp(0.5 + delta / (SPEED_FULL_SCALE * 2));
            degrees = (180 - 180 * fraction).toNumber();

            dc.setColor(PURPLE, Graphics.COLOR_TRANSPARENT);
            if (degrees < 90) {
                dc.drawArc(px(cx), px(cy), px(radius),
                    Graphics.ARC_CLOCKWISE, 90, degrees);
            } else if (degrees > 90) {
                dc.drawArc(px(cx), px(cy), px(radius),
                    Graphics.ARC_COUNTER_CLOCKWISE, 90, degrees);
            }
        }

        // Centre mark: the recent average.
        dc.setColor(available ? WHITE : GREY, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(4));
        dc.drawLine(px(cx), px(cy - radius - 9), px(cx), px(cy - radius + 7));

        if (!available) {
            dc.setPenWidth(1);
            dc.setColor(GREY, Graphics.COLOR_TRANSPARENT);
            dc.fillCircle(px(cx), px(cy), px(9));
            return;
        }

        dc.setColor(PURPLE, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(7));
        dc.drawLine(px(cx), px(cy),
            px(polarX(cx, 30, degrees)), px(polarY(cy, 30, degrees)));
        dc.setPenWidth(1);
        dc.fillCircle(px(cx), px(cy), px(10));

        drawSpeedChange(dc, cx, cy + 36, delta);
    }

    // Chevrons right = faster, left = slower, two bars = level.
    private function drawSpeedChange(dc as Dc, cx, cy, delta) as Void {
        var size = delta < 0 ? -delta : delta;
        if (size <= SPEED_LEVEL_BAND) {
            dc.setColor(PURPLE, Graphics.COLOR_TRANSPARENT);
            dc.fillRectangle(px(cx - 13), px(cy - 8), px(26), px(6));
            dc.fillRectangle(px(cx - 13), px(cy + 3), px(26), px(6));
            return;
        }

        var direction = delta > 0 ? 1 : -1;
        if (size > SPEED_STRONG_BAND) {
            drawChevron(dc, cx - 9, cy, direction, 0, 13, PURPLE, 7);
            drawChevron(dc, cx + 9, cy, direction, 0, 13, PURPLE, 7);
        } else {
            drawChevron(dc, cx, cy, direction, 0, 13, PURPLE, 7);
        }
    }

    // ---- Shared parts ----------------------------------------------------

    // A chevron pointing along (dx, dy), one of the four axis directions.
    private function drawChevron(dc as Dc, cx, cy, dx, dy, half, color, pen) as Void {
        var tipX = cx + dx * half / 2;
        var tipY = cy + dy * half / 2;
        var backX = cx - dx * half / 2;
        var backY = cy - dy * half / 2;

        dc.setColor(color, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(pen));
        dc.drawLine(px(backX - dy * half), px(backY - dx * half), px(tipX), px(tipY));
        dc.drawLine(px(tipX), px(tipY), px(backX + dy * half), px(backY + dx * half));
        dc.setPenWidth(1);
        // Round off the joint so the chevron has a solid, pointed tip.
        dc.fillCircle(px(tipX), px(tipY), px(pen / 2.0));
    }

    private function polarX(cx, radius, degrees) {
        return cx + radius * Math.cos(degrees * Math.PI / 180);
    }

    private function polarY(cy, radius, degrees) {
        return cy - radius * Math.sin(degrees * Math.PI / 180);
    }

    // ---- Activity states -------------------------------------------------

    private function drawPauseGlyph(dc as Dc) as Void {
        dc.setColor(WHITE, Graphics.COLOR_TRANSPARENT);
        dc.fillRectangle(px(182), px(338), px(9), px(28));
        dc.fillRectangle(px(199), px(338), px(9), px(28));
    }

    private function drawStopGlyph(dc as Dc) as Void {
        dc.setColor(WHITE, Graphics.COLOR_TRANSPARENT);
        dc.fillRectangle(px(183), px(340), px(24), px(24));
    }

    // Feedback-hidden window: a closed eye, with no performance information.
    private function drawHiddenEye(dc as Dc) as Void {
        dc.setColor(GREY, Graphics.COLOR_TRANSPARENT);
        dc.setPenWidth(px(9));
        dc.drawArc(px(195), px(140), px(80),
            Graphics.ARC_COUNTER_CLOCKWISE, 225, 315);
        dc.drawLine(px(148), px(205), px(132), px(225));
        dc.drawLine(px(195), px(220), px(195), px(246));
        dc.drawLine(px(242), px(205), px(258), px(225));
        dc.setPenWidth(1);
    }

    // ---- Helpers ---------------------------------------------------------

    private function clamp(fraction) {
        if (fraction < 0.0) { return 0.0; }
        if (fraction > 1.0) { return 1.0; }
        return fraction;
    }

    // Design units to screen pixels.
    private function px(value) as Number {
        return Math.round(value * _scale).toNumber();
    }
}
