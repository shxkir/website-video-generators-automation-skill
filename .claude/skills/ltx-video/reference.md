# LTX-2 Pipelines — Reference

Detailed reference for the `ltx-video` skill. Source of truth is the repo's
`packages/ltx-pipelines/README.md` and `packages/ltx-pipelines/src/ltx_pipelines/utils/args.py`.
When in doubt, run `python -m ltx_pipelines.<module> --help`.

## Required Models (HuggingFace)

Download from <https://huggingface.co/Lightricks/LTX-2.3>. Put them in
`$REPO/checkpoints/` by convention.

| Model | File / repo | Used as |
|-------|-------------|---------|
| Full checkpoint | `ltx-2.3-22b-dev.safetensors` | `--checkpoint-path` |
| Distilled checkpoint | `ltx-2.3-22b-distilled-1.1.safetensors` | `--distilled-checkpoint-path` |
| Distilled LoRA | `ltx-2.3-22b-distilled-lora-384-1.1.safetensors` | `--distilled-lora <path> <strength>` |
| Spatial upsampler ×2 | `ltx-2.3-spatial-upscaler-x2-1.1.safetensors` | `--spatial-upsampler-path` |
| Spatial upsampler ×1.5 | `ltx-2.3-spatial-upscaler-x1.5-1.0.safetensors` | `--spatial-upsampler-path` (alt) |
| Temporal upsampler ×2 | `ltx-2.3-temporal-upscaler-x2-1.0.safetensors` | future pipelines |
| Gemma text encoder | `google/gemma-3-12b-it-qat-q4_0-unquantized` (all files, a directory) | `--gemma-root` |

Task LoRAs (own HF repos, download the `.safetensors`):
- `Lightricks/LTX-2.3-22b-IC-LoRA-Union-Control` — general video-to-video control
- `Lightricks/LTX-2.3-22b-IC-LoRA-Motion-Track-Control` — motion tracking
- `Lightricks/LTX-2-19b-IC-LoRA-Detailer` — detail enhancement
- `Lightricks/LTX-2-19b-IC-LoRA-Pose-Control` — pose control
- `Lightricks/LTX-2-19b-LoRA-Camera-Control-{Dolly-In,Dolly-Left,Dolly-Out,Dolly-Right,Jib-Up,Jib-Down,Static}` — camera moves
- `Lightricks/LTX-2.3-22b-IC-LoRA-HDR` — HDR (LoRA + pre-computed text embeddings)
- `Lightricks/LTX-2.3-22b-IC-LoRA-LipDub` — lip dubbing

## Per-pipeline required models

| Module | Checkpoint flag | Distilled LoRA | Upsampler | Other required |
|--------|-----------------|----------------|-----------|----------------|
| `ti2vid_two_stages` | `--checkpoint-path` | ✅ `--distilled-lora` | ✅ | — |
| `ti2vid_two_stages_hq` | `--checkpoint-path` | ✅ (both stages: `--distilled-lora-strength-stage-1/2`) | ✅ | — |
| `ti2vid_one_stage` | `--checkpoint-path` | ❌ | ❌ | — |
| `distilled` | `--distilled-checkpoint-path` | ❌ | ✅ | — |
| `ic_lora` | `--distilled-checkpoint-path` | ❌ | ✅ | `--lora <ic-lora> [strength]` |
| `keyframe_interpolation` | `--checkpoint-path` | ✅ | ✅ | ≥2 `--image` keyframes |
| `a2vid_two_stage` | `--checkpoint-path` | ✅ | ✅ | `--audio-path` |
| `retake` | `--distilled-checkpoint-path` (default distilled) | ❌ | ❌ | `--video-path --start-time --end-time` |
| `lipdub` | `--distilled-checkpoint-path` | ❌ | ✅ | `--reference-video`, exactly one LipDub `--lora` |
| `hdr_ic_lora` | `--distilled-checkpoint-path` | ❌ | ✅ | `--input --output-dir --hdr-lora --text-embeddings` |

All pipelines require `--gemma-root`, `--prompt`, and an output flag
(`--output-path`, except `hdr_ic_lora` which uses `--output-dir`).

## Common flags (most pipelines)

