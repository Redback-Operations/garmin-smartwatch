
import Toybox.Lang;
import Toybox.WatchUi;
import Toybox.System;
import Toybox.Timer;

class SimpleViewDelegate extends WatchUi.BehaviorDelegate {

    private var _initTime = null;
    private var _menuActive = false;

    // button timing variables
    private var _lastUpReleaseTime = 0;
    private var _doubleClickThreshold = 600;
    private var _longPressThreshold = 800;

    // Timer variables
    private var _longPressTimer = null;
    private var _handledLongPress = false;

    // Timer variables for BACK button
    private var _backLongPressTimer = null;
    private var _handledBackLongPress = false;

    // Ignore releases that originated in a screen which has just been popped.
    private var _escPressed = false;
    private var _downPressed = false;

    function initialize() {
        BehaviorDelegate.initialize();
        _initTime = getTimeMs();
    }

    function getTimeMs() as Number {
        return System.getTimer();
    }

    function onMenu() as Boolean {
        _lastUpReleaseTime = 0;
        return true;
    }

    function onSelect() as Boolean {
        ReleaseLogger.debug("[DEBUG] onSelect called, menuActive=" + _menuActive);

        if (_initTime != null && (getTimeMs() - _initTime) < 1000) {
            ReleaseLogger.debug("[DEBUG] Ignoring onSelect during initialization");
            return false;
        }

        if (_menuActive) {
            ReleaseLogger.debug("[DEBUG] Menu active, letting menu delegate handle it");
            return false;
        }

        ReleaseLogger.debug("[DEBUG] Handling START/STOP button press");
        return handleStartStopButton();
    }

    function handleStartStopButton() as Boolean {
        var app = getApp();

        if (app.isIdle()) {
            var view = new StartConfirmView();
            WatchUi.pushView(view, new StartConfirmViewDelegate(view), WatchUi.SLIDE_UP);
            WatchUi.requestUpdate();
        }
        else if (app.isRecording()) {
            _menuActive = true;
            showActivityControlMenu();
        }
        else if (app.isPaused()) {
            _menuActive = true;
            showPausedControlMenu();
        }
        else if (app.isStopped()) {
            _menuActive = true;
            showSaveDiscardMenu();
        }

        return true;
    }

    function onKey(keyEvent as WatchUi.KeyEvent) as Boolean {
        if (keyEvent.getKey() == WatchUi.KEY_ESC) {
            return true;
        }
        return BehaviorDelegate.onKey(keyEvent);
    }

    function onKeyPressed(keyEvent as WatchUi.KeyEvent) as Boolean {
        var key = keyEvent.getKey();

        if (key == WatchUi.KEY_UP) {
            _handledLongPress = false;
            stopLongPressTimer();

            _longPressTimer = new Timer.Timer();
            _longPressTimer.start(method(:triggerLongPress), _longPressThreshold, false);
            return true;
        }

        if (key == WatchUi.KEY_DOWN) {
            _downPressed = true;
            return true;
        }

        if (key == WatchUi.KEY_ESC) {
            _escPressed = true;
            _handledBackLongPress = false;

            stopBackLongPressTimer();

            if (_backLongPressTimer == null) {
                _backLongPressTimer = new Timer.Timer();
            }

            _backLongPressTimer.start(
                method(:triggerBackLongPress),
                _longPressThreshold,
                false
            );

            return true;
        }

        return false;
    }

    function triggerBackLongPress() as Void {
        _handledBackLongPress = true;
        _escPressed = false;

        var app = getApp();

        if (!app.isIdle()) {
            ReleaseLogger.debug("[FEEDBACK] Finish the current run before changing mode");
            return;
        }

        var enabled = app.toggleFeedbackMode();

        ReleaseLogger.debug(
            "[UI] Long BACK press - Feedback Mode " +
            (enabled ? "ON" : "OFF")
        );

        openFeedbackMode();
    }

