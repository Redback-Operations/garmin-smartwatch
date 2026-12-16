import Toybox.Application;
import Toybox.Lang;
import Toybox.WatchUi;
import Toybox.Timer;
import Toybox.Activity;
import Toybox.ActivityRecording;
import Toybox.FitContributor;
import Toybox.Position;
import Toybox.System;
import Toybox.Application.Storage;

class GarminApp extends Application.AppBase {
    const MAX_BARS = 280;
    const DEFAULT_TARGET_CADENCE = 160;
    const MIN_TARGET_CADENCE = 120;
    const MAX_TARGET_CADENCE = 190;
    const MIN_CQ_SAMPLES = 30;
    const PACE_SPEED_BUFFER_SIZE = 5;
    const FEEDBACK_INITIAL_VISIBLE_SECONDS = 60;
    const FEEDBACK_HIDDEN_SECONDS = 30;
    const FEEDBACK_VISIBLE_SECONDS = 60;
    const FEEDBACK_HIDDEN_NOTICE_SECONDS = 4;
    const FEEDBACK_HELD_THRESHOLD_PERCENT = 70;
    const FEEDBACK_GRAPH_MAX_SAMPLES = 240;
    const FEEDBACK_GRAPH_SAMPLE_INTERVAL_SECONDS = 5;
    const FEEDBACK_GRAPH_MAX_EDGE_INTERVAL_SECONDS = 160;
    const DEBUG_MODE = BuildConfig.DEBUG_ENABLED;

    // Property keys for persistent storage
    const PROP_USER_HEIGHT = "userHeight";
    const PROP_USER_SPEED = "userSpeed";
    const PROP_USER_GENDER = "userGender";
    const PROP_EXPERIENCE_LVL = "experienceLvl";
    const PROP_CHART_DURATION = "chartDuration";
    const PROP_TARGET_CADENCE = "target_cad";
    const PROP_VIBRATION_ENABLED = "vibrationEnabled";
    const PROP_SUMMARY_ENABLED = "summaryEnabled";
    const PROP_FEEDBACK_MODE_ENABLED = "feedbackModeEnabled";
    const PROP_SAVED_FEEDBACK_AVAILABLE = "savedFeedbackAvailable";
    const PROP_SAVED_FEEDBACK_SCORE = "savedFeedbackScore";
    const PROP_SAVED_FEEDBACK_CADENCE = "savedFeedbackCadence";
    const PROP_SAVED_FEEDBACK_HIDDEN = "savedFeedbackHidden";
    const PROP_SAVED_FEEDBACK_TIME = "savedFeedbackTime";
    const PROP_SAVED_FEEDBACK_HEART_RATE = "savedFeedbackHeartRate";
    const PROP_SAVED_FEEDBACK_DISTANCE = "savedFeedbackDistance";
    const PROP_SAVED_FEEDBACK_TARGET_MIN = "savedFeedbackTargetMin";
    const PROP_SAVED_FEEDBACK_TARGET_MAX = "savedFeedbackTargetMax";
    const PROP_LAST_SUMMARY_AVAILABLE = "lastSummaryAvailable";
    const PROP_LAST_SUMMARY_DURATION = "lastSummaryDuration";
    const PROP_LAST_SUMMARY_AVG_CADENCE = "lastSummaryAvgCadence";
    const PROP_LAST_SUMMARY_CADENCE_SCORE = "lastSummaryCadenceScore";
    const PROP_LAST_SUMMARY_CALORIES = "lastSummaryCalories";

    var globalTimer;
    var activitySession; // Garmin activity recording session

    private var _fitTargetCadenceField = null;
    private var _fitFeedbackVisibleField = null;
    
    enum SessionState {
        IDLE,
        RECORDING,
        PAUSED,
        STOPPED
    }
    
    private var _sessionState as SessionState = IDLE;
    
    enum ChartDuration {
        FifteenminChart = 5,    // was 3
        ThirtyminChart = 10,    // was 6 
        OneHourChart = 20,      // was 13
        TwoHourChart = 40       // was 26
    }

    const CHART_ENUM_NAMES = {
        FifteenminChart => "15 Minutes",
        ThirtyminChart => "30 Minutes",
        OneHourChart => "1 Hour",
        TwoHourChart => "2 Hours"
    };
    //reset all settings

    enum ExperienceLevel {
        Beginner = 1.06,
        Intermediate = 1.04,
        Advanced = 1.02
    }

    enum GenderType {
        Male,
        Female,
        Other
    }

    var _userHeight = 170;
    var _userSpeed = 10.0;
    var _experienceLvl = 1.00;
    var _userGender = 0;
    var _chartDuration = ThirtyminChart as Number;
    private var _vibrationEnabled = true;
    private var _summaryEnabled = true;
    private var _feedbackModeEnabled = false;

    var _targetCadence = DEFAULT_TARGET_CADENCE;

    private var _cadenceHistory as Array<Float?> = new [MAX_BARS];
    private var _secondsSinceLastAlert = 0;
    private var _cadenceIndex = 0;
    private var _cadenceCount = 0;
    private var _validCadenceSampleCount = 0;

    // Most recent active-recording speed samples used by the main-screen pace.
    private var _paceSpeedSamples as Array<Float?> = new [PACE_SPEED_BUFFER_SIZE];
    private var _paceSpeedIndex = 0;
    private var _paceSpeedCount = 0;

    // Feedback-hidden mode uses active recording seconds, so pause time never
    // advances the schedule or affects the hidden-period score.
    private var _feedbackActiveSeconds = 0;
    private var _feedbackHiddenActive = false;
    private var _feedbackHiddenSampleCount = 0;
    private var _feedbackHiddenInRangeCount = 0;
    private var _feedbackCadenceLog as Array<Number?> = [];
    private var _feedbackHiddenLog as Array<Boolean> = [];
    private var _feedbackTimeLog as Array<Number> = [];
    private var _feedbackGraphInterval as Number = FEEDBACK_GRAPH_SAMPLE_INTERVAL_SECONDS;
     
    private var _cadenceBarAvg as Array<Float?> = new [_chartDuration];
    private var _cadenceAvgIndex = 0;
    private var _cadenceAvgCount = 0;
  
    private var _finalCQ = null;
    private var _missingCadenceCount = 0;
    private var _finalCQConfidence = null;
    private var _finalCQTrend = null;
    private var _cqHistory as Array<Number> = [];
    
    //private var _sessionStartTime = null;
    private var _sessionPausedTime = 0;
    private var _lastPauseTime = null;

    // Activity metrics captured when monitoring stops
    private var _sessionDuration = null; // milliseconds
    private var _sessionDistance = null; // meters
    private var _sessionAverageCadence = null; // Frozen session average in SPM
    
    // Whole-session cadence accumulation
    private var _sessionCadenceTotal = 0.0;
    private var _sessionCadenceSampleCount = 0;
    
    private var _sessionCalories = null; // kcal
    private var _avgHeartRate = null; // bpm
    private var _peakHeartRate = null; // bpm
    private var _linkedTemperature = "--";

    // GPS state for the current recording. Location events activate the device
    // positioning system; ActivityRecording then includes the enabled data in FIT.
    private var _gpsTrackingEnabled = false;
    private var _gpsQuality = Position.QUALITY_NOT_AVAILABLE;
    private var _lastPosition = null;

    function initialize() {
        AppBase.initialize();
        ReleaseLogger.debug("[INFO] App initialized");
        activitySession = null;
    }

