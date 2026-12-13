import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;
import Toybox.Application;

class WorkOutSummarySettingsViewDelegate extends WatchUi.BehaviorDelegate { 

    function initialize() {
        BehaviorDelegate.initialize();
    }

    function onBack() {
        ReleaseLogger.debug("Back pressed: Returning to main view");
        
        WatchUi.popView(WatchUi.SLIDE_DOWN);

        return true;
    }

    function onSelect() {
        ReleaseLogger.debug("Select/Tap pressed: Vibrations Enabled");

        var app = Application.getApp() as GarminApp;


        app.setVibrationEnabled(true);
        app.triggerHapticFeedback();
        return true;
    }

}


