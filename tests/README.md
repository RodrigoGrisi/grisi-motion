# Verification strategy

## Adobe After Effects 26.0

Run `node scripts/build.js` and open `dist/smoke-AE.jsx` through Run Script File. Check for a temporary Grisi Motion Test PASS palette. A launcher exit of zero alone is inconclusive. This smoke check exercises planning, font discovery and page navigation without editing a project.

In a disposable project, open the installed panel, generate an accented phrase, inspect 2D transforms and Source Text fonts, switch effects, check nested paragraph timing, test SRT over a sample composition and confirm undo. Native generation, docking and undo are pending. Node tests cover the adapter with fake properties.

The current suite includes 22 unit tests. CLI checks cover scene previews, stale drafts, manual cuts and both caption modes against a synthetic 24 fps composition. Real video audio playback and desktop navigation layout still require manual checks.

Run `scripts\verify.cmd` on Windows. Override NODE_EXE and EFFECTCRAFT_CLI for custom paths. For pure tests alone use `node --test tests/core.test.js`. GitHub Actions runs the pure tests and checks the committed bundle on Ubuntu. Host tests remain local.

On Windows with Node 26.15.0 and EffectCraft CLI 0.27.0, thirteen unit tests passed and the panel loaded with --empty. The smoke test invoked the palette button callback, checked offset timing and transform keys, then generated a second composition and a 135-word script in Auto mode with 15 nested compositions and six grouped layers each. A separate save and render check showed centered yellow text at 3 seconds in the Viral composition. Desktop docking, undo and full animation bounds remain unverified.

## Pure tests

Use node:test and node:assert/strict on the same JS sources used for JSX. Cover CRLF, accents, punctuation, repeated words, whitespace, 1/4/5-word boundaries, automatic emphasis ties, disabled highlights, negative duration, frame rounding and insufficient frames. A five-word sentence over 90 frames splits 4+1 at frame 72. Check deterministic plans, monotone boundaries and no lost tokens.

Use fake metrics including negative bearings and very wide glyphs. Assert fit, bounded retries, minimum size errors and motion extrema. A recording adapter should verify zero calls on rejected input and balanced undo groups on injected write failure.

## GitHub Actions proposal

On pull requests and pushes to main, use read-only contents permission, no secrets, SHA-pinned actions and a pinned Node LTS version on Ubuntu and Windows. Run node --test, assemble JSX twice and compare bytes, then parse the bundle and exercise it against a fake host. Fail on missing tests. Avoid executing untrusted pull requests on a developer workstation.

## Host release gate

Use a disposable project on a trusted machine. Record OS, EffectCraft build and commit, artifact hash, font/version, fixture, settings, expected and observed frames and undo results. Paste “Ideias ganham movimento”, select Viral and click Generate Motion without opening advanced settings. Verify editable output and repeat with Minimal. Check the first and last frames plus every motion frame for clipping. Include an offset layer and a missing font. Automate script execution and frame inspection where supported, then manually check panel docking, editing and save/reopen. Keep sanitized screenshots and failures with the release evidence. Node success alone cannot close this gate.