    function onStart(state as Dictionary?) as Void {
        ReleaseLogger.debug("[INFO] App starting");
        //Logger.logMemoryStats("Startup");
        
        // Load saved settings from persistent storage
        loadSettings();
        
        globalTimer = new Timer.Timer();
        globalTimer.start(method(:updateCadenceBarAvg),1000,true);
    }

    function onStop(state as Dictionary?) as Void {
        ReleaseLogger.debug("[INFO] App stopping");

        stopGpsTracking();

        // Always complete the FIT session before the app exits. An unfinished
        // session can leave the recording resource locked on a physical watch.
        if (activitySession != null) {
            try {
                if (activitySession.isRecording() && !activitySession.stop()) {
                    System.println("[ERROR] Garmin rejected the activity stop during shutdown");
                }

                if (activitySession.save()) {
                    ReleaseLogger.debug("[INFO] Active activity saved during shutdown");
                } else {
                    System.println("[ERROR] Garmin rejected the shutdown save; discarding session");
                    activitySession.discard();
                }
            } catch (ex) {
                System.println("[ERROR] Activity shutdown cleanup failed: " + ex.getErrorMessage());
                try {
                    activitySession.discard();
                } catch (discardEx) {
                    System.println("[ERROR] Activity shutdown discard failed: " + discardEx.getErrorMessage());
                }
            }
            activitySession = null;
        }
        _fitTargetCadenceField = null;
        _fitFeedbackVisibleField = null;
        
        if(globalTimer != null){
            globalTimer.stop();
            globalTimer = null;
        }
        
        //Logger.logMemoryStats("Shutdown");
        saveSettings();
    }

    function startRecording() as Boolean {
        if (_sessionState != IDLE || activitySession != null) {
            ReleaseLogger.debug("[INFO] Cannot start - another session is active");
            return false;
        }

        ReleaseLogger.debug("[INFO] Starting activity session");

        // Enable positioning before starting the FIT session so location records
        // are available from the beginning of the activity.
        startGpsTracking();

        // Create and start Garmin activity session KEEP THIS DEPRECATED NAMING!! It makes it so when the app API level is reduced it will work.
        try {
            activitySession = ActivityRecording.createSession({
                :name => "Running",
                :sport => ActivityRecording.SPORT_RUNNING,
                :subSport => ActivityRecording.SUB_SPORT_GENERIC
            });

            if (activitySession != null) {
                _fitTargetCadenceField = activitySession.createField(
                    "target_cadence",
                    0,
                    FitContributor.DATA_TYPE_UINT16,
                    {
                        :mesgType => FitContributor.MESG_TYPE_RECORD,
                        :units => "spm"
                    }
                );

                _fitFeedbackVisibleField = activitySession.createField(
                    "feedback_visible",
                    1,
                    FitContributor.DATA_TYPE_UINT8,
                    {
                        :mesgType => FitContributor.MESG_TYPE_RECORD
                    }
                );
            }

            if (activitySession == null || !activitySession.start()) {
                System.println("[ERROR] Garmin rejected the activity start");
                cleanupFailedSession();
                stopGpsTracking();
                return false;
            }
        } catch (ex) {
            System.println("[ERROR] Activity start failed: " + ex.getErrorMessage());
            cleanupFailedSession();
            stopGpsTracking();
            return false;
        }

        ReleaseLogger.debug("[INFO] Garmin activity session started");

        ReleaseLogger.debug("[INFO] Haptic Feedback: HIGH");
        triggerHapticFeedback();

        // Reset cadence monitoring data
        _finalCQ = null;
        _finalCQConfidence = null;
        _finalCQTrend = null;
        _cqHistory = [];
        _cadenceCount = 0;
        _cadenceIndex = 0;
        _cadenceAvgCount = 0;
        _cadenceAvgIndex = 0;
        _missingCadenceCount = 0;
        _validCadenceSampleCount = 0;
        _secondsSinceLastAlert = 0;
        resetPaceSpeedBuffer();
        resetFeedbackSession();
        //_sessionStartTime = System.getTimer();
        _sessionPausedTime = 0;
        _lastPauseTime = null;
        _sessionDuration = null;
        _sessionDistance = null;
        _sessionAverageCadence = null;
        _sessionCadenceTotal = 0.0;
        _sessionCadenceSampleCount = 0;
        _sessionCalories = null;
        _avgHeartRate = null;
        _peakHeartRate = null;
        _linkedTemperature = "--";
        
        for (var i = 0; i < MAX_BARS; i++) {
            _cadenceHistory[i] = null;
        }
        for (var i = 0; i < _chartDuration; i++) {
            _cadenceBarAvg[i] = null;
        }

        _sessionState = RECORDING;
        ReleaseLogger.debug("[INFO] Starting cadence monitoring");
        return true;
    }

    function pauseRecording() as Boolean {
        if (_sessionState != RECORDING) {
            ReleaseLogger.debug("[INFO] Cannot pause - not recording");
            return false;
        }

        ReleaseLogger.debug("[INFO] Pausing activity session");
        
        // Pause Garmin activity session
        try {
            if (activitySession == null || !activitySession.isRecording() || !activitySession.stop()) {
                System.println("[ERROR] Garmin rejected the activity pause");
                return false;
            }
        } catch (ex) {
            System.println("[ERROR] Activity pause failed: " + ex.getErrorMessage());
            return false;
        }
        ReleaseLogger.debug("[INFO] Garmin activity session paused");
        
        _lastPauseTime = System.getTimer();
        _sessionState = PAUSED;
        return true;
    }

    function resumeRecording() as Boolean {
        if (_sessionState != PAUSED) {
            ReleaseLogger.debug("[INFO] Cannot resume - not paused");
            return false;
        }

        ReleaseLogger.debug("[INFO] Resuming activity session");
        
        // Resume Garmin activity session
        try {
            if (activitySession == null || activitySession.isRecording() || !activitySession.start()) {
                System.println("[ERROR] Garmin rejected the activity resume");
                return false;
            }
        } catch (ex) {
            System.println("[ERROR] Activity resume failed: " + ex.getErrorMessage());
            return false;
        }
        ReleaseLogger.debug("[INFO] Garmin activity session resumed");
        
        if (_lastPauseTime != null) {
            _sessionPausedTime += System.getTimer() - _lastPauseTime;
            _lastPauseTime = null;
        }
        
        _sessionState = RECORDING;
        return true;
    }

    function stopRecording() as Boolean {
        if (_sessionState == IDLE || _sessionState == STOPPED) {
            ReleaseLogger.debug("[INFO] No active session to stop");
            return false;
        }

        ReleaseLogger.debug("[INFO] Stopping activity session");

        // Activity.getActivityInfo() can be cleared as soon as Garmin stops the
        // recording. Freeze the final metrics for both workout and feedback
        // summaries while the session is still live.
        captureActivityMetrics();

        // Stop Garmin activity session (but don't save or discard yet)
        try {
            if (activitySession == null) {
                System.println("[ERROR] Cannot stop - activity session is missing");
                return false;
            }

            if (activitySession.isRecording() && !activitySession.stop()) {
                System.println("[ERROR] Garmin rejected the activity stop");
                return false;
            }
        } catch (ex) {
            System.println("[ERROR] Activity stop failed: " + ex.getErrorMessage());
            return false;
        }
        ReleaseLogger.debug("[INFO] Garmin activity session stopped");

        ReleaseLogger.debug("[INFO] Haptic Feedback: HIGH");
        triggerHapticFeedback();


        if (_sessionState == PAUSED && _lastPauseTime != null) {
            _sessionPausedTime += System.getTimer() - _lastPauseTime;
            _lastPauseTime = null;
        }

        stopGpsTracking();

        var cq = computeCadenceQualityScore();

        if (cq >= 0) {
            _finalCQ = cq;
            _finalCQConfidence = computeCQConfidence();
            _finalCQTrend = computeCQTrend();

            ReleaseLogger.debug(
                "[CADENCE QUALITY] Final CQ frozen at " +
                cq.format("%d") + "% (" +
                _finalCQTrend + ", " +
                _finalCQConfidence + " confidence)"
            );

            writeDiagnosticLog();
        }

        _sessionState = STOPPED;
        return true;
    }

