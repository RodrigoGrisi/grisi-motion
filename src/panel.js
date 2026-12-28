function colorPicker(parent, captions, changed) {
    var box = parent.add("group");
    box.orientation = "column";
    box.alignChildren = ["fill", "top"];
    var count = box.add("dropdownlist", undefined, [
        captions ? "Default white" : "Style colors", "1 color", "2 colors", "3 colors"
    ]);
    count.selection = 0;
    var palette = {
        Gold: "#FFD626", White: "#FFFFFF", Cyan: "#37E4FF", Lime: "#C1FF38",
        Coral: "#FF605C", Orange: "#FF922E", Pink: "#FF529B", Violet: "#AC81FF",
        Blue: "#427BFF", Black: "#000000"
    };
    var names = ownKeys(palette);
    var rows = [];
    function addRow(index) {
        var row = box.add("group");
        var label = row.add("statictext", undefined, "Color");
        label.preferredSize = [85, 24];
        var menu = row.add("dropdownlist", undefined, names.concat(["Custom HEX"]));
        menu.selection = index;
        var field = row.add("edittext", undefined, palette[names[index]]);
        field.preferredSize = [90, 26];
        var sample = row.add("panel");
        sample.preferredSize = [38, 24];
        sample.onDraw = function () {
            var rgb;
            try { rgb = parseColor(field.text); } catch (error) { return; }
            var g = sample.graphics;
            g.newPath();
            g.rectPath(1, 1, 36, 22);
            g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, rgb.concat([1])));
        };
        function redraw() {
            sample.notify("onDraw");
            changed();
        }
        menu.onChange = function () {
            if (menu.selection && menu.selection.index < names.length) {
                field.text = palette[menu.selection.text];
                redraw();
            }
        };
        field.onChange = function () {
            menu.selection = names.length;
            redraw();
        };
        rows.push({ row: row, label: label, field: field });
    }
    for (var i = 0; i < 3; i++) addRow(i);
    function update() {
        var n = count.selection.index;
        for (var j = 0; j < rows.length; j++) {
            rows[j].row.visible = j < n;
            rows[j].label.text = captions ? "Cue " + (j + 1) :
                (n === 1 ? "All words" : ["Highlight", n === 2 ? "Support" : "Support 1", "Support 2"][j]);
        }
    }
    update();
    count.onChange = function () { update(); changed(); };
    return function () {
        var colors = [];
        for (var j = 0; j < count.selection.index; j++) colors.push(parseColor(rows[j].field.text));
        return colors;
    };
}

function sceneEditor(page, input, separate, goBack) {
    page.orientation = "column";
    page.alignChildren = ["fill", "top"];
    var mode = page.add("dropdownlist", undefined, ["Smart grouping", "Manual scenes", "Literal text"]);
    mode.selection = 0;
    var row = page.add("group");
    function limit(label, value) {
        row.add("statictext", undefined, label);
        var control = row.add("dropdownlist", undefined, ["1", "2", "3", "4", "5", "6"]);
        control.selection = value - 1;
        return control;
    }
    var min = limit("Min words", 2);
    var max = limit("Max words", 6);
    var punctuation = page.add("checkbox", undefined, "Break at sentence endings");
    var avoid = page.add("checkbox", undefined, "Avoid isolated words");
    punctuation.value = avoid.value = true;
    page.add("statictext", undefined, "[phrase] locks a scene. Use | for exact cuts.");
    var actions = page.add("group");
    var preview = actions.add("button", undefined, "Preview Scenes");
    var apply = actions.add("button", undefined, "Apply to Compose");
    var status = page.add("statictext", undefined, "Preview, edit cuts below, then apply.");
    var draft = page.add("edittext", undefined, "", { multiline: true });
    draft.preferredSize = [320, 230];
    var original;
    function settings() {
        var automatic = mode.selection.index === 0;
        return { smart: automatic, manual: mode.selection.index === 1, literal: mode.selection.index === 2,
            min: automatic ? Number(min.selection.text) : 2, max: automatic ? Number(max.selection.text) : 4,
            punctuation: punctuation.value, avoidSingle: avoid.value };
    }
    function changed() {
        row.enabled = mode.selection.index === 0;
        punctuation.enabled = avoid.enabled = mode.selection.index !== 1;
        input.onChanging();
        apply.enabled = false;
        status.text = "Refresh preview to review changes.";
    }
    mode.onChange = min.onChange = max.onChange = changed;
    punctuation.onClick = avoid.onClick = changed;
    apply.enabled = false;
    preview.onClick = function () {
        try {
            var options = settings();
            var script = splitScript(input.text, separate.value, options);
            if (!script.groups.length) throw Error("Enter text in Compose first.");
            original = input.text;
            draft.text = scenePreview(script);
            status.text = script.groups.length + " scenes / " + (options.literal ? "Literal preview only" : "Apply switches to Manual scenes");
            apply.enabled = !options.literal;
        } catch (error) {
            apply.enabled = false;
            status.text = error.message;
        }
    };
    apply.onClick = function () {
        try {
            if (original !== input.text) throw Error("Compose changed. Refresh preview first.");
            var options = settings();
            options.manual = true;
            var script = splitScript(draft.text, separate.value, options);
            if (!script.groups.length) throw Error("Enter at least one scene.");
            input.text = draft.text;
            mode.selection = 1;
            changed();
            goBack();
        } catch (error) { status.text = error.message; }
    };
    return settings;
}

