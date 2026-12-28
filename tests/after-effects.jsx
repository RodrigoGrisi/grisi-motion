// Run in After Effects only. Constructs and closes a floating UI without project edits.
var testPanel;
var report = "PASS";
try {
    var testPlan = planMotion("Ação | [Ideias em movimento]", "5", "Minimal");
    if (testPlan.blocks.length !== 2) throw Error("Scene planning");
    var testFonts = adobe.fonts([]);
    if (!testFonts.length) throw Error("Font catalog");
    testPanel = showPanel(root);
    var testPages = testPanel.children[1].children;
    if (testPages.length !== 4) throw Error("Navigation");
    for (var i = 0; i < 4; i++) testPanel.children[0].children[i].onClick();
    $.writeln("Grisi Motion AE pass: " + app.version);
    app.exitCode = 0;
} catch (error) {
    report = "FAIL " + error.line + " " + error.message;
    $.writeln("Grisi Motion AE failed: " + error.line + " " + error.message);
    app.exitCode = 1;
} finally {
    if (testPanel) testPanel.close();
}
var notice = new Window("palette", "Grisi Motion Test " + report);
notice.add("statictext", undefined, report);
notice.show();
$.global.grisiMotionTestNotice = notice;
app.scheduleTask("if ($.global.grisiMotionTestNotice) $.global.grisiMotionTestNotice.close()", 8000, false);