    // function saveSession() as Void {
    //     if (_sessionState != STOPPED) {
    //         System.println("[INFO] Cannot save - session not stopped");
    //         return;
    //     }

    //     System.println("[INFO] Saving activity session");
        
    //     // Save Garmin activity session
    //     if (activitySession != null) {
    //         activitySession.save();
    //         System.println("[INFO] Garmin activity session saved to FIT file");
    //         activitySession = null;
    //     }
        
    //     var totalTime = 0;
    //     if (_sessionStartTime != null) {
    //         totalTime = System.getTimer() - _sessionStartTime - _sessionPausedTime;
    //     }
        
    //     System.println("===== SESSION SAVED =====");
    //     System.println("Duration: " + (totalTime / 1000).format("%d") + " seconds");
    //     System.println("Cadence samples: " + _cadenceCount.toString());
    //     System.println("Final CQ: " + (_finalCQ != null ? _finalCQ.format("%d") + "%" : "N/A"));
    //     System.println("========================");
        
    //     // resetSession();
    // }

    // function saveSession() as Void {

    // if (_sessionState != STOPPED) {
    //     System.println("[INFO] Cannot save - session not stopped");
    //     return;
    // }

    // System.println("[INFO] Saving activity session");
    
    // if (activitySession != null) {
    //     activitySession.save();
    //     activitySession = null;
    // }

    // // 🔥 STORE DATA HERE
    // if (_sessionStartTime != null) {
    //     _sessionDuration = System.getTimer() - _sessionStartTime - _sessionPausedTime;
    // }

    // // Distance & HR already captured in captureActivityMetrics()

    // System.println("[SAVE] Duration stored: " + _sessionDuration);
    // System.println("[SAVE] Distance stored: " + _sessionDistance);

    // // ❌ REMOVE RESET HERE
    // // resetSession();
    // }

        function saveSession() as Boolean {

            if (_sessionState != STOPPED) {
                ReleaseLogger.debug("[INFO] Cannot save - session not stopped");
                return false;
            }

            ReleaseLogger.debug("[INFO] Saving activity session");

            if (activitySession == null) {
                System.println("[ERROR] Cannot save - activity session is missing");
                return false;
            }

            // A failed save does not close the Garmin recording session. Keep the
            // reference and the Save/Discard screen so the user can retry or discard.
            var saved = false;
            try {
                saved = activitySession.save();
            } catch (ex) {
                System.println("[ERROR] Activity save exception: " + ex.getErrorMessage());
                return false;
            }

            if (!saved) {
                System.println("[ERROR] Garmin rejected the activity save");
                return false;
            }

            activitySession = null;
            _fitTargetCadenceField = null;
            _fitFeedbackVisibleField = null;

            // The settings summary is opened after resetSession(), when
            // Activity.getActivityInfo() no longer contains the completed run.
            // Persist a small snapshot only after Garmin confirms the save.
            persistLastWorkoutSummary();
            persistFeedbackSummary();

            // // STORE DATA
            // if (_sessionStartTime != null) {
            //     _sessionDuration = System.getTimer() - _sessionStartTime - _sessionPausedTime;
            // }
            if (_sessionDuration == null) {
            System.println("[WARN] No duration captured");
            }

            ReleaseLogger.debug("[SAVE] Duration stored: " + _sessionDuration);
            ReleaseLogger.debug("[SAVE] Distance stored: " + _sessionDistance);

           
           // resetSession();

            ReleaseLogger.debug("[INFO] Ready for summary view");
            return true;
        }



    function discardSession() as Boolean {
        if (_sessionState != STOPPED) {
            ReleaseLogger.debug("[INFO] Cannot discard - session not stopped");
            return false;
        }

        ReleaseLogger.debug("[INFO] Discarding activity session");
        
        // Discard Garmin activity session
        if (activitySession == null) {
            System.println("[ERROR] Cannot discard - activity session is missing");
            return false;
        }

        try {
            if (!activitySession.discard()) {
                System.println("[ERROR] Garmin rejected the activity discard");
                return false;
            }
        } catch (ex) {
            System.println("[ERROR] Activity discard failed: " + ex.getErrorMessage());
            return false;
        }

        ReleaseLogger.debug("[INFO] Garmin activity session discarded");
        activitySession = null;
        _fitTargetCadenceField = null;
        _fitFeedbackVisibleField = null;
        resetSession();
        return true;
    }

    // Best-effort cleanup used only after a recording session fails to start.
    // Never let cleanup replace the original failure with another exception.
    function cleanupFailedSession() as Void {
        _fitTargetCadenceField = null;
        _fitFeedbackVisibleField = null;
        if (activitySession == null) {
            return;
        }

        try {
            if (activitySession.isRecording()) {
                activitySession.stop();
            }
            activitySession.discard();
        } catch (ex) {
            System.println("[ERROR] Failed-session cleanup error: " + ex.getErrorMessage());
        }
        activitySession = null;
    }

    function resetSession() as Void {
        ReleaseLogger.debug("[INFO] Resetting session");

        stopGpsTracking();
        
        _sessionState = IDLE;
        _finalCQ = null;
        _finalCQConfidence = null;
        _finalCQTrend = null;
        _cqHistory = [];
        _cadenceCount = 0;
        _cadenceIndex = 0;
        _cadenceAvgCount = 0;
        _cadenceAvgIndex = 0;
        _missingCadenceCount = 0;
        _validCadenceSampleCount = 0;
        _secondsSinceLastAlert = 0;
        resetFeedbackSession();
        //_sessionStartTime = null;
        _sessionPausedTime = 0;
        _lastPauseTime = null;
        _sessionDuration = null;
        _sessionDistance = null;
        _sessionAverageCadence = null;
        _sessionCadenceTotal = 0.0;
        _sessionCadenceSampleCount = 0;
        _sessionCalories = null;
        _avgHeartRate = null;
        _peakHeartRate = null;
        _linkedTemperature = "--";
        
        for (var i = 0; i < MAX_BARS; i++) {
            _cadenceHistory[i] = null;
        }
        for (var i = 0; i < _chartDuration; i++) {
            _cadenceBarAvg[i] = null;
        }
    }

    function startGpsTracking() as Void {
        if (_gpsTrackingEnabled) {
            return;
        }

        _gpsQuality = Position.QUALITY_NOT_AVAILABLE;
        _lastPosition = null;

        try {
            Position.enableLocationEvents(
                Position.LOCATION_CONTINUOUS,
                method(:onPosition)
            );
            _gpsTrackingEnabled = true;
            ReleaseLogger.debug("[GPS] Location tracking enabled; waiting for fix");
        } catch (ex) {
            _gpsTrackingEnabled = false;
            System.println("[GPS] Unable to enable location tracking: " + ex.getErrorMessage());
        }
    }

