# Proposed source boundaries

The prototype currently groups planning and sizing in core.js, composition and keyframe writes in host.js and controls in panel.js. The directories below describe future extraction as the feature set grows.

- panel/ owns ScriptUI controls and messages.
- core/ owns tokenization, automatic emphasis, timing and plan validation.
- presets/ holds declarative style defaults.
- layout/ consumes measured bounds.
- motion/ produces property tracks.
- host/ isolates EffectCraft calls, measurements and undo.

The panel orchestrates these modules. Pure modules never access app, Window, files or the network. See [design](../PROJECT_CONTEXT.md).
