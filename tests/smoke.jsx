function check(ok, message) {
    if (!ok) throw Error(message);
}
var panel = showPanel(root);
panel.children[2].text = "Olá mundo. Ideias ganham movimento";
panel.children[6].onClick();
var comp = app.project.activeItem;
check(comp && comp.width === 1080 && comp.height === 1920 && comp.numLayers === 2, "composition");
var layer = comp.layer(1);
var group = layer.property("ADBE Transform Group");
check(Math.abs(layer.inPoint - 2) < 0.001 && layer.outPoint === 5, "timing");
check(group.property("ADBE Scale").numKeys === 2, "scale");
var opacity = group.property("ADBE Opacity");
check(opacity.numKeys === 2 && opacity.keyTime(1) === 2 && opacity.keyValue(2) === 100, "opacity");
var other = generateMotion(planMotion("Ação", "3,5", "Minimal"));
check(other.id !== comp.id && other.duration === 3.5 && comp.numLayers === 2, "independent compositions");
writeLn("Grisi Motion smoke passed");
