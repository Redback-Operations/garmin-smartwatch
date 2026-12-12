import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;
import Toybox.Application;

class BarChartSettingsMenuDelegate extends WatchUi.BehaviorDelegate {

    function initialize() {
        BehaviorDelegate.initialize();
    }

    // Handles the BACK button
    function onBack() as Boolean{
        ReleaseLogger.debug("Back pressed: Returning to previous view");

        WatchUi.popView(WatchUi.SLIDE_DOWN);
        return true;
    }

    // Handles the SELECT/START button (or screen tap)
    function onSelect() as Boolean {
        ReleaseLogger.debug("Select button pressed: Opening Bar chart settings");

        pushBarChartMenu();
        return true;
    }






    function pushBarChartMenu() as Void{
        //creates the secondary menu and sets title
        var barChartMenu = new WatchUi.Menu2({
            :title => "Current Duration"
        });

        //creates the new menu items
        barChartMenu.addItem(new WatchUi.MenuItem("15 Minutes", null, :minutes_15, null));
        barChartMenu.addItem(new WatchUi.MenuItem("30 Minutes", null, :minutes_30, null));
        barChartMenu.addItem(new WatchUi.MenuItem("1 Hours", null, :minutes_60, null));
        barChartMenu.addItem(new WatchUi.MenuItem("2 Hours", null, :minutes_120, null));

        //pushes the view to the screen with the relevant delegate
        WatchUi.pushView(barChartMenu, new SelectBarChartSettingsDelegate(barChartMenu), WatchUi.SLIDE_LEFT);

    }

}