    function stopGpsTracking() as Void {
        if (!_gpsTrackingEnabled) {
            return;
        }

        try {
            Position.enableLocationEvents(Position.LOCATION_DISABLE, null);
        } catch (ex) {
            System.println("[GPS] Unable to disable location tracking: " + ex.getErrorMessage());
        }

        _gpsTrackingEnabled = false;
        ReleaseLogger.debug("[GPS] Location tracking disabled");
    }

    function onPosition(info as Position.Info) as Void {
        var previousQuality = _gpsQuality;
        _gpsQuality = info.accuracy;

        if (info.position != null) {
            _lastPosition = info.position;
        }

        if (_gpsQuality != previousQuality) {
            ReleaseLogger.debug("[GPS] Fix quality changed: " + getGpsStatus());
        }
    }

    function hasGpsFix() as Boolean {
        return _lastPosition != null &&
               _gpsQuality >= Position.QUALITY_USABLE;
    }

    function getGpsStatus() as String {
        if (_gpsQuality >= Position.QUALITY_GOOD) {
            return "Good";
        } else if (_gpsQuality >= Position.QUALITY_USABLE) {
            return "Usable";
        } else if (_gpsQuality >= Position.QUALITY_POOR) {
            return "Poor";
        } else if (_gpsQuality == Position.QUALITY_LAST_KNOWN) {
            return "Last known";
        }

        return "Waiting";
    }

    function captureActivityMetrics() as Void {
        
        // Freeze the whole-session average cadence in SPM.
        if (_sessionCadenceSampleCount > 0) {
            _sessionAverageCadence =
                _sessionCadenceTotal / _sessionCadenceSampleCount;

            ReleaseLogger.debug(
                "[ACTIVITY] Average cadence: " +
                _sessionAverageCadence.format("%.0f") + " spm"
            );
        } else {
            _sessionAverageCadence = null;
        }
        
        var info = Activity.getActivityInfo();
        
        if (info != null) {
            if (info.timerTime != null) {
                _sessionDuration = info.timerTime;
                ReleaseLogger.debug("[ACTIVITY] Duration: " + (_sessionDuration / 1000).toString() + " seconds");
            }
            
            if (info.elapsedDistance != null) {
                _sessionDistance = info.elapsedDistance;
                ReleaseLogger.debug("[ACTIVITY] Distance: " + (_sessionDistance / 1000.0).format("%.2f") + " km");
            }

            if (info.calories != null) {
                _sessionCalories = info.calories;
                ReleaseLogger.debug("[ACTIVITY] Calories: " + _sessionCalories.toString() + " kcal");
            }
            
            // WCH-20: use Garmin's session average and maximum heart rate
            if (info.averageHeartRate != null) {
                _avgHeartRate = info.averageHeartRate;
                ReleaseLogger.debug("[ACTIVITY] Average Heart Rate: " + _avgHeartRate.toString() + " bpm");
            }

             if (info.maxHeartRate != null) {
                _peakHeartRate = info.maxHeartRate;
                ReleaseLogger.debug("[ACTIVITY] Peak Heart Rate: " + _peakHeartRate.toString() + " bpm");
            }
        }
    }
    function updateCadenceBarAvg() as Void {
        if (_sessionState != RECORDING) {
            return;
        }

        var info = Activity.getActivityInfo();

        // Sample pace independently from cadence so missing cadence data does
        // not prevent a valid speed sample from entering the pace buffer.
        updatePaceSpeedBuffer(info);
        if (_feedbackModeEnabled) {
            updateFeedbackSession(info);
        }

        if (_fitTargetCadenceField != null) {
            _fitTargetCadenceField.setData(getTargetCadence());
        }

        if (_fitFeedbackVisibleField != null) {
            _fitFeedbackVisibleField.setData(
                isFeedbackHidden() ? 0 : 1
            );
        }

        if (info == null || info.currentCadence == null) {
            _missingCadenceCount++;
            _secondsSinceLastAlert = 0;
            ReleaseLogger.debug("[DEBUG] Cadence data is unavailable");
            return;
        }

        ReleaseLogger.debug("[DEBUG] currentCadence = " + info.currentCadence.toString());

        var current = info.currentCadence.toNumber();
        updateCadenceHistory(info.currentCadence.toFloat());

        // Accumulate valid cadence samples across the entire workout.
        if (info.currentCadence > 0) {
            _sessionCadenceTotal += info.currentCadence.toFloat();
            _sessionCadenceSampleCount++;
        }

        // The alert decision is isolated so its timing and suppression rules
        // can be tested without starting a real Garmin activity recording.
        if (shouldTriggerCadenceAlert(current, isFeedbackHidden())) {
            ReleaseLogger.debug("[ALERT] Cadence out of zone! Current: " + current);
            triggerHapticFeedback();
        }
    }

    // Returns true only when a cadence alert should be triggered on this tick.
    // A true result represents one second of the recording timer.
    function shouldTriggerCadenceAlert(
        current as Number,
        feedbackHidden as Boolean
    ) as Boolean {
        if (feedbackHidden || !getVibrationEnabled()) {
            _secondsSinceLastAlert = 0;
            return false;
        }

        var minZone = getCalculatedMinCadence();
        var maxZone = getCalculatedMaxCadence();

        if (current < minZone || current > maxZone) {
            _secondsSinceLastAlert++;
        } else {
            _secondsSinceLastAlert = 0;
        }

        if (_secondsSinceLastAlert >= 15) {
            _secondsSinceLastAlert = 0;
            return true;
        }

        return false;
    }

    // Read-only access for simulator tests and diagnostics.
    function getSecondsSinceLastAlert() as Number {
        return _secondsSinceLastAlert;
    }

    function resetFeedbackSession() as Void {
        _feedbackActiveSeconds = 0;
        _feedbackHiddenActive = false;
        _feedbackHiddenSampleCount = 0;
        _feedbackHiddenInRangeCount = 0;
        _feedbackCadenceLog = [];
        _feedbackHiddenLog = [];
        _feedbackTimeLog = [];
        _feedbackGraphInterval = FEEDBACK_GRAPH_SAMPLE_INTERVAL_SECONDS;
    }

    function updateFeedbackSession(info) as Void {
        _feedbackActiveSeconds++;

        var wasHidden = _feedbackHiddenActive;
        _feedbackHiddenActive = false;

        if (_feedbackActiveSeconds >= FEEDBACK_INITIAL_VISIBLE_SECONDS) {
            var cycleLength = FEEDBACK_HIDDEN_SECONDS + FEEDBACK_VISIBLE_SECONDS;
            var cycleSecond =
                (_feedbackActiveSeconds - FEEDBACK_INITIAL_VISIBLE_SECONDS) % cycleLength;
            _feedbackHiddenActive = cycleSecond < FEEDBACK_HIDDEN_SECONDS;
        }

        if (_feedbackHiddenActive != wasHidden) {
            ReleaseLogger.debug(
                _feedbackHiddenActive
                    ? "[FEEDBACK] Hidden window started"
                    : "[FEEDBACK] Hidden window ended"
            );
        }

        var cadence = null;
        if (info != null && info.currentCadence != null) {
            cadence = info.currentCadence.toNumber();
        }

        if (_feedbackHiddenActive && cadence != null) {

            _feedbackHiddenSampleCount++;
            if (cadence >= getCalculatedMinCadence() &&
                cadence <= getCalculatedMaxCadence()) {
                _feedbackHiddenInRangeCount++;
            }
        }


        if ((_feedbackActiveSeconds % _feedbackGraphInterval) == 0 ||
            _feedbackHiddenActive != wasHidden) {
            _feedbackCadenceLog.add(cadence);
            _feedbackHiddenLog.add(_feedbackHiddenActive);
            _feedbackTimeLog.add(_feedbackActiveSeconds);

            if (_feedbackCadenceLog.size() > FEEDBACK_GRAPH_MAX_SAMPLES) {
                thinFeedbackGraph();
            }
        }
    }

