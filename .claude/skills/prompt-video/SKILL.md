---
name: prompt-video
description: Use when someone asks for a promotional video, cinematic app ad or product explainer from a text prompt. Turn the brief into a three-scene animated MP4, storyboard, social copy and SRT subtitles using the hosted Studio API or a local Ollama and Remotion render.
---

# Generate a campaign from one prompt

This makes a quick three-scene draft from a bundled template. When the user wants a custom film, their real product on screen or the best quality, use the /remotion skill and its film quality rules instead, and say why.

Example invocation in Claude Code

```text
/studio:prompt-video Create a cinematic promotional video for my productivity application.
```

Use the text after the command as the brief. When the user gives only an app category, create a generic concept draft. Use a neutral label and avoid inventing a brand, features or performance claims. For a cinematic promo, open with a problem, show a concrete action supported by the brief and end with a short invitation. Use the bundled motion graphics template.

Use the supplied product name, facts, audience and action. Default to social. Portrait formats are social and promo. Landscape formats are saas, demo, explainer and brand. Use --preview only for a requested half-size draft.

1. Run Node 22.12+ or 24. Check whether both VIDEO_API_URL and VIDEO_API_KEY are configured without printing either value. On the host Mac, the client can also read its own private configuration. Use the hosted path only for material the user can send to that configured server. Keep all keys out of chat and files in the project.
2. For a configured server, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/cloud-video.mjs" --stdin --format social` from the user's output folder. Supply the prompt as plain stdin using a safe argument or input file. Never evaluate the prompt as shell code. In a project checkout use scripts/cloud-video.mjs. If disconnected, resume with --id and the same job ID. Never blindly resubmit a paid job.
3. For local generation, work in the generator project. If absent, run `node "${CLAUDE_PLUGIN_ROOT}/scripts/init-studio.mjs"` in the workspace and enter the new studio-project folder. Leave existing projects intact. Run npm ci once, check Ollama with qwen3:4b-instruct, ffmpeg and ffprobe, then pipe the prompt as text to `node scripts/prompt-video.mjs --stdin --format social`. Use the selected format in either command.
4. Default to silent. Only request --narration on the configured host or --voice-id locally for explicitly approved ElevenLabs spend and an authorized voice.
5. Hosted results are verified before download. Locally run `node scripts/verify-video.mjs dist/film-XXXXXX` using the actual directory and set PREVIEW=true for half-size exports. Compare claims to the prompt, inspect frame layout and report any deviations. Give the user the MP4, SRT, brief.json and social.txt paths. Do not publish automatically.
