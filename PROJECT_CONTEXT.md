# Design proposal

Grisi Motion by Grisicode makes short phrases the visual subject. The proposed MVP uses a desktop ScriptUI panel and produces native editable text layers. No audio analysis, video export, translation or replacement of existing layers.

## Proposed data flow

1. Accept a short phrase and a preset. Provide a default duration (proposed 5 seconds), font and colors. Keep advanced settings collapsed. Generate Motion validates input before any edits.
2. Normalize whitespace, preserve punctuation and split at sentence boundaries or four words. Proposed Auto Highlight rule for Portuguese: select the longest word in each block, breaking ties by first occurrence. Ignore surrounding punctuation when comparing lengths. Skip punctuation-only tokens. Store the chosen index. Allow disabling accents.
3. Allocate time by cumulative word count. Round each shared boundary once to the nearest frame. Reject intervals too short for the selected motion and suggest increasing the duration.
4. Presets supply data. Explicit overrides win. Resolve text, colors and motion into a deterministic plan with composition dimensions, fps and blocks containing startFrame, endFrameExclusive, tokens and style. No host objects cross this boundary.
5. The host adapter creates layers and measures styled text. Pure layout consumes measured bounds, accounts for left/top offsets and centers the group inside the inset rectangle. Reduce size with a bounded search, reserve space for motion extrema and fail visibly below minimum size. Test intermediate poses too.
6. Motion maps each block to property values and frame offsets. Convert frames to seconds at the adapter boundary. Close the undo group in finally. If measurement or writing fails, stop, identify partial output and explain undo. Never delete existing work.

## Prototype decisions

The owner selected a new composition per generation. The prototype measures each word separately and animates editable layers in staggered groups. Three font roles control the longest token and alternating supporting words.

| Decision | Recommendation | Trade-off |
| --- | --- | --- |
| Target | EffectCraft desktop on Windows first, new 1080 × 1920 square-pixel composition at 30 fps | Predictable coordinates. Existing compositions and other hosts need more tests. |
| Distribution | Separate plain JS modules in src/ assembled in fixed order inside one JSX closure using Node built-ins | No runtime package manager. Test the assembled file for name collisions. |
| Layers | One layer per word | Independent color and motion require explicit spacing. |
| Defaults | Five seconds and automatic emphasis by word length | Fast first use. Length is only a heuristic for importance. |
| Layout | Single line, adjustable insets initially 10% left/right, 15% top and 25% bottom, minimum 48 px | Provisional design values. Long words can require user edits. Validate against Instagram UI. |
| Scope | Viral and Minimal first, remaining styles after MVP | Smaller visual regression matrix. |
| Licensing | MIT for original files, Grisicode as proposed holder, installed fonts only | Confirm rights holder before publication. Review any future dependency separately. |