    function thinFeedbackGraph() as Void {
        _feedbackGraphInterval *= 2;


        var keepEdges =
            _feedbackGraphInterval <= FEEDBACK_GRAPH_MAX_EDGE_INTERVAL_SECONDS;

        var cadenceLog = [] as Array<Number?>;
        var hiddenLog = [] as Array<Boolean>;
        var timeLog = [] as Array<Number>;

        for (var i = 0; i < _feedbackTimeLog.size(); i++) {
            var isEdge = i > 0 && _feedbackHiddenLog[i] != _feedbackHiddenLog[i - 1];

            if (i == 0 ||
                (_feedbackTimeLog[i] % _feedbackGraphInterval) == 0 ||
                (keepEdges && isEdge)) {
                cadenceLog.add(_feedbackCadenceLog[i]);
                hiddenLog.add(_feedbackHiddenLog[i]);
                timeLog.add(_feedbackTimeLog[i]);
            }
        }

        _feedbackCadenceLog = cadenceLog;
        _feedbackHiddenLog = hiddenLog;
        _feedbackTimeLog = timeLog;
    }

    function isFeedbackHidden() as Boolean {
        return _feedbackModeEnabled &&
               _sessionState == RECORDING &&
               _feedbackHiddenActive;
    }

    function getFeedbackActiveSeconds() as Number {
        return _feedbackActiveSeconds;
    }

    // The transition notice is intentionally brief. Cadence continues to be
    // recorded and scored for the full hidden window after the screen blanks.
    function shouldShowFeedbackHiddenNotice() as Boolean {
        if (!isFeedbackHidden()) {
            return false;
        }

        var cycleLength = FEEDBACK_HIDDEN_SECONDS + FEEDBACK_VISIBLE_SECONDS;
        var cycleSecond =
            (_feedbackActiveSeconds - FEEDBACK_INITIAL_VISIBLE_SECONDS) % cycleLength;
        return cycleSecond < FEEDBACK_HIDDEN_NOTICE_SECONDS;
    }

    function getFeedbackSecondsUntilNextHidden() as Number {
        if (!_feedbackModeEnabled) {
            return -1;
        }

        if (isFeedbackHidden()) {
            return 0;
        }

        if (_feedbackActiveSeconds < FEEDBACK_INITIAL_VISIBLE_SECONDS) {
            return FEEDBACK_INITIAL_VISIBLE_SECONDS - _feedbackActiveSeconds;
        }

        var cycleLength = FEEDBACK_HIDDEN_SECONDS + FEEDBACK_VISIBLE_SECONDS;
        var cycleSecond =
            (_feedbackActiveSeconds - FEEDBACK_INITIAL_VISIBLE_SECONDS) % cycleLength;
        return cycleLength - cycleSecond;
    }

    function getFeedbackHiddenPercentage() as Number {
        if (_feedbackHiddenSampleCount == 0) {
            return -1;
        }

        return ((_feedbackHiddenInRangeCount * 100.0) /
                _feedbackHiddenSampleCount).toNumber();
    }

    function hasFeedbackSummaryData() as Boolean {
        return _feedbackHiddenSampleCount > 0;
    }

    function persistFeedbackSummary() as Void {
        if (!hasFeedbackSummaryData()) {
            return;
        }

        Storage.setValue(PROP_SAVED_FEEDBACK_SCORE, getFeedbackHiddenPercentage());
        Storage.setValue(PROP_SAVED_FEEDBACK_CADENCE, _feedbackCadenceLog);
        Storage.setValue(PROP_SAVED_FEEDBACK_HIDDEN, _feedbackHiddenLog);
        Storage.setValue(PROP_SAVED_FEEDBACK_TIME, _feedbackTimeLog);
        Storage.setValue(PROP_SAVED_FEEDBACK_HEART_RATE,
            _avgHeartRate == null ? -1 : _avgHeartRate);
        Storage.setValue(PROP_SAVED_FEEDBACK_DISTANCE,
            _sessionDistance == null ? -1 : _sessionDistance);
        Storage.setValue(PROP_SAVED_FEEDBACK_TARGET_MIN, getCalculatedMinCadence());
        Storage.setValue(PROP_SAVED_FEEDBACK_TARGET_MAX, getCalculatedMaxCadence());
        Storage.setValue(PROP_SAVED_FEEDBACK_AVAILABLE, true);
        ReleaseLogger.debug("[FEEDBACK] Saved post-feedback summary");
    }

    function hasSavedFeedbackSummaryData() as Boolean {
        var available = Storage.getValue(PROP_SAVED_FEEDBACK_AVAILABLE);
        return available != null && available == true;
    }

    function getSavedFeedbackHiddenPercentage() as Number {
        var value = Storage.getValue(PROP_SAVED_FEEDBACK_SCORE);
        return value == null ? -1 : value.toNumber();
    }

    function didHoldSavedCadenceWhenHidden() as Boolean {
        return getSavedFeedbackHiddenPercentage() >= FEEDBACK_HELD_THRESHOLD_PERCENT;
    }

    function getSavedFeedbackCadenceLog() as Array<Number?> {
        var value = Storage.getValue(PROP_SAVED_FEEDBACK_CADENCE);
        return value == null ? [] : value as Array<Number?>;
    }

    function getSavedFeedbackHiddenLog() as Array<Boolean> {
        var value = Storage.getValue(PROP_SAVED_FEEDBACK_HIDDEN);
        return value == null ? [] : value as Array<Boolean>;
    }

    function getSavedFeedbackTimeLog() as Array<Number> {
        var value = Storage.getValue(PROP_SAVED_FEEDBACK_TIME);
        return value == null ? [] : value as Array<Number>;
    }

    function getSavedFeedbackHeartRate() {
        var value = Storage.getValue(PROP_SAVED_FEEDBACK_HEART_RATE);
        return value == null || value < 0 ? null : value;
    }

    function getSavedFeedbackDistance() {
        var value = Storage.getValue(PROP_SAVED_FEEDBACK_DISTANCE);
        return value == null || value < 0 ? null : value;
    }

    function getSavedFeedbackTargetMin() as Number {
        var value = Storage.getValue(PROP_SAVED_FEEDBACK_TARGET_MIN);
        return value == null ? getCalculatedMinCadence() : value.toNumber();
    }

    function getSavedFeedbackTargetMax() as Number {
        var value = Storage.getValue(PROP_SAVED_FEEDBACK_TARGET_MAX);
        return value == null ? getCalculatedMaxCadence() : value.toNumber();
    }

    function getFeedbackModeEnabled() as Boolean {
        return _feedbackModeEnabled;
    }

    function toggleFeedbackMode() as Boolean {
        if (!isIdle()) {
            ReleaseLogger.debug("[FEEDBACK] Mode can only be changed before a run");
            return _feedbackModeEnabled;
        }

        _feedbackModeEnabled = !_feedbackModeEnabled;
        resetFeedbackSession();
        saveSettings();
        ReleaseLogger.debug(
            "[FEEDBACK] Mode " + (_feedbackModeEnabled ? "ON" : "OFF")
        );
        return _feedbackModeEnabled;
    }

