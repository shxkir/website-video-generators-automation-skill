---
name: company-film
description: Produce a finished ad, social clip, product demo, explainer or brand film from a brief, including optional ElevenLabs voice, captions, social copy and export checks.
---

When using the installed Studio plugin and the user wants the bundled generator outside a checkout, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/init-studio.mjs"` in the workspace, enter the new studio-project directory and run `npm ci`. Reuse an existing generator project when present. Leave the plugin cache unchanged.

# Produce a campaign

For work that will be published, also follow the film quality rules in the /remotion skill (../remotion/rules/film-quality.md).

Read examples/brief.json and creative-automation/render.mjs from the project root. Keep the original brief. Start a new file for a separate campaign. Use only approved product claims and assets.

1. For optional local drafting, edit a copy of examples/product.json. With Ollama and qwen3:4b-instruct available, run `python3 scripts/brief.py examples/product.json draft.json` using the actual input path and a fresh output path. Compare every draft claim to the source. A hand-written brief also works.
2. Choose a format. Portrait social and promo use four and five seconds per beat. Landscape saas, explainer, demo and brand use four, six, seven and five seconds. Use 3–9 beats with short titles up to 32 characters and captions up to 80. Start with the viewer's problem, show the product in use, then give one next step.
3. Place approved media in creative-automation/public. Use only a basename in each asset field. MP4 clips play muted. Omit asset to use animated curves. Optional voice and effect fields take audio filenames at the root of the brief.
4. Use the /elevenlabs skill for voice production and timing checks. Preview a narration script with `node creative-automation/voice.mjs examples/brief.json VOICE_ID`. Only append `--generate` for an authorized voice and approved external spend. The API receives the captions. Keep ELEVENLABS_API_KEY in the environment. The output is narration.mp3. Check its duration and set the voice field explicitly.
5. Run `npm run render -- examples/brief.json --preview` with the selected input. Inspect frames near every cut, aspect ratio, contrast, captions, wrapping and narration timing. Revise the brief if the last line gets cut. Scene captions follow fixed beat times.
6. Render again without --preview. Use `ffprobe -v error -show_entries stream=codec_name,width,height,duration,nb_frames FILE.mp4` if available. At 30 fps expect 30 times the beat count times the preset seconds. Deliver campaign.mp4, captions.srt and social.txt from the same printed output folder. Keep props.json private when it contains draft material.
