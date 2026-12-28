function check(ok, message) {
    if (!ok) throw Error(message);
}
var panel = showPanel(root);
panel.children[2].text = "Você sabe das novidades do wordpress 7.2";
panel.children[5].text = "3";
panel.children[9].onClick();
var comp = app.project.activeItem;
check(comp && comp.width === 1080 && comp.height === 1920 && comp.numLayers === 7, "composition");
var layer = comp.layer(1);
var group = layer.property("ADBE Transform Group");
check(Math.abs(layer.inPoint - 73 / 30) < 0.001 && layer.outPoint === 3, "timing");
check(group.property("ADBE Scale").numKeys === 3, "scale");
var opacity = group.property("ADBE Opacity");
check(opacity.numKeys === 2 && Math.abs(opacity.keyTime(1) - layer.inPoint) < 0.001 && opacity.keyValue(2) === 100, "opacity");
var other = generateMotion(planMotion("Você sabe das novidades do wordpress 7.2", "3,5", "Minimal"));
check(other.id !== comp.id && other.duration === 3.5 && comp.numLayers === 7, "independent compositions");
writeLn("Grisi Motion smoke passed");