    function didHoldCadenceWhenHidden() as Boolean {
        var score = getFeedbackHiddenPercentage();
        return score >= FEEDBACK_HELD_THRESHOLD_PERCENT;
    }

    function getFeedbackCadenceLog() as Array<Number?> {
        return _feedbackCadenceLog;
    }

    function getFeedbackHiddenLog() as Array<Boolean> {
        return _feedbackHiddenLog;
    }

    function getFeedbackTimeLog() as Array<Number> {
        return _feedbackTimeLog;
    }

    function resetPaceSpeedBuffer() as Void {
        _paceSpeedIndex = 0;
        _paceSpeedCount = 0;

        for (var i = 0; i < PACE_SPEED_BUFFER_SIZE; i++) {
            _paceSpeedSamples[i] = null;
        }
    }

    function updatePaceSpeedBuffer(info) as Void {
        if (info == null || info.currentSpeed == null) {
            return;
        }

        _paceSpeedSamples[_paceSpeedIndex] = info.currentSpeed.toFloat();
        _paceSpeedIndex = (_paceSpeedIndex + 1) % PACE_SPEED_BUFFER_SIZE;

        if (_paceSpeedCount < PACE_SPEED_BUFFER_SIZE) {
            _paceSpeedCount++;
        }
    }

    function getAverageRecentSpeed() {
        if (_paceSpeedCount == 0) {
            return null;
        }

        var total = 0.0;
        for (var i = 0; i < _paceSpeedCount; i++) {
            total += _paceSpeedSamples[i];
        }

        return total / _paceSpeedCount;
    }

    function updateCadenceHistory(newCadence as Float) as Void {
        _cadenceHistory[_cadenceIndex] = newCadence;
        _cadenceIndex = (_cadenceIndex + 1) % MAX_BARS;
        if (_cadenceCount < MAX_BARS) { _cadenceCount++; }
        _validCadenceSampleCount++;
      
        if (DEBUG_MODE) {
            ReleaseLogger.debug("[CADENCE] " + newCadence);
        }
        var cq = computeCadenceQualityScore();

        if (cq < 0) {
            ReleaseLogger.debug("[CADENCE QUALITY] No valid cadence data");
        } else {
            if (DEBUG_MODE) {
                ReleaseLogger.debug("[CADENCE QUALITY] CQ = " + cq.format("%d") + "%");
            }

            _cqHistory.add(cq);

            if (_cqHistory.size() > 10) {
                _cqHistory.remove(0);
            }
        }

        if (_cadenceIndex % 60 == 0 && _cadenceIndex > 0) {
            //Logger.logMemoryStats("Runtime");
        }
    } 
    
    function computeTimeInZoneScore() as Number {

        return computeLiveTimeInZonePercentage();

    }

    // Time in range is available from the first valid cadence sample.

    function computeLiveTimeInZonePercentage() as Number {

        if (_cadenceCount == 0) {
            return -1;
        }

        var minZone = getCalculatedMinCadence();
        var maxZone = getCalculatedMaxCadence();

        var inZoneCount = 0;
        var validSamples = 0;

        for (var i = 0; i < MAX_BARS; i++) {

            var c = _cadenceHistory[i];

            if (c != null) {

                validSamples++;

                if (c >= minZone && c <= maxZone) {
                    inZoneCount++;
                }
            }
        }

        if (validSamples == 0) {
            return -1;
        }

        var ratio = inZoneCount.toFloat() / validSamples.toFloat();

        return (ratio * 100).toNumber();
    }
 

    function idealCadenceCalculator() as Void {
        var referenceCadence = 0;
        var userLegLength = _userHeight * 0.53;
        var userSpeedms = _userSpeed / 3.6;
        
        switch (_userGender) {
            case Male:
                referenceCadence = (-1.268 * userLegLength) + (3.471 * userSpeedms) + 261.378;
                break;
            case Female:
                referenceCadence = (-1.190 * userLegLength) + (3.705 * userSpeedms) + 249.688;
                break;
            default:
                referenceCadence = (-1.251 * userLegLength) + (3.665 * userSpeedms) + 254.858;
                break;
        }

        referenceCadence = referenceCadence * _experienceLvl;
        referenceCadence = Math.round(referenceCadence);
        _targetCadence = clampTargetCadence(max(DEFAULT_TARGET_CADENCE, referenceCadence).toNumber());
        
        ReleaseLogger.debug(
        "[CADENCE] Target cadence: " +
        _targetCadence.toString() + " spm"
        );    
        
        }

    function computeCadenceQualityScore() as Number {

        return computeLiveTimeInZonePercentage();

    }

    function computeCQConfidence() as String {
        if (_cadenceCount < MIN_CQ_SAMPLES) {
            return "Low";
        }

        var missingRatio = _missingCadenceCount.toFloat() /
                        (_validCadenceSampleCount + _missingCadenceCount).toFloat();

        if (missingRatio > 0.2) {
            return "Low";
        } else if (missingRatio > 0.1) {
            return "Medium";
        } else {
            return "High";
        }
    }

    function computeCQTrend() as String {
        if (_cqHistory.size() < 5) {
            return "Stable";
        }

        var first = _cqHistory[0];
        var last  = _cqHistory[_cqHistory.size() - 1];
        var delta = last - first;

        if (delta < -5) {
            return "Declining";
        } else if (delta > 5) {
            return "Improving";
        } else {
            return "Stable";
        }
    }

    function writeDiagnosticLog() as Void {
        if (!DEBUG_MODE) {
            return;
        }

        ReleaseLogger.debug("===== DIAGNOSTIC RUN SUMMARY =====");
        ReleaseLogger.debug("Final CQ: " +
            (_finalCQ != null ? _finalCQ.format("%d") + "%" : "N/A"));
        ReleaseLogger.debug("CQ Confidence: " +
            (_finalCQConfidence != null ? _finalCQConfidence : "N/A"));
        ReleaseLogger.debug("CQ Trend: " +
            (_finalCQTrend != null ? _finalCQTrend : "N/A"));
        ReleaseLogger.debug("Cadence samples collected: " + _validCadenceSampleCount.toString());
        ReleaseLogger.debug("Missing cadence samples: " + _missingCadenceCount.toString());

        var totalSamples = _validCadenceSampleCount + _missingCadenceCount;
        if (totalSamples > 0) {
            var validRatio =
                (_validCadenceSampleCount.toFloat() / totalSamples.toFloat()) * 100;
            ReleaseLogger.debug("Valid data ratio: " + validRatio.format("%d") + "%");        
            }

        ReleaseLogger.debug( "Cadence range: " +
        getCalculatedMinCadence().toString() + "-" +
        getCalculatedMaxCadence().toString()
        );
        ReleaseLogger.debug("===== END DIAGNOSTIC SUMMARY =====");
    }

    function getSessionState() as SessionState {
        return _sessionState;
    }
    
    function isRecording() as Boolean {
        return _sessionState == RECORDING;
    }
    
    function isPaused() as Boolean {
        return _sessionState == PAUSED;
    }
    
    function isStopped() as Boolean {
        return _sessionState == STOPPED;
    }
    
    function isIdle() as Boolean {
        return _sessionState == IDLE;
    }

