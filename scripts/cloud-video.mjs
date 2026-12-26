// No npm dependencies needed. Keep the URL and key paired.
import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { homedir } from "node:os";
import { pipeline } from "node:stream/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { parseArgs } from "node:util";
import { validateInput } from "./prompt-video.mjs";

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      format: { type: "string", default: "social" },
      preview: { type: "boolean" },
      narration: { type: "boolean" },
      id: { type: "string" },
      stdin: { type: "boolean" },
      key: { type: "string" },
    },
  });
  if (
    positionals.length !== (values.id || values.stdin ? 0 : 1) ||
    (values.id && values.stdin)
  )
    throw Error("Provide one quoted prompt, --stdin or --id JOB_ID");
  const config = path.join(
    homedir(),
    "Library/Application Support/ShxkirStudio",
  );
  let { VIDEO_API_URL: url, VIDEO_API_KEY: key } = process.env;
  if (
    url === undefined &&
    key === undefined &&
    fs.existsSync(path.join(config, "url"))
  ) {
    url = fs.readFileSync(path.join(config, "url"), "utf8").trim();
    key = fs.readFileSync(path.join(config, "key"), "utf8").trim();
  }
  if (!url || !key || key.length < 40)
    throw Error("Configure both VIDEO_API_URL and VIDEO_API_KEY");
  const base = new URL(url);
  if (
    base.protocol !== "https:" ||
    base.username ||
    base.password ||
    base.href !== base.origin + "/"
  )
    throw Error("Use a trusted HTTPS origin");
  const headers = {
    Authorization: "Bearer " + key,
    "ngrok-skip-browser-warning": "true",
  };
  async function request(route, input) {
    const options = {
      headers,
      redirect: "error",
      signal: AbortSignal.timeout(120000),
    };
    if (input) {
      const token = values.key || randomUUID();
      console.log(
        "Request reference (use --key to retry the same prompt):",
        token,
      );
      options.headers = {
        ...headers,
        "Content-Type": "application/json",
        "Idempotency-Key": token,
      };
      options.method = "POST";
      options.body = JSON.stringify(input);
    }
    const res = await fetch(base.origin + route, options);
    if (!res.ok)
      throw Error(
        "API HTTP " +
          res.status +
          " " +
          ((await res.json().catch(() => null))?.error || ""),
      );
    return res;
  }
  let id = values.id;
  if (!id) {
    const prompt = validateInput(
      values.stdin ? fs.readFileSync(0, "utf8") : positionals[0],
      values.format,
    );
    id = (
      await (
        await request("/v1/videos", {
          prompt,
          format: values.format,
          preview: !!values.preview,
          narration: !!values.narration,
        })
      ).json()
    ).id;
  }
  if (!/^[0-9a-f-]{36}$/.test(id)) throw Error("Invalid job ID");
  console.log("Job ID (resume with --id):", id);
  const route = "/v1/videos/" + id;
  const deadline = Date.now() + 65 * 60 * 1000;
  while (Date.now() < deadline) {
    const job = await (await request(route)).json();
    if (job.status === "failed") throw Error(job.error || "Generation failed");
    if (job.status === "completed") {
      fs.mkdirSync("dist", { recursive: true });
      const dir = fs.mkdtempSync("dist/cloud-");
      for (const name of [
        "campaign.mp4",
        "captions.srt",
        "social.txt",
        "brief.json",
      ]) {
        const res = await request(route + "/" + name);
        const file = path.join(dir, name);
        await pipeline(
          res.body,
          fs.createWriteStream(file, { flags: "wx", mode: 0o600 }),
        );
        const bytes = fs.statSync(file).size;
        if (!bytes || bytes !== Number(res.headers.get("content-length")))
          throw Error("Incomplete download of " + name);
      }
      console.log(
        "Saved video, captions, social copy and storyboard in",
        path.resolve(dir),
      );
      return;
    }
    await sleep(5000);
  }
  throw Error("Timed out waiting. Resume using the job ID.");
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