| Flag | Default | Meaning |
|------|---------|---------|
| `--prompt` | required | Cinematic paragraph describing the shot |
| `--negative-prompt` | comprehensive default | What to avoid |
| `--output-path` | required | Output `.mp4` |
| `--seed` | fixed default | Reproducibility |
| `--height` / `--width` | 512 / 768 | Stage-1 px, divisible by 32 (64 for lipdub) |
| `--num-frames` | 121 | Must be `8·k + 1` |
| `--frame-rate` | 24.0 | fps |
| `--num-inference-steps` | 30 (LTX-2.3) | Quality↑/time↑; ignored by distilled pipelines |
| `--image PATH FRAME_IDX STRENGTH [CRF]` | — | Image conditioning; repeatable. `frame_idx=0` replaces, others guide. CRF default 33 |
| `--lora PATH [STRENGTH]` | none | Extra LoRA; repeatable. Default strength 1.0 |
| `--enhance-prompt` | off | Auto-expand the prompt |
| `--quantization {fp8-cast,fp8-scaled-mm}` | none | Lower VRAM. `fp8-cast` any FP8 GPU; `fp8-scaled-mm` needs tensorrt_llm (Hopper) |
| `--offload {none,cpu,disk}` | none | Stream weights to cut VRAM (slower) |
| `--max-batch-size N` | 1 | Batch guidance passes (4 = all together) |
| `--compile` | off | `torch.compile` the transformer |

Always prefix heavy runs with `PYTORCH_CUDA_ALLOC_CONF=expandable_segments:True`.

## Guidance flags (full-model pipelines: ti2vid_*, a2vid, keyframe, retake)

Distilled and IC-LoRA pipelines ignore guidance (no CFG/STG).

| Flag | Default | Meaning |
|------|---------|---------|
| `--video-cfg-guidance-scale` | 3.0 | Text adherence (1.0 = off) |
| `--video-stg-guidance-scale` | 1.0 | Temporal coherence (0.0 = off) |
| `--video-stg-blocks` | `[28]` (2.3) | Transformer blocks to perturb (`` empty = off) |
| `--video-rescale-scale` | 0.7 | Anti-oversaturation (0.0 = off) |
| `--a2v-guidance-scale` | 3.0 | Audio→video sync (1.0 = off) |
| `--video-skip-step` | 0 | Skip guidance every N steps |
| `--audio-cfg-guidance-scale` | 7.0 | Audio prompt adherence |
| `--audio-stg-guidance-scale` / `--audio-rescale-scale` / `--audio-stg-blocks` / `--audio-skip-step` / `--v2a-guidance-scale` | — | Audio-side equivalents |

## Pipeline-specific extra args

- **`a2vid_two_stage`**: `--audio-path` (required), `--audio-start-time`, `--audio-max-duration`.
- **`retake`**: `--video-path`, `--start-time`, `--end-time` (all required). No `--height/--width/--num-frames` (taken from source). Source must be `8k+1` frames and resolution multiple of 32. Flags `regenerate_video`/`regenerate_audio` control modalities (Python API).
- **`lipdub`**: `--reference-video` (required), `--reference-strength` (default 1.0), `--spatial-upsampler-path`. Exactly one LipDub `--lora`. No `--num-frames/--frame-rate/--image` (derived from reference; frame count snapped to nearest `8k+1`). Height/width divisible by 64.
- **`hdr_ic_lora`**: `--input` (mp4 or dir), `--output-dir`, `--hdr-lora`, `--text-embeddings` (pre-computed `.safetensors`), `--spatial-upsampler-path` — all required. Optional: `--num-frames`, `--spatial-tile`, `--skip-mp4`, `--exr-half`, `--high-quality`, `--offload`. Outputs linear HDR float → EXR; tonemapping is the caller's job.
- **`ti2vid_two_stages_hq`**: `--distilled-lora-strength-stage-1` (0.25), `--distilled-lora-strength-stage-2` (0.5).

## Prompting guide

One flowing paragraph, present tense, literal and cinematic, ≤200 words:
1. Main action in one sentence.
2. Specific movements & gestures.
3. Character / object appearance.
4. Background & environment.
5. Camera angle & movement.
6. Lighting & color.
7. Any sudden change or event.

More: <https://ltx.video/blog/how-to-prompt-for-ltx-2>

## Speed/quality cheatsheet

- Fastest: `distilled` (8+4 fixed sigmas, no guidance).
- Best quality: `ti2vid_two_stages` (recommended) or `ti2vid_two_stages_hq`.
- Lower VRAM: `--quantization fp8-cast` + `--offload cpu`.
- Fewer steps without quality loss: gradient-estimation loop (Python API only,
  `gradient_estimating_euler_denoising_loop`, ~20–30 steps vs 40).
