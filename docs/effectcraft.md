# EffectCraft feasibility review

Reviewed upstream main on 2026-12-27. Links follow main and can change. This is static evidence only. Pin a build and its matching commit before integration tests.

| Capability | Evidence | Remaining check |
| --- | --- | --- |
| Dockable JSX panel | [Plug-in guide](https://github.com/storytold/effectcraft/blob/main/docs/plugins.md) and [sample](https://github.com/storytold/effectcraft/blob/main/crates/engine/scripts/ScriptUI%20Panels/Layer%20Tools.jsx) use the panel passed as `this`. Install under `Scripts/ScriptUI Panels/` and open via Window. Controls include edittext, dropdownlist, checkbox and button with change/click handlers. | Verify multiline paste, focus, resizing and reopening on desktop. |
| Composition and undo | [Script crate](https://github.com/storytold/effectcraft/blob/main/crates/script/src/lib.rs) documents Boa, `app.project.items.addComp`, `app.beginUndoGroup` and `app.endUndoGroup`. | Check one undo after success and after an injected failure. Grouping alone gives no rollback guarantee. |
| Layers and keys | [Automation guide](https://github.com/storytold/effectcraft/blob/main/docs/agents.md) demonstrates `comp.layers.addText` and `ADBE Transform Group` → `ADBE Position` → `setValueAtTime`. | Check layer ordering, key values and persistence after reopening. |
| Timing and typography | [JS object model](https://github.com/storytold/effectcraft/blob/main/crates/script/src/prelude.js) exposes inPoint, outPoint, TextDocument setters for font, fontSize and fillColor, and sourceRectAtTime. | Verify writing the document back, missing fonts, accents, spaces, baseline, bounds after style changes and mixed colors. No reliance on per-character styling yet. |

## Integration boundaries

JSX keys use composition seconds, including subframes. MCP add_keyframe defaults to layer time. Use explicit comp time for comparisons on offset layers. Use script_ui for control interaction and render_frame for visual checks where available. Headless automation cannot establish desktop docking behavior.

The [extension guide](https://github.com/storytold/effectcraft/blob/main/docs/plugins.md) describes restricted includes, ignored target directives and no JSXBIN support. Ship one plain JSX file to avoid include resolution and installation issues. No native effect or network service is needed. Prefer paste to file access. Keep automation outside the shipped panel.

Cue parsing, word selection, safe margins and fitting are application responsibilities. No platform-wide safe rectangle or automatic speech alignment is assumed. Verify overlays on target devices before advertising platform coverage.
