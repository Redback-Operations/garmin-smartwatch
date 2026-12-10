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
        // Full Reset of button states to prevent bugs if they open the menu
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

    // Consume the physical BACK key here so the long-press timer gets a chance
    // to fire. Other keys retain the platform's normal behavior mapping.
    function onKey(keyEvent as WatchUi.KeyEvent) as Boolean {
        if (keyEvent.getKey() == WatchUi.KEY_ESC) {
            return true;
        }
        return BehaviorDelegate.onKey(keyEvent);
    }

    function onKeyPressed(keyEvent as WatchUi.KeyEvent) as Boolean {
        var key = keyEvent.getKey();

        if (key == WatchUi.KEY_UP) {
            // 1. Reset the flag
            _handledLongPress = false;

            // A repeated physical key event must not leak the previous timer.
            stopLongPressTimer();

            // 2. Start the stopwatch timer
            _longPressTimer = new Timer.Timer();
            _longPressTimer.start(method(:triggerLongPress), _longPressThreshold, false); 
            return true;
        }

        if (key == WatchUi.KEY_DOWN) {
            _downPressed = true;
            return true;
        }

        if (key == WatchUi.KEY_ESC){
            _escPressed = true;
            _handledBackLongPress = false;

            stopBackLongPressTimer();
            if (_backLongPressTimer == null) {
                _backLongPressTimer = new Timer.Timer();
            }
            // Match the existing UP-button long-press duration.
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

    // This function fires instantly while the button is still held down
    function triggerLongPress() as Void {
        _longPressTimer = null;
        ReleaseLogger.debug("[DEBUG] Long press UP detected (Live) -> Settings");
        _handledLongPress = true; // Tell onKeyReleased to ignore the upcoming release
        _lastUpReleaseTime = 0;   // Reset double click math
        pushSettingsView();
    }

    function onKeyReleased(keyEvent as WatchUi.KeyEvent) as Boolean {
        var key = keyEvent.getKey();
        var currentTime = getTimeMs();

        //  HANDLE UP BUTTON
        if (key == WatchUi.KEY_UP) {
            
            // 1. Cancel the timer! If they let go before the threshold, stop it from firing.
            stopLongPressTimer();

            // 2. If the long press already triggered, do NOTHING on release.
            if (_handledLongPress) {
                _handledLongPress = false; // Reset for next time
                return true;
            }

            // is a short click after this

            // 3. IS IT A DOUBLE CLICK?
            if (_lastUpReleaseTime != 0 && (currentTime - _lastUpReleaseTime) < _doubleClickThreshold) {
                ReleaseLogger.debug("[DEBUG] Double click UP detected -> Vibration Toggle");
                toggleVibration();
                _lastUpReleaseTime = 0; 
                return true;
            }

            // 4. IT IS A SINGLE CLICK
            ReleaseLogger.debug("[DEBUG] Single click UP -> Waiting for double...");
            _lastUpReleaseTime = currentTime;
            return true;
        }

        //  HANDLE DOWN BUTTON
        if (key == WatchUi.KEY_ESC) {
            stopBackLongPressTimer();

            if (!_escPressed && !_handledBackLongPress) {
                return true;
            }
            _escPressed = false;

            // If the long press already triggered, do nothing on release.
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
                // The main view already owns the single hidden-feedback notice.
                // Do not open a second version of that screen.
                ReleaseLogger.debug("[FEEDBACK] DOWN ignored while feedback is hidden");
                WatchUi.requestUpdate();
                return true;
            }

            // Open the merged cadence-quality screen. Do not route back to
            // AdvancedView, which is the obsolete graph UI.
            ReleaseLogger.debug("[UI] DOWN pressed - opening cadence display");
            WatchUi.pushView(
                new CadenceQualityView(),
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

            ReleaseLogger.debug("[UI] Vertical swipe - opening cadence display");
            WatchUi.pushView(
                new CadenceQualityView(),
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
            //System.println("[UI] Session active - use Stop to exit");
           ReleaseLogger.debug("[UI] Finish or discard current session first");
           return true;
        }

        ReleaseLogger.debug("[UI] Short BACK at idle - exiting app");
        System.exit();
    }

    function onBack() as Boolean {
        var app = getApp();

        if (app.isRecording() || app.isPaused() || app.isStopped()) {
           ReleaseLogger.debug("[UI] Finish or discard current session first");
           return true;
        }

        // Non-key BACK input can use the platform's default exit behavior.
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
                    // Feedback performance is shown first; SELECT/BACK then
                    // continues to the existing complete workout summary.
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
                // Close the Save menu and return to the existing main screen.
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
            WatchUi.pushView(confirmationMenu, new ConfirmationDelegate(_parentDelegate), WatchUi.SLIDE_IMMEDIATE);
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
