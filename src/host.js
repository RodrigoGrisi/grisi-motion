function fontName(name) { return adobe ? adobe.fontName(name) : name; }
function transformGroup(layer) {
    var group = layer.property("ADBE Transform Group");
    return adobe ? adobe.transform(group) : group;
}
function addStyledText(comp, doc) {
    if (adobe) adobe.prepare(doc);
    return comp.layers.addText(doc);
}

function generateCaptions(input, timed, font, bottom, allCaps, colors) {
    var video = app.project.activeItem;
    if (!(video instanceof CompItem)) throw Error("Open the video composition first.");
    var cues = captionCues(input, timed, video.duration, video.frameRate);
    var w = video.width, h = video.height;
    app.beginUndoGroup("Grisi Motion captions");
    var comp;
    try {
        comp = app.project.items.addComp("Grisi Captions - " + video.name, w, h,
            video.pixelAspect, video.duration, video.frameRate);
        comp.layers.add(video);
        for (var i = 0; i < cues.length; i++) {
            var cue = cues[i];
            var doc = new TextDocument(captionLines(displayCase(cue.text, allCaps)).replace(/\n/g, adobe ? "\r" : "\n"));
            doc.font = fontName(font);
            doc.fontSize = Math.min(w * 0.069, h * 0.075);
            doc.fillColor = colors && colors.length ? colors[i % colors.length] : [1, 1, 1];
            doc.applyStroke = true;
            doc.strokeColor = [0, 0, 0];
            doc.strokeWidth = doc.fontSize * 0.065;
            var layer = addStyledText(comp, doc);
            layer.inPoint = cue.start;
            layer.outPoint = cue.end;
            var rect = layer.sourceRectAtTime(cue.start, false);
            var size = Math.min(100, 84 * w / rect.width, 18 * h / rect.height);
            if (!(rect.width > 0 && rect.height > 0 && size >= 50))
                throw Error("Shorten caption " + (i + 1) + " to fit.");
            var group = transformGroup(layer);
            group.property("ADBE Anchor Point").setValue([rect.left + rect.width / 2, rect.top + rect.height, 0]);
            group.property("ADBE Position").setValue([w / 2, h * (1 - bottom), 0]);
            group.property("ADBE Scale").setValue([size, size, 100]);
        }
        comp.openInViewer();
        return comp;
    } catch (error) {
        throw Error(error.message + (comp ? " Partial composition created. Use Undo." : ""));
    } finally {
        app.endUndoGroup();
    }
}

function animateWord(layer, word, end, layout, target, viral, nextStart) {
    var start = word.start / 30;
    var span = Math.min(viral ? 8 : 12, end - word.start - 1);
    var peak = start + Math.floor(span * 0.6) / 30;
    var finish = start + span / 30;
    var group = transformGroup(layer);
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

function applyEffects(layer, word, end, layout, target, index, fx) {
    var tracks = effectTracks(word.start, end, layout, target, index, fx);
    var group = transformGroup(layer);
    group.property("ADBE Anchor Point").setValue(layout.anchor);
    function write(name, keys, fallback) {
        var prop = group.property(name);
        if (!keys.length) prop.setValue(fallback);
        for (var i = 0; i < keys.length; i++)
            prop.setValueAtTime(keys[i][0] / 30, keys[i][1]);
    }
    write("ADBE Position", tracks.position, target);
    write("ADBE Scale", tracks.scale, [layout.size, layout.size, 100]);
    write("ADBE Opacity", tracks.opacity, 100);
}

function addBlock(comp, block, plan) {
    var viral = plan.style === "Viral";
    var layouts = [];
    var layers = [];
    for (var i = 0; i < block.words.length; i++) {
        var word = block.words[i];
        var doc = new TextDocument(displayCase(word.text, plan.allCaps));
        doc.fontSize = 192;
        doc.font = fontName(plan.fonts[word.role]);
        doc.fillColor = motionColor(plan.colors, word.role, viral);
        var layer = addStyledText(comp, doc);
        layer.inPoint = word.start / 30;
        layer.outPoint = block.end / 30;
        layers.push(layer);
        var rect = layer.sourceRectAtTime(word.start / 30, false);
        layouts.push(plan.equalWidth ? rect : fitWord(rect, word.role));
    }
    if (plan.equalWidth) layouts = fitEqualWidth(layouts);
    for (var j = 0; j < layers.length; j++) {
        var target = stackWords(layouts, j, plan.longScript, plan.equalWidth);
        if (plan.effects) {
            applyEffects(layers[j], block.words[j], block.end, layouts[j], target, j, plan.effects);
        } else {
            var opening = !plan.equalWidth && !plan.longScript && j === 0 && layers.length > 1;
            animateWord(layers[j], block.words[j], block.end, layouts[j], target, viral,
                opening ? block.words[1].start : undefined);
        }
    }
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

// ScriptUI drawString does not forward the font family to the renderer.
// Only edit the dedicated preview created by this panel session.
function renderFontPreview(state, family, sample, color) {
    app.beginUndoGroup("Grisi Motion font preview");
    try {
        if (!state.comp) {
            state.name = "Grisi Motion - Font preview " + new Date().getTime();
            state.comp = app.project.items.addComp(state.name, 1600, 240, 1, 5, 30);
            state.layer = state.comp.layers.addText(sample);
            state.layer.name = state.name;
        }
        var comp = state.comp;
        var layer = state.layer;
        if (comp.name !== state.name || comp.numLayers !== 1 || layer.name !== state.name ||
            comp.layer(1).id !== layer.id) throw Error("Preview changed. Reopen the panel to preview again.");
        var doc = new TextDocument(sample);
        doc.font = fontName(family);
        doc.fontSize = 120;
        doc.fillColor = color || [1, 1, 1];
        if (adobe) adobe.prepare(doc);
        layer.property("ADBE Text Properties").property("ADBE Text Document").setValue(doc);
        var rect = layer.sourceRectAtTime(0, false);
        if (!(rect.width > 0 && rect.height > 0)) throw Error("Cannot measure this sample.");
        var scale = Math.min(100, 148000 / rect.width, 18000 / rect.height);
        var group = transformGroup(layer);
        group.property("ADBE Anchor Point").setValue([rect.left, rect.top + rect.height / 2, 0]);
        group.property("ADBE Position").setValue([60, 120, 0]);
        group.property("ADBE Scale").setValue([scale, scale, 100]);
        comp.openInViewer();
    } finally {
        app.endUndoGroup();
    }
}
