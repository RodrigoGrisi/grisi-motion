// Frames are local to the composition containing this word.
function effectTracks(start, end, layout, target, index, fx) {
    var duration = { Fast: 6, Medium: 9, Smooth: 14 }[fx.speed];
    var exit = fx.exit === "Cut" ? 0 : Math.min(7, Math.floor((end - start) / 4));
    var span = Math.min(duration, end - start - exit - 4);
    var peak = start + Math.round(span * 0.6);
    var finish = start + span;
    var x = target[0], y = target[1], size = layout.size;
    var dir = index % 2 ? 1 : -1;
    var tracks = { position: [], scale: [], opacity: [] };
    function move(frame, dx, dy) {
        var half = layout.width / 2;
        var px = Math.min(972 - half, Math.max(108 + half, x + dx));
        var py = Math.min(1440 - layout.height / 2, Math.max(288 + layout.height / 2, y + dy));
        tracks.position.push([frame, [px, py, 0]]);
    }
    function zoom(frame, factor) {
        tracks.scale.push([frame, [size * factor, size * factor, 100]]);
    }
    if (fx.move === "Digital shift") {
        move(start, dir * 30, 0);
        move(start + 1, -dir * 20, 0);
        move(start + 2, dir * 12, 0);
        move(start + 3, -dir * 6, 0);
    } else if (fx.move !== "Still") {
        var dx = fx.move === "Alternate sides" ? dir * 100 : 0;
        var dy = fx.move === "Rise" ? 56 : 0;
        move(start, dx, dy);
        move(peak, dx * 0.1, dy * 0.1);
    }
    if (tracks.position.length) move(finish, 0, 0);
    if (fx.scale !== "None") {
        zoom(start, fx.scale === "Pop" ? 0.55 : 0.84);
        if (fx.scale === "Pop") zoom(peak, 1.06);
        zoom(finish, 1);
    }
    if (fx.fade) tracks.opacity.push([start, 0], [peak, 100]);
    if (exit) {
        var out = end - 1 - exit;
        tracks.opacity.push([out, 100], [end - 1, 0]);
        if (fx.exit === "Lift + fade") {
            move(out, 0, 0);
            move(end - 1, 0, -32);
        }
        if (fx.exit === "Shrink + fade") {
            zoom(out, 1);
            zoom(end - 1, 0.8);
        }
    }
    return tracks;
}
