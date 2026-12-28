# Roadmap

All implementation milestones are open. Versions are targets.

## Discovery

- [x] Confirm the primary workflow for short text. Write → Choose → Generate.

- [x] Review upstream guides and scripting source, document risks and propose acceptance tests.
- [ ] Confirm owner decisions and record the exact EffectCraft build.
- [ ] In a disposable project prove panel input, accented text styling, measured centering, offset keys, save/reopen and one undo. Record failures before choosing fallbacks.

## 0.1.0 — MVP acceptance

- [ ] Paste a short phrase, choose a preset and click Generate Motion with defaults. No block review or advanced settings required. Repeat with a custom duration. Empty input, invalid duration or impossible timing yields an actionable error with no project change.
- [ ] Generate a fresh vertical composition. Each block contains 1–4 words. Joining tokens reproduces normalized input in order. Script timing starts at zero, has no gaps and ends at the rounded duration.
- [ ] Viral uses heavy type and a quick scale entrance. Minimal uses a restrained opacity entrance. Switching presets changes rendered frames. Font, base color, accent color and duration overrides survive generation. Auto Highlight is deterministic and can be disabled.
- [ ] Measured group center at rest is within one pixel of the safe rectangle center. All visible glyphs stay inside the configured rectangle through motion. Oversize input gives an explicit fit error.
- [ ] Edit text and transform keys after reopening a saved copy. In a separate run one undo removes the generation while preserving prior work. Document recovery after forced failure.
- [ ] Pass automated checks and attach host evidence per [test plan](tests/README.md). Publish English and Portuguese install instructions tested against the release artifact.

## 0.2.0 — Style library

Add Cinematic (slow eased movement), Technology (stepped digital rhythm) and Bauhaus (geometric type and directional motion). Require distinct reference frames and the same bounds and editability checks for every style.

## Future workflow extensions

Plan long scripts, preview, saved presets and variations separately. For [SRT](examples/intro.srt), verify intervals [0,30) and [30,90) at 30 fps, preserve gaps and reject overlaps before mutation.

## 1.0.0 — Stable release

Confirm the supported build matrix, validate safe margins on representative social apps, profile long scripts, document limits and review licensing. Evaluate file import and existing composition support separately.
