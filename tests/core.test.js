const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const core = {};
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
    assert.deepEqual(core.matchingFonts(fonts, " ARI "), fonts.slice(0, 2));
    assert.deepEqual(core.matchingFonts(fonts, "missing"), []);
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