function captionsPanel(tab, families, stopPreview) {
    tab.orientation = "column";
    tab.alignChildren = ["fill", "top"];
    tab.add("statictext", undefined, "Open your video composition before generating.");
    var mode = tab.add("dropdownlist", undefined, ["SRT - use timestamps", "Plain text - estimate timing"]);
    mode.selection = 0;
    tab.add("statictext", undefined, "Estimated timing does not follow speech.");
    var font = tab.add("dropdownlist", undefined, families);
    font.selection = Math.max(0, listIndex(families, "Arial Black"));
    tab.add("statictext", undefined, "Bottom margin");
    var margin = tab.add("dropdownlist", undefined, ["10%", "15%", "20%", "25%"]);
    margin.selection = 2;
    var caps = tab.add("checkbox", undefined, "ALL CAPS");
    caps.value = false;
    var readColors = colorPicker(tab, true, function () { tab.layout.layout(true); });
    var button = tab.add("button", undefined, "Generate Captions");
    tab.add("statictext", undefined, "Paste SRT or plain text below");
    var input = tab.add("edittext", undefined, "", { multiline: true });
    input.preferredSize = [320, 260];
    button.onClick = function () {
        try {
            stopPreview();
            generateCaptions(input.text, mode.selection.index === 0,
                font.selection.text, parseInt(margin.selection.text, 10) / 100, caps.value, readColors());
        } catch (error) {
            alert(error.message);
        }
    };
}

function effectsPanel(tab, generate) {
    tab.orientation = "column";
    tab.alignChildren = ["fill", "top"];
    var enabled = tab.add("checkbox", undefined, "Use custom effects");
    enabled.value = false;
    var recipes = {
        "Punch": ["Rise", "Pop", "Fast", "Shrink + fade", false],
        "Editorial": ["Alternate sides", "None", "Smooth", "Lift + fade", true],
        "Signal": ["Digital shift", "Zoom", "Fast", "Cut", false]
    };
    tab.add("statictext", undefined, "Start with a mix or adjust any setting below");
    var buttons = tab.add("group");
    function activate() { enabled.value = true; }
    function menu(label, items) {
        tab.add("statictext", undefined, label);
        var control = tab.add("dropdownlist", undefined, items);
        control.selection = 0;
        control.onChange = activate;
        return control;
    }
    var move = menu("Movement", ["Rise", "Alternate sides", "Digital shift", "Still"]);
    var scale = menu("Scale", ["Pop", "Zoom", "None"]);
    var speed = menu("Entrance speed", ["Fast", "Medium", "Smooth"]);
    var exit = menu("Exit", ["Cut", "Fade", "Lift + fade", "Shrink + fade"]);
    var fade = tab.add("checkbox", undefined, "Fade in");
    fade.value = true;
    fade.onClick = activate;
    eachValue(ownKeys(recipes), function (name) {
        buttons.add("button", undefined, name).onClick = function () {
            var options = recipes[name];
            eachValue([move, scale, speed, exit], function (control, i) {
                control.selection = control.find(options[i]);
            });
            fade.value = options[4];
            activate();
        };
    });
    tab.add("statictext", undefined, "Uncheck custom effects to restore the style animation.");
    tab.add("button", undefined, "Generate Motion").onClick = generate;
    return function () {
        if (!enabled.value) return null;
        return { move: move.selection.text, scale: scale.selection.text,
            speed: speed.selection.text, exit: exit.selection.text, fade: fade.value };
    };
}

