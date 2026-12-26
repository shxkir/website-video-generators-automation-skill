import test from "node:test";
import assert from "node:assert/strict";
import { plan, toBrief, validateInput } from "./prompt-video.mjs";
const story = {
  brand: "Fieldnote",
  beats: ["Observe", "Group", "Plan"].map((title) => ({
    title,
    caption: title + " your notes.",
  })),
};
test("only text fields pass from model to renderer", () => {
  const input = structuredClone(story);
  input.voice = "../voice.mp3";
  input.url = "https://example.org";
  input.beats[0].asset = "file:///tmp/test.png";
  input.beats[0].caption = "Observe\nyour notes.";
  const brief = toBrief(input, "promo", "A test");
  assert.deepEqual(brief.beats, story.beats);
  assert.equal(brief.url, "");
  assert.equal(brief.voice, undefined);
  assert.equal(brief.format, "promo");
});
test("invalid formats and oversized input fail before contacting a model", () => {
  for (const input of [null, 1, "  ", "a".repeat(1501), "hi\u0000there"]) {
    assert.throws(() => validateInput(input, "social"));
  }
  assert.throws(() => validateInput("Hi", "__proto__"));
  assert.throws(() =>
    toBrief({ ...story, beats: Array(3).fill(story.beats[0]) }, "demo", "test"),
  );
});
test("planner recovers on valid retry", async () => {
  let calls = 0;
  const result = await plan("New product", "social", async (url, opts) => {
    assert.equal(url, "http://127.0.0.1:11434/api/generate");
    assert.equal(opts.redirect, "error");
    return Response.json({
      response: ++calls === 1 ? "invalid" : JSON.stringify(story),
    });
  });
  assert.equal(calls, 2);
  assert.equal(result.brand, "Fieldnote");
});
test("invalid storyboard retries are bounded", async () => {
  let calls = 0;
  await assert.rejects(
    plan("Test", "saas", async () => {
      calls++;
      return Response.json({ response: "{}" });
    }),
    /three attempts/,
  );
  assert.equal(calls, 3);
});

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";

test(
  "HTTP access, option validation and private file restrictions",
  { timeout: 10000 },
  async (t) => {
    const state = fs.mkdtempSync(path.join(os.tmpdir(), "studio-api-"));
    const key = randomUUID() + randomUUID();
    const worker = spawn(process.execPath, ["scripts/video-api.mjs"], {
      env: { PORT: "0", VIDEO_STATE_DIR: state, VIDEO_API_KEY: key },
      stdio: ["ignore", "pipe", "inherit"],
    });
    t.after(async () => {
      if (worker.exitCode === null) {
        const done = once(worker, "close");
        worker.kill();
        await done;
      }
      fs.rmSync(state, { recursive: true, force: true });
    });
    const [ready] = await once(worker.stdout, "data");
    const url =
      "http://127.0.0.1:" +
      ready.toString().trim().split(" ").pop() +
      "/v1/videos";
    const headers = {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    };
    const post = (body) =>
      fetch(url, { method: "POST", headers, body: JSON.stringify(body) });
    assert.equal((await fetch(url, { method: "POST" })).status, 401);
    assert.equal(
      (await fetch(url + "/" + randomUUID() + "/campaign.mp4")).status,
      401,
    );
    assert.equal(
      (await post({ prompt: "Test", asset: "an external file" })).status,
      400,
    );
    assert.equal((await post({ prompt: "Test", narration: true })).status, 422);
    assert.equal(
      (await post({ prompt: "Test", preview: "false" })).status,
      400,
    );
    assert.equal(
      (await fetch(url + "/" + randomUUID() + "/props.json", { headers }))
        .status,
      404,
    );
    assert.deepEqual(fs.readdirSync(path.join(state, "jobs")), []);
  },
);
