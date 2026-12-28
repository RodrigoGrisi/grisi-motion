function showPanel(root) {
    var docked = root instanceof Panel;
    var ui = docked ? root : new Window("palette", "Grisi Motion");
    ui.orientation = "column";
    ui.alignChildren = ["fill", "top"];
    ui.add("statictext", undefined, "GRISI MOTION    /    Grisicode");
    var style = ui.add("dropdownlist", undefined, ["Viral", "Minimal"]);
    style.selection = 0;
    ui.add("statictext", undefined, "Duration (Auto or seconds)");
    var duration = ui.add("edittext", undefined, "Auto");
    var families = ["Impact", "Georgia", "Arial Black", "Arial", "Consolas", "Verdana", "Trebuchet MS"];
    var count = ui.add("dropdownlist", undefined, ["1 font", "2 fonts", "3 fonts"]);
    count.selection = 0;
    var rows = [];
    var selectors = [];
    var labels = ["Highlight", "Support 1", "Support 2"];
    for (var i = 0; i < labels.length; i++) {
        var row = ui.add("group");
        rows.push(row);
        row.add("statictext", undefined, labels[i]);
        var selector = row.add("dropdownlist", undefined, families);
        selector.selection = i;
        selectors.push(selector);
    }
    function updateFonts() {
        var n = count.selection.index + 1;
        rows[0].children[0].text = n === 1 ? "All words" : "Highlight";
        rows[1].children[0].text = n === 2 ? "Support" : "Support 1";
        for (var j = 1; j < rows.length; j++) rows[j].visible = j < n;
        ui.layout.layout(true);
    }
    count.onChange = updateFonts;
    var button = ui.add("button", undefined, "Generate Motion");
    var summary = ui.add("statictext", undefined, "Script  /  Paste text below");
    // Keep the growing multiline control last so it cannot cover settings.
    var input = ui.add("edittext", undefined, "", { multiline: true });
    input.preferredSize = [280, 240];
    input.onChanging = function () {
        var script = splitScript(input.text);
        summary.text = "Script  /  " + script.count + " words  /  " + script.groups.length +
            " scenes  /  Auto: " + (script.count ? (readingTime(script).suggested / 30).toFixed(1) : "0") + " s";
    };
    button.onClick = function () {
        try {
            var chosen = [];
            for (var j = 0; j <= count.selection.index; j++) chosen.push(selectors[j].selection.text);
            generateMotion(planMotion(input.text, duration.text, style.selection.text, chosen));
        } catch (error) {
            alert(error.message);
        }
    };
    updateFonts();
    if (!docked) ui.show();
    return ui;
}