function showPanel(root) {
    var docked = root instanceof Panel;
    var windowRoot = docked ? root : new Window("palette", "Grisi Motion");
    windowRoot.orientation = "column";
    windowRoot.alignChildren = ["fill", "top"];
    // A separate row avoids the docked tabbedpanel drawing its header over the page.
    windowRoot.spacing = 12;
    var navigation = windowRoot.add("group");
    navigation.orientation = "row";
    navigation.alignment = ["fill", "top"];
    var container = windowRoot;
    if (adobe) {
        container = windowRoot.add("group");
        container.orientation = "stack";
        container.alignChildren = ["fill", "top"];
        windowRoot.onResize = windowRoot.onResizing = function () { this.layout.resize(); };
    }
    var pages = [];
    function selectPage(index) {
        for (var i = 0; i < pages.length; i++) {
            pages[i].visible = i === index;
            navigation.children[i].enabled = i !== index;
        }
        windowRoot.layout.layout(true);
    }
    function addPage(title) {
        var index = pages.length;
        var button = navigation.add("button", undefined, title);
        button.preferredSize = [96, 30];
        button.onClick = function () { selectPage(index); };
        var page = container.add("group");
        page.alignment = ["fill", "top"];
        pages.push(page);
        return page;
    }
    var ui = addPage("Compose");
    var effects = addPage("Effects");
    var captions = addPage("Captions");
    ui.orientation = "column";
    ui.alignChildren = ["fill", "top"];
    ui.add("statictext", undefined, "GRISI MOTION    /    Grisicode");
    var style = ui.add("dropdownlist", undefined, ["Viral", "Minimal"]);
    style.selection = 0;
    ui.add("statictext", undefined, "Duration (Auto or seconds)");
    var duration = ui.add("edittext", undefined, "Auto");
    var families = /*WINDOWS_FAMILIES*/["Impact", "Georgia", "Arial Black", "Arial", "Consolas", "Verdana", "Trebuchet MS"]/*END_FAMILIES*/;
    if (adobe) families = adobe.fonts(families);
    ui.children[0].text = "GRISI MOTION    /    Search " + families.length + " fonts    /    Preview creates a composition";
    var count = ui.add("dropdownlist", undefined, ["1 font", "2 fonts", "3 fonts"]);
    count.selection = 0;
    var rows = [];
    var selectors = [];
    var labels = ["Highlight", "Support 1", "Support 2"];
    var preview = {};
    var watching = -1;
    function refresh(index) {
        if (watching !== index || !selectors[index] || !selectors[index].selection) return;
        try {
            renderFontPreview(preview, selectors[index].selection.text, displayCase(previewLine(input.text), caps.value),
                motionColor(readColors(), index, style.selection.index === 0));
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
        var preferred = listIndex(families, ["Impact", "Georgia", "Arial Black"][index]);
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
            if (matches.length) selector.selection = Math.max(0, listIndex(matches, previous));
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
        windowRoot.layout.layout(true);
    }
    count.onChange = updateFonts;
    var separate = ui.add("checkbox", undefined, "Separate short words and punctuation");
    separate.value = false;
    var equalWidth = ui.add("checkbox", undefined, "Equal line width");
    equalWidth.value = false;
    var caps = ui.add("checkbox", undefined, "ALL CAPS");
    caps.value = false;
    caps.onClick = function () { if (watching >= 0) refresh(watching); };
    var readColors = colorPicker(ui, false, function () {
        windowRoot.layout.layout(true);
        if (watching >= 0) refresh(watching);
    });
    var button = ui.add("button", undefined, "Generate Motion");
    var summary = ui.add("statictext", undefined, "Script  /  Paste text below");
    // Keep the growing multiline control last so it cannot cover settings.
    var input = ui.add("edittext", undefined, "", { multiline: true });
    input.preferredSize = [280, 240];
    var getSettings = sceneEditor(addPage("Scenes"), input, separate, function () { selectPage(0); });
    input.onChanging = function () {
        var script;
        try { script = splitScript(input.text, separate.value, getSettings()); }
        catch (error) { summary.text = error.message; return; }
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
            var plan = planMotion(input.text, duration.text, style.selection.text, chosen, separate.value, equalWidth.value, getSettings());
            plan.colors = readColors();
            plan.allCaps = caps.value;
            plan.effects = readEffects();
            generateMotion(plan);
        } catch (error) {
            alert(error.message);
        }
    };
    captionsPanel(captions, families, stopPreview);
    var readEffects = effectsPanel(effects, button.onClick);
    updateFonts();
    selectPage(0);
    if (!docked) { if (adobe) windowRoot.center(); windowRoot.show(); }
    return windowRoot;
}
