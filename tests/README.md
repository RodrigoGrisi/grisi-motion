# Verification strategy

No executable suite or CI workflow exists yet. Introduce each check with its implementation.

## Pure tests

Use node:test and node:assert/strict on the same JS sources used for JSX. Cover CRLF, accents, punctuation, repeated words, whitespace, 1/4/5-word boundaries, automatic emphasis ties, disabled highlights, negative duration, frame rounding and insufficient frames. A five-word sentence over 90 frames splits 4+1 at frame 72. Check deterministic plans, monotone boundaries and no lost tokens.

Use fake metrics including negative bearings and very wide glyphs. Assert fit, bounded retries, minimum size errors and motion extrema. A recording adapter should verify zero calls on rejected input and balanced undo groups on injected write failure.

## GitHub Actions proposal

On pull requests and pushes to main, use read-only contents permission, no secrets, SHA-pinned actions and a pinned Node LTS version on Ubuntu and Windows. Run node --test, assemble JSX twice and compare bytes, then parse the bundle and exercise it against a fake host. Fail on missing tests. Avoid executing untrusted pull requests on a developer workstation.

## Host release gate

Use a disposable project on a trusted machine. Record OS, EffectCraft build and commit, artifact hash, font/version, fixture, settings, expected and observed frames and undo results. Paste “Ideias ganham movimento”, select Viral and click Generate Motion without opening advanced settings. Verify editable output and repeat with Minimal. Check the first and last frames plus every motion frame for clipping. Include an offset layer and a missing font. Automate script execution and frame inspection where supported, then manually check panel docking, editing and save/reopen. Keep sanitized screenshots and failures with the release evidence. Node success alone cannot close this gate.
