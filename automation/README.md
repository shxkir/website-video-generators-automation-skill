# Studio video API

Send one product description and receive a verified motion graphics clip, three timed captions, a JSON storyboard and social copy. The server plans with local Ollama and renders React scenes with Remotion. It does not publish the output. Review generated copy and asset rights before sharing.

## Use the service

This repository includes the client and server. A deployment owner supplies a trusted HTTPS origin in `VIDEO_API_URL` and the corresponding bearer secret in `VIDEO_API_KEY` through a secure channel. Store them together in your environment or secret manager. The Mac that runs the service reads its own private configuration automatically. People who have the key can read every job on that instance. Run separate instances for different trust groups. Keep keys out of prompts, source files, URLs, screenshots and logs.

The client needs Node.js 22.12+ or 24. Run these from the repository root. Use the last command to resume an existing job.

```sh
npm run cloud:video -- "Make a Fieldnote video about collecting observations and planning the next visit." --format social
npm run cloud:video -- "Introduce a note-taking app for researchers" --format saas --preview
npm run cloud:video -- --id JOB_ID
```

Outputs appear in a fresh `dist/cloud-*` under the current directory. For private prompts use `node scripts/cloud-video.mjs --stdin < /path/to/private-prompt.txt`. The client prints a request reference before sending. If interrupted before a job ID arrives, repeat the exact input and options with `--key REQUEST_REFERENCE` within 24 hours. An idempotency key identifies a single request and is separate from your API key. Once you have a job ID, use `--id`.

## HTTP contract

Send the bearer header on every request except the readiness check. For an ngrok origin include `ngrok-skip-browser-warning: true`. Connect from trusted backend code. Never put a shared service key in a browser app.

| Request | Result |
|---|---|
| GET /healthz | 200 when the configured Ollama model is listed, otherwise 503. Run a preview to test rendering. |
| POST /v1/videos | 202 with an ID and Location. JSON body up to 8192 bytes. |
| GET /v1/videos/{id} | Status of queued, running, completed or failed. Completed jobs list output paths. |
| GET /v1/videos/{id}/{filename} | Download campaign.mp4, captions.srt, social.txt or brief.json after verification. |

```json
{
  "prompt": "Show Fieldnote collecting, grouping and reviewing field observations.",
  "format": "social",
  "preview": false,
  "narration": false
}
```

Only prompt is required. Supply 1–1500 characters and one of social, promo, saas, demo, explainer or brand. Preview halves both dimensions. Use `Content-Type: application/json` and an optional unique `Idempotency-Key` of 8–96 letters, numbers, hyphens or underscores. Repeating a matching request returns 200. A conflicting request returns 409. A missing or invalid credential returns 401, bad input 400, unavailable narration 422 and a full queue 429.

The worker runs one job at a time, accepts four active jobs and retains up to 20 job records at once. Each worker step times out after 15 minutes. Invalid model output gets at most three attempts. A restart resumes queued jobs and marks interrupted jobs failed to avoid duplicate billing. Finished jobs expire after 24 hours. Download your copy before then. Input text is removed from the job record on completion or failure. The generated copy may retain sensitive information. HTTPS traffic passes through the configured tunnel provider.

## Host a private instance on macOS

1. Install Node.js with npm, FFmpeg including ffprobe, Python 3, Ollama and ngrok. Run Ollama and pull the model with `ollama pull qwen3:4b-instruct`. Configure ngrok with your own account and assigned development domain.
2. From the repository root run `python3 scripts/install-host.py https://YOUR-DOMAIN.ngrok-free.dev` using your lowercase domain. This installs dependencies, downloads Chromium, creates a random key and sets up two login agents. It checks readiness and denied anonymous access locally before starting the tunnel. Run it again after code updates, when jobs have finished.
3. Check the URL with `curl -fsS -H 'ngrok-skip-browser-warning: true' "$VIDEO_API_URL/healthz"` using your configured URL. Run a preview with the client. Keep the Mac awake, logged in and connected with Ollama running. Login agents restart after a process failure. Sleep, outages, tunnel quotas or logout can interrupt access.
4. The private directory is `~/Library/Application Support/ShxkirStudio`. It holds key, url, jobs, the service copy and logs. To rotate credentials, stop the tunnel and worker, move the key to a secure backup, then rerun the installer to generate a new one. Update authorized clients.

Stop both for the current login with the following commands. To disable future starts as well, move the two matching plist files out of ~/Library/LaunchAgents.

```sh
launchctl bootout "gui/$(id -u)/com.shxkir.studio.tunnel"
launchctl bootout "gui/$(id -u)/com.shxkir.studio.video"
```

## Other hosts

Use a dedicated checkout with no unrelated files or assets. Install the dependencies above except ngrok and Python, then run `npm ci` and `npx remotion browser ensure`. Set VIDEO_STATE_DIR to a private persistent directory, VIDEO_API_KEY to a high-entropy random secret of at least 40 characters, and optionally LOCAL_MODEL. Run `npm run api` under a service manager. The API listens only on 127.0.0.1 port 18876 by default. Keep Ollama on loopback. Use a trusted TLS reverse proxy with rate limits. Persist the checkout's dist directory with the job records and run only one worker per instance.

Narration is off by default. Only on a server authorized to use paid speech, inject ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID into the service environment via a secret manager. The macOS installer does not inject paid credentials. A request with `--narration` sends captions to ElevenLabs and can incur charges. Check billing before retrying any interrupted narration.

[video.yml](video.yml) is an optional private GitHub Actions batch workflow. It has a separate model and a private main-branch guard. Copy it to .github/workflows/video.yml in a private checkout with Actions enabled and sufficient runner allowance. Run it via workflow_dispatch and download the campaign artifact. GitHub receives the prompt and retains the artifact for seven days. This workflow is independent of the HTTPS service.
