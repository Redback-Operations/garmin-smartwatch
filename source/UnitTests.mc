import Toybox.Application.Storage;
import Toybox.Application;
import Toybox.Test;

class MockActivityInfo {
    var currentCadence;

    function initialize(cadence) {
        currentCadence = cadence;
    }
}

// Verify that the app calculates the minimum cadence correctly.
(:test)
function testCalculatedMinimumCadence(logger) {
    var app = Application.getApp() as GarminApp;

    var target = app.getTargetCadence();
    var expectedMinimum = (target * 0.95).toNumber();

    Test.assertEqual(
        expectedMinimum,
        app.getCalculatedMinCadence()
    );

    logger.debug("Minimum cadence calculation verified.");
    return true;
}

// Verify that the app calculates the maximum cadence correctly.
(:test)
function testCalculatedMaximumCadence(logger) {
    var app = Application.getApp() as GarminApp;

    var target = app.getTargetCadence();
    var expectedMaximum = (target * 1.05).toNumber();

    Test.assertEqual(
        expectedMaximum,
        app.getCalculatedMaxCadence()
    );

    logger.debug("Maximum cadence calculation verified.");
    return true;
}


(:test)
function testSavedCadenceHeldThreshold(logger) {
    var app = Application.getApp() as GarminApp;

    var previousScore = Storage.getValue("savedFeedbackScore");

    // Exactly 70% should count as held.
    Storage.setValue("savedFeedbackScore", 70);
    Test.assertEqual(true, app.didHoldSavedCadenceWhenHidden());

    // Below 70% should count as reverted.
    Storage.setValue("savedFeedbackScore", 69);
    Test.assertEqual(false, app.didHoldSavedCadenceWhenHidden());

    // Above 70% should count as held.
    Storage.setValue("savedFeedbackScore", 71);
    Test.assertEqual(true, app.didHoldSavedCadenceWhenHidden());

    // Restore the previous saved score.
    Storage.setValue("savedFeedbackScore", previousScore);

    logger.debug("Saved cadence held threshold verified.");
    return true;
}


(:test)
function testLiveFeedbackNoSamples(logger) {
    var app = Application.getApp() as GarminApp;

    Test.assertEqual(-1, app.getFeedbackHiddenPercentage());
    Test.assertEqual(false, app.didHoldCadenceWhenHidden());

    logger.debug("No live feedback samples correctly returns no held result.");
    return true;
}

(:test)
function testLiveFeedbackBelowThreshold(logger) {
    var app = Application.getApp() as GarminApp;

    Test.assertEqual(false, app.isCadenceHeld(69));

    logger.debug("69 percent correctly counts as reverted.");
    return true;
}

(:test)
function testLiveFeedbackAtThreshold(logger) {
    var app = Application.getApp() as GarminApp;

    Test.assertEqual(true, app.isCadenceHeld(70));

    logger.debug("70 percent correctly counts as held.");
    return true;
}

(:test)
function testLiveFeedbackAboveThreshold(logger) {
    var app = Application.getApp() as GarminApp;

    Test.assertEqual(true, app.isCadenceHeld(71));

    logger.debug("71 percent correctly counts as held.");
    return true;
}

