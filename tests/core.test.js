const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const core = {};
test("motion, captions and preview style the layer's own Source Text document", () => {
    const env = { ParagraphJustification: { CENTER_JUSTIFY: 2 } };
    for (const file of ["after-effects", "host"]) {
        vm.runInNewContext(fs.readFileSync("src/" + file + ".js", "utf8"), env);
    }
    env.adobe = env.afterEffectsAdapter();
    const writes = [];
    const comp = { layers: { addText(text) {
        assert.equal(typeof text, "string");
        const doc = {text};
        const source = {value: doc, setValue(value) {
            assert.equal(value, doc);
            writes.push({...value});
        }};
        return {property(group) {
            assert.equal(group, "ADBE Text Properties");
            return {property(name) {
                assert.equal(name, "ADBE Text Document");
                return source;
            }};
        }};
    }}};
    const layer = env.addStyledText(comp, "Ação", "Georgia", 192, [1,1,1], false);
    env.styleLayer(layer, "Prévia", "Impact", 120, [1,0,0], false);
    env.addStyledText(comp, "Título", "Georgia", 60, [1,1,1], true);
    assert.deepEqual(writes.map(d => [d.text, d.font, d.applyStroke]), [
        ["Ação", "Georgia", false], ["Prévia", "Impact", false], ["Título", "Georgia", true]
    ]);
    assert.ok(Math.abs(writes[2].strokeWidth - 3.9) < 1e-6);
});
test("Adobe adapter maps faces to PostScript names and matches property dimensions", () => {
    const env = { app: { fonts: { allFonts: [[
        {fullName: "Sample Bold", postScriptName: "Sample-Bold"},
        {fullName: "Missing", postScriptName: "Missing", isSubstitute: true}
    ]] } } };
    vm.runInNewContext(fs.readFileSync("src/after-effects.js", "utf8"), env);
    const adapter = env.afterEffectsAdapter();
    assert.deepEqual(Array.from(adapter.fonts([])), ["Sample Bold"]);
    assert.equal(adapter.fontName("Sample Bold"), "Sample-Bold");
    const writes = [];
    const group = adapter.transform({
        property: name => ({
            value: name === "Opacity" ? 100 : [0, 0],
            setValue: value => writes.push(value),
            setValueAtTime: (time, value) => writes.push([time, value])
        })
    });
    group.property("Position").setValue([540, 864, 0]);
    group.property("Opacity").setValueAtTime(0.5, 100);
    assert.deepEqual(writes, [[540, 864], [0.5, 100]]);
});

test("shared planning runs without modern JavaScript collection helpers", () => {
    const env = {};
    vm.runInNewContext("Array.prototype.map = Array.prototype.forEach = Array.prototype.indexOf = Array.prototype.filter = String.prototype.trim = Array.from = Object.keys = undefined;", env);
    for (const name of ["core", "motion", "captions", "host", "panel"])
        vm.runInNewContext(fs.readFileSync("src/" + name + ".js", "utf8"), env);
    assert.equal(env.planMotion("Ação [em movimento]", "Auto", "Viral").blocks.length, 2);
    assert.equal(env.captionCues("00:00:00,000 --> 00:00:01,000\nTexto", true, 2, 30)[0].text, "Texto");
    assert.equal(env.matchingFonts(["Impact"], "imp").length, 1);
});
vm.runInNewContext(fs.readFileSync("src/core.js", "utf8"), core);

test("keeps accents and punctuation, splits at sentences and four words", () => {
    const plan = core.planMotion("  Olá!\r\nUm dois três quatro cinco", "3,5", "Viral");
    assert.equal(plan.frames, 105);
    assert.deepEqual(Array.from(plan.blocks, b => Array.from(b.words, w => w.text).join(" ")), ["Olá!", "Um dois três", "quatro cinco"]);
    assert.equal(plan.blocks[2].end, 105);
});

test("rejects empty text, invalid durations, short blocks and unknown styles", () => {
    for (const seconds of ["", 0, -1, "1e2", 3601, "0.1", "5s"])
        assert.throws(() => core.planMotion("A", seconds, "Viral"));
    assert.throws(() => core.planMotion("   ", 5, "Minimal"));
    assert.throws(() => core.planMotion("A", 5, "Unknown"));
});

test("accounts for negative bearings, width limits and unreadable text", () => {
    const fit = core.fitWord({left:-100, top:-80, width:1560, height:100}, 0);
    assert.equal(fit.size, 50);
    assert.deepEqual(Array.from(fit.anchor), [680,-30,0]);
    assert.throws(() => core.fitWord({ width:4000, height:100 }, 0));
    assert.throws(() => core.fitWord({ width:0, height:0 }, 0));
});

test("staggered entries leave room for motion and use three roles", () => {
    const plan = core.planMotion("Você sabe das novidades do wordpress 7.2", 3, "Minimal", null, true);
    assert.deepEqual(Array.from(plan.blocks[0].words, w => w.role), [1,2,1,0]);
    for (const block of plan.blocks) {
        let previous = -1;
        for (const word of block.words) {
            assert.ok(word.start > previous && block.end - word.start >= 6);
            previous = word.start;
        }
    }
    assert.throws(() => core.planMotion("a b c d", 0.5, "Viral"));
});

