import Toybox.System;

module ReleaseLogger {
    function debug(message) {
        if (BuildConfig.DEBUG_ENABLED) {
            System.println(message);
        }
    }
}
