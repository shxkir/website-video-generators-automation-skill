import fs from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import { join } from "node:path";
const [dir, ...extra] = process.argv.slice(2);
assert(dir && !extra.length, "Expected one film directory");
const { brief } = JSON.parse(fs.readFileSync(join(dir, "props.json")));
const file = join(dir, "campaign.mp4");
const { streams } = JSON.parse(
  execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_streams",
    "-of",
    "json",
    file,
  ]),
);
const video = streams.find((s) => s.codec_type === "video");
const scale = process.env.PREVIEW === "true" ? 0.5 : 1;
const frames = 30 * brief.seconds * brief.beats.length;
assert.equal(video.codec_name, "h264");
assert.equal(video.width, (brief.vertical ? 1080 : 1920) * scale);
assert.equal(video.height, (brief.vertical ? 1920 : 1080) * scale);
assert.equal(Number(video.nb_frames), frames);
if (brief.voice) {
  assert(streams.some((s) => s.codec_type === "audio"));
  const voiceDuration = Number(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      join(dir, brief.voice),
    ]),
  );
  assert(
    voiceDuration <= frames / 30 + 0.1,
    "Narration exceeds video duration",
  );
}
const captions = fs.readFileSync(join(dir, "captions.srt"), "utf8");
const stamp = (n) =>
  new Date(n * brief.seconds * 1000).toISOString().slice(11, 19) + ",000";
const cues = captions.trim().split("\n\n");
assert.equal(cues.length, brief.beats.length);
brief.beats.forEach((beat, i) => {
  assert.deepEqual(cues[i].split("\n"), [
    String(i + 1),
    stamp(i) + " --> " + stamp(i + 1),
    beat.caption,
  ]);
});
execFileSync("ffmpeg", [
  "-v",
  "error",
  "-xerror",
  "-i",
  file,
  "-f",
  "null",
  "-",
]);
console.log(
  "Verified",
  video.width,
  video.height,
  frames,
  "frames,",
  brief.beats.length,
  "captions",
);
