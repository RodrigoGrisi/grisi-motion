# Caption timing and speech recognition

Compose and Captions express different creative intentions. Keep mode selection explicit. Speech recognition can supply text and timing to either workflow.

EffectCraft CLI 0.27.0 on Windows listed audio-to-keyframe conversion but no speech transcription command in the inspected command list. Audio level changes alone do not identify words. The JSX prototype reads pasted text only.

## Proposed local experiment

Use an optional external helper with a user-selected audio file from the final edit. Evaluate [whisper.cpp CLI SRT output](https://github.com/ggml-org/whisper.cpp/blob/master/examples/cli/README.md) with a [multilingual model](https://github.com/ggml-org/whisper.cpp/blob/master/models/README.md) for Portuguese. Review text and timestamps before pasting the SRT. No model or helper ships with the panel.

Benchmark Brazilian Portuguese clips with pauses, names, background noise and multiple speakers. Compare transcript errors, subtitle boundary offsets, missed silence, processing time and memory against human-reviewed references. Test on Windows CPU first. Review distribution rights, model provenance, temporary audio cleanup and explicit consent before adding any cloud option. No recognition accuracy or runtime claims have been tested.