test("long scripts preserve paragraphs and allow time to read each full scene", () => {
    const input = "Uma ideia nova\r\nOutro parágrafo começa aqui. Mais uma frase!\n\n".repeat(20);
    const plan = core.planMotion(input, "Auto", "Minimal");
    assert.ok(plan.frames > 60 * 30);
    assert.equal(plan.blocks.length, 60);
    assert.equal(Array.from(plan.blocks, b => Array.from(b.words, w => w.text).join(" ")).join(" "),
        input.trim().replace(/\s+/g, " "));
    let cursor = 0;
    for (const block of plan.blocks) {
        assert.equal(block.start, cursor);
        assert.ok(block.end - block.words.at(-1).start >= 30);
        cursor = block.end;
    }
    assert.equal(cursor, plan.frames);
    assert.equal(core.planMotion(input, 120, "Viral").frames, 3600);
    assert.throws(() => core.planMotion(input, 5, "Viral"), /at least/);
});

test("keeps the article with WordPress", () => {
    const script = core.splitScript("Você sabia que o WordPress recebeu uma nova atualização?");
    assert.equal(script.groups[1].tokens[0], "que o WordPress");

});

test("only selected fonts are used for all three roles", () => {
    for (const [selected, expected] of [
        [["A"], ["A", "A", "A"]],
        [["A", "B"], ["A", "B", "B"]],
        [["A", "B", "C"], ["A", "B", "C"]]
    ]) {
        const plan = core.planMotion("Uma frase pequena", "Auto", "Viral", selected);
        assert.deepEqual(Array.from(plan.fonts), expected);
    }
});

test("blank lines create no tracks and nested keys are local", () => {
    const plan = core.planMotion("Um. Dois.\r\n  \nTrês quatro. Cinco.", "Auto", "Minimal");
    const tracks = core.paragraphTracks(plan.blocks);
    assert.equal(tracks.length, 2);
    assert.equal(tracks[0].blocks.length, 2);
    assert.equal(tracks[1].blocks[0].words[0].start, 0);
    assert.equal(tracks[1].start, tracks[0].end);
    assert.equal(tracks[1].end, plan.frames);
    assert.equal(plan.blocks[2].words[0].start, tracks[1].start);
});

test("font filtering and a single preview line", () => {
    const fonts = ["Arial", "Arial Black", "Georgia"];
    assert.deepEqual(Array.from(core.matchingFonts(fonts, " ARI ")), fonts.slice(0, 2));
    assert.deepEqual(Array.from(core.matchingFonts(fonts, "missing")), []);
    assert.equal(core.previewLine("  Seu site está lento?\r\nOutro"), "Seu site está lento?");
    assert.ok(core.previewLine("frase ".repeat(30)).length <= 48);
    assert.ok(core.previewLine("").length > 0);
});

test("Portuguese connectors stay with their neighbors across scene cuts", () => {
    function rows(text) {
        return Array.from(core.splitScript(text).groups, g => Array.from(g.tokens)).flat();
    }
    assert.deepEqual(rows("de melhoria e apresentamos"), ["de melhoria", "e apresentamos"]);
    assert.deepEqual(rows("um plano de ação"), ["um plano", "de ação"]);
    assert.deepEqual(rows("serviço personalizado para o cliente"), ["serviço", "personalizado", "para o cliente"]);
    assert.deepEqual(rows("personalizado para o"), ["personalizado para o"]);
    assert.deepEqual(rows("Pronto ? ! Agora , vamos ."), ["Pronto?!", "Agora,", "vamos."]);
});

test("optional punctuation rows leave numbers intact", () => {
    const script = core.splitScript("um plano, de ação! 7.2?", true);
    assert.deepEqual(Array.from(script.groups, g => Array.from(g.tokens)).flat(),
        ["um", "plano", ",", "de", "ação", "!", "7.2", "?"]);
    assert.equal(script.count, 5);
});

test("equal-width stacks preserve aspect ratios and reserve space for motion", () => {
    const rects = [240, 400, 290, 450].map(width => ({width, height: 160, left: -40, top: -100}));
    const lines = core.fitEqualWidth(rects);
    for (const [i, line] of lines.entries()) {
        const [x, y] = core.stackWords(lines, i, true, true);
        assert.equal(x, 540);
        assert.equal(line.width, lines[0].width);
        assert.ok(Math.abs(line.height / line.width - 160 / rects[i].width) < 1e-6);
        assert.ok(line.width * 1.06 <= 864);
        assert.ok(y - line.height * 0.53 >= 288 && y + line.height * 0.53 + 4 <= 1440);
    }
    assert.throws(() => core.fitEqualWidth([{width: 0, height: 50}]));
});

