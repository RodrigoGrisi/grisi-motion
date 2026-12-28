function planMotion(input, seconds, style, fonts) {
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
        if (end - start < 6 * (i - first)) throw Error("Increase duration to allow at least six frames per word.");
        var tokens = words.slice(first, i);
        var hero = 0;
        var entries = [];
        for (var j = 1; j < tokens.length; j++)
            if (tokens[j].length > tokens[hero].length) hero = j;
        var supporting = 0;
        for (var k = 0; k < tokens.length; k++) {
            var role = k === hero ? 0 : 1 + supporting++ % 2;
            entries.push({
                text: tokens[k], role: role,
                start: start + Math.floor((end - start) * k / (tokens.length + 0.5))
            });
        }
        blocks.push({ words: entries, start: start, end: end });
        first = i;
    }
    return { fonts: fonts || ["Impact", "Georgia", "Arial Black"], frames: frames, blocks: blocks, style: style };
}

// Leave room for the Viral overshoot and the vertical entrance.
function fitWord(rect, role) {
    if (!(rect.width > 0 && rect.height > 0)) throw Error("Cannot measure text.");
    var ratio = Math.min([780, 590, 660][role] / rect.width, [284, 158, 196][role] / rect.height);
    if (ratio < 0.25) throw Error("Shorten the longest word for a readable size.");
    return {
        size: 100 * ratio, width: rect.width * ratio, height: rect.height * ratio,
        anchor: [rect.left + rect.width / 2, rect.top + rect.height / 2, 0]
    };
}

function stackWords(layouts, index) {
    var height = (layouts.length - 1) * 60;
    var before = 0;
    for (var i = 0; i < layouts.length; i++) {
        height += layouts[i].height;
        if (i < index) before += layouts[i].height + 60;
    }
    var item = layouts[index];
    var x = index % 2 ? 930 - item.width / 2 : 150 + item.width / 2;
    return [layouts.length === 1 ? 540 : x, 864 - height / 2 + before + item.height / 2, 0];
}
