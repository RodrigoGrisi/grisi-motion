# Source boundaries

- core.js handles segmentation, timing, typography and layout.
- captions.js parses subtitles and plans caption intervals.
- motion.js computes animation tracks.
- after-effects.js maps native font faces and property dimensions.
- host.js creates compositions and applies edits through the Adobe scripting API.
- panel.js builds the ScriptUI interface.

Use ExtendScript-compatible JavaScript in these modules. Edit the sources and run `node scripts/build.js` from the repository root. The panel and the development smoke script share the same modules.