    function triggerLongPress() as Void {
        _longPressTimer = null;
        ReleaseLogger.debug("[DEBUG] Long press UP detected (Live) -> Settings");
        _handledLongPress = true;
        _lastUpReleaseTime = 0;
        pushSettingsView();
    }

    function onKeyReleased(keyEvent as WatchUi.KeyEvent) as Boolean {
        var key = keyEvent.getKey();
        var currentTime = getTimeMs();

        if (key == WatchUi.KEY_UP) {
            stopLongPressTimer();

            if (_handledLongPress) {
                _handledLongPress = false;
                return true;
            }

            if (_lastUpReleaseTime != 0 &&
                (currentTime - _lastUpReleaseTime) < _doubleClickThreshold) {

                ReleaseLogger.debug("[DEBUG] Double click UP detected -> Vibration Toggle");
                toggleVibration();
                _lastUpReleaseTime = 0;
                return true;
            }

            ReleaseLogger.debug("[DEBUG] Single click UP -> Waiting for double...");
            _lastUpReleaseTime = currentTime;
            return true;
        }

        if (key == WatchUi.KEY_ESC) {
            stopBackLongPressTimer();

            if (!_escPressed && !_handledBackLongPress) {
                return true;
            }

            _escPressed = false;

            if (_handledBackLongPress) {
                _handledBackLongPress = false;
                return true;
            }

            return handleShortBack();
        }

        if (key == WatchUi.KEY_DOWN) {
            if (!_downPressed) {
                return true;
            }

            _downPressed = false;

            var app = getApp();

            if (app.isFeedbackHidden()) {
                ReleaseLogger.debug("[FEEDBACK] DOWN ignored while feedback is hidden");
                WatchUi.requestUpdate();
                return true;
            }

            ReleaseLogger.debug("[UI] DOWN pressed - opening text-free cadence display");

            WatchUi.pushView(
                new TextFreeCadenceView(),
                new CadenceQualityDelegate(),
                WatchUi.SLIDE_DOWN
            );

            return true;
        }

        return false;
    }

    function toggleVibration() as Void {
        var app = getApp();

        var enabled = app.getVibrationEnabled();
        var newEnabled = !enabled;

        app.setVibrationEnabled(newEnabled);

        var statusText = newEnabled ? "Vibration ON" : "Vibration OFF";

        ReleaseLogger.debug("[UI] " + statusText);
        WatchUi.requestUpdate();

        WatchUi.pushView(
            new VibrationView(newEnabled),
            new WatchUi.BehaviorDelegate(),
            WatchUi.SLIDE_UP
        );
    }

    function stopLongPressTimer() as Void {
        if (_longPressTimer != null) {
            _longPressTimer.stop();
            _longPressTimer = null;
        }
    }

    function stopBackLongPressTimer() as Void {
        if (_backLongPressTimer != null) {
            _backLongPressTimer.stop();
        }
    }

    function openFeedbackMode() as Void {
        WatchUi.pushView(
            new FeedbackModeView(),
            new WatchUi.BehaviorDelegate(),
            WatchUi.SLIDE_UP
        );
    }

    function onSwipe(event as WatchUi.SwipeEvent) as Boolean {
        var direction = event.getDirection();

        if (direction == WatchUi.SWIPE_UP ||
            direction == WatchUi.SWIPE_DOWN) {

            if (getApp().isFeedbackHidden()) {
                ReleaseLogger.debug("[FEEDBACK] Swipe ignored while feedback is hidden");
                WatchUi.requestUpdate();
                return true;
            }

            ReleaseLogger.debug("[UI] Vertical swipe - opening text-free cadence display");

            WatchUi.pushView(
                new TextFreeCadenceView(),
                new CadenceQualityDelegate(),
                direction == WatchUi.SWIPE_UP ? WatchUi.SLIDE_UP : WatchUi.SLIDE_DOWN
            );

            return true;
        }

        return false;
    }

