function splitScript(input) {
    var lines = input.trim().split(/[\r\n]+/);
    var groups = [];
    var count = 0;
    for (var line = 0; line < lines.length; line++) {
        if (!lines[line].trim()) continue;
        var words = lines[line].trim().split(/\s+/);
        count += words.length;
        var first = 0;
        for (var i = 1; i <= words.length; i++) {
            if (i < words.length && !/[.!?…]["'”)]?$/.test(words[i - 1])) continue;
            while (first < i) {
                // Split five words into 3 + 2 instead of leaving a single word.
                var take = i - first === 5 ? 3 : Math.min(4, i - first);
                // Keep short Portuguese articles and prepositions with the following noun.
                if (take === 4 && first + take < i &&
                    /^(a|o|os|as|um|uma|de|do|da|para|com|em|e)$/i.test(words[first + 3])) take--;
                var tokens = words.slice(first, first + take);
                first += take;
                groups.push({ paragraph: line, tokens: tokens, pause: first === i ? 8 : 0 });
            }
        }
    }
    return { groups: groups, count: count };
}

function readingTime(script) {
    var minimum = 0;
    var suggested = 0;
    var hold = script.count > 12 ? 30 : 18;
    for (var i = 0; i < script.groups.length; i++) {
        var group = script.groups[i];
        var base = hold + 7 * (group.tokens.length - 1);
        minimum += base;
        suggested += Math.max(base, 14 * group.tokens.length + group.pause);
    }
    return { hold: hold, minimum: minimum, suggested: Math.max(150, suggested) };
}

function planMotion(input, seconds, style, fonts) {
    var script = splitScript(input);
    if (!script.count) throw Error("Enter a script.");
    var timing = readingTime(script);
    var value = String(seconds).trim().replace(",", ".").toLowerCase();
    if (value !== "auto" && (!/^\d+(\.\d+)?$/.test(value) || !(+value > 0 && +value <= 3600)))
        throw Error("Enter Auto or a duration up to 3600 seconds.");
    var frames = value === "auto" ? timing.suggested : Math.round(+value * 30);
    if (frames > 108000) throw Error("Split the script into shorter parts.");
    if (frames < timing.minimum)
        throw Error("Use Auto or at least " + Math.ceil(timing.minimum / 3) / 10 + " seconds.");
    if (style !== "Viral" && style !== "Minimal") throw Error("Choose a style.");
    var blocks = [];
    var start = 0;
    var extra = frames - timing.minimum;
    var weight = 0;
    var total = 0;
    for (var g = 0; g < script.groups.length; g++)
        total += 14 * script.groups[g].tokens.length + script.groups[g].pause;
    for (var i = 0; i < script.groups.length; i++) {
        var group = script.groups[i];
        var tokens = group.tokens;
        var previous = weight;
        weight += 14 * tokens.length + group.pause;
        var base = timing.hold + 7 * (tokens.length - 1);
        var end = start + base + Math.round(extra * weight / total) - Math.round(extra * previous / total);
        var step = Math.min(script.count > 12 ? 10 : 15, Math.floor((end - start - timing.hold) / Math.max(1, tokens.length - 1)));
        var hero = 0;
        var entries = [];
        for (var j = 1; j < tokens.length; j++)
            if (tokens[j].length > tokens[hero].length) hero = j;
        var supporting = 0;
        for (var k = 0; k < tokens.length; k++) {
            var role = k === hero ? 0 : 1 + supporting++ % 2;
            entries.push({
                text: tokens[k], role: role,
                start: start + step * k
            });
        }
        blocks.push({ paragraph: group.paragraph, words: entries, start: start, end: end });
        start = end;
    }
    fonts = fonts || ["Impact"];
    var support = fonts[1] || fonts[0];
    return { longScript: script.count > 12, fonts: [fonts[0], support, fonts[2] || support], frames: frames, blocks: blocks, style: style };
}

// Preserve absolute scene times in the plan and key each nested composition from zero.
function paragraphTracks(blocks) {
    var tracks = [];
    var track;
    for (var i = 0; i < blocks.length; i++) {
        var block = blocks[i];
        if (!track || track.id !== block.paragraph) {
            track = { id: block.paragraph, start: block.start, blocks: [] };
            tracks.push(track);
        }
        track.end = block.end;
        var words = [];
        for (var j = 0; j < block.words.length; j++) {
            var word = block.words[j];
            words.push({ text: word.text, role: word.role, start: word.start - track.start });
        }
        track.blocks.push({ start: block.start - track.start, end: block.end - track.start, words: words });
    }
    return tracks;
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

function stackWords(layouts, index, longScript) {
    var height = (layouts.length - 1) * 60;
    var before = 0;
    for (var i = 0; i < layouts.length; i++) {
        height += layouts[i].height;
        if (i < index) before += layouts[i].height + 60;
    }
    var item = layouts[index];
    var x = !longScript && index % 2 ? 930 - item.width / 2 : 150 + item.width / 2;
    return [layouts.length === 1 ? 540 : x, 864 - height / 2 + before + item.height / 2, 0];
}