test("all custom effect mixes keep ordered keys inside short and long layers", () => {
    const motion = {};
    vm.runInNewContext(fs.readFileSync("src/motion.js", "utf8"), motion);
    for (const move of ["Rise", "Alternate sides", "Digital shift", "Still"])
    for (const scale of ["Pop", "Zoom", "None"])
    for (const exit of ["Cut", "Fade", "Lift + fade", "Shrink + fade"])
    for (const speed of ["Fast", "Medium", "Smooth"])
    for (const fade of [true, false])
    for (const length of [18, 90]) {
        const tracks = motion.effectTracks(50, 50 + length, {width:810, height:210, size:80},
            [540, 864, 0], 1, {move, scale, exit, speed, fade});
        for (const keys of Object.values(tracks)) {
            let previous = 49;
            for (const [frame] of keys) {
                assert.ok(Number.isInteger(frame) && frame > previous && frame < 50 + length);
                previous = frame;
            }
        }
        if (exit !== "Cut") assert.equal(tracks.opacity.at(-1)[1], 0);
        if (!fade && exit === "Cut") assert.equal(tracks.opacity.length, 0);
    }
});

vm.runInNewContext(fs.readFileSync("src/captions.js", "utf8"), core);
test("SRT timing preserves gaps and rejects invalid input", () => {
    const source = "1\r\n00:00:00,250 --> 00:00:01,000\r\nOlá\r\n\r\n2\r\n00:00:01,500 --> 00:00:02,500\r\nTeste";
    const cues = core.captionCues(source, true, 3, 30);
    assert.deepEqual(Array.from(cues, c => [c.start, c.end]), [[0.25,1],[1.5,2.5]]);
    for (const invalid of ["", "bad", source.replace("01,500", "00,800"),
        source.replace("02,500", "03,500"), source.replace("02,500", "01,501")])
        assert.throws(() => core.captionCues(invalid, true, 3, 30));
    assert.throws(() => core.captionCues(source, false, 3, 30));
});

test("estimated captions span the video and preserve words", () => {
    const text = "Este é um exemplo de legenda para vídeo.";
    const cues = core.captionCues(text, false, 7.5, 24);
    assert.equal(cues[0].start, 0);
    assert.equal(cues.at(-1).end, 7.5);
    assert.equal(cues.map(c => c.text).join(" "), text);
    assert.equal(core.captionLines(text).split("\n").length, 2);
});

test("smart cuts keep a Portuguese possessive complement with its noun", () => {
    const text = "Não deixe que esses problemas atrapalhem o crescimento da sua empresa";
    const script = core.splitScript(text);
    assert.equal(core.scenePreview(script), "Não deixe que esses | problemas atrapalhem | o crescimento da sua empresa");
    assert.deepEqual(Array.from(script.groups[2].tokens), ["o crescimento", "da sua empresa"]);
    assert.equal(script.count, 11);
});

test("manual cuts override the limit, stay in their paragraph and exclude markers", () => {
    const text = "Olá | uma frase com sete palavras para testar\nAntes [um grupo de várias palavras bem longo] depois";
    const script = core.splitScript(text);
    assert.equal(script.groups.length, 5);
    assert.equal(script.groups[1].weight, 7);
    assert.equal(script.groups[3].weight, 7);
    assert.ok(script.groups.every(group => group.tokens.length <= 4));
    const plan = core.planMotion(text, "Auto", "Minimal");
    assert.equal(core.paragraphTracks(plan.blocks).length, 2);
    for (const block of plan.blocks)
        for (const word of block.words) assert.doesNotMatch(word.text, /[\[\]|]/);
    assert.equal(core.scenePreview(script), text.replace("Antes [", "Antes | ").replace("] depois", " | depois"));
});

test("bad cuts are rejected and literal text preserves delimiters", () => {
    for (const bad of ["[abc", "abc]", "[ ]", "[[a]]", "a||b", "[a|b]", "a |"])
        assert.throws(() => core.splitScript(bad), /line 1/);
    const settings = core.sceneOptions();
    settings.literal = true;
    assert.equal(core.splitScript("[WordPress]", false, settings).groups[0].tokens[0], "[WordPress]");
    assert.equal(core.captionCues("Foo | Bar", false, 5, 30)[0].text, "Foo | Bar");
});

test("scene settings control cuts and punctuation", () => {
    const settings = core.sceneOptions();
    settings.max = 2;
    assert.equal(core.splitScript("vento sol mar céu", false, settings).groups.length, 2);
    settings.punctuation = false;
    assert.equal(core.splitScript("Vento. Sol.", false, settings).groups.length, 1);
    settings.min = 3;
    assert.throws(() => core.splitScript("Olá", false, settings), /minimum/);
});

test("HEX colors and support roles work independently of fonts", () => {
    assert.deepEqual(Array.from(core.parseColor(" #0fF ")), [0,1,1]);
    assert.deepEqual(Array.from(core.parseColor("FF0080")), [1,0,128/255]);
    for (const bad of ["", "red", "#00zz00", "12345", "ffffff00"]) assert.throws(() => core.parseColor(bad));
    for (const n of [1, 2, 3]) {
        const colors = ["gold", "white", "cyan"].slice(0,n);
        for (let role = 0; role < 3; role++)
            assert.equal(core.motionColor(colors, role, false), colors[Math.min(role, n - 1)]);
    }
});
