# Grisi Motion

Grisicode's open-source kinetic typography panel for Adobe After Effects 2026. Turn a script into editable motion design for Reels, TikTok and Shorts.

**Experimental · After Effects 26.0 on Windows** · [Português](docs/pt-BR.md)

## Install

1. Open [GrisiMotion-AE.jsx](dist/GrisiMotion-AE.jsx) and select **Download raw file**. No Node.js installation is needed to use the panel.
2. For a floating panel, select **File → Scripts → Run Script File…** in After Effects and choose the JSX.
3. For a dockable panel, copy the JSX into `Support Files/Scripts/ScriptUI Panels` under the After Effects 2026 installation. Save your work, restart the editor and choose **Window → GrisiMotion-AE.jsx**.

Native rendering, docking and undo still need verification. See [test status](tests/README.md).

## First animation

**Write → Choose → Generate**

1. Type or paste a short phrase such as “Ideias ganham movimento”.
2. Choose Viral (yellow highlight and scale bounce) or Minimal (white with a softer rise). Keep Auto or enter a duration in seconds (up to 3600).
3. Choose **1 font** for all words (default), **2 fonts** for highlight and support, or **3 fonts** to alternate two supporting fonts. Only the selected number of fields appears. Highlight uses the longest token in each block. Type part of a family name in the field beside each menu. Missing fonts may fall back to another family.
4. Click **Generate Motion** to create editable text and transform keys.

With the sample phrase, Viral and five seconds, you should see a new composition named **Grisi Motion - Viral** with three staggered text layers. Move the playhead to one second to see the yellow text. The first frame is transparent.

Compose creates a new 1080 × 1920 composition at 30 fps with one layer per animated line. Text scales to fit fixed insets. Desktop docking and undo still need manual verification.

## Caption a video

1. Open the composition containing your video. Check that it is active, especially after a font preview.
2. In **Captions**, paste the contents of a [plain SRT](examples/intro.srt) to preserve timestamps and gaps, or choose **Plain text** for approximate timing across the composition. Neither mode listens to audio.
3. Choose a font and bottom margin, then click **Generate Captions**. A new composition nests the source with editable white text and a black outline. Reopen the original before generating another version.

Use non-overlapping SRT cues inside the video duration. Each cue is reflowed to at most two lines. Split oversized cues before retrying. See [speech recognition research](docs/transcription.md).

By default, Portuguese connectors stay with the next word and trailing punctuation stays attached. For example, **um plano de ação!** becomes two lines, **um plano** and **de ação!**. Enable **Separate short words and punctuation** to animate individual words and trailing punctuation separately. Decimal points stay inside numbers.

Enable **Equal line width** to align both edges of the animated lines in each scene. Shorter lines grow proportionally. For four separate lines with **Não deixe que esses**, also enable **Separate short words and punctuation**.

**ALL CAPS** is optional and independent in Compose and Captions. It uppercases generated text and the Compose font preview. The script and editable scene draft keep their original case.

## Text colors

In Compose, keep **Style colors** or select one color for all text, two for highlight and support, or three for highlight and alternating supports. Font count is independent. Choose a preset or type a HEX value such as #00CCFF. In Captions, colors cycle across successive cues. Default white retains the black outline.

## Review scene cuts

Paste a script in **Compose**, open **Scenes** and click **Preview Scenes**. Edit the draft and click **Apply to Compose** to replace the input and switch to manual cuts. **Generate Motion** creates a new composition.

- **Smart grouping** uses Portuguese rules and targets 2–6 words per scene. Sentence breaks and connected phrases may override those preferences.
- Reserve a scene with brackets, as in `problemas atrapalhem [o crescimento da sua empresa]`.
- Use `problemas atrapalhem | o crescimento da sua empresa` to specify every cut in that paragraph. **Manual scenes** treats each paragraph without a bar as one scene.
- **Literal text** preserves brackets and bars. Captions always treats them literally.

## Mix effects

Enter text and choose typography in **Compose**. In **Effects**, pick Punch (pop and shrink), Editorial (alternating sides and lift) or Signal (quick horizontal shifts). Adjust movement, scale, entrance speed, exit and fade independently. Selecting a mix or changing a setting enables custom effects for every scene. Uncheck **Use custom effects** to restore the original Viral or Minimal animation. Use the top buttons to switch between Compose, Effects, Captions and Scenes. Generate motion from Compose or Effects. Digital shift is a motion effect and does not distort pixels.

## Fonts and preview

Search by the font name shown in the Adobe catalog. Paste a script, click **Preview** beside a font and change the selection. The After Effects viewer displays a short sample from the first line. **Stop** pauses updates. A separate preview composition stays in the project and can be removed manually when finished. It is reused during the panel session.

## Long scripts

Paste paragraphs below the controls. The summary shows words, scenes and estimated Auto duration. Each nonempty line counts as a paragraph. With multiple paragraphs the main timeline has one precomposition per paragraph. Open it to edit individual words. Single paragraphs keep their word layers directly in the main composition. Above 12 words, stacks align left and the last word gets at least one second including its entrance. A short manual duration triggers a suggested minimum before generation.

## Development

Use Node.js 26.15.0 from the repository root. Run `node --test tests/core.test.js` and `node scripts/build.js`, or run `scripts\verify.cmd` on Windows. Commit the rebuilt `dist/GrisiMotion-AE.jsx` alongside source changes.

## Project guide

- [Architecture and pending decisions](PROJECT_CONTEXT.md)
- [Milestones and acceptance](ROADMAP.md)
- [Verification plan](tests/README.md)
- [Contributing](CONTRIBUTING.md) and [changes](CHANGELOG.md)

[MIT](LICENSE) for original project files. After Effects and fonts are separate installations. No runtime dependencies or fonts are distributed.
