function srtSeconds(value) {
    var parts = /^(\d{2}):([0-5]\d):([0-5]\d),(\d{3})$/.exec(value);
    if (!parts) throw Error("Invalid SRT timestamp: " + value);
    return +parts[1] * 3600 + +parts[2] * 60 + +parts[3] + +parts[4] / 1000;
}

function captionCues(input, timed, duration, fps) {
    var text = trimText(input).replace(/\r\n?/g, "\n");
    if (!text) throw Error("Paste captions first.");
    if (!timed) {
        if (text.indexOf("-->") >= 0) throw Error("Select SRT to use timestamps.");
        var options = sceneOptions();
        options.literal = true;
        var plan = planMotion(text, duration, "Minimal", null, false, false, options);
        return mapValues(plan.blocks, function (block) {
            return {
                text: mapValues(block.words, function (word) { return word.text; }).join(" "),
                start: duration * block.start / plan.frames,
                end: duration * block.end / plan.frames
            };
        });
    }
    var previous = 0;
    return mapValues(text.split(/\n[ \t]*\n+/), function (chunk, index) {
        var lines = trimText(chunk).split("\n");
        if (/^\d+$/.test(trimText(lines[0]))) lines.shift();
        var times = trimText((lines.shift() || "")).split(/\s*-->\s*/);
        var body = trimText(lines.join(" "));
        if (times.length !== 2 || !body || body.indexOf("-->") >= 0)
            throw Error("Invalid SRT cue " + (index + 1) + ". Separate cues with a blank line.");
        var start = srtSeconds(times[0]);
        var end = srtSeconds(times[1]);
        if (start < previous || end > duration + 0.0005 || end - start < 1 / fps - 0.0005)
            throw Error("Check cue " + (index + 1) + " for overlap, length or video duration.");
        previous = end;
        return { text: body, start: start, end: Math.min(duration, end) };
    });
}

function captionLines(text) {
    var words = text.split(/\s+/);
    if (text.length <= 26 || words.length === 1) return text;
    var best = 1;
    var length = 0;
    var distance = Infinity;
    for (var i = 1; i < words.length; i++) {
        length += words[i - 1].length + 1;
        var delta = Math.abs(length - text.length / 2);
        if (delta < distance) {
            best = i;
            distance = delta;
        }
    }
    return words.slice(0, best).join(" ") + "\n" + words.slice(best).join(" ");
}
