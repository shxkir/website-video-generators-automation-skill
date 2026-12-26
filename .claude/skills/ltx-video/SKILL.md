---
name: ltx-video
description: >-
  Generate and edit videos with the LTX-2 AI video model (Lightricks). Covers
  text-to-video, image-to-video, video-to-video, keyframe interpolation,
  audio-to-video, lip dubbing, and regenerating/editing a time region of an
  existing video. Use whenever the user wants to create, generate, animate, or
  edit a video with LTX / LTX-2 or the local LTX-2 repo. NOT for code-based
  programmatic video (use remotion for that).
---

# LTX-2 Video Generation & Editing

This optional workflow runs separately from the included Remotion renderer. Use it only for an explicit LTX request. Check compatible hardware and available disk before setup. Confirm substantial downloads, remote jobs and charges before starting. For a campaign, place the resulting authorized clip in creative-automation/public and use its basename as a beat's asset. Source clips are muted in the campaign.

LTX-2 is a DiT audio-video foundation model. This skill drives its inference
pipelines (in the `LTX-2` repo) from a plain-English request: it picks the
right pipeline, resolves model paths, builds the `python -m ltx_pipelines.*`
command, runs it, and reports the output file.

Every pipeline is a CLI module run as `python -m ltx_pipelines.<module> [flags]`.
There is no separate API — generation = constructing the correct command.

## What this skill is (and is not)

This skill is **self-bootstrapping**. The LTX-2 code is a small (~5 MB), public,
re-clonable GitHub repo, so this skill does NOT depend on any pre-existing local
copy — if the repo is missing it clones it fresh. The skill is the only thing the
user needs to keep; the working repo is a disposable, re-creatable cache.

**The skill cannot contain the model.** Video generation always requires three
things at run time, none of which live in this skill:
1. the **code** — re-cloned automatically (Step 1),
2. a **Python environment** — installed via `uv sync` (multi-GB, Step 1),
3. the **model weights** — `.safetensors` files, tens of GB, downloaded from
   HuggingFace (Step 1b). These are the actual generator; they cannot be skill data.

The first real run after a fresh clone therefore downloads a lot and is slow.
Tell the user this up front so it's not a surprise.

## Step 1 — Locate or clone the repo, then set up the env

Run once per session; reuse the results. Don't ask the user for paths you can
discover or recreate yourself.

```bash
# Standard cache location for the (re-creatable) working repo
REPO="$HOME/.cache/ltx-video/LTX-2"

# Reuse an existing clone if one is already on disk
for d in "$REPO" "$HOME/Desktop/LTX-2" "$HOME/LTX-2" "$PWD"; do
  [ -d "$d/packages/ltx-pipelines" ] && REPO="$d" && break
done

# Clone fresh if not found (this is why deleting the old folder is safe)
if [ ! -d "$REPO/packages/ltx-pipelines" ]; then
  mkdir -p "$(dirname "$REPO")"
  git clone --depth 1 https://github.com/Lightricks/LTX-2.git "$REPO"
fi
echo "REPO=$REPO"
```

Then from the repo root:

```bash
cd "$REPO"
command -v uv >/dev/null || echo "Install uv first: https://docs.astral.sh/uv/"
[ -d .venv ] || uv sync --frozen   # idempotent; multi-GB on first run
source .venv/bin/activate
```

## Step 1b — Locate or download the model weights

The weights are large `.safetensors` files kept **outside** the repo so they
survive re-clones, in `$HOME/.cache/ltx-video/models/` by convention. Look there
and in common spots first:

```bash
MODELS="$HOME/.cache/ltx-video/models"
find "$MODELS" "$REPO/checkpoints" "$HOME/models" -maxdepth 3 \
  \( -iname "*.safetensors" -o -iname "*gemma*" \) 2>/dev/null
```

You need, depending on pipeline (see Step 2):
- **Full checkpoint** — `ltx-2.3-22b-dev.safetensors` (`--checkpoint-path`)
- **Distilled checkpoint** — `ltx-2.3-22b-distilled-1.1.safetensors` (`--distilled-checkpoint-path`)
- **Distilled LoRA** — `ltx-2.3-22b-distilled-lora-384-1.1.safetensors` (`--distilled-lora <path> <strength>`)
- **Spatial upsampler** — `ltx-2.3-spatial-upscaler-x2-1.1.safetensors` (`--spatial-upsampler-path`)
- **Gemma text encoder** — directory of `gemma-3-12b-it-...` files (`--gemma-root`)
- **Task LoRAs** (IC-LoRA, camera control, etc.) as needed