    function showActivityControlMenu() as Void {
        var menu = new WatchUi.Menu2({ :title => "Activity" });

        menu.addItem(new WatchUi.MenuItem("Resume", "Continue", :resume_activity, null));
        menu.addItem(new WatchUi.MenuItem("Pause", "Pause activity", :pause_activity, null));
        menu.addItem(new WatchUi.MenuItem("Stop", "Stop activity", :stop_activity, null));

        WatchUi.pushView(menu, new ActivityControlMenuDelegate(self), WatchUi.SLIDE_UP);
    }

    function showPausedControlMenu() as Void {
        var menu = new WatchUi.Menu2({ :title => "Activity Paused" });

        menu.addItem(new WatchUi.MenuItem("Resume", "Continue", :resume_activity, null));
        menu.addItem(new WatchUi.MenuItem("Stop", "Stop activity", :stop_activity, null));

        WatchUi.pushView(menu, new ActivityControlMenuDelegate(self), WatchUi.SLIDE_UP);
    }

    function showSaveDiscardMenu() as Void {
        var menu = new WatchUi.Menu2({ :title => "Save Activity?" });

        menu.addItem(new WatchUi.MenuItem("Save", "Save session", :save_session, null));
        menu.addItem(new WatchUi.MenuItem("Discard", "Discard session", :discard_session, null));

        WatchUi.pushView(menu, new SaveDiscardMenuDelegate(self), WatchUi.SLIDE_UP);
    }

    function pushSettingsView() as Void {
        var settingsView = new SettingsView();

        WatchUi.pushView(
            settingsView,
            new SettingsMenuDelegate(settingsView),
            WatchUi.SLIDE_UP
        );
    }

    function setMenuActive(active as Boolean) as Void {
        _menuActive = active;
        ReleaseLogger.debug("[DEBUG] Menu active state set to: " + active);
    }

    function handleShortBack() as Boolean {
        var app = getApp();

        if (app.isRecording() || app.isPaused() || app.isStopped()) {
            ReleaseLogger.debug("[UI] Finish or discard current session first");
            return true;
        }

        ReleaseLogger.debug("[UI] Short BACK at idle - exiting app");
        System.exit();
        return true;
    }

    function onBack() as Boolean {
        var app = getApp();

        if (app.isRecording() || app.isPaused() || app.isStopped()) {
            ReleaseLogger.debug("[UI] Finish or discard current session first");
            return true;
        }

        return false;
    }
}

class ActivityControlMenuDelegate extends WatchUi.Menu2InputDelegate {

    private var _parentDelegate;

    function initialize(parentDelegate) {
        Menu2InputDelegate.initialize();
        _parentDelegate = parentDelegate;
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        var id = item.getId();
        var app = getApp();

        ReleaseLogger.debug("[DEBUG] Menu item selected: " + id);

        if (id == :pause_activity) {
            if (!app.pauseRecording()) {
                System.println("[UI] Activity could not be paused; keeping control menu open");
                WatchUi.requestUpdate();
                return;
            }

            ReleaseLogger.debug("[UI] Activity paused");
            _parentDelegate.setMenuActive(false);
            WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
            WatchUi.requestUpdate();

        } else if (id == :resume_activity) {
            if (app.isPaused()) {
                if (!app.resumeRecording()) {
                    System.println("[UI] Activity could not be resumed; keeping control menu open");
                    WatchUi.requestUpdate();
                    return;
                }

                ReleaseLogger.debug("[UI] Activity resumed");
            }

            _parentDelegate.setMenuActive(false);
            WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
            WatchUi.requestUpdate();

        } else if (id == :stop_activity) {
            if (!app.stopRecording()) {
                System.println("[UI] Activity could not be stopped; keeping control menu open");
                WatchUi.requestUpdate();
                return;
            }

            ReleaseLogger.debug("[UI] Activity stopped");
            WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
            _parentDelegate.setMenuActive(false);

            var menu = new WatchUi.Menu2({ :title => "Save Activity?" });

            menu.addItem(new WatchUi.MenuItem("Save", "Save session", :save_session, null));
            menu.addItem(new WatchUi.MenuItem("Discard", "Discard session", :discard_session, null));

            WatchUi.pushView(menu, new SaveDiscardMenuDelegate(_parentDelegate), WatchUi.SLIDE_UP);
        }
    }

