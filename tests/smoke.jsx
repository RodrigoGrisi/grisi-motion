function check(ok, message) {
    if (!ok) throw Error(message);
}
var windowRoot = showPanel(root);
var navigation = windowRoot.children[0];
var panel = windowRoot.children[1];
function checkPage(index) {
    for (var i = 0; i < 3; i++) {
        check(windowRoot.children[i + 1].visible === (i === index), "page visibility " + i);
        check(navigation.children[i].enabled === (i !== index), "navigation state " + i);
    }
}
check(navigation.children.length === 3, "all navigation buttons");
checkPage(0);
var count = panel.children[4];
for (var n = 0; n < 3; n++) {
    count.selection = n;
    count.onChange();
    check(panel.children[6].visible === (n > 0) && panel.children[7].visible === (n > 1), "font rows " + n);
}
check(!panel.children[8].value, "grouped by default");
panel.children[12].text = "um plano de ação !";
panel.children[10].onClick();
var grouped = app.project.activeItem;
check(grouped.numLayers === 2, "grouped connectors");
panel.children[8].value = true;
panel.children[8].onClick();
panel.children[12].text = "um plano de ação!";
panel.children[10].onClick();
check(app.project.activeItem.numLayers === 5, "separate punctuation and connectors");
panel.children[12].text = "Você sabe das novidades do wordpress 7.2";
panel.children[3].text = "3";
panel.children[10].onClick();
var comp = app.project.activeItem;
check(comp && comp.width === 1080 && comp.height === 1920 && comp.numLayers === 7, "composition");
var layer = comp.layer(1);
var group = layer.property("ADBE Transform Group");
check(Math.abs(layer.inPoint - planMotion(panel.children[12].text, 3, "Viral", null, true).blocks[1].words[2].start / 30) < 0.001 && layer.outPoint === 3, "timing");
check(group.property("ADBE Scale").numKeys === 3, "scale");
var opacity = group.property("ADBE Opacity");
check(opacity.numKeys === 2 && Math.abs(opacity.keyTime(1) - layer.inPoint) < 0.001 && opacity.keyValue(2) === 100, "opacity");
var other = generateMotion(planMotion("Você sabe das novidades do wordpress 7.2", "3,5", "Minimal"));
check(other.id !== comp.id && other.duration === 3.5 && comp.numLayers === 7, "independent compositions");
panel.children[8].value = false;
var paragraph = "Você sabia que o WordPress recebeu uma nova atualização?\n";
panel.children[12].text = paragraph.repeat(15);
panel.children[12].onChanging();
check(panel.children[11].text.indexOf("135 words") >= 0, "script summary");
panel.children[3].text = "Auto";
panel.children[10].onClick();
var longComp = app.project.activeItem;
check(longComp.numLayers === 15 && longComp.duration > 60, "long script");
for (var p = 1; p <= 15; p++) {
    var nested = longComp.layer(p);
    check(nested.source.numLayers === 6, "editable paragraph");
    check(nested.source.layer(6).inPoint === 0, "local timing");
    check(Math.abs(nested.startTime - nested.inPoint) < 0.001, "paragraph offset");
    if (p > 1) check(Math.abs(nested.outPoint - longComp.layer(p - 1).inPoint) < 0.001, "continuity");
}
var picker = panel.children[5].children;
panel.children[12].text = "Seu site está lento?\nTexto adicional";
picker[1].text = "georg";
picker[1].onChanging();
check(picker[2].selection.text === "Georgia", "search results");
picker[3].onClick();
var previewComp = app.project.activeItem;
var previewText = previewComp.layer(1).property("ADBE Text Properties").property("ADBE Text Document");
check(previewText.value.font === "Georgia" && previewText.value.text === "Seu site está lento?", "sample");
picker[1].text = "Impact";
picker[1].onChanging();
picker[2].onChange();
check(app.project.activeItem.id === previewComp.id && previewText.value.font === "Impact", "live font");
picker[3].onClick();
count.selection = 0;
count.onChange();
panel.children[1].selection = 1;
panel.children[8].value = true;
panel.children[9].value = true;
panel.children[12].text = "Não deixe que esses";
panel.children[10].onClick();
var poster = app.project.activeItem;
check(poster.numLayers === 4, "four poster lines");
var firstWidth;
for (var row = 1; row <= 4; row++) {
    var line = poster.layer(row);
    var transform = line.property("ADBE Transform Group");
    var size = transform.property("ADBE Scale");
    var finalSize = size.keyValue(size.numKeys);
    var width = line.sourceRectAtTime(4, false).width * finalSize[0] / 100;
    if (row === 1) firstWidth = width;
    check(Math.abs(width - firstWidth) < 1 && finalSize[0] === finalSize[1], "uniform width");
    check(transform.property("ADBE Position").keyValue(3)[0] === 540, "centered line");
}
var fx = windowRoot.children[2];
navigation.children[1].onClick();
checkPage(1);
for (var mix = 0; mix < 3; mix++) {
    fx.children[2].children[mix].onClick();
    fx.children[13].onClick();
    var result = app.project.activeItem;
    check(result.id !== poster.id && result.numLayers === 4, "effects generation");
    result.name = ["Punch", "Editorial", "Signal"][mix];
    var props = result.layer(1).property("ADBE Transform Group");
    check(props.property("ADBE Position").numKeys === [3,5,5][mix], "position mix " + mix);
    check(props.property("ADBE Scale").numKeys === [5,0,2][mix], "scale mix " + mix);
    check(props.property("ADBE Opacity").numKeys === [2,4,0][mix], "opacity mix " + mix);
}
var video = app.project.items.addComp("Sample", 1080, 1920, 1, 6, 24);
video.layers.addSolid([0.22, 0.43, 0.65], "Blue", 1080, 1920, 1);
video.openInViewer();
var captions = windowRoot.children[3];
navigation.children[2].onClick();
checkPage(2);
captions.children[1].selection = 1;
captions.children[8].text = "Um vídeo com uma nova legenda.";
captions.children[6].onClick();
var estimated = app.project.activeItem;
check(estimated.id !== video.id && estimated.layer(1).outPoint === 6, "estimated caption duration");
video.openInViewer();
captions.children[1].selection = 0;
captions.children[8].text = "1\n00:00:00,500 --> 00:00:02,000\nIdeias\n\n2\n00:00:03,000 --> 00:00:05,000\nUma legenda para o seu vídeo vertical.";
captions.children[6].onClick();
var subtitled = app.project.activeItem;
check(subtitled.numLayers === 3 && video.numLayers === 1, "caption composition");
check(subtitled.frameRate === 24 && subtitled.layer(3).source.id === video.id, "video source");
check(subtitled.layer(2).outPoint === 2 && subtitled.layer(1).inPoint === 3, "caption gap");
navigation.children[0].onClick();
checkPage(0);
check(panel.children[12].text === "Não deixe que esses", "preserve script across sections");
writeLn("Grisi Motion smoke passed");
