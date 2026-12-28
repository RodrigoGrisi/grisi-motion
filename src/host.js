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
