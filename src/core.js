// Local helpers keep shared code compatible with ExtendScript without modifying global prototypes.
function trimText(value) { return value.replace(/^[\s\uFEFF]+|[\s\uFEFF]+$/g, ""); }
function eachValue(values, fn) {
    for (var i = 0; i < values.length; i++) fn(values[i], i);
}
function mapValues(values, fn) {
    var result = [];
    eachValue(values, function (value, index) { result.push(fn(value, index)); });
    return result;
}
function ownKeys(object) {
    var keys = [];
    for (var key in object) if (object.hasOwnProperty(key)) keys.push(key);
    return keys;
}
function listIndex(values, value) {
    for (var i = 0; i < values.length; i++) if (values[i] === value) return i;
    return -1;
}

// Bind Portuguese connectors before scene packing so cuts cannot strand them.
function displayLines(words, separate) {
    var lines = [];
    var pending = [];
    var connector = /^(?:[a-zÀ-ÖØ-öø-ÿ]|de|do|da|dos|das|em|no|na|nos|nas|os|as|ao|aos|às|um|uma|uns|umas|por|para|com|sem|ou|que|se|mas|pra|pro|pelo|pela)$/i;
    function append(text, count) {
        lines.push({ text: text, count: count });
    }
    for (var i = 0; i < words.length; i++) {
        var word = words[i];
        var suffix = word.match(/[.,!?;:…]+$/);
        var marks = suffix ? suffix[0] : "";
        var stem = word.slice(0, word.length - marks.length);
        if (separate) {
            if (stem) append(stem, 1);
            if (marks) append(marks, 0);
        } else if (!stem) {
            if (pending.length) pending[pending.length - 1] += marks;
            else if (lines.length) lines[lines.length - 1].text += marks;
            else pending.push(marks);
        } else {
            pending.push(word);
            if (!connector.test(stem) || /[.!?…]/.test(marks)) {
                append(pending.join(" "), pending.length);
                pending = [];
            }
        }
    }
    if (pending.length) {
        if (!lines.length) append(pending.join(" "), pending.length);
        else {
            lines[lines.length - 1].text += " " + pending.join(" ");
            lines[lines.length - 1].count += pending.length;
        }
    }
    return lines;
}

function bindPossessives(units, max) {
    for (var u = 0; u + 1 < units.length; u++) {
        if (/^(?:d[ao]s?|de|para|com|n[ao]s?) (?:su[ao]s?|meu[s]?|minhas?|noss[ao]s?)$/i.test(units[u].text)) {
            var noun = units.splice(u + 1, 1)[0];
            units[u].text += " " + noun.text;
            units[u].count += noun.count;
            // Keep the noun and its possessive complement in the same scene.
            if (u && units[u - 1].count + units[u].count <= max)
                units[u - 1].linked = true;
        }
    }
}

