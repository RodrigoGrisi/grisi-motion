# Verification strategy

## Adobe After Effects 26.0

Run `node scripts/build.js` and open `dist/smoke-AE.jsx` through Run Script File. Check for a temporary Grisi Motion Test PASS palette. A launcher exit of zero alone is inconclusive. This smoke check exercises planning, font discovery and page navigation without editing a project.

In a disposable project, open the installed panel, generate an accented phrase, inspect 2D transforms and Source Text fonts, switch effects, check nested paragraph timing, test SRT over a sample composition and confirm undo. Native generation, docking and undo are pending. Node tests cover the adapter with fake properties.

## Automated checks

Run `node --test tests/core.test.js` and `node scripts/build.js` at the repository root. Windows users can run `scripts\verify.cmd` for both. Set NODE_EXE to override the Node executable.

The tests cover timing, typography, scene cuts, Portuguese grouping, SRT parsing, colors, effect tracks, mocked layer-bound Source Text and transform properties and planning without modern collection helpers. CI rebuilds the tracked panel and checks for differences. It does not launch Adobe software.

## Release evidence

Record OS, After Effects build, fonts, script, settings, expected and observed frames, save/reopen and undo behavior. Use synthetic inputs. Check desktop docking, edits after switching sections and frame bounds at motion extremes.
