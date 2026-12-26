import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
const brief = JSON.parse(
  fs.readFileSync(process.argv[2] || "examples/brief.json"),
);
const formats = {
  social: [true, 4],
  promo: [true, 5],
  saas: [false, 4],
  demo: [false, 7],
  explainer: [false, 6],
  brand: [false, 5],
};
if (
  !Object.hasOwn(formats, brief.format) ||
  !/^#[\da-f]{6}$/i.test(brief.accent) ||
  !Array.isArray(brief.beats) ||
  brief.beats.length < 3 ||
  brief.beats.length > 9
)
  throw Error("Invalid format, accent or scene count");
[brief.vertical, brief.seconds] = formats[brief.format];
for (const b of brief.beats) {
  if (!b.title || !b.caption || b.title.length > 32 || b.caption.length > 80)
    throw Error("Use short titles and captions");
}
for (const f of [
  brief.voice,
  brief.effect,
  ...brief.beats.map((b) => b.asset),
].filter(Boolean)) {
  if (
    !/^[\w-]+\.(png|webp|jpg|mp4|wav|mp3)$/.test(f) ||
    !fs.existsSync("creative-automation/public/" + f)
  )
    throw Error("Invalid local asset");
}
fs.mkdirSync("dist", { recursive: true });
const out = process.env.FILM_OUTPUT_DIR || fs.mkdtempSync("dist/film-");
if (
  !/^dist\/film-[a-zA-Z0-9]{6}$/.test(out) ||
  fs.lstatSync(out).isSymbolicLink() ||
  fs.existsSync(out + "/campaign.mp4")
) {
  throw Error("Expected a fresh render directory");
}
const stamp = (s) => new Date(s * 1000).toISOString().slice(11, 19) + ",000";
fs.writeFileSync(
  out + "/captions.srt",
  brief.beats
    .map((b, i) =>
      [
        i + 1,
        stamp(i * brief.seconds) + " --> " + stamp((i + 1) * brief.seconds),
        b.caption,
        "",
      ].join("\n"),
    )
    .join("\n"),
);
fs.writeFileSync(
  out + "/social.txt",
  brief.beats.map((b) => b.title + " " + b.caption).join("\n") +
    "\n" +
    brief.url,
);
fs.writeFileSync(out + "/props.json", JSON.stringify({ brief }));
console.log(out);
execFileSync(
  resolve("node_modules/.bin/remotion"),
  [
    "render",
    "creative-automation/Film.jsx",
    "Campaign",
    out + "/campaign.mp4",
    "--props=" + out + "/props.json",
    "--public-dir=creative-automation/public",
    "--codec=h264",
    "--concurrency=2",
    "--log=error",
    ...(process.argv.includes("--preview") ? ["--scale=0.5"] : []),
  ],
  { stdio: "inherit" },
);