    function isActivityRecording() as Boolean {
        return _sessionState == RECORDING || _sessionState == PAUSED;
    }

       function getVibrationEnabled() as Boolean {
        return _vibrationEnabled;
    }
    function getTargetCadence() as Number {
        return _targetCadence;
    }

    function getCalculatedMinCadence() as Number {
        return (_targetCadence * 0.95).toNumber();
    }

    function getCalculatedMaxCadence() as Number {
        return (_targetCadence * 1.05).toNumber();
    }

    private function clampTargetCadence(value as Number) as Number {
        return max(MIN_TARGET_CADENCE, min(value, MAX_TARGET_CADENCE));
    }

    function setTargetCadence(value as Number) as Void {
        _targetCadence = clampTargetCadence(value);

        saveSettings();

        ReleaseLogger.debug("[SETTINGS] Target cadence updated: " + _targetCadence);
    }
    function setVibrationEnabled(enabled as Boolean) as Void {
        _vibrationEnabled = enabled;
        saveSettings();
    }

    function getSummaryEnabled() as Boolean {
        return _summaryEnabled;
    }

    function setSummaryEnabled(enabled as Boolean) as Void {
        _summaryEnabled = enabled;
        saveSettings();
        ReleaseLogger.debug("[SETTINGS] Summary view enabled: " + enabled.toString());
    }
    
    function getCadenceHistory() as Array<Float?> {
        return _cadenceHistory;
    }

    function getCadenceIndex() as Number {
        return _cadenceIndex;
    }

    function getCadenceCount() as Number {
        return _cadenceCount;
    }

 function setChartDuration(value as Number) as Void {
    _chartDuration = value;

    // reset averaging buffer
    _cadenceBarAvg = new [_chartDuration];
    _cadenceAvgIndex = 0;
    _cadenceAvgCount = 0;

    // reset visible chart history too
    _cadenceHistory = new [MAX_BARS];
    _cadenceIndex = 0;
    _cadenceCount = 0;

    saveSettings();

    ReleaseLogger.debug("Chart changed to: " + getChartDuration());
    ReleaseLogger.debug("Bar count set to: " + _chartDuration.toString());
}
    
   function getChartDuration() as String {
    if (_chartDuration == 5) {
        return "15 min";
    } else if (_chartDuration == 10) {
        return "30 min";
    } else if (_chartDuration == 20) {
        return "1 hour";
    } else if (_chartDuration == 40) {
        return "2 hours";
    } else if (_chartDuration == 3) {
        return "15 min";
    } else if (_chartDuration == 6) {
        return "30 min";
    } else if (_chartDuration == 13) {
        return "1 hour";
    } else if (_chartDuration == 26) {
        return "2 hours";
    }

    return "Unknown";
}
    
    function getUserGender() as String {
        return _userGender;
    }

    function setUserGender(value as Number) as Void {
        _userGender = value;
        idealCadenceCalculator();
        saveSettings();
    }

    function getUserLegLength() as Float {
        return _userHeight * 0.53;
    }

    function setUserHeight(value as Number) as Void {
        _userHeight = value;
        idealCadenceCalculator();
        saveSettings();
    }

    function getUserHeight() as Number {
        return _userHeight;
    }

    function getUserSpeed() as Float {
        return _userSpeed;
    }

    function setUserSpeed(value as Float) as Void {
        _userSpeed = value;
        idealCadenceCalculator();
        saveSettings();
    }

    function getExperienceLvl() as Number {
        return _experienceLvl;
    }

    function setExperienceLvl(value as Float) as Void {
        _experienceLvl = value;
        idealCadenceCalculator();
        saveSettings();
    }

    function min(a,b){
        return (a < b) ? a : b;
    }

    function max(a,b){
        return (a > b) ? a : b;
    }

    function abs(x) {
        return (x < 0) ? -x : x;
    }

    function getFinalCadenceQuality() {
        return _finalCQ;
    }

    function getFinalCQConfidence() {
        return _finalCQConfidence;
    }

    function getFinalCQTrend() {
        return _finalCQTrend;
    }
    function getSessionDuration() {
    return _sessionDuration;
    }

    function persistLastWorkoutSummary() as Void {
        var averageCadence = _sessionAverageCadence;

        var cadenceScore = _finalCQ;
        if (cadenceScore == null) {
            cadenceScore = computeLiveTimeInZonePercentage();
        }

        Storage.setValue(PROP_LAST_SUMMARY_DURATION,
            _sessionDuration == null ? 0 : _sessionDuration);
        Storage.setValue(PROP_LAST_SUMMARY_AVG_CADENCE,
            averageCadence == null ? -1 : averageCadence);
        Storage.setValue(PROP_LAST_SUMMARY_CADENCE_SCORE,
            cadenceScore == null ? -1 : cadenceScore);
        Storage.setValue(PROP_LAST_SUMMARY_CALORIES,
            _sessionCalories == null ? -1 : _sessionCalories);
        Storage.setValue(PROP_LAST_SUMMARY_AVAILABLE, true);
        ReleaseLogger.debug("[SUMMARY] Saved last-workout snapshot");
    }

    function hasLastWorkoutSummary() as Boolean {
        var available = Storage.getValue(PROP_LAST_SUMMARY_AVAILABLE);
        return available != null && available == true;
    }

    function getLastSummaryDuration() {
        return Storage.getValue(PROP_LAST_SUMMARY_DURATION);
    }

    function getLastSummaryAverageCadence() {
        return Storage.getValue(PROP_LAST_SUMMARY_AVG_CADENCE);
    }

    function getLastSummaryCadenceScore() {
        return Storage.getValue(PROP_LAST_SUMMARY_CADENCE_SCORE);
    }

    function getLastSummaryCalories() {
        return Storage.getValue(PROP_LAST_SUMMARY_CALORIES);
    }

// --- SETTINGS MANAGEMENT ---

    function saveSettings() {
    var s = Application.Storage;
    
    s.setValue(PROP_TARGET_CADENCE, _targetCadence);
    s.setValue("u_height", _userHeight);
    s.setValue("u_speed", _userSpeed);
    s.setValue("u_exp", _experienceLvl);
    s.setValue("u_gen", _userGender);
    s.setValue("u_dur", _chartDuration);
    s.setValue(PROP_VIBRATION_ENABLED, _vibrationEnabled);
    s.setValue(PROP_SUMMARY_ENABLED, _summaryEnabled);
    s.setValue(PROP_FEEDBACK_MODE_ENABLED, _feedbackModeEnabled);
    
    ReleaseLogger.debug("--- DISK SYNC COMPLETE ---");
}

function loadSettings() {
    var s = Application.Storage;
    var val;
    var savedTarget = s.getValue(PROP_TARGET_CADENCE);
    _targetCadence = DEFAULT_TARGET_CADENCE;
    if (savedTarget instanceof Number) {
        _targetCadence = clampTargetCadence(savedTarget);
    }
    if (savedTarget != null && savedTarget != _targetCadence) {
        s.setValue(PROP_TARGET_CADENCE, _targetCadence);
    }

    val = s.getValue("u_height"); if (val != null) { _userHeight = val; }
    val = s.getValue("u_speed"); if (val != null) { _userSpeed = val; }
    val = s.getValue("u_exp"); if (val != null) { _experienceLvl = val; }
    val = s.getValue("u_gen"); if (val != null) { _userGender = val; }
    val = s.getValue(PROP_VIBRATION_ENABLED); if (val != null) { _vibrationEnabled = val; }
    val = s.getValue(PROP_SUMMARY_ENABLED); if (val != null) { _summaryEnabled = val; }
    val = s.getValue(PROP_FEEDBACK_MODE_ENABLED); if (val != null) { _feedbackModeEnabled = val; }
    val = s.getValue("u_dur");

if (val != null) {
    if (val == 3) {
        _chartDuration = 5;
    } else if (val == 6) {
        _chartDuration = 10;
    } else if (val == 13) {
        _chartDuration = 20;
    } else if (val == 26) {
        _chartDuration = 40;
    } else {
        _chartDuration = val;
    }
}

    _cadenceBarAvg = new [_chartDuration];
    _cadenceAvgIndex = 0;
    _cadenceAvgCount = 0;

    ReleaseLogger.debug(
    "[CADENCE] Target: " +
    _targetCadence.toString()
);
}

