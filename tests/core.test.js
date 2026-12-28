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
    const plan = core.planMotion("Você sabe das novidades do wordpress 7.2", 3, "Minimal");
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
    assert.equal(script.groups[1].tokens[0], "o");
    assert.equal(script.groups[1].tokens[1], "WordPress");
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