**If weights are missing, download them** (one-time, tens of GB — confirm with
the user before starting; warn it's large and slow). Use the HuggingFace CLI
that comes with the venv:

```bash
mkdir -p "$MODELS"
# Core checkpoints + upsampler + distilled LoRA (only the files you need)
hf download Lightricks/LTX-2.3 \
  ltx-2.3-22b-distilled-1.1.safetensors \
  ltx-2.3-spatial-upscaler-x2-1.1.safetensors \
  ltx-2.3-22b-distilled-lora-384-1.1.safetensors \
  --local-dir "$MODELS/LTX-2.3"
# Gemma text encoder (whole repo)
hf download google/gemma-3-12b-it-qat-q4_0-unquantized --local-dir "$MODELS/gemma-3-12b"
```

(Swap in `ltx-2.3-22b-dev.safetensors` for the full/quality checkpoint, or add
task LoRA repos from `reference.md` as needed.) Never invent a path — only point
at files you've confirmed exist or just downloaded.

## Step 2 — Pick the pipeline

Match the user's intent to a module. Read `reference.md` for the full flag set,
required models, and constraints of the chosen pipeline before building the
command.

| User wants… | Module | Notes |
|-------------|--------|-------|
| Text → video (best quality, default) | `ti2vid_two_stages` | Full ckpt + distilled LoRA + upsampler |
| Text → video, fewer steps / higher quality sampler | `ti2vid_two_stages_hq` | res_2s sampler |
| Text → video, fastest | `distilled` | Distilled ckpt + upsampler, no guidance flags |
| Text → video, quick prototype / learning | `ti2vid_one_stage` | No upsampler, low-res |
| Image → video | `ti2vid_two_stages` + `--image` | Image conditioning at a frame |
| Video → video transform | `ic_lora` | Distilled ckpt + an IC-LoRA |
| Interpolate between keyframe images | `keyframe_interpolation` | Multiple `--image` frames |
| Audio → video (music/voice-driven) | `a2vid_two_stage` | `--audio-path` |
| Lip dub / re-voice a clip | `lipdub` | `--reference-video`, LipDub IC-LoRA |
| **Edit: regenerate a time region of a video** | `retake` | `--video-path --start-time --end-time` |
| HDR video → video (EXR output) | `hdr_ic_lora` | Specialized; see reference |

When the request is ambiguous between quality and speed, default to
`ti2vid_two_stages` (recommended for production) and say so.

## Step 3 — Build & run the command

**Prompting matters.** LTX-2 wants a single flowing paragraph: main action first,
then movements, appearance, environment, camera, lighting — literal and
cinematic, under ~200 words. If the user's prompt is terse, expand it in this
style (or add `--enhance-prompt` to let the model do it) and show them the
prompt you used.

Key defaults (LTX-2.3): `--height 512 --width 768 --num-frames 121
--frame-rate 24`. Constraints: **width/height divisible by 32** (64 for lipdub),
**num-frames = 8·k + 1** (e.g. 97, 121, 193).

Template — text-to-video (recommended pipeline):

```bash
PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True \
python -m ltx_pipelines.ti2vid_two_stages \
  --checkpoint-path        "$CKPT" \
  --distilled-lora         "$DISTILLED_LORA" 0.6 \
  --spatial-upsampler-path "$UPSAMPLER" \
  --gemma-root             "$GEMMA" \
  --prompt                 "A cinematic …" \
  --output-path            "$REPO/output.mp4" \
  --seed 42
```

Add `--image <path> <frame_idx> <strength> [crf]` for image conditioning
(e.g. `--image start.jpg 0 1.0` to start from an image).

Template — editing a region of an existing video (retake):

```bash
PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True \
python -m ltx_pipelines.retake \
  --distilled-checkpoint-path "$DISTILLED_CKPT" \
  --gemma-root  "$GEMMA" \
  --video-path  "$REPO/input.mp4" \
  --start-time  2.0 --end-time 4.0 \
  --prompt      "what the new segment should show" \
  --output-path "$REPO/edited.mp4"
```

Memory tips for smaller GPUs: add `--quantization fp8-cast`, or
`--offload cpu` / `--offload disk`. These are in `reference.md`.

**Before running:** confirm all `--*-path` files exist (the run wastes minutes
loading models before failing on a bad path). Verify with `--help` if unsure of
a flag: `python -m ltx_pipelines.<module> --help`.

Generation can take several minutes. Run in the foreground so the user sees
progress, then report the absolute output path. Offer a quick follow-up (retake
a bad segment, change seed, bump resolution).

## Reference

`reference.md` (in this skill dir) has: the full Required Models table with
download links, per-pipeline required-models matrix, complete CLI flags
including guidance (`--video-cfg-guidance-scale`, `--video-stg-blocks`, …),
pipeline-specific args, and constraints. Load it before finalizing any command.
