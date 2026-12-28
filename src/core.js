function planMotion(input, seconds, style) {
    var text = input.trim();
    var value = String(seconds).trim().replace(",", ".");
    if (!text) throw Error("Enter a short phrase.");
    if (!/^\d+(\.\d+)?$/.test(value) || !(+value > 0 && +value <= 60))
        throw Error("Enter a duration up to 60 seconds.");
    if (style !== "Viral" && style !== "Minimal") throw Error("Choose a style.");
    var words = text.split(/\s+/);
    var frames = Math.round(+value * 30);
    var blocks = [];
    var first = 0;
    for (var i = 1; i <= words.length; i++) {
        if (i < words.length && i - first < 4 && !/[.!?]$/.test(words[i - 1])) continue;
        var start = Math.round(frames * first / words.length);
        var end = Math.round(frames * i / words.length);
        if (end - start < 6) throw Error("Increase duration to allow at least six frames per block.");
        blocks.push({ text: words.slice(first, i).join(" "), start: start, end: end });
        first = i;
    }
    return { frames: frames, blocks: blocks, style: style };
}

function fitText(rect) {
    if (!(rect.width > 0 && rect.height > 0)) throw Error("Cannot measure text.");
    var scale = 100 * Math.min(1, 864 / rect.width, 1152 / rect.height);
    if (scale < 25) throw Error("Shorten the phrase for a readable size.");
    return { scale: scale, anchor: [rect.left + rect.width / 2, rect.top + rect.height / 2, 0] };
}
