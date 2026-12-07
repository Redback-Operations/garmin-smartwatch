import Toybox.Lang;
import Toybox.WatchUi;

class SummarySettingsMenuDelegate extends WatchUi.BehaviorDelegate {

    private var _view;

    function initialize(view) {
        BehaviorDelegate.initialize();
        _view = view;
    }

    function onSelect() {
        _view.selectCurrentOption();
        return true;
    }

    function onTap(evt) {
        _view.selectCurrentOption();
        return true;
    }

    function onNextPage() {
        _view.moveSelectionDown();
        return true;
    }

    function onPreviousPage() {
        _view.moveSelectionUp();
        return true;
    }

    function onBack() {
        _view.handleBack();
        return true;
    }

    function onKey(keyEvent) {
        var key = keyEvent.getKey();

        if (key == WatchUi.KEY_UP) {
            _view.moveSelectionUp();
            return true;
        }

        if (key == WatchUi.KEY_DOWN) {
            _view.moveSelectionDown();
            return true;
        }

        if (key == WatchUi.KEY_ENTER ||
            key == WatchUi.KEY_START ||
            key == WatchUi.KEY_MENU) {

            _view.selectCurrentOption();
            return true;
        }

        return false;
    }
}
