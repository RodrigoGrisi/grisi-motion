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
    var button = ui.add("button", undefined, "Generate Motion");
    button.onClick = function () {
        try {
            generateMotion(planMotion(input.text, duration.text, style.selection.text));
        } catch (error) {
            alert(error.message);
        }
    };
    if (!docked) ui.show();
    return ui;
}
