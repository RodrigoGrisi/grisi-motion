# Changelog

## Unreleased

### Fixed

- Include per-user Windows font families missed by System.Drawing when building the local panel.

- Move Compose, Effects and Captions into a dedicated navigation row to avoid overlapping docked tab headers.

### Changed

- Group Portuguese connectors and punctuation into readable lines by default, with an opt-in for separate animation.

- Show one to three font selectors and group multiline scripts into paragraph precompositions.

- Support multiline scripts, automatic reading time and left-aligned long-form scenes. Place the editor below settings.

- Animate individual words in staggered stacks with three selectable font roles and a large opening word when timing allows.

- Focus the MVP on short text, preset selection and one-click generation. Defer SRT and long scripts.

### Added

- Experimental Adobe After Effects 26.0 JSX build with native font names and dimension-aware transform writes.

- One to three text colors, visual swatches, presets and HEX input for motion and captions.

- Independent ALL CAPS controls for motion and captions, preserving source text.

- Scenes editor with editable cuts, Portuguese possessive grouping, bracketed scenes and literal input mode.

- Captions tab with pasted SRT or estimated timing, adjustable bottom margin and an editable composition containing the source.

- Compose and Effects tabs with three editable mixes, independent movement, scale, speed, fade and exit controls.

- Optional equal line widths per scene with proportional scaling.

- Searchable font menus, optional Windows family discovery and live sample composition in the viewer.

- Ready-to-install JSX, bilingual download instructions and a CI check for stale builds.

- JSX prototype with two styles, measured block layout, a new composition per generation, unit tests and an EffectCraft CLI smoke test.

- Initial feasibility review, architecture proposal, bilingual project documentation, acceptance criteria, verification strategy and synthetic SRT example.
