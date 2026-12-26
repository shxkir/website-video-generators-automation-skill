// Keep the model on loopback. Only the whitelisted strings below reach Remotion.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import path from "node:path";

export const formats = [
  "social",
  "promo",
  "brand",
  "saas",
  "demo",
  "explainer",
];
const colors = ["#baff72", "#7de2ff", "#ffd481", "#ffa8bc", "#c6adff"];
const properties = {
  title: { type: "string", minLength: 1, maxLength: 28 },
  caption: { type: "string", minLength: 1, maxLength: 68 },
};
const schema = {
  type: "object",
  additionalProperties: false,
  required: ["brand", "beats"],
  properties: {
    brand: { type: "string", minLength: 1, maxLength: 24 },
    beats: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "caption"],
        properties,
      },
    },
  },
};

function clean(text, max) {
  if (typeof text !== "string") throw Error("Expected text");
  text = text.trim().replace(/\s+/gu, " ");
  if (!text || text.length > max || /[\x00-\x1f\x7f]/u.test(text))
    throw Error("Text outside limits");
  return text;
}

export function validateInput(prompt, format) {
  if (!formats.includes(format)) throw Error("Invalid format");
  return clean(prompt, 1500);
}

export function toBrief(data, format, prompt) {
  prompt = validateInput(prompt, format);
  if (!Array.isArray(data?.beats) || data.beats.length !== 3)
    throw Error("Expected three scenes");
  const beats = data.beats.map((b) => ({
    title: clean(b.title, 28),
    caption: clean(b.caption, 68),
  }));
  if (new Set(beats.map((b) => b.title.toLowerCase())).size !== 3)
    throw Error("Repeated titles");
  const color =
    Array.from(prompt).reduce((a, c) => a + c.codePointAt(0), 0) %
    colors.length;
  return {
    brand: clean(data.brand, 24),
    format,
    accent: colors[color],
    url: "",
    beats,
  };
}

export async function plan(prompt, format, request = fetch) {
  prompt = validateInput(prompt, format);
  const model = process.env.LOCAL_MODEL || "qwen3:4b-instruct";
  let reason = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await request("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(180000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        think: false,
        keep_alive: 0,
        format: schema,
        options: {
          temperature: 0.25,
          num_predict: 450,
          num_ctx: 2048,
          seed: 71 + attempt,
        },
        system:
          "Write exactly three short scenes for an animated " +
          format +
          " video. Stick to actions and product capabilities explicitly supplied. Use the supplied brand, or a short topic label. First hook the viewer, then show one concrete action, then invite a next step. Use 2 to 4 words per title and at most nine words per caption. No invented statistics, prices, promises or URLs. No production directions. Return only the required JSON. " +
          reason,
        prompt,
      }),
    });
    if (!res.ok)
      throw Error(
        "Ollama unavailable or model missing (HTTP " + res.status + ")",
      );
    const output = await res.json();
    try {
      return toBrief(JSON.parse(output.response), format, prompt);
    } catch {
      reason = "Shorten every field. All three titles must be different.";
    }
  }
  throw Error(
    "No valid storyboard after three attempts. Nothing was rendered.",
  );
}

export async function generate(args = process.argv.slice(2)) {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      format: { type: "string", default: "social" },
      preview: { type: "boolean" },
      stdin: { type: "boolean" },
      "voice-id": { type: "string" },
    },
  });
  if (positionals.length !== (values.stdin ? 0 : 1))
    throw Error("Supply one quoted prompt or use --stdin");
  const prompt = validateInput(
    values.stdin ? fs.readFileSync(0, "utf8") : positionals[0],
    values.format,
  );
  const voice = values["voice-id"];
  if (
    voice &&
    (!process.env.ELEVENLABS_API_KEY || !/^[a-zA-Z0-9_-]{3,80}$/.test(voice))
  ) {
    throw Error("Set an authorized voice ID and ELEVENLABS_API_KEY");
  }
  const brief = await plan(prompt, values.format);
  fs.mkdirSync("dist", { recursive: true });
  const dir = fs.mkdtempSync("dist/film-");
  const file = dir + "/brief.json";
  fs.writeFileSync(file, JSON.stringify(brief, null, 2));
  console.log(dir);
  let generatedVoice;
  try {
    if (voice) {
      const filename = path.basename(dir) + ".mp3";
      execFileSync(
        process.execPath,
        ["creative-automation/voice.mjs", file, voice, "--generate"],
        {
          stdio: "inherit",
          env: { ...process.env, VOICE_OUTPUT_NAME: filename },
        },
      );
      generatedVoice = "creative-automation/public/" + filename;
      brief.voice = filename;
      fs.copyFileSync(generatedVoice, dir + "/" + filename);
      fs.writeFileSync(file, JSON.stringify(brief, null, 2));
    }
    const env = { ...process.env, FILM_OUTPUT_DIR: dir };
    delete env.ELEVENLABS_API_KEY;
    execFileSync(
      process.execPath,
      [
        "creative-automation/render.mjs",
        file,
        ...(values.preview ? ["--preview"] : []),
      ],
      { stdio: "inherit", env },
    );
    for (const f of [
      "campaign.mp4",
      "captions.srt",
      "social.txt",
      "props.json",
    ]) {
      if (!fs.statSync(dir + "/" + f).size) throw Error("Empty output " + f);
    }
    console.log("Video ready at " + dir + "/campaign.mp4");
    return dir;
  } finally {
    if (generatedVoice) fs.unlinkSync(generatedVoice);
  }
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  generate().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
}