(:test)
function testLiveFeedbackSampleCollection(logger) {
    var app = Application.getApp() as GarminApp;

    // Reset the feedback session before testing.
    app.resetFeedbackSession();

    // First 59 seconds should remain in the visible period.
    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    Test.assertEqual(59, app.getFeedbackActiveSeconds());
    Test.assertEqual(-1, app.getFeedbackHiddenPercentage());

    // The next 7 hidden-period samples are inside the target range.
    for (var i = 0; i < 7; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    // The next 3 hidden-period samples are outside the target range.
    for (var i = 0; i < 3; i++) {
        app.updateFeedbackSession(new MockActivityInfo(150));
    }

    // 7 out of 10 samples are in range = 70%.
    Test.assertEqual(70, app.getFeedbackHiddenPercentage());
    Test.assertEqual(true, app.didHoldCadenceWhenHidden());

    logger.debug("Live hidden cadence sample collection verified.");
    return true;
}


(:test)
function testMissingCadenceSamplesExcluded(logger) {
    var app = Application.getApp() as GarminApp;

    app.resetFeedbackSession();

    // First 59 seconds are visible.
    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    // First hidden-period reading is missing.
    app.updateFeedbackSession(new MockActivityInfo(null));

    // Seven readings inside the target range.
    for (var i = 0; i < 7; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    // Three readings outside the target range.
    for (var i = 0; i < 3; i++) {
        app.updateFeedbackSession(new MockActivityInfo(150));
    }

    // Missing reading must not count as an out-of-range sample.
    // Seven valid in-range readings out of ten valid readings = 70%.
    Test.assertEqual(70, app.getFeedbackHiddenPercentage());
    Test.assertEqual(true, app.didHoldCadenceWhenHidden());

    logger.debug("Missing cadence samples correctly excluded from scoring.");
    return true;
}

(:test)
function testCadenceRangeBoundaries(logger) {
    var app = Application.getApp() as GarminApp;

    app.resetFeedbackSession();

    // First 59 seconds: visible period.
    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    // Exact minimum boundary: 152.
    app.updateFeedbackSession(new MockActivityInfo(152));

    // Exact maximum boundary: 168.
    app.updateFeedbackSession(new MockActivityInfo(168));

    // Both boundary readings should be accepted.
    Test.assertEqual(100, app.getFeedbackHiddenPercentage());
    Test.assertEqual(true, app.didHoldCadenceWhenHidden());

    logger.debug("Minimum and maximum cadence boundaries verified.");
    return true;
}

(:test)
function testFeedbackSessionReset(logger) {
    var app = Application.getApp() as GarminApp;

    // Start a session and create one hidden-period sample.
    app.resetFeedbackSession();

    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    app.updateFeedbackSession(new MockActivityInfo(160));

    Test.assertEqual(60, app.getFeedbackActiveSeconds());
    Test.assertEqual(100, app.getFeedbackHiddenPercentage());
    Test.assertEqual(true, app.hasFeedbackSummaryData());

    // Reset the session and verify all session data is cleared.
    app.resetFeedbackSession();

    Test.assertEqual(0, app.getFeedbackActiveSeconds());
    Test.assertEqual(-1, app.getFeedbackHiddenPercentage());
    Test.assertEqual(false, app.hasFeedbackSummaryData());
    Test.assertEqual(false, app.didHoldCadenceWhenHidden());

    // Start a new session with an out-of-range hidden-period sample.
    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    app.updateFeedbackSession(new MockActivityInfo(150));

    // The new session should score 0%, not inherit the previous 100%.
    Test.assertEqual(0, app.getFeedbackHiddenPercentage());
    Test.assertEqual(false, app.didHoldCadenceWhenHidden());

    logger.debug("Feedback session reset verified.");
    return true;
}

(:test)
function testFullHiddenFeedbackPeriod(logger) {
    var app = Application.getApp() as GarminApp;

    app.resetFeedbackSession();

    // First 59 seconds: feedback remains visible.
    for (var i = 0; i < 59; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    // Next 30 seconds: hidden period.
    // 15 readings in range and 15 out of range.
    for (var i = 0; i < 15; i++) {
        app.updateFeedbackSession(new MockActivityInfo(160));
    }

    for (var i = 0; i < 15; i++) {
        app.updateFeedbackSession(new MockActivityInfo(150));
    }

    Test.assertEqual(89, app.getFeedbackActiveSeconds());
    Test.assertEqual(50, app.getFeedbackHiddenPercentage());

    var hiddenLog = app.getFeedbackHiddenLog();
    Test.assertEqual(true, hiddenLog[hiddenLog.size() - 1]);

    // At 90 seconds, the 30-second hidden period has ended.
    app.updateFeedbackSession(new MockActivityInfo(160));

    Test.assertEqual(90, app.getFeedbackActiveSeconds());

    hiddenLog = app.getFeedbackHiddenLog();
    Test.assertEqual(false, hiddenLog[hiddenLog.size() - 1]);

    logger.debug("Full 30-second hidden feedback period verified.");
    return true;
}

(:test)
function testFeedbackHiddenNoticeDuration(logger) {
    var app = Application.getApp() as GarminApp;

    // Before the initial 60-second period ends: no notice.
    Test.assertEqual(false, app.isWithinFeedbackHiddenNoticeWindow(59));

    // First 4 seconds of the hidden period: notice is shown.
    Test.assertEqual(true, app.isWithinFeedbackHiddenNoticeWindow(60));
    Test.assertEqual(true, app.isWithinFeedbackHiddenNoticeWindow(61));
    Test.assertEqual(true, app.isWithinFeedbackHiddenNoticeWindow(62));
    Test.assertEqual(true, app.isWithinFeedbackHiddenNoticeWindow(63));

    // Fifth second: notice must disappear.
    Test.assertEqual(false, app.isWithinFeedbackHiddenNoticeWindow(64));

    // Notice stays hidden for the remainder of the 30-second period.
    Test.assertEqual(false, app.isWithinFeedbackHiddenNoticeWindow(89));

    // The next period is visible, so no notice.
    Test.assertEqual(false, app.isWithinFeedbackHiddenNoticeWindow(90));

    // The next hidden period begins at 150 seconds.
    Test.assertEqual(true, app.isWithinFeedbackHiddenNoticeWindow(150));
    Test.assertEqual(true, app.isWithinFeedbackHiddenNoticeWindow(153));
    Test.assertEqual(false, app.isWithinFeedbackHiddenNoticeWindow(154));

    logger.debug("Four-second hidden feedback notice duration verified.");
    return true;
}

(:test)
function testHiddenFeedbackSuppressesCadenceAlerts(logger) {
    var app = Application.getApp() as GarminApp;

    var previousVibration = app.getVibrationEnabled();
    app.setVibrationEnabled(true);

    // Build up 14 seconds of out-of-zone cadence.
    for (var i = 0; i < 14; i++) {
        Test.assertEqual(false, app.processCadenceAlerts(150, false));
    }

    Test.assertEqual(14, app.getSecondsSinceLastAlert());

    // Hidden feedback must reset the alert timer.
    Test.assertEqual(false, app.processCadenceAlerts(150, true));
    Test.assertEqual(0, app.getSecondsSinceLastAlert());

    // Restore the original vibration setting.
    app.setVibrationEnabled(previousVibration);

    logger.debug("Hidden feedback cadence alert suppression verified.");
    return true;
}