 function resetAllSettings() as Void {
        _targetCadence = DEFAULT_TARGET_CADENCE;
        _userHeight = 170;
        _userSpeed = 10.0;
        _experienceLvl = 1.00;
        _userGender = Male;
        _chartDuration = ThirtyminChart as Number;
        _vibrationEnabled = true;
        _summaryEnabled = true;
        _feedbackModeEnabled = false;

        _cadenceBarAvg = new [_chartDuration];
        _cadenceAvgIndex = 0;
        _cadenceAvgCount = 0;
        _cadenceHistory = new [MAX_BARS];
        _cadenceIndex = 0;
        _cadenceCount = 0;
        _validCadenceSampleCount = 0;
        _missingCadenceCount = 0;
        _secondsSinceLastAlert = 0;

        setHaptic("low");
        saveSettings();
        ReleaseLogger.debug("[SETTINGS] All settings reset to defaults");
    }


//     _chartDuration = ThirtyminChart as Number;

//     _userHeight = 170;
//     _userSpeed = 10.0;
//     _experienceLvl = 1.00;
//     _userGender = 0;

//     _vibrationEnabled = true;

//     _cadenceBarAvg = new [_chartDuration];
//     _cadenceAvgIndex = 0;
//     _cadenceAvgCount = 0;

//     _cadenceHistory = new [MAX_BARS];
//     _cadenceIndex = 0;
//     _cadenceCount = 0;

//     saveSettings();

//     System.println("[RESET] All settings reset complete");
// }


    // function getSessionDuration() as Number {
    //     if (_sessionStartTime == null) {
    //         return 0;
    //     }
        
    //     var currentTime = System.getTimer();
    //     var totalTime = currentTime - _sessionStartTime - _sessionPausedTime;
        
    //     if (_sessionState == PAUSED && _lastPauseTime != null) {
    //         totalTime -= (currentTime - _lastPauseTime);
    //     }
        
    //     return totalTime / 1000;
    // }
    function getInitialView() {
    return [ new SimpleView(), new SimpleViewDelegate() ];
    }
    // -----------------------
    // Summary Statistics Methods
    // -----------------------

    function getFinalAverageCadence() {
        return _sessionAverageCadence;
    }

    // Estimate total activity steps from one-second cadence samples.
    function getEstimatedSessionSteps() {
        if (_sessionCadenceSampleCount == 0) {
            return null;
        }

        return Math.round(_sessionCadenceTotal / 60.0).toNumber();
    }

    function getAverageCadence() as Float {
        if (_cadenceCount == 0) {
            return 0.0;
        }

        var total = 0.0;
        var validSamples = 0;

        for (var i = 0; i < MAX_BARS; i++) {
            var c = _cadenceHistory[i];
            if (c != null) {
                total += c;
                validSamples++;
            }
        }

        if (validSamples == 0) {
            return 0.0;
        }

        return total / validSamples;
    }

    function getTimeInZonePercentage() as Number {
        return computeTimeInZoneScore();
    }

    function getMinCadenceFromHistory() as Number {
        var minCad = null;

        for (var i = 0; i < MAX_BARS; i++) {
            var c = _cadenceHistory[i];
            if (c != null) {
                if (minCad == null || c < minCad) {
                    minCad = c;
                }
            }
        }

        return (minCad != null) ? minCad.toNumber() : 0;
    }

    function getMaxCadenceFromHistory() as Number {
        var maxCad = null;

        for (var i = 0; i < MAX_BARS; i++) {
            var c = _cadenceHistory[i];
            if (c != null) {
                if (maxCad == null || c > maxCad) {
                    maxCad = c;
                }
            }
        }

        return (maxCad != null) ? maxCad.toNumber() : 0;
    }

    function hasValidSummaryData() as Boolean {
        // Activity.getActivityInfo() describes the current activity. Garmin resets
        // that state when the recording is saved, so validate the values captured
        // in stopRecording() instead.
        return _sessionDuration != null ||
               _sessionDistance != null ||
               _avgHeartRate != null ||
               _cadenceCount > 0 ||
               _finalCQ != null;
    }

   function getfinalQC() as String {
    if (_finalCQ == null) {
        return "N/A";
    } else {
        return _finalCQ.format("%d") + "%";
    }
}

    function getAveragePace() as String {
    if (_sessionDuration == null || _sessionDistance == null || _sessionDistance <= 0) {
        return "--";
    }

    var totalSeconds = _sessionDuration / 1000.0;
    var distanceKm = _sessionDistance / 1000.0;

    if (distanceKm <= 0) {
        return "--";
    }

    var paceSecondsPerKm = totalSeconds / distanceKm;

    // Monkey C modulo only accepts integer numeric values. Convert the complete
    // pace first so a real activity's Float pace cannot crash the summary view.
    var wholePaceSeconds = paceSecondsPerKm.toNumber();
    var minutesPart = wholePaceSeconds / 60;
    var secondsPart = wholePaceSeconds % 60;

    return minutesPart.format("%02d") + ":" + secondsPart.format("%02d") + "/km";
    }

    function setLinkedTemperature(value as String) as Void {
    _linkedTemperature = value;
    }
    
    function getLinkedTemperature() as String {
    return _linkedTemperature;
    }


    // Activity metrics getters
    /*
    function getSessionDuration() {
        return _sessionDuration;
    }*/

    function getSessionDistance() {
        return _sessionDistance;
    }

    function getAvgHeartRate() {
        return _avgHeartRate;
    }

    function getPeakHeartRate() {
        return _peakHeartRate;
    }

    function getChartBarCount() as Number {
        return _chartDuration;
    }

    function triggerHapticFeedback() as Void {
        try {
            var currentSetting = getHaptic();
            var lowProfile = [new Attention.VibeProfile(25, 250)];
            var medProfile = [new Attention.VibeProfile(50, 250)];
            var highProfile = [new Attention.VibeProfile(100, 500)];

            if (currentSetting.equals("low")) {
                Attention.vibrate(lowProfile);
            } else if (currentSetting.equals("med")) {
                Attention.vibrate(medProfile);
            } else if (currentSetting.equals("high")) {
                Attention.vibrate(highProfile);
            }
        } catch (ex) {
            System.println("[ERROR] Haptic feedback failed: " + ex.getErrorMessage());
        }
    }

    function setHaptic(value as String) as Void {
    Application.Storage.setValue("haptic_preference", value);
    }

    function getHaptic() as String {
        var savedValue = Application.Storage.getValue("haptic_preference");
        
        if (savedValue == null) {
            return "low";
        }
        
        return savedValue as String;
    }
}
function getApp() as GarminApp {
    return Application.getApp() as GarminApp;
}






