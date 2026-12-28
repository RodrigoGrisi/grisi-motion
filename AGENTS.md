# Working agreements

Read PROJECT_CONTEXT.md, ROADMAP.md and tests/README.md before editing. Target Adobe After Effects 26.0 and keep shipped JSX compatible with ExtendScript.

- Use English for identifiers, documentation and Conventional Commits. Keep docs/pt-BR.md aligned.
- Keep Adobe calls in the adapter and host modules, and ScriptUI in the panel. Test pure transformations in Node.
- Check scripting identifiers against upstream source. Record host build and reproducible evidence before claiming support.
- Treat scripts and SRT input as untrusted text. Never evaluate input or log private scripts. Use synthetic fixtures.
- Write original code. Do not copy SubtitleCraft or redistribute unlicensed assets.
- Follow tests/README.md. Report checks actually run, skipped checks and remaining risks. Update CHANGELOG.md for user-visible changes.
