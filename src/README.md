# Proposed source boundaries

- panel/ owns ScriptUI controls and messages.
- core/ owns tokenization, automatic emphasis, timing and plan validation.
- presets/ holds declarative style defaults.
- layout/ consumes measured bounds.
- motion/ produces property tracks.
- host/ isolates EffectCraft calls, measurements and undo.

The panel orchestrates these modules. Pure modules never access app, Window, files or the network. See [design](../PROJECT_CONTEXT.md).