    function onBack() as Void {
        _parentDelegate.setMenuActive(false);
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
    }
}

class SaveDiscardMenuDelegate extends WatchUi.Menu2InputDelegate {

    private var _parentDelegate;

    function initialize(parentDelegate) {
        Menu2InputDelegate.initialize();
        _parentDelegate = parentDelegate;
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        var id = item.getId();
        var app = getApp();

        ReleaseLogger.debug("[DEBUG] Save/Discard selected: " + id);

        if (id == :save_session) {
            if (!app.saveSession()) {
                System.println("[UI] Activity was not saved; staying on Save/Discard screen");
                WatchUi.requestUpdate();
                return;
            }

            ReleaseLogger.debug("[UI] Activity saved");
            _parentDelegate.setMenuActive(false);

            if (app.getSummaryEnabled()) {
                if (app.hasFeedbackSummaryData()) {
                    WatchUi.switchToView(
                        new FeedbackSummaryView(false),
                        new FeedbackSummaryDelegate(),
                        WatchUi.SLIDE_UP
                    );
                } else {
                    WatchUi.switchToView(
                        new SummaryView(),
                        new SummaryViewDelegate(),
                        WatchUi.SLIDE_UP
                    );
                }
            } else {
                ReleaseLogger.debug("[UI] Summary screen skipped by user preference");
                app.resetSession();
                WatchUi.popView(WatchUi.SLIDE_DOWN);
            }

        } else if (id == :discard_session) {
            if (!app.discardSession()) {
                System.println("[UI] Activity could not be discarded; staying on Save/Discard screen");
                WatchUi.requestUpdate();
                return;
            }

            ReleaseLogger.debug("[UI] Activity discarded");
            _parentDelegate.setMenuActive(false);

            var confirmationMenu = new WatchUi.Menu2({ :title => "Activity Discarded" });

            confirmationMenu.addItem(new WatchUi.MenuItem("Done", null, :done, null));

            WatchUi.pushView(
                confirmationMenu,
                new ConfirmationDelegate(_parentDelegate),
                WatchUi.SLIDE_IMMEDIATE
            );
        }

        WatchUi.requestUpdate();
    }

    function onBack() as Void {
        // Intentionally blank so they have to choose Save or Discard
    }
}

class ConfirmationDelegate extends WatchUi.Menu2InputDelegate {

    private var _parentDelegate;

    function initialize(parentDelegate) {
        Menu2InputDelegate.initialize();
        _parentDelegate = parentDelegate;
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        _parentDelegate.setMenuActive(false);
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
    }

    function onBack() as Void {
        _parentDelegate.setMenuActive(false);
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
    }
}

class CustomBackMenuDelegate extends WatchUi.Menu2InputDelegate {

    private var _parentDelegate;

    function initialize(parentDelegate) {
        Menu2InputDelegate.initialize();
        _parentDelegate = parentDelegate;
    }

    function onSelect(item as WatchUi.MenuItem) as Void {
        var id = item.getId();

        ReleaseLogger.debug("[DEBUG] Custom back menu item selected: " + id);

        if (id == :custom_opt_1) {
            // Add action code for Option 1 here
        } else if (id == :custom_opt_2) {
            // Add action code for Option 2 here
        }
    }

    function onBack() as Void {
        _parentDelegate.setMenuActive(false);
        WatchUi.popView(WatchUi.SLIDE_IMMEDIATE);
    }
}
