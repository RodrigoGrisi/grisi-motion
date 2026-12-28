function showPanel(root) {
    var docked = root instanceof Panel;
    var ui = docked ? root : new Window("palette", "Grisi Motion");
    ui.orientation = "column";
    ui.alignChildren = ["fill", "top"];
    ui.add("statictext", undefined, "GRISI MOTION    /    Grisicode");
    ui.add("statictext", undefined, "Short text");
    var input = ui.add("edittext", undefined, "", { multiline: true });
    input.preferredSize = [280, 88];
    var style = ui.add("dropdownlist", undefined, ["Viral", "Minimal"]);
    style.selection = 0;
    ui.add("statictext", undefined, "Duration (seconds)");
    var duration = ui.add("edittext", undefined, "5");
    var families = ["Impact", "Georgia", "Arial Black", "Arial", "Consolas", "Verdana", "Trebuchet MS"];
    var selectors = [];
    var labels = ["Highlight", "Support 1", "Support 2"];
    for (var i = 0; i < labels.length; i++) {
        var row = ui.add("group");
        row.add("statictext", undefined, labels[i]);
        var selector = row.add("dropdownlist", undefined, families);
        selector.selection = i;
        selectors.push(selector);
    }
    var button = ui.add("button", undefined, "Generate Motion");
    button.onClick = function () {
        try {
            generateMotion(planMotion(input.text, duration.text, style.selection.text, [
                selectors[0].selection.text, selectors[1].selection.text, selectors[2].selection.text
            ]));
        } catch (error) {
            alert(error.message);
        }
    };
    if (!docked) ui.show();
    return ui;
}