function automaticGroups(input, separate, options) {
    var lines = trimText(input).split(/[\r\n]+/);
    var groups = [];
    var count = 0;
    for (var line = 0; line < lines.length; line++) {
        if (!trimText(lines[line])) continue;
        var words = trimText(lines[line]).split(/\s+/);
        var units = displayLines(words, separate);
        if (options.smart && !separate) bindPossessives(units, options.max);
        var first = 0;
        for (var i = 1; i <= units.length; i++) {
            if (i < units.length && !(options.punctuation && /[.!?…]["'”)]?$/.test(units[i - 1].text))) continue;
            while (first < i) {
                var tokens = [];
                var weight = 0;
                var limit = Math.min(4, options.max);
                var goal = Math.min(options.max, Math.max(4, options.min));
                while (first < i && tokens.length < limit) {
                    var unit = units[first];
                    var pair = unit.linked && first + 1 < i;
                    var nextWeight = unit.count + (pair ? units[first + 1].count : 0);
                    if (tokens.length && (weight + nextWeight > goal || (pair && tokens.length + 2 > limit))) break;
                    if (tokens.length && weight >= options.min && options.avoidSingle &&
                        first + 2 === i && units[first + 1].count === 1 &&
                        (weight + nextWeight + 1 > goal || tokens.length + 2 > limit) && !pair) break;
                    tokens.push(unit.text);
                    weight += unit.count;
                    first++;
                    if (pair) {
                        tokens.push(units[first].text);
                        weight += units[first++].count;
                    }
                }
                count += weight;
                groups.push({ paragraph: line, tokens: tokens, weight: Math.max(1, weight), pause: first === i ? 8 : 0 });
            }
        }
    }
    return { groups: groups, count: count };
}

function sceneOptions() {
    return { smart: true, min: 2, max: 6, punctuation: true, avoidSingle: true, manual: false };
}

function splitScript(input, separate, settings) {
    var options = settings || sceneOptions();
    if (!(options.min >= 1 && options.max <= 6 && options.min <= options.max))
        throw Error("Choose a minimum no higher than the maximum.");
    if (options.literal) return automaticGroups(input, separate, options);
    var groups = [];
    var count = 0;
    var paragraphs = trimText(input).split(/\r\n?|\n/);
    function add(text, locked, paragraph) {
        if (!trimText(text)) return;
        if (!locked) {
            var auto = automaticGroups(text, separate, options);
            count += auto.count;
            eachValue(auto.groups, function (group) {
                group.paragraph = paragraph;
                groups.push(group);
            });
            return;
        }
        var units = displayLines(trimText(text).split(/\s+/), separate);
        if (!separate) bindPossessives(units, options.max);
        var weight = 0;
        var tokens = [];
        // Keep explicit scenes intact, folding extra lines to fit the stack.
        var stride = Math.ceil(units.length / 4);
        for (var i = 0; i < units.length; i++) {
            if (i % stride === 0) tokens.push(units[i].text);
            else tokens[tokens.length - 1] += " " + units[i].text;
            weight += units[i].count;
        }
        count += weight;
        groups.push({ paragraph: paragraph, tokens: tokens, weight: Math.max(1, weight), pause: 8 });
    }
    eachValue(paragraphs, function (line, paragraph) {
        if (!trimText(line)) return;
        var manual = options.manual || line.indexOf("|") >= 0;
        eachValue(line.split("|"), function (part) {
            if (!trimText(part) || /[\[\]]/.test(part.replace(/\[[^\[\]]+\]/g, "")) || /\[\s*\]/.test(part))
                throw Error("Check empty scenes or brackets on line " + (paragraph + 1) + ".");
            if (manual) {
                add(part.replace(/[\[\]]/g, ""), true, paragraph);
                return;
            }
            var marker = /\[[^\]]+\][.,!?;:…]*/g;
            var cursor = 0;
            var match;
            while ((match = marker.exec(part)) !== null) {
                add(part.slice(cursor, match.index), false, paragraph);
                add(match[0].replace(/[\[\]]/g, ""), true, paragraph);
                cursor = marker.lastIndex;
            }
            add(part.slice(cursor), false, paragraph);
        });
    });
    return { groups: groups, count: count };
}

function scenePreview(script) {
    return mapValues(script.groups, function (group, index) {
        var separator = !index ? "" : group.paragraph === script.groups[index - 1].paragraph ? " | " : "\n";
        return separator + group.tokens.join(" ").replace(/\s+([.,!?;:…]+)/g, "$1");
    }).join("");
}

function readingTime(script) {
    var minimum = 0;
    var suggested = 0;
    var hold = script.count > 12 ? 30 : 18;
    for (var i = 0; i < script.groups.length; i++) {
        var group = script.groups[i];
        var base = hold + 7 * (group.tokens.length - 1);
        minimum += base;
        suggested += Math.max(base, 14 * group.weight + group.pause);
    }
    return { hold: hold, minimum: minimum, suggested: Math.max(150, suggested) };
}

function planMotion(input, seconds, style, fonts, separate, equalWidth, settings) {
    var script = splitScript(input, separate, settings);
    if (!script.groups.length) throw Error("Enter a script.");
    var timing = readingTime(script);
    var value = trimText(String(seconds)).replace(",", ".").toLowerCase();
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
        total += 14 * script.groups[g].weight + script.groups[g].pause;
    for (var i = 0; i < script.groups.length; i++) {
        var group = script.groups[i];
        var tokens = group.tokens;
        var previous = weight;
        weight += 14 * group.weight + group.pause;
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
    return { equalWidth: !!equalWidth, longScript: script.count > 12, fonts: [fonts[0], support, fonts[2] || support], frames: frames, blocks: blocks, style: style };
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

// Solve for a common ink width using each measured line's aspect ratio.
// Leave space for the 6% Viral overshoot and the entrance movement.
function fitEqualWidth(rects) {
    var heightPerPixel = 0;
    for (var i = 0; i < rects.length; i++) {
        var rect = rects[i];
        if (!(rect.width > 0 && rect.height > 0)) throw Error("Cannot measure text.");
        heightPerPixel += rect.height / rect.width;
    }
    var width = Math.min(810, (1060 - 36 * (rects.length - 1)) / heightPerPixel);
    return mapValues(rects, function (r) {
        var ratio = width / r.width;
        if (ratio < 0.25) throw Error("Shorten this line or disable Equal line width.");
        return {
            width: width, height: r.height * ratio, size: 100 * ratio,
            anchor: [r.left + r.width / 2, r.top + r.height / 2, 0]
        };
    });
}

function stackWords(layouts, index, longScript, equalWidth) {
    var gap = equalWidth ? 36 : 60;
    var height = (layouts.length - 1) * gap;
    var before = 0;
    for (var i = 0; i < layouts.length; i++) {
        height += layouts[i].height;
        if (i < index) before += layouts[i].height + gap;
    }
    var item = layouts[index];
    var x = !longScript && index % 2 ? 930 - item.width / 2 : 150 + item.width / 2;
    return [equalWidth || layouts.length === 1 ? 540 : x, 864 - height / 2 + before + item.height / 2, 0];
}

function previewLine(text) {
    var line = trimText(text).split(/[\r\n]/)[0].replace(/\s+/g, " ");
    if (!line) return "Grisi Motion   Aa Bb   123";
    if (line.length <= 48) return line;
    return line.slice(0, 47).replace(/[\uD800-\uDBFF]$/, "").replace(/\s+\S*$/, "") + "…";
}

function matchingFonts(families, query) {
    var term = trimText(query).toLowerCase();
    var matches = [];
    eachValue(families, function (name) {
        if (name.toLowerCase().indexOf(term) !== -1) matches.push(name);
    });
    return matches;
}

function displayCase(text, allCaps) {
    return allCaps ? text.toUpperCase() : text;
}

function parseColor(value) {
    var hex = trimText(value).replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.replace(/./g, "$&$&");
    if (!/^[0-9a-f]{6}$/i.test(hex)) throw Error("Enter a HEX color such as #FFD626.");
    return mapValues([0, 2, 4], function (i) { return parseInt(hex.slice(i, i + 2), 16) / 255; });
}

function motionColor(colors, role, viral) {
    if (!colors || !colors.length) return viral && role === 0 ? [1, 0.84, 0.15] : [1, 1, 1];
    return colors[Math.min(role, colors.length - 1)];
}
