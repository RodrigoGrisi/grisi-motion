const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const core = {};
vm.runInNewContext(fs.readFileSync("src/core.js", "utf8"), core);

test("keeps accents and punctuation, splits at sentences and four words", () => {
    const plan = core.planMotion("  Olá!\r\nUm dois três quatro cinco", "3,5", "Viral");
    assert.equal(plan.frames, 105);
    assert.deepEqual(Array.from(plan.blocks, b => b.text), ["Olá!", "Um dois três quatro", "cinco"]);
    assert.deepEqual(Array.from(plan.blocks, b => [b.start, b.end]), [[0,18],[18,88],[88,105]]);
});

test("rejects empty text, invalid durations, short blocks and unknown styles", () => {
    for (const seconds of ["", 0, -1, "1e2", 61, "0.1", "5s"])
        assert.throws(() => core.planMotion("A", seconds, "Viral"));
    assert.throws(() => core.planMotion("   ", 5, "Minimal"));
    assert.throws(() => core.planMotion("A", 5, "Unknown"));
});

test("accounts for negative bearings, width limits and unreadable text", () => {
    const fit = core.fitText({left:-100, top:-80, width:1728, height:100});
    assert.equal(fit.scale, 50);
    assert.deepEqual(Array.from(fit.anchor), [764,-30,0]);
    assert.throws(() => core.fitText({ width:4000, height:100 }));
    assert.throws(() => core.fitText({ width:0, height:0 }));
});
