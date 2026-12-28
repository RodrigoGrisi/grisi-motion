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
    var families = /*WINDOWS_FAMILIES*/["Impact", "Georgia", "Arial Black", "Arial", "Consolas", "Verdana", "Trebuchet MS"]/*END_FAMILIES*/;
    ui.children[0].text = "GRISI MOTION    /    Search " + families.length + " fonts    /    Preview creates a composition";
    var count = ui.add("dropdownlist", undefined, ["1 font", "2 fonts", "3 fonts"]);
    count.selection = 0;
    var rows = [];
    var selectors = [];
    var labels = ["Highlight", "Support 1", "Support 2"];
    var preview = {};
    var watching = -1;
    function refresh(index) {
        if (watching !== index || !selectors[index].selection) return;
        try {
            renderFontPreview(preview, selectors[index].selection.text, previewLine(input.text));
        } catch (error) {
            stopPreview();
            preview = {};
            alert(error.message);
        }
    }
    function stopPreview() {
        if (watching >= 0) rows[watching].children[3].text = "Preview";
        watching = -1;
    }
    function addPicker(index) {
        var row = ui.add("group");
        row.alignment = ["fill", "top"];
        rows.push(row);
        row.add("statictext", undefined, labels[index]).preferredSize = [85, 24];
        var search = row.add("edittext", undefined, "");
        search.preferredSize = [120, 26];
        search.helpTip = "Search installed fonts";
        var selector = row.add("dropdownlist", undefined, families);
        selector.preferredSize = [210, 26];
        selector.alignment = ["fill", "center"];
        var preferred = families.indexOf(["Impact", "Georgia", "Arial Black"][index]);
        selector.selection = preferred < 0 ? 0 : preferred;
        selectors.push(selector);
        var toggle = row.add("button", undefined, "Preview");
        toggle.onClick = function () {
            var active = watching === index;
            stopPreview();
            if (active || !selector.selection) return;
            watching = index;
            toggle.text = "Stop";
            refresh(index);
        };
        selector.onChange = function () { refresh(index); };
        search.onChanging = function () {
            var matches = matchingFonts(families, search.text);
            var previous = selector.selection ? selector.selection.text : "";
            selector.removeAll();
            for (var j = 0; j < matches.length; j++) selector.add("item", matches[j]);
            toggle.enabled = matches.length > 0;
            if (matches.length) selector.selection = Math.max(0, matches.indexOf(previous));
            else stopPreview();
        };
        search.onChange = function () { refresh(index); };
    }
    for (var i = 0; i < labels.length; i++) addPicker(i);
    function updateFonts() {
        var n = count.selection.index + 1;
        if (watching >= n) stopPreview();
        rows[0].children[0].text = n === 1 ? "All words" : "Highlight";
        rows[1].children[0].text = n === 2 ? "Support" : "Support 1";
        for (var j = 1; j < rows.length; j++) rows[j].visible = j < n;
        ui.layout.layout(true);
    }
    count.onChange = updateFonts;
    var separate = ui.add("checkbox", undefined, "Separate short words and punctuation");
    separate.value = false;
    var equalWidth = ui.add("checkbox", undefined, "Equal line width");
    equalWidth.value = false;
    var button = ui.add("button", undefined, "Generate Motion");
    var summary = ui.add("statictext", undefined, "Script  /  Paste text below");
    // Keep the growing multiline control last so it cannot cover settings.
    var input = ui.add("edittext", undefined, "", { multiline: true });
    input.preferredSize = [280, 240];
    input.onChanging = function () {
        var script = splitScript(input.text, separate.value);
        summary.text = "Script  /  " + script.count + " words  /  " + script.groups.length +
            " scenes  /  Auto: " + (script.count ? (readingTime(script).suggested / 30).toFixed(1) : "0") + " s";
    };
    separate.onClick = input.onChanging;
    input.onChange = function () { if (watching >= 0) refresh(watching); };
    button.onClick = function () {
        try {
            var chosen = [];
            for (var j = 0; j <= count.selection.index; j++) {
                if (!selectors[j].selection) throw Error("Clear the font search or choose a matching family.");
                chosen.push(selectors[j].selection.text);
            }
            stopPreview();
            generateMotion(planMotion(input.text, duration.text, style.selection.text, chosen, separate.value, equalWidth.value));
        } catch (error) {
            alert(error.message);
        }
    };
    updateFonts();
    if (!docked) ui.show();
    return ui;
}
