(function(root) {
function planMotion(input, seconds, style) {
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
        if (end - start < 6) throw Error("Increase duration to allow at least six frames per block.");
        blocks.push({ text: words.slice(first, i).join(" "), start: start, end: end });
        first = i;
    }
    return { frames: frames, blocks: blocks, style: style };
}

function fitText(rect) {
    if (!(rect.width > 0 && rect.height > 0)) throw Error("Cannot measure text.");
    var scale = 100 * Math.min(1, 864 / rect.width, 1152 / rect.height);
    if (scale < 25) throw Error("Shorten the phrase for a readable size.");
    return { scale: scale, anchor: [rect.left + rect.width / 2, rect.top + rect.height / 2, 0] };
}

function addBlock(comp, block, style) {
    var viral = style === "Viral";
    var doc = new TextDocument(block.text);
    doc.fontSize = 192;
    doc.fillColor = viral ? [1, 0.84, 0.15] : [1, 1, 1];
    var layer = comp.layers.addText(doc);
    var start = block.start / 30;
    var finish = Math.min(block.start + (viral ? 7 : 14), block.end - 1) / 30;
    layer.inPoint = start;
    layer.outPoint = block.end / 30;
    var layout = fitText(layer.sourceRectAtTime(start, false));
    var group = layer.property("ADBE Transform Group");
    group.property("ADBE Anchor Point").setValue(layout.anchor);
    group.property("ADBE Position").setValue([540, 864, 0]);
    var size = layout.scale;
    var scale = group.property("ADBE Scale");
    if (viral) {
        scale.setValueAtTime(start, [size * 0.65, size * 0.65, 100]);
        scale.setValueAtTime(finish, [size, size, 100]);
    } else {
        scale.setValue([size, size, 100]);
    }
    var opacity = group.property("ADBE Opacity");
    opacity.setValueAtTime(start, 0);
    opacity.setValueAtTime(finish, 100);
}

function generateMotion(plan) {
    app.beginUndoGroup("Generate Grisi Motion");
    var comp;
    try {
        comp = app.project.items.addComp("Grisi Motion - " + plan.style, 1080, 1920, 1, plan.frames / 30, 30);
        for (var i = 0; i < plan.blocks.length; i++)
            addBlock(comp, plan.blocks[i], plan.style);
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

showPanel(root);
})(this);
