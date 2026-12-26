---
name: elevenlabs
description: Preview an ElevenLabs narration script, generate authorized speech from a campaign brief, or add and check the resulting voiceover in a Remotion video.
---

When using the installed Studio plugin and the user wants the bundled generator outside a checkout, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/init-studio.mjs"` in the workspace, enter the new studio-project directory and run `npm ci`. Reuse an existing generator project when present. Leave the plugin cache unchanged.

# Narrate a campaign

Work from the generator root. Read creative-automation/voice.mjs and the selected brief. If no brief was supplied, use examples/brief.json for a local script preview.

## Preview without a key

Run `npm run voice:preview` for the sample, or `node creative-automation/voice.mjs my-brief.json preview` with the user's brief. This prints the captions in order without sending anything or producing audio. Report the exact text, including pronunciation-sensitive names and numbers. The script joins the beat captions, omits titles and accepts up to 1,500 characters. Changing captions changes the onscreen text and subtitles too.

## Generate speech when requested

Use the user's authorized ElevenLabs voice ID. Have the user provide ELEVENLABS_API_KEY through their environment or secret manager. Never put the key in the brief, a command argument, a commit or chat. Explain that generating sends the captions to ElevenLabs and can spend credits. Proceed only when this external generation and the voice are authorized.

From the project root run the following command with the actual brief and voice ID. The preview placeholder is not a voice ID.

```sh
node creative-automation/voice.mjs examples/brief.json VOICE_ID --generate
```

The script uses eleven_multilingual_v2 and writes creative-automation/public/narration.mp3. It refuses to overwrite an existing file. Preserve previous recordings. On an uncertain timeout, check the provider's generation history before retrying to avoid duplicate charges.

## Connect the recording to Remotion

1. Verify that the file plays. If FFprobe is installed, run `ffprobe -v error -show_entries format=duration -of csv=p=0 creative-automation/public/narration.mp3`.
2. Set `"voice": "narration.mp3"` at the top level of the chosen brief. Use only the basename. A previously supplied authorized recording can be used directly without an API call.
3. Run `npm run render -- examples/brief.json --preview` with that same input. Play the result. The voice runs continuously from frame zero and the preset controls scene length. Check each caption transition and the final word. If the narration runs long, adjust the pacing or shorten the text before authorizing another recording.
4. For a requested final export, omit --preview. Report the printed output path, audio presence, duration and any remaining timing issues. Keep recordings local unless publication is explicitly requested.
