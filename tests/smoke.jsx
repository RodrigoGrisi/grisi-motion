function check(ok, message) {
    if (!ok) throw Error(message);
}
var panel = showPanel(root);
var count = panel.children[4];
for (var n = 0; n < 3; n++) {
    count.selection = n;
    count.onChange();
    check(panel.children[6].visible === (n > 0) && panel.children[7].visible === (n > 1), "font rows " + n);
}
panel.children[10].text = "Você sabe das novidades do wordpress 7.2";
panel.children[3].text = "3";
panel.children[8].onClick();
var comp = app.project.activeItem;
check(comp && comp.width === 1080 && comp.height === 1920 && comp.numLayers === 7, "composition");
var layer = comp.layer(1);
var group = layer.property("ADBE Transform Group");
check(Math.abs(layer.inPoint - planMotion(panel.children[10].text, 3, "Viral").blocks[1].words[2].start / 30) < 0.001 && layer.outPoint === 3, "timing");
check(group.property("ADBE Scale").numKeys === 3, "scale");
var opacity = group.property("ADBE Opacity");
check(opacity.numKeys === 2 && Math.abs(opacity.keyTime(1) - layer.inPoint) < 0.001 && opacity.keyValue(2) === 100, "opacity");
var other = generateMotion(planMotion("Você sabe das novidades do wordpress 7.2", "3,5", "Minimal"));
check(other.id !== comp.id && other.duration === 3.5 && comp.numLayers === 7, "independent compositions");
var paragraph = "Você sabia que o WordPress recebeu uma nova atualização?\n";
panel.children[10].text = paragraph.repeat(15);
panel.children[10].onChanging();
check(panel.children[9].text.indexOf("135 words") >= 0, "script summary");
panel.children[3].text = "Auto";
panel.children[8].onClick();
var longComp = app.project.activeItem;
check(longComp.numLayers === 15 && longComp.duration > 60, "long script");
for (var p = 1; p <= 15; p++) {
    var nested = longComp.layer(p);
    check(nested.source.numLayers === 9, "editable paragraph");
    check(nested.source.layer(9).inPoint === 0, "local timing");
    check(Math.abs(nested.startTime - nested.inPoint) < 0.001, "paragraph offset");
    if (p > 1) check(Math.abs(nested.outPoint - longComp.layer(p - 1).inPoint) < 0.001, "continuity");
}
writeLn("Grisi Motion smoke passed");
