import Toybox.Lang;
import Toybox.System;
import Toybox.WatchUi;

class SettingsMenuDelegate extends WatchUi.BehaviorDelegate {

    private var _view as SettingsView;

    function initialize(view as SettingsView) {
        BehaviorDelegate.initialize();
        _view = view;
    }

    // BACK button
    function onBack() as Boolean {
        WatchUi.popView(WatchUi.SLIDE_DOWN);
        return true;
    }

    // DOWN button
    function onNextPage() as Boolean {
        _view.moveSelectionDown();
        return true;
    }

    // UP button
    function onPreviousPage() as Boolean {
        _view.moveSelectionUp();
        return true;
    }

    // START button
    function onSelect() as Boolean {

        var selected = _view.getSelectedIndex();

        switch (selected) {

            case 0:
                WatchUi.pushView(
                    new CadenceTargetView(),
                    new CadenceTargetDelegate(),
                    WatchUi.SLIDE_UP
                );
                break;

            case 1:
                var profileDelegate =
                    new ProfileSettingsMenuDelegate();

                profileDelegate.pushProfileMenu();
                break;

            case 2:
                WatchUi.pushView(
                    new FeedbackSummaryView(true),
                    new PostFeedbackSummaryDelegate(),
                    WatchUi.SLIDE_UP
                );
                break;

            case 3:
                var chartDelegate =
                    new BarChartSettingsMenuDelegate();

                chartDelegate.pushBarChartMenu();
                break;

            case 4:
                var summary = new SummarySettingsMenuView();
                summary.openConfirmScreen();

                WatchUi.pushView(
                    summary,
                    new SummarySettingsMenuDelegate(summary),
                    WatchUi.SLIDE_UP
                );
                break;

            case 5:
                var resetView = new ResetSettingsView();
                resetView.openConfirmScreen();

                WatchUi.pushView(
                    resetView,
                    new ResetSettingsDelegate(resetView),
                    WatchUi.SLIDE_UP
                );
                break;
        }

        return true;
    }
}
