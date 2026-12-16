
import Toybox.Application.Storage;
import Toybox.Application;
import Toybox.Test;

class MockActivityInfo {
    var currentCadence;

    function initialize(cadence) {
        currentCadence = cadence;
    }
}


// Collect 60 valid hidden-period samples across two hidden windows.
function collectFeedbackSamplesForThreshold(app, inRangeCount) {
    var minCadence = app.getCalculatedMinCadence();
    var outOfRangeCadence = minCadence - 1;

    app.resetFeedbackSession();

    // First 59 seconds: visible period.
    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    // First 30-second hidden period.
    var firstInRange = inRangeCount;
    if (firstInRange > 30) {
        firstInRange = 30;
    }

    var secondInRange = inRangeCount - firstInRange;

    for (var i = 0; i < 30; i++) {
        if (i < firstInRange) {
            app.updateFeedbackSession(new MockActivityInfo(minCadence));
        } else {
            app.updateFeedbackSession(new MockActivityInfo(outOfRangeCadence));
        }
    }

    // Next 60 seconds: visible period.
    for (var i = 0; i < 60; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    // Second 30-second hidden period.
    for (var i = 0; i < 30; i++) {
        if (i < secondInRange) {
            app.updateFeedbackSession(new MockActivityInfo(minCadence));
        } else {
            app.updateFeedbackSession(new MockActivityInfo(outOfRangeCadence));
        }
    }
}


// Verify minimum cadence calculation.
(:test)
function testCalculatedMinimumCadence(logger) {
    var app = Application.getApp() as GarminApp;

    var target = app.getTargetCadence();
    var expectedMinimum = (target * 0.95).toNumber();

    Test.assertEqual(expectedMinimum, app.getCalculatedMinCadence());

    logger.debug("Minimum cadence calculation verified.");
    return true;
}


// Verify maximum cadence calculation.
(:test)
function testCalculatedMaximumCadence(logger) {
    var app = Application.getApp() as GarminApp;

    var target = app.getTargetCadence();
    var expectedMaximum = (target * 1.05).toNumber();

    Test.assertEqual(expectedMaximum, app.getCalculatedMaxCadence());

    logger.debug("Maximum cadence calculation verified.");
    return true;
}


// Verify the saved feedback score threshold.
(:test)
function testSavedCadenceHeldThreshold(logger) {
    var previousScore = Storage.getValue("savedFeedbackScore");

    Storage.setValue("savedFeedbackScore", 70);
    var atThreshold = Application.getApp().didHoldSavedCadenceWhenHidden();

    Storage.setValue("savedFeedbackScore", 69);
    var belowThreshold = Application.getApp().didHoldSavedCadenceWhenHidden();

    Storage.setValue("savedFeedbackScore", 71);
    var aboveThreshold = Application.getApp().didHoldSavedCadenceWhenHidden();

    // Restore the original saved score before assertions.
    Storage.setValue("savedFeedbackScore", previousScore);

    Test.assertEqual(true, atThreshold);
    Test.assertEqual(false, belowThreshold);
    Test.assertEqual(true, aboveThreshold);

    logger.debug("Saved cadence held threshold verified.");
    return true;
}


// Verify no samples produce no feedback score.
(:test)
function testLiveFeedbackNoSamples(logger) {
    var app = Application.getApp() as GarminApp;

    app.resetFeedbackSession();

    Test.assertEqual(-1, app.getFeedbackHiddenPercentage());
    Test.assertEqual(false, app.didHoldCadenceWhenHidden());

    logger.debug("No live feedback samples correctly returns no held result.");
    return true;
}


// Verify a score below 70% is not considered held.
(:test)
function testLiveFeedbackBelowThreshold(logger) {
    var app = Application.getApp() as GarminApp;

    collectFeedbackSamplesForThreshold(app, 41);

    var actualPercentage = app.getFeedbackHiddenPercentage();
    var actualHeldResult = app.didHoldCadenceWhenHidden();

    logger.debug("Below threshold actual percentage: " + actualPercentage.toString());
    logger.debug("Below threshold actual held result: " + actualHeldResult.toString());

    Test.assertEqual(68, actualPercentage);
    Test.assertEqual(false, actualHeldResult);

    logger.debug("Below 70 percent correctly counts as not held.");
    return true;
}


// Verify exactly 70% is considered held.
(:test)
function testLiveFeedbackAtThreshold(logger) {
    var app = Application.getApp() as GarminApp;

    collectFeedbackSamplesForThreshold(app, 42);

    var actualPercentage = app.getFeedbackHiddenPercentage();
    var actualHeldResult = app.didHoldCadenceWhenHidden();

    logger.debug("At threshold actual percentage: " + actualPercentage.toString());
    logger.debug("At threshold actual held result: " + actualHeldResult.toString());

    Test.assertEqual(70, actualPercentage);
    Test.assertEqual(true, actualHeldResult);

    logger.debug("Exactly 70 percent correctly counts as held.");
    return true;
}


// Verify a score above 70% is considered held.
(:test)
function testLiveFeedbackAboveThreshold(logger) {
    var app = Application.getApp() as GarminApp;

    collectFeedbackSamplesForThreshold(app, 43);

    var actualPercentage = app.getFeedbackHiddenPercentage();
    var actualHeldResult = app.didHoldCadenceWhenHidden();

    logger.debug("Above threshold actual percentage: " + actualPercentage.toString());
    logger.debug("Above threshold actual held result: " + actualHeldResult.toString());

    Test.assertEqual(71, actualPercentage);
    Test.assertEqual(true, actualHeldResult);

    logger.debug("Above 70 percent correctly counts as held.");
    return true;
}


// Verify live feedback sample collection.
(:test)
function testLiveFeedbackSampleCollection(logger) {
    var app = Application.getApp() as GarminApp;

    var minCadence = app.getCalculatedMinCadence();
    var outOfRangeCadence = minCadence - 1;

    app.resetFeedbackSession();

    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    Test.assertEqual(59, app.getFeedbackActiveSeconds());
    Test.assertEqual(-1, app.getFeedbackHiddenPercentage());

    for (var i = 0; i < 7; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    for (var i = 0; i < 3; i++) {
        app.updateFeedbackSession(new MockActivityInfo(outOfRangeCadence));
    }

    Test.assertEqual(70, app.getFeedbackHiddenPercentage());
    Test.assertEqual(true, app.didHoldCadenceWhenHidden());

    logger.debug("Live hidden cadence sample collection verified.");
    return true;
}


// Verify missing cadence samples are excluded from scoring.
(:test)
function testMissingCadenceSamplesExcluded(logger) {
    var app = Application.getApp() as GarminApp;

    var minCadence = app.getCalculatedMinCadence();
    var outOfRangeCadence = minCadence - 1;

    app.resetFeedbackSession();

    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    app.updateFeedbackSession(new MockActivityInfo(null));

    for (var i = 0; i < 7; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    for (var i = 0; i < 3; i++) {
        app.updateFeedbackSession(new MockActivityInfo(outOfRangeCadence));
    }

    Test.assertEqual(70, app.getFeedbackHiddenPercentage());
    Test.assertEqual(true, app.didHoldCadenceWhenHidden());

    logger.debug("Missing cadence samples correctly excluded from scoring.");
    return true;
}


// Verify minimum and maximum cadence boundaries are accepted.
(:test)
function testCadenceRangeBoundaries(logger) {
    var app = Application.getApp() as GarminApp;

    app.resetFeedbackSession();

    var minCadence = app.getCalculatedMinCadence();
    var maxCadence = app.getCalculatedMaxCadence();

    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    app.updateFeedbackSession(new MockActivityInfo(minCadence));
    app.updateFeedbackSession(new MockActivityInfo(maxCadence));

    Test.assertEqual(100, app.getFeedbackHiddenPercentage());
    Test.assertEqual(true, app.didHoldCadenceWhenHidden());

    logger.debug("Minimum and maximum cadence boundaries verified.");
    return true;
}


// Verify that resetting a feedback session clears previous data.
(:test)
function testFeedbackSessionReset(logger) {
    var app = Application.getApp() as GarminApp;

    var minCadence = app.getCalculatedMinCadence();
    var outOfRangeCadence = minCadence - 1;

    app.resetFeedbackSession();

    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    app.updateFeedbackSession(new MockActivityInfo(minCadence));

    Test.assertEqual(60, app.getFeedbackActiveSeconds());
    Test.assertEqual(100, app.getFeedbackHiddenPercentage());
    Test.assertEqual(true, app.hasFeedbackSummaryData());

    app.resetFeedbackSession();

    Test.assertEqual(0, app.getFeedbackActiveSeconds());
    Test.assertEqual(-1, app.getFeedbackHiddenPercentage());
    Test.assertEqual(false, app.hasFeedbackSummaryData());
    Test.assertEqual(false, app.didHoldCadenceWhenHidden());

    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    app.updateFeedbackSession(new MockActivityInfo(outOfRangeCadence));

    Test.assertEqual(0, app.getFeedbackHiddenPercentage());
    Test.assertEqual(false, app.didHoldCadenceWhenHidden());

    logger.debug("Feedback session reset verified.");
    return true;
}


// Verify the complete 30-second hidden feedback period.
(:test)
function testFullHiddenFeedbackPeriod(logger) {
    var app = Application.getApp() as GarminApp;

    var minCadence = app.getCalculatedMinCadence();
    var outOfRangeCadence = minCadence - 1;

    app.resetFeedbackSession();

    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    for (var i = 0; i < 15; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    for (var i = 0; i < 15; i++) {
        app.updateFeedbackSession(new MockActivityInfo(outOfRangeCadence));
    }

    Test.assertEqual(89, app.getFeedbackActiveSeconds());
    Test.assertEqual(50, app.getFeedbackHiddenPercentage());

    var hiddenLog = app.getFeedbackHiddenLog();
    Test.assertEqual(true, hiddenLog[hiddenLog.size() - 1]);

    app.updateFeedbackSession(new MockActivityInfo(minCadence));

    Test.assertEqual(90, app.getFeedbackActiveSeconds());

    hiddenLog = app.getFeedbackHiddenLog();
    Test.assertEqual(false, hiddenLog[hiddenLog.size() - 1]);

    logger.debug("Full 30-second hidden feedback period verified.");
    return true;
}

(:test)
function testFeedbackGraphThinningKeepsWholeRun(logger) {
    var app = Application.getApp() as GarminApp;
    var minCadence = app.getCalculatedMinCadence();

    app.resetFeedbackSession();

    for (var i = 0; i < 120; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    Test.assertEqual(24, app.getFeedbackTimeLog().size());

    app.thinFeedbackGraph();

    var timeLog = app.getFeedbackTimeLog();
    var hiddenLog = app.getFeedbackHiddenLog();

    Test.assertEqual(13, timeLog.size());
    Test.assertEqual(13, hiddenLog.size());
    Test.assertEqual(13, app.getFeedbackCadenceLog().size());
    Test.assertEqual(5, timeLog[0]);
    Test.assertEqual(120, timeLog[12]);

    Test.assertEqual(60, timeLog[6]);
    Test.assertEqual(true, hiddenLog[6]);
    Test.assertEqual(90, timeLog[9]);
    Test.assertEqual(false, hiddenLog[9]);

    for (var i = 0; i < 10; i++) {
        app.updateFeedbackSession(new MockActivityInfo(minCadence));
    }

    timeLog = app.getFeedbackTimeLog();
    Test.assertEqual(14, timeLog.size());
    Test.assertEqual(130, timeLog[13]);

    app.resetFeedbackSession();

    logger.debug("Feedback graph thinning verified.");
    return true;
}

(:test)
function testFeedbackHiddenNoticeRequiresRecording(logger) {
    var app = Application.getApp() as GarminApp;
    var previousMode = app.getFeedbackModeEnabled();

    if (!previousMode) {
        app.toggleFeedbackMode();
    }

    app.resetFeedbackSession();

    for (var i = 0; i < 63; i++) {
        app.updateFeedbackSession(
            new MockActivityInfo(app.getCalculatedMinCadence())
        );
    }

    var noticeShown = app.shouldShowFeedbackHiddenNotice();

    if (!previousMode) {
        app.toggleFeedbackMode();
    }

    Test.assertEqual(false, noticeShown);

    logger.debug("Hidden feedback notice correctly requires recording state.");
    return true;
}


(:test)
function testCadenceAlertDoesNotTriggerBefore15Seconds(logger) {
    var app = Application.getApp();
    var minCadence = app.getCalculatedMinCadence();
    var outOfRange = minCadence - 1;
    var inRange = minCadence;

    // Reset the alert timer.
    app.shouldTriggerCadenceAlert(inRange, false);

    for (var i = 0; i < 14; i++) {
        Test.assertEqual(false,
            app.shouldTriggerCadenceAlert(outOfRange, false));
    }

    Test.assertEqual(14, app.getSecondsSinceLastAlert());

    logger.debug("Cadence alert correctly waits for 15 seconds.");
    return true;
}

(:test)
function testCadenceAlertTriggersAt15Seconds(logger) {
    var app = Application.getApp();
    var outOfRange = app.getCalculatedMinCadence() - 1;
    var inRange = app.getCalculatedMinCadence();

    app.shouldTriggerCadenceAlert(inRange, false);

    for (var i = 0; i < 14; i++) {
        Test.assertEqual(false,
            app.shouldTriggerCadenceAlert(outOfRange, false));
    }

    Test.assertEqual(true,
        app.shouldTriggerCadenceAlert(outOfRange, false));

    Test.assertEqual(0, app.getSecondsSinceLastAlert());

    logger.debug("Cadence alert correctly triggers at 15 seconds.");
    return true;
}

(:test)
function testCadenceAlertTimerResetsInRange(logger) {
    var app = Application.getApp();
    var minCadence = app.getCalculatedMinCadence();

    app.shouldTriggerCadenceAlert(minCadence, false);

    for (var i = 0; i < 5; i++) {
        app.shouldTriggerCadenceAlert(minCadence - 1, false);
    }

    Test.assertEqual(5, app.getSecondsSinceLastAlert());

    Test.assertEqual(false,
        app.shouldTriggerCadenceAlert(minCadence, false));

    Test.assertEqual(0, app.getSecondsSinceLastAlert());

    logger.debug("In-range cadence correctly resets the alert timer.");
    return true;
}

(:test)
function testCadenceAlertSuppressedWhenFeedbackHidden(logger) {
    var app = Application.getApp();
    var minCadence = app.getCalculatedMinCadence();

    app.shouldTriggerCadenceAlert(minCadence, false);

    for (var i = 0; i < 5; i++) {
        app.shouldTriggerCadenceAlert(minCadence - 1, false);
    }

    Test.assertEqual(5, app.getSecondsSinceLastAlert());

    Test.assertEqual(false,
        app.shouldTriggerCadenceAlert(minCadence - 1, true));

    Test.assertEqual(0, app.getSecondsSinceLastAlert());

    logger.debug("Hidden feedback correctly suppresses cadence alerts.");
    return true;
}

(:test)
function testCadenceAlertSuppressedWhenVibrationDisabled(logger) {
    var app = Application.getApp();
    var previousVibration = app.getVibrationEnabled();
    var minCadence = app.getCalculatedMinCadence();

    app.shouldTriggerCadenceAlert(minCadence, false);

    app.setVibrationEnabled(false);

    var alertTriggered = app.shouldTriggerCadenceAlert(minCadence - 1, false);
    var remainingSeconds = app.getSecondsSinceLastAlert();

    // Restore the original vibration setting before assertions.
    app.setVibrationEnabled(previousVibration);

    Test.assertEqual(false, alertTriggered);
    Test.assertEqual(0, remainingSeconds);

    logger.debug("Disabled vibration correctly suppresses cadence alerts.");
    return true;
}
