# Grisi Motion

Grisicode develops a ScriptUI panel for Adobe After Effects 2026 (26.0) on Windows. Native validation is pending. The distributable is [GrisiMotion-AE.jsx](dist/GrisiMotion-AE.jsx).

## Workflow

1. Compose collects the script, style, duration, font choices and colors. Effects supplies optional overrides. Scenes lets the user inspect and edit cuts before generation.
2. Pure planning code normalizes text, groups Portuguese connectors, respects manual cuts and maps blocks to integer frames. The end frame is exclusive.
3. Generate Motion creates a fresh 1080 × 1920 composition at 30 fps. Multiple paragraphs use nested compositions with local timing. Each animated line is editable.
4. The host measures native text bounds. Layout computes anchors, positions and uniform scaling. The Adobe adapter maps displayed font names to PostScript names and matches the dimensionality of transform properties.
5. Captions creates a new composition around the active video composition. Pasted SRT supplies timing, while plain text receives estimated intervals. No speech recognition is included.

## Safety and release

Keep user text local and treat it as data. Never evaluate scripts from input. Group edits for undo, close groups on failure and report partial output. The optional font preview creates a reusable composition. Never remove an existing composition automatically.

Use the [verification plan](tests/README.md) and [roadmap](ROADMAP.md) before marking a release stable.
