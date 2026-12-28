#target aftereffects
(function(root) {
// Adobe-only bindings. No plug-ins or filesystem permissions required.
function afterEffectsAdapter() {
    var names = {};
    function fonts(fallback) {
        names = {};
        var families = app.fonts.allFonts;
        var choices = [];
        for (var i = 0; i < families.length; i++) {
            for (var j = 0; j < families[i].length; j++) {
                var face = families[i][j];
                if (face.isSubstitute || !face.postScriptName) continue;
                var label = face.fullName || face.postScriptName;
                if (names["$" + label]) continue;
                names["$" + label] = face.postScriptName;
                choices.push(label);
            }
        }
        return choices.length ? choices.sort() : fallback;
    }
    function transform(group) {
        return { property: function (name) {
            var prop = group.property(name);
            var current = prop.value;
            function dimensions(value) {
                return typeof current === "number" ? value : value.slice(0, current.length);
            }
            return {
                setValue: function (value) { prop.setValue(dimensions(value)); },
                setValueAtTime: function (time, value) { prop.setValueAtTime(time, dimensions(value)); }
            };
        } };
    }
    return {
        fonts: fonts,
        fontName: function (label) { return names["$" + label] || label; },
        transform: transform,
        prepare: function (doc) {
            doc.applyFill = true;
            doc.justification = ParagraphJustification.CENTER_JUSTIFY;
        }
    };
}

var adobe = afterEffectsAdapter();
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

function fontName(name) { return adobe ? adobe.fontName(name) : name; }
function transformGroup(layer) {
    var group = layer.property("ADBE Transform Group");
    return adobe ? adobe.transform(group) : group;
}
function addStyledText(comp, doc) {
    if (adobe) adobe.prepare(doc);
    return comp.layers.addText(doc);
}

function generateCaptions(input, timed, font, bottom, allCaps, colors) {
    var video = app.project.activeItem;
    if (!(video instanceof CompItem)) throw Error("Open the video composition first.");
    var cues = captionCues(input, timed, video.duration, video.frameRate);
    var w = video.width, h = video.height;
    app.beginUndoGroup("Grisi Motion captions");
    var comp;
    try {
        comp = app.project.items.addComp("Grisi Captions - " + video.name, w, h,
            video.pixelAspect, video.duration, video.frameRate);
        comp.layers.add(video);
        for (var i = 0; i < cues.length; i++) {
            var cue = cues[i];
            var doc = new TextDocument(captionLines(displayCase(cue.text, allCaps)).replace(/\n/g, adobe ? "\r" : "\n"));
            doc.font = fontName(font);
            doc.fontSize = Math.min(w * 0.069, h * 0.075);
            doc.fillColor = colors && colors.length ? colors[i % colors.length] : [1, 1, 1];
            doc.applyStroke = true;
            doc.strokeColor = [0, 0, 0];
            doc.strokeWidth = doc.fontSize * 0.065;
            var layer = addStyledText(comp, doc);
            layer.inPoint = cue.start;
            layer.outPoint = cue.end;
            var rect = layer.sourceRectAtTime(cue.start, false);
            var size = Math.min(100, 84 * w / rect.width, 18 * h / rect.height);
            if (!(rect.width > 0 && rect.height > 0 && size >= 50))
                throw Error("Shorten caption " + (i + 1) + " to fit.");
            var group = transformGroup(layer);
            group.property("ADBE Anchor Point").setValue([rect.left + rect.width / 2, rect.top + rect.height, 0]);
            group.property("ADBE Position").setValue([w / 2, h * (1 - bottom), 0]);
            group.property("ADBE Scale").setValue([size, size, 100]);
        }
        comp.openInViewer();
        return comp;
    } catch (error) {
        throw Error(error.message + (comp ? " Partial composition created. Use Undo." : ""));
    } finally {
        app.endUndoGroup();
    }
}

function animateWord(layer, word, end, layout, target, viral, nextStart) {
    var start = word.start / 30;
    var span = Math.min(viral ? 8 : 12, end - word.start - 1);
    var peak = start + Math.floor(span * 0.6) / 30;
    var finish = start + span / 30;
    var group = transformGroup(layer);
    group.property("ADBE Anchor Point").setValue(layout.anchor);
    var position = group.property("ADBE Position");
    var size = layout.size;
    var scale = group.property("ADBE Scale");
    var opening = nextStart !== undefined && nextStart - word.start >= 9;
    var arrival = opening ? [540, 864, 0] : target;
    var factor = opening ? Math.min(780 / layout.width, 350 / layout.height) : 1;
    var impact = size * factor;
    var settle = opening ? start + Math.min(6, nextStart - word.start - 4) / 30 : finish;
    var crest = opening ? start + 3 / 30 : peak;
    position.setValueAtTime(start, [arrival[0], arrival[1] + (viral ? 44 : 32), 0]);
    position.setValueAtTime(crest, [arrival[0], arrival[1] + 4, 0]);
    position.setValueAtTime(settle, arrival);
    var initial = impact * (viral ? 0.5 : 0.88);
    scale.setValueAtTime(start, [initial, initial, 100]);
    if (viral) scale.setValueAtTime(crest, [impact * 1.06, impact * 1.06, 100]);
    scale.setValueAtTime(settle, [impact, impact, 100]);
    if (opening) {
        position.setValueAtTime(nextStart / 30, target);
        scale.setValueAtTime(nextStart / 30, [size, size, 100]);
    }
    var opacity = group.property("ADBE Opacity");
    opacity.setValueAtTime(start, 0);
    opacity.setValueAtTime(crest, 100);
}

function applyEffects(layer, word, end, layout, target, index, fx) {
    var tracks = effectTracks(word.start, end, layout, target, index, fx);
    var group = transformGroup(layer);
    group.property("ADBE Anchor Point").setValue(layout.anchor);
    function write(name, keys, fallback) {
        var prop = group.property(name);
        if (!keys.length) prop.setValue(fallback);
        for (var i = 0; i < keys.length; i++)
            prop.setValueAtTime(keys[i][0] / 30, keys[i][1]);
    }
    write("ADBE Position", tracks.position, target);
    write("ADBE Scale", tracks.scale, [layout.size, layout.size, 100]);
    write("ADBE Opacity", tracks.opacity, 100);
}

function addBlock(comp, block, plan) {
    var viral = plan.style === "Viral";
    var layouts = [];
    var layers = [];
    for (var i = 0; i < block.words.length; i++) {
        var word = block.words[i];
        var doc = new TextDocument(displayCase(word.text, plan.allCaps));
        doc.fontSize = 192;
        doc.font = fontName(plan.fonts[word.role]);
        doc.fillColor = motionColor(plan.colors, word.role, viral);
        var layer = addStyledText(comp, doc);
        layer.inPoint = word.start / 30;
        layer.outPoint = block.end / 30;
        layers.push(layer);
        var rect = layer.sourceRectAtTime(word.start / 30, false);
        layouts.push(plan.equalWidth ? rect : fitWord(rect, word.role));
    }
    if (plan.equalWidth) layouts = fitEqualWidth(layouts);
    for (var j = 0; j < layers.length; j++) {
        var target = stackWords(layouts, j, plan.longScript, plan.equalWidth);
        if (plan.effects) {
            applyEffects(layers[j], block.words[j], block.end, layouts[j], target, j, plan.effects);
        } else {
            var opening = !plan.equalWidth && !plan.longScript && j === 0 && layers.length > 1;
            animateWord(layers[j], block.words[j], block.end, layouts[j], target, viral,
                opening ? block.words[1].start : undefined);
        }
    }
}

function generateMotion(plan) {
    app.beginUndoGroup("Generate Grisi Motion");
    var comp;
    try {
        comp = app.project.items.addComp("Grisi Motion - " + plan.style, 1080, 1920, 1, plan.frames / 30, 30);
        var tracks = paragraphTracks(plan.blocks);
        for (var i = 0; i < tracks.length; i++) {
            var track = tracks[i];
            var target = comp;
            if (tracks.length > 1) {
                target = app.project.items.addComp(comp.name + " - Paragraph " + (i + 1),
                    1080, 1920, 1, (track.end - track.start) / 30, 30);
                var layer = comp.layers.add(target);
                layer.startTime = track.start / 30;
                layer.inPoint = track.start / 30;
                layer.outPoint = track.end / 30;
            }
            for (var j = 0; j < track.blocks.length; j++)
                addBlock(target, track.blocks[j], plan);
        }
        comp.openInViewer();
        return comp;
    } catch (error) {
        throw Error(error.message + (comp ? " Partial composition created. Use Undo." : ""));
    } finally {
        app.endUndoGroup();
    }
}

// ScriptUI drawString does not forward the font family to the renderer.
// Only edit the dedicated preview created by this panel session.
function renderFontPreview(state, family, sample, color) {
    app.beginUndoGroup("Grisi Motion font preview");
    try {
        if (!state.comp) {
            state.name = "Grisi Motion - Font preview " + new Date().getTime();
            state.comp = app.project.items.addComp(state.name, 1600, 240, 1, 5, 30);
            state.layer = state.comp.layers.addText(sample);
            state.layer.name = state.name;
        }
        var comp = state.comp;
        var layer = state.layer;
        if (comp.name !== state.name || comp.numLayers !== 1 || layer.name !== state.name ||
            comp.layer(1).id !== layer.id) throw Error("Preview changed. Reopen the panel to preview again.");
        var doc = new TextDocument(sample);
        doc.font = fontName(family);
        doc.fontSize = 120;
        doc.fillColor = color || [1, 1, 1];
        if (adobe) adobe.prepare(doc);
        layer.property("ADBE Text Properties").property("ADBE Text Document").setValue(doc);
        var rect = layer.sourceRectAtTime(0, false);
        if (!(rect.width > 0 && rect.height > 0)) throw Error("Cannot measure this sample.");
        var scale = Math.min(100, 148000 / rect.width, 18000 / rect.height);
        var group = transformGroup(layer);
        group.property("ADBE Anchor Point").setValue([rect.left, rect.top + rect.height / 2, 0]);
        group.property("ADBE Position").setValue([60, 120, 0]);
        group.property("ADBE Scale").setValue([scale, scale, 100]);
        comp.openInViewer();
    } finally {
        app.endUndoGroup();
    }
}

function colorPicker(parent, captions, changed) {
    var box = parent.add("group");
    box.orientation = "column";
    box.alignChildren = ["fill", "top"];
    var count = box.add("dropdownlist", undefined, [
        captions ? "Default white" : "Style colors", "1 color", "2 colors", "3 colors"
    ]);
    count.selection = 0;
    var palette = {
        Gold: "#FFD626", White: "#FFFFFF", Cyan: "#37E4FF", Lime: "#C1FF38",
        Coral: "#FF605C", Orange: "#FF922E", Pink: "#FF529B", Violet: "#AC81FF",
        Blue: "#427BFF", Black: "#000000"
    };
    var names = ownKeys(palette);
    var rows = [];
    function addRow(index) {
        var row = box.add("group");
        var label = row.add("statictext", undefined, "Color");
        label.preferredSize = [85, 24];
        var menu = row.add("dropdownlist", undefined, names.concat(["Custom HEX"]));
        menu.selection = index;
        var field = row.add("edittext", undefined, palette[names[index]]);
        field.preferredSize = [90, 26];
        var sample = row.add("panel");
        sample.preferredSize = [38, 24];
        sample.onDraw = function () {
            var rgb;
            try { rgb = parseColor(field.text); } catch (error) { return; }
            var g = sample.graphics;
            g.newPath();
            g.rectPath(1, 1, 36, 22);
            g.fillPath(g.newBrush(g.BrushType.SOLID_COLOR, rgb.concat([1])));
        };
        function redraw() {
            sample.notify("onDraw");
            changed();
        }
        menu.onChange = function () {
            if (menu.selection && menu.selection.index < names.length) {
                field.text = palette[menu.selection.text];
                redraw();
            }
        };
        field.onChange = function () {
            menu.selection = names.length;
            redraw();
        };
        rows.push({ row: row, label: label, field: field });
    }
    for (var i = 0; i < 3; i++) addRow(i);
    function update() {
        var n = count.selection.index;
        for (var j = 0; j < rows.length; j++) {
            rows[j].row.visible = j < n;
            rows[j].label.text = captions ? "Cue " + (j + 1) :
                (n === 1 ? "All words" : ["Highlight", n === 2 ? "Support" : "Support 1", "Support 2"][j]);
        }
    }
    update();
    count.onChange = function () { update(); changed(); };
    return function () {
        var colors = [];
        for (var j = 0; j < count.selection.index; j++) colors.push(parseColor(rows[j].field.text));
        return colors;
    };
}

function sceneEditor(page, input, separate, goBack) {
    page.orientation = "column";
    page.alignChildren = ["fill", "top"];
    var mode = page.add("dropdownlist", undefined, ["Smart grouping", "Manual scenes", "Literal text"]);
    mode.selection = 0;
    var row = page.add("group");
    function limit(label, value) {
        row.add("statictext", undefined, label);
        var control = row.add("dropdownlist", undefined, ["1", "2", "3", "4", "5", "6"]);
        control.selection = value - 1;
        return control;
    }
    var min = limit("Min words", 2);
    var max = limit("Max words", 6);
    var punctuation = page.add("checkbox", undefined, "Break at sentence endings");
    var avoid = page.add("checkbox", undefined, "Avoid isolated words");
    punctuation.value = avoid.value = true;
    page.add("statictext", undefined, "[phrase] locks a scene. Use | for exact cuts.");
    var actions = page.add("group");
    var preview = actions.add("button", undefined, "Preview Scenes");
    var apply = actions.add("button", undefined, "Apply to Compose");
    var status = page.add("statictext", undefined, "Preview, edit cuts below, then apply.");
    var draft = page.add("edittext", undefined, "", { multiline: true });
    draft.preferredSize = [320, 230];
    var original;
    function settings() {
        var automatic = mode.selection.index === 0;
        return { smart: automatic, manual: mode.selection.index === 1, literal: mode.selection.index === 2,
            min: automatic ? Number(min.selection.text) : 2, max: automatic ? Number(max.selection.text) : 4,
            punctuation: punctuation.value, avoidSingle: avoid.value };
    }
    function changed() {
        row.enabled = mode.selection.index === 0;
        punctuation.enabled = avoid.enabled = mode.selection.index !== 1;
        input.onChanging();
        apply.enabled = false;
        status.text = "Refresh preview to review changes.";
    }
    mode.onChange = min.onChange = max.onChange = changed;
    punctuation.onClick = avoid.onClick = changed;
    apply.enabled = false;
    preview.onClick = function () {
        try {
            var options = settings();
            var script = splitScript(input.text, separate.value, options);
            if (!script.groups.length) throw Error("Enter text in Compose first.");
            original = input.text;
            draft.text = scenePreview(script);
            status.text = script.groups.length + " scenes / " + (options.literal ? "Literal preview only" : "Apply switches to Manual scenes");
            apply.enabled = !options.literal;
        } catch (error) {
            apply.enabled = false;
            status.text = error.message;
        }
    };
    apply.onClick = function () {
        try {
            if (original !== input.text) throw Error("Compose changed. Refresh preview first.");
            var options = settings();
            options.manual = true;
            var script = splitScript(draft.text, separate.value, options);
            if (!script.groups.length) throw Error("Enter at least one scene.");
            input.text = draft.text;
            mode.selection = 1;
            changed();
            goBack();
        } catch (error) { status.text = error.message; }
    };
    return settings;
}

function captionsPanel(tab, families, stopPreview) {
    tab.orientation = "column";
    tab.alignChildren = ["fill", "top"];
    tab.add("statictext", undefined, "Open your video composition before generating.");
    var mode = tab.add("dropdownlist", undefined, ["SRT - use timestamps", "Plain text - estimate timing"]);
    mode.selection = 0;
    tab.add("statictext", undefined, "Estimated timing does not follow speech.");
    var font = tab.add("dropdownlist", undefined, families);
    font.selection = Math.max(0, listIndex(families, "Arial Black"));
    tab.add("statictext", undefined, "Bottom margin");
    var margin = tab.add("dropdownlist", undefined, ["10%", "15%", "20%", "25%"]);
    margin.selection = 2;
    var caps = tab.add("checkbox", undefined, "ALL CAPS");
    caps.value = false;
    var readColors = colorPicker(tab, true, function () { tab.layout.layout(true); });
    var button = tab.add("button", undefined, "Generate Captions");
    tab.add("statictext", undefined, "Paste SRT or plain text below");
    var input = tab.add("edittext", undefined, "", { multiline: true });
    input.preferredSize = [320, 260];
    button.onClick = function () {
        try {
            stopPreview();
            generateCaptions(input.text, mode.selection.index === 0,
                font.selection.text, parseInt(margin.selection.text, 10) / 100, caps.value, readColors());
        } catch (error) {
            alert(error.message);
        }
    };
}

function effectsPanel(tab, generate) {
    tab.orientation = "column";
    tab.alignChildren = ["fill", "top"];
    var enabled = tab.add("checkbox", undefined, "Use custom effects");
    enabled.value = false;
    var recipes = {
        "Punch": ["Rise", "Pop", "Fast", "Shrink + fade", false],
        "Editorial": ["Alternate sides", "None", "Smooth", "Lift + fade", true],
        "Signal": ["Digital shift", "Zoom", "Fast", "Cut", false]
    };
    tab.add("statictext", undefined, "Start with a mix or adjust any setting below");
    var buttons = tab.add("group");
    function activate() { enabled.value = true; }
    function menu(label, items) {
        tab.add("statictext", undefined, label);
        var control = tab.add("dropdownlist", undefined, items);
        control.selection = 0;
        control.onChange = activate;
        return control;
    }
    var move = menu("Movement", ["Rise", "Alternate sides", "Digital shift", "Still"]);
    var scale = menu("Scale", ["Pop", "Zoom", "None"]);
    var speed = menu("Entrance speed", ["Fast", "Medium", "Smooth"]);
    var exit = menu("Exit", ["Cut", "Fade", "Lift + fade", "Shrink + fade"]);
    var fade = tab.add("checkbox", undefined, "Fade in");
    fade.value = true;
    fade.onClick = activate;
    eachValue(ownKeys(recipes), function (name) {
        buttons.add("button", undefined, name).onClick = function () {
            var options = recipes[name];
            eachValue([move, scale, speed, exit], function (control, i) {
                control.selection = control.find(options[i]);
            });
            fade.value = options[4];
            activate();
        };
    });
    tab.add("statictext", undefined, "Uncheck custom effects to restore the style animation.");
    tab.add("button", undefined, "Generate Motion").onClick = generate;
    return function () {
        if (!enabled.value) return null;
        return { move: move.selection.text, scale: scale.selection.text,
            speed: speed.selection.text, exit: exit.selection.text, fade: fade.value };
    };
}

function showPanel(root) {
    var docked = root instanceof Panel;
    var windowRoot = docked ? root : new Window("palette", "Grisi Motion");
    windowRoot.orientation = "column";
    windowRoot.alignChildren = ["fill", "top"];
    // A separate row avoids the docked tabbedpanel drawing its header over the page.
    windowRoot.spacing = 12;
    var navigation = windowRoot.add("group");
    navigation.orientation = "row";
    navigation.alignment = ["fill", "top"];
    var container = windowRoot;
    if (adobe) {
        container = windowRoot.add("group");
        container.orientation = "stack";
        container.alignChildren = ["fill", "top"];
        windowRoot.onResize = windowRoot.onResizing = function () { this.layout.resize(); };
    }
    var pages = [];
    function selectPage(index) {
        for (var i = 0; i < pages.length; i++) {
            pages[i].visible = i === index;
            navigation.children[i].enabled = i !== index;
        }
        windowRoot.layout.layout(true);
    }
    function addPage(title) {
        var index = pages.length;
        var button = navigation.add("button", undefined, title);
        button.preferredSize = [96, 30];
        button.onClick = function () { selectPage(index); };
        var page = container.add("group");
        page.alignment = ["fill", "top"];
        pages.push(page);
        return page;
    }
    var ui = addPage("Compose");
    var effects = addPage("Effects");
    var captions = addPage("Captions");
    ui.orientation = "column";
    ui.alignChildren = ["fill", "top"];
    ui.add("statictext", undefined, "GRISI MOTION    /    Grisicode");
    var style = ui.add("dropdownlist", undefined, ["Viral", "Minimal"]);
    style.selection = 0;
    ui.add("statictext", undefined, "Duration (Auto or seconds)");
    var duration = ui.add("edittext", undefined, "Auto");
    var families = /*WINDOWS_FAMILIES*/["Impact", "Georgia", "Arial Black", "Arial", "Consolas", "Verdana", "Trebuchet MS"]/*END_FAMILIES*/;
    if (adobe) families = adobe.fonts(families);
    ui.children[0].text = "GRISI MOTION    /    Search " + families.length + " fonts    /    Preview creates a composition";
    var count = ui.add("dropdownlist", undefined, ["1 font", "2 fonts", "3 fonts"]);
    count.selection = 0;
    var rows = [];
    var selectors = [];
    var labels = ["Highlight", "Support 1", "Support 2"];
    var preview = {};
    var watching = -1;
    function refresh(index) {
        if (watching !== index || !selectors[index] || !selectors[index].selection) return;
        try {
            renderFontPreview(preview, selectors[index].selection.text, displayCase(previewLine(input.text), caps.value),
                motionColor(readColors(), index, style.selection.index === 0));
        } catch (error) {
            stopPreview();
            preview = {};
            alert(error.message);
        }
    }
    function stopPreview() {
        if (watching >= 0) rows[watching].children[3].text = "Preview";
        watching = -1;
    }
    function addPicker(index) {
        var row = ui.add("group");
        row.alignment = ["fill", "top"];
        rows.push(row);
        row.add("statictext", undefined, labels[index]).preferredSize = [85, 24];
        var search = row.add("edittext", undefined, "");
        search.preferredSize = [120, 26];
        search.helpTip = "Search installed fonts";
        var selector = row.add("dropdownlist", undefined, families);
        selector.preferredSize = [210, 26];
        selector.alignment = ["fill", "center"];
        var preferred = listIndex(families, ["Impact", "Georgia", "Arial Black"][index]);
        selector.selection = preferred < 0 ? 0 : preferred;
        selectors.push(selector);
        var toggle = row.add("button", undefined, "Preview");
        toggle.onClick = function () {
            var active = watching === index;
            stopPreview();
            if (active || !selector.selection) return;
            watching = index;
            toggle.text = "Stop";
            refresh(index);
        };
        selector.onChange = function () { refresh(index); };
        search.onChanging = function () {
            var matches = matchingFonts(families, search.text);
            var previous = selector.selection ? selector.selection.text : "";
            selector.removeAll();
            for (var j = 0; j < matches.length; j++) selector.add("item", matches[j]);
            toggle.enabled = matches.length > 0;
            if (matches.length) selector.selection = Math.max(0, listIndex(matches, previous));
            else stopPreview();
        };
        search.onChange = function () { refresh(index); };
    }
    for (var i = 0; i < labels.length; i++) addPicker(i);
    function updateFonts() {
        var n = count.selection.index + 1;
        if (watching >= n) stopPreview();
        rows[0].children[0].text = n === 1 ? "All words" : "Highlight";
        rows[1].children[0].text = n === 2 ? "Support" : "Support 1";
        for (var j = 1; j < rows.length; j++) rows[j].visible = j < n;
        windowRoot.layout.layout(true);
    }
    count.onChange = updateFonts;
    var separate = ui.add("checkbox", undefined, "Separate short words and punctuation");
    separate.value = false;
    var equalWidth = ui.add("checkbox", undefined, "Equal line width");
    equalWidth.value = false;
    var caps = ui.add("checkbox", undefined, "ALL CAPS");
    caps.value = false;
    caps.onClick = function () { if (watching >= 0) refresh(watching); };
    var readColors = colorPicker(ui, false, function () {
        windowRoot.layout.layout(true);
        if (watching >= 0) refresh(watching);
    });
    var button = ui.add("button", undefined, "Generate Motion");
    var summary = ui.add("statictext", undefined, "Script  /  Paste text below");
    // Keep the growing multiline control last so it cannot cover settings.
    var input = ui.add("edittext", undefined, "", { multiline: true });
    input.preferredSize = [280, 240];
    var getSettings = sceneEditor(addPage("Scenes"), input, separate, function () { selectPage(0); });
    input.onChanging = function () {
        var script;
        try { script = splitScript(input.text, separate.value, getSettings()); }
        catch (error) { summary.text = error.message; return; }
        summary.text = "Script  /  " + script.count + " words  /  " + script.groups.length +
            " scenes  /  Auto: " + (script.count ? (readingTime(script).suggested / 30).toFixed(1) : "0") + " s";
    };
    separate.onClick = input.onChanging;
    input.onChange = function () { if (watching >= 0) refresh(watching); };
    button.onClick = function () {
        try {
            var chosen = [];
            for (var j = 0; j <= count.selection.index; j++) {
                if (!selectors[j].selection) throw Error("Clear the font search or choose a matching family.");
                chosen.push(selectors[j].selection.text);
            }
            stopPreview();
            var plan = planMotion(input.text, duration.text, style.selection.text, chosen, separate.value, equalWidth.value, getSettings());
            plan.colors = readColors();
            plan.allCaps = caps.value;
            plan.effects = readEffects();
            generateMotion(plan);
        } catch (error) {
            alert(error.message);
        }
    };
    captionsPanel(captions, families, stopPreview);
    var readEffects = effectsPanel(effects, button.onClick);
    updateFonts();
    selectPage(0);
    if (!docked) { if (adobe) windowRoot.center(); windowRoot.show(); }
    return windowRoot;
}

showPanel(root);
})(this);
