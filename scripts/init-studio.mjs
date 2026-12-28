// Copy only the distributed runtime, never credentials, node_modules or user assets.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("../", import.meta.url));
const target = path.resolve(process.argv[2] || "studio-project");
fs.mkdirSync(target);
for (const name of [
  ".gitignore",
  "package.json",
  "package-lock.json",
  "examples/product.json",
  "examples/brief.json",
  "website-automation/index.html",
  "website-automation/main.jsx",
  "website-automation/site.css",
  "creative-automation/public/.gitkeep",
  "creative-automation/render.mjs",
  "creative-automation/Film.jsx",
  "creative-automation/voice.mjs",
  "scripts/smoke.mjs",
  "scripts/brief.py",
  "scripts/prompt-video.mjs",
  "scripts/cloud-video.mjs",
  "scripts/verify-video.mjs",
  "scripts/video-api.mjs",
  "scripts/video.test.mjs",
  "samples/launch-film/Film.jsx",
  "samples/launch-film/README.md",
  "samples/launch-film/render.mjs",
  "samples/launch-film/script.json",
  "samples/launch-film/scripts/check.mjs",
  "samples/launch-film/scripts/sound.mjs",
  "samples/launch-film/public/.gitignore",
  "samples/launch-film/public/logo.svg",
  ".claude/skills/cinematic-3d-site/template/public/media/film.mp4",
]) {
  const dest = path.join(target, name);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(root, name), dest, fs.constants.COPYFILE_EXCL);
}
console.log("Created", target, "— run npm ci in that folder.");
