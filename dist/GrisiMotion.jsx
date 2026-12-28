(function(root) {
function splitScript(input) {
    var lines = input.trim().split(/[\r\n]+/);
    var groups = [];
    var count = 0;
    for (var line = 0; line < lines.length; line++) {
        if (!lines[line].trim()) continue;
        var words = lines[line].trim().split(/\s+/);
        count += words.length;
        var first = 0;
        for (var i = 1; i <= words.length; i++) {
            if (i < words.length && !/[.!?…]["'”)]?$/.test(words[i - 1])) continue;
            while (first < i) {
                // Split five words into 3 + 2 instead of leaving a single word.
                var take = i - first === 5 ? 3 : Math.min(4, i - first);
                // Keep short Portuguese articles and prepositions with the following noun.
                if (take === 4 && first + take < i &&
                    /^(a|o|os|as|um|uma|de|do|da|para|com|em|e)$/i.test(words[first + 3])) take--;
                var tokens = words.slice(first, first + take);
                first += take;
                groups.push({ paragraph: line, tokens: tokens, pause: first === i ? 8 : 0 });
            }
        }
    }
    return { groups: groups, count: count };
}

function readingTime(script) {
    var minimum = 0;
    var suggested = 0;
    var hold = script.count > 12 ? 30 : 18;
    for (var i = 0; i < script.groups.length; i++) {
        var group = script.groups[i];
        var base = hold + 7 * (group.tokens.length - 1);
        minimum += base;
        suggested += Math.max(base, 14 * group.tokens.length + group.pause);
    }
    return { hold: hold, minimum: minimum, suggested: Math.max(150, suggested) };
}

function planMotion(input, seconds, style, fonts) {
    var script = splitScript(input);
    if (!script.count) throw Error("Enter a script.");
    var timing = readingTime(script);
    var value = String(seconds).trim().replace(",", ".").toLowerCase();
    if (value !== "auto" && (!/^\d+(\.\d+)?$/.test(value) || !(+value > 0 && +value <= 3600)))
        throw Error("Enter Auto or a duration up to 3600 seconds.");
    var frames = value === "auto" ? timing.suggested : Math.round(+value * 30);
    if (frames > 108000) throw Error("Split the script into shorter parts.");
    if (frames < timing.minimum)
        throw Error("Use Auto or at least " + Math.ceil(timing.minimum / 3) / 10 + " seconds.");
    if (style !== "Viral" && style !== "Minimal") throw Error("Choose a style.");
    var blocks = [];
    var start = 0;
    var extra = frames - timing.minimum;
    var weight = 0;
    var total = 0;
    for (var g = 0; g < script.groups.length; g++)
        total += 14 * script.groups[g].tokens.length + script.groups[g].pause;
    for (var i = 0; i < script.groups.length; i++) {
        var group = script.groups[i];
        var tokens = group.tokens;
        var previous = weight;
        weight += 14 * tokens.length + group.pause;
        var base = timing.hold + 7 * (tokens.length - 1);
        var end = start + base + Math.round(extra * weight / total) - Math.round(extra * previous / total);
        var step = Math.min(script.count > 12 ? 10 : 15, Math.floor((end - start - timing.hold) / Math.max(1, tokens.length - 1)));
        var hero = 0;
        var entries = [];
        for (var j = 1; j < tokens.length; j++)
            if (tokens[j].length > tokens[hero].length) hero = j;
        var supporting = 0;
        for (var k = 0; k < tokens.length; k++) {
            var role = k === hero ? 0 : 1 + supporting++ % 2;
            entries.push({
                text: tokens[k], role: role,
                start: start + step * k
            });
        }
        blocks.push({ paragraph: group.paragraph, words: entries, start: start, end: end });
        start = end;
    }
    fonts = fonts || ["Impact"];
    var support = fonts[1] || fonts[0];
    return { longScript: script.count > 12, fonts: [fonts[0], support, fonts[2] || support], frames: frames, blocks: blocks, style: style };
}

// Preserve absolute scene times in the plan and key each nested composition from zero.
function paragraphTracks(blocks) {
    var tracks = [];
    var track;
    for (var i = 0; i < blocks.length; i++) {
        var block = blocks[i];
        if (!track || track.id !== block.paragraph) {
            track = { id: block.paragraph, start: block.start, blocks: [] };
            tracks.push(track);
        }
        track.end = block.end;
        var words = [];
        for (var j = 0; j < block.words.length; j++) {
            var word = block.words[j];
            words.push({ text: word.text, role: word.role, start: word.start - track.start });
        }
        track.blocks.push({ start: block.start - track.start, end: block.end - track.start, words: words });
    }
    return tracks;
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

function stackWords(layouts, index, longScript) {
    var height = (layouts.length - 1) * 60;
    var before = 0;
    for (var i = 0; i < layouts.length; i++) {
        height += layouts[i].height;
        if (i < index) before += layouts[i].height + 60;
    }
    var item = layouts[index];
    var x = !longScript && index % 2 ? 930 - item.width / 2 : 150 + item.width / 2;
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
        animateWord(layers[j], block.words[j], block.end, layouts[j], stackWords(layouts, j, plan.longScript), viral,
            !plan.longScript && j === 0 && layers.length > 1 ? block.words[1].start : undefined);
}

function generateMotion(plan) {
    app.beginUndoGroup("Generate Grisi Motion");
    var comp;
    try {
        comp = app.project.items.addComp("Grisi Motion - " + plan.style, 1080, 1920, 1, plan.frames / 30, 30);
        var tracks = paragraphTracks(plan.blocks);
        for (var i = 0; i < tracks.length; i++) {
            var track = tracks[i];
            var target = comp;
            if (tracks.length > 1) {
                target = app.project.items.addComp(comp.name + " - Paragraph " + (i + 1),
                    1080, 1920, 1, (track.end - track.start) / 30, 30);
                var layer = comp.layers.add(target);
                layer.startTime = track.start / 30;
                layer.inPoint = track.start / 30;
                layer.outPoint = track.end / 30;
            }
            for (var j = 0; j < track.blocks.length; j++)
                addBlock(target, track.blocks[j], plan);
        }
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

showPanel(root);
})(this);
