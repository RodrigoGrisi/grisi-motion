(function(root) {
function planMotion(input, seconds, style, fonts) {
    var text = input.trim();
    var value = String(seconds).trim().replace(",", ".");
    if (!text) throw Error("Enter a short phrase.");
    if (!/^\d+(\.\d+)?$/.test(value) || !(+value > 0 && +value <= 60))
        throw Error("Enter a duration up to 60 seconds.");
    if (style !== "Viral" && style !== "Minimal") throw Error("Choose a style.");
    var words = text.split(/\s+/);
    var frames = Math.round(+value * 30);
    var blocks = [];
    var first = 0;
    for (var i = 1; i <= words.length; i++) {
        if (i < words.length && i - first < 4 && !/[.!?]$/.test(words[i - 1])) continue;
        var start = Math.round(frames * first / words.length);
        var end = Math.round(frames * i / words.length);
        if (end - start < 6 * (i - first)) throw Error("Increase duration to allow at least six frames per word.");
        var tokens = words.slice(first, i);
        var hero = 0;
        var entries = [];
        for (var j = 1; j < tokens.length; j++)
            if (tokens[j].length > tokens[hero].length) hero = j;
        var supporting = 0;
        for (var k = 0; k < tokens.length; k++) {
            var role = k === hero ? 0 : 1 + supporting++ % 2;
            entries.push({
                text: tokens[k], role: role,
                start: start + Math.floor((end - start) * k / (tokens.length + 0.5))
            });
        }
        blocks.push({ words: entries, start: start, end: end });
        first = i;
    }
    return { fonts: fonts || ["Impact", "Georgia", "Arial Black"], frames: frames, blocks: blocks, style: style };
}

// Leave room for the Viral overshoot and the vertical entrance.
function fitWord(rect, role) {
    if (!(rect.width > 0 && rect.height > 0)) throw Error("Cannot measure text.");
    var ratio = Math.min([780, 590, 660][role] / rect.width, [284, 158, 196][role] / rect.height);
    if (ratio < 0.25) throw Error("Shorten the longest word for a readable size.");
    return {
        size: 100 * ratio, width: rect.width * ratio, height: rect.height * ratio,
        anchor: [rect.left + rect.width / 2, rect.top + rect.height / 2, 0]
    };
}

function stackWords(layouts, index) {
    var height = (layouts.length - 1) * 60;
    var before = 0;
    for (var i = 0; i < layouts.length; i++) {
        height += layouts[i].height;
        if (i < index) before += layouts[i].height + 60;
    }
    var item = layouts[index];
    var x = index % 2 ? 930 - item.width / 2 : 150 + item.width / 2;
    return [layouts.length === 1 ? 540 : x, 864 - height / 2 + before + item.height / 2, 0];
}

function animateWord(layer, word, end, layout, target, viral, nextStart) {
    var start = word.start / 30;
    var span = Math.min(viral ? 8 : 12, end - word.start - 1);
    var peak = start + Math.floor(span * 0.6) / 30;
    var finish = start + span / 30;
    var group = layer.property("ADBE Transform Group");
    group.property("ADBE Anchor Point").setValue(layout.anchor);
    var position = group.property("ADBE Position");
    var size = layout.size;
    var scale = group.property("ADBE Scale");
    var opening = nextStart !== undefined && nextStart - word.start >= 9;
    var arrival = opening ? [540, 864, 0] : target;
    var factor = opening ? Math.min(780 / layout.width, 350 / layout.height) : 1;
    var impact = size * factor;
    var settle = opening ? start + Math.min(6, nextStart - word.start - 4) / 30 : finish;
    var crest = opening ? start + 3 / 30 : peak;
    position.setValueAtTime(start, [arrival[0], arrival[1] + (viral ? 44 : 32), 0]);
    position.setValueAtTime(crest, [arrival[0], arrival[1] + 4, 0]);
    position.setValueAtTime(settle, arrival);
    var initial = impact * (viral ? 0.5 : 0.88);
    scale.setValueAtTime(start, [initial, initial, 100]);
    if (viral) scale.setValueAtTime(crest, [impact * 1.06, impact * 1.06, 100]);
    scale.setValueAtTime(settle, [impact, impact, 100]);
    if (opening) {
        position.setValueAtTime(nextStart / 30, target);
        scale.setValueAtTime(nextStart / 30, [size, size, 100]);
    }
    var opacity = group.property("ADBE Opacity");
    opacity.setValueAtTime(start, 0);
    opacity.setValueAtTime(crest, 100);
}

function addBlock(comp, block, plan) {
    var viral = plan.style === "Viral";
    var layouts = [];
    var layers = [];
    for (var i = 0; i < block.words.length; i++) {
        var word = block.words[i];
        var doc = new TextDocument(word.text);
        doc.fontSize = 192;
        doc.font = plan.fonts[word.role];
        doc.fillColor = viral && word.role === 0 ? [1, 0.84, 0.15] : [1, 1, 1];
        var layer = comp.layers.addText(doc);
        layer.inPoint = word.start / 30;
        layer.outPoint = block.end / 30;
        layers.push(layer);
        layouts.push(fitWord(layer.sourceRectAtTime(word.start / 30, false), word.role));
    }
    for (var j = 0; j < layers.length; j++)
        animateWord(layers[j], block.words[j], block.end, layouts[j], stackWords(layouts, j), viral,
            j === 0 && layers.length > 1 ? block.words[1].start : undefined);
}

function generateMotion(plan) {
    app.beginUndoGroup("Generate Grisi Motion");
    var comp;
    try {
        comp = app.project.items.addComp("Grisi Motion - " + plan.style, 1080, 1920, 1, plan.frames / 30, 30);
        for (var i = 0; i < plan.blocks.length; i++)
            addBlock(comp, plan.blocks[i], plan);
        comp.openInViewer();
        return comp;
    } catch (error) {
        throw Error(error.message + (comp ? " Partial composition created. Use Undo." : ""));
    } finally {
        app.endUndoGroup();
    }
}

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

showPanel(root);
})(this);
