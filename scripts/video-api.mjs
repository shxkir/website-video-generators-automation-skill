import { createServer } from "node:http";
import { randomUUID, timingSafeEqual, createHash } from "node:crypto";
import { createInterface } from "node:readline";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateInput } from "./prompt-video.mjs";

process.umask(0o077);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const data = path.resolve(process.env.VIDEO_STATE_DIR || ".video-state");
const files = path.join(data, "jobs");
fs.mkdirSync(files, { mode: 0o700, recursive: true });
const secret =
  process.env.VIDEO_API_KEY ||
  fs.readFileSync(path.join(data, "key"), "utf8").trim();
if (secret.length < 40)
  throw Error("Generate a strong VIDEO_API_KEY before starting");
const auth = Buffer.from("Bearer " + secret);
const jobs = new Map();
const ttl = 24 * 60 * 60 * 1000;
const statuses = ["completed", "failed"];
const fileTypes = {
  "campaign.mp4": "video/mp4",
  "captions.srt": "application/x-subrip",
  "social.txt": "text/plain; charset=utf-8",
  "brief.json": "application/json",
};
const digest = (text) => createHash("sha256").update(text).digest("hex");
const jobFile = (job) => path.join(files, job.id + ".json");
function persist(job) {
  const name = jobFile(job);
  fs.writeFileSync(name + ".tmp", JSON.stringify(job), { mode: 0o600 });
  fs.renameSync(name + ".tmp", name);
  jobs.set(job.id, job);
}
function finish(job, status) {
  job.status = status;
  job.finished = Date.now();
  delete job.prompt;
  persist(job);
}
for (const name of fs
  .readdirSync(files)
  .filter((n) => /^[0-9a-f-]{36}\.json$/.test(n))) {
  const job = JSON.parse(fs.readFileSync(path.join(files, name), "utf8"));
  if (job.status === "running") {
    job.error =
      "Worker restarted during generation. Check any paid request before submitting again.";
    finish(job, "failed");
  } else jobs.set(job.id, job);
}
function expire() {
  for (const [id, job] of jobs) {
    if (!statuses.includes(job.status) || Date.now() - job.finished < ttl)
      continue;
    if (job.dir && /^dist\/film-[A-Za-z0-9]{6}$/.test(job.dir)) {
      fs.rmSync(path.join(root, job.dir), { recursive: true, force: true });
    }
    fs.unlinkSync(jobFile(job));
    jobs.delete(id);
  }
}
expire();
setInterval(expire, 60000).unref();
let busy = false;
function run(args, env, input, job) {
  return new Promise((resolve, reject) => {
    const proc = spawn(process.execPath, args, {
      env,
      cwd: root,
      detached: true,
      stdio: ["pipe", "pipe", "ignore"],
    });
    const timer = setTimeout(
      () => {
        try {
          process.kill(-proc.pid, "SIGKILL");
        } catch {}
      },
      15 * 60 * 1000,
    );
    createInterface({ input: proc.stdout }).on("line", (line) => {
      if (/^dist\/film-[A-Za-z0-9]{6}$/.test(line)) {
        job.dir = line;
        persist(job);
      }
    });
    proc.stdin.on("error", () => {});
    proc.stdin.end(input);
    proc.on("error", reject);
    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(Error("worker failed"));
    });
  });
}
async function pump() {
  if (busy) return;
  const job = [...jobs.values()]
    .filter((j) => j.status === "queued")
    .sort((a, b) => a.created - b.created)[0];
  if (!job) return;
  busy = true;
  job.status = "running";
  persist(job);
  let phase = "render";
  try {
    const env = {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      LOCAL_MODEL: process.env.LOCAL_MODEL || "qwen3:4b-instruct",
      PREVIEW: String(job.preview),
    };
    const args = [
      "scripts/prompt-video.mjs",
      "--stdin",
      "--format",
      job.format,
    ];
    if (job.preview) args.push("--preview");
    if (job.narration) {
      env.ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY;
      args.push("--voice-id", process.env.ELEVENLABS_VOICE_ID);
    }
    await run(args, env, job.prompt, job);
    phase = "verification";
    delete env.ELEVENLABS_API_KEY;
    if (!job.dir) throw Error("missing render");
    await run(["scripts/verify-video.mjs", job.dir], env, "", job);
    finish(job, "completed");
  } catch {
    job.error =
      phase === "render"
        ? "Generation failed. Check model availability and renderer setup."
        : "MP4 or caption verification failed.";
    finish(job, "failed");
  } finally {
    busy = false;
    setImmediate(pump);
  }
}
const view = (job) => ({
  id: job.id,
  status: job.status,
  format: job.format,
  preview: job.preview,
  narration: job.narration,
  createdAt: new Date(job.created).toISOString(),
  ...(job.finished
    ? { expiresAt: new Date(job.finished + ttl).toISOString() }
    : {}),
  ...(job.error ? { error: job.error } : {}),
  ...(job.status === "completed"
    ? {
        files: Object.keys(fileTypes).map(
          (f) => "/v1/videos/" + job.id + "/" + f,
        ),
      }
    : {}),
});
const server = createServer(
  { maxHeaderSize: 8192, requestTimeout: 15000, headersTimeout: 10000 },
  async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const reply = (code, value) => {
      res.writeHead(code, { "Content-Type": "application/json" });
      res.end(JSON.stringify(value));
    };
    try {
      if (req.method === "GET" && req.url === "/healthz") {
        let ok = false;
        try {
          const info = await fetch("http://127.0.0.1:11434/api/tags", {
            signal: AbortSignal.timeout(2000),
          });
          ok = (await info.json()).models.some(
            (m) => m.name === (process.env.LOCAL_MODEL || "qwen3:4b-instruct"),
          );
        } catch {}
        return reply(ok ? 200 : 503, { status: ok ? "ready" : "unavailable" });
      }
      const provided = Buffer.from(req.headers.authorization || "");
      if (provided.length !== auth.length || !timingSafeEqual(auth, provided))
        return reply(401, { error: "Authentication required" });
      if (req.method === "POST" && req.url === "/v1/videos") {
        if (req.headers["content-type"]?.split(";")[0] !== "application/json")
          return reply(415, { error: "Expected application/json" });
        let size = 0;
        const parts = [];
        for await (const chunk of req) {
          size += chunk.length;
          if (size > 8192) return reply(413, { error: "Request too large" });
          parts.push(chunk);
        }
        let input;
        try {
          input = JSON.parse(Buffer.concat(parts));
          if (
            !input ||
            Object.keys(input).some(
              (k) => !["format", "prompt", "preview", "narration"].includes(k),
            )
          )
            throw Error();
          if (input.format === undefined) input.format = "social";
          input.prompt = validateInput(input.prompt, input.format);
          for (const key of ["preview", "narration"]) {
            if (input[key] === undefined) input[key] = false;
            if (typeof input[key] !== "boolean") throw Error();
          }
        } catch {
          return reply(400, { error: "Invalid prompt, format or options" });
        }
        if (
          input.narration &&
          (!process.env.ELEVENLABS_VOICE_ID || !process.env.ELEVENLABS_API_KEY)
        )
          return reply(422, { error: "Narration is not configured" });
        const key = req.headers["idempotency-key"];
        if (key && !/^[a-zA-Z0-9_-]{8,96}$/.test(key))
          return reply(400, { error: "Invalid idempotency key" });
        const token = key ? digest(key) : null;
        const fingerprint = digest(
          JSON.stringify([
            input.prompt,
            input.format,
            input.preview,
            input.narration,
          ]),
        );
        const list = [...jobs.values()];
        const previous = token && list.find((j) => j.token === token);
        if (previous)
          return previous.fingerprint === fingerprint
            ? reply(200, view(previous))
            : reply(409, { error: "Key reused for another request" });
        if (
          list.length >= 20 ||
          list.filter((j) => !statuses.includes(j.status)).length >= 4
        )
          return reply(429, { error: "Queue or daily capacity reached" });
        const job = {
          ...input,
          id: randomUUID(),
          token,
          fingerprint,
          status: "queued",
          created: Date.now(),
        };
        persist(job);
        res.setHeader("Location", "/v1/videos/" + job.id);
        reply(202, view(job));
        setImmediate(pump);
        return;
      }
      const route = /^\/v1\/videos\/([0-9a-f-]{36})(?:\/([a-z.0-9]+))?$/.exec(
        req.url,
      );
      const job = route && jobs.get(route[1]);
      if (!job || req.method !== "GET")
        return reply(404, { error: "Not found" });
      if (!route[2]) return reply(200, view(job));
      const file = route[2];
      if (!Object.hasOwn(fileTypes, file))
        return reply(404, { error: "Not found" });
      if (job.status !== "completed")
        return reply(409, { error: "Output unavailable" });
      const filename = path.join(root, job.dir, file);
      res.writeHead(200, {
        "Content-Type": fileTypes[file],
        "Content-Length": fs.statSync(filename).size,
        "Content-Disposition": 'attachment; filename="' + file + '"',
      });
      fs.createReadStream(filename)
        .on("error", () => res.destroy())
        .pipe(res);
    } catch {
      if (!res.headersSent) reply(500, { error: "Service error" });
      else res.destroy();
    }
  },
);
server.listen(Number(process.env.PORT || 18876), "127.0.0.1", () => {
  console.log("Video API listening", server.address().port);
  pump();
});
