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
