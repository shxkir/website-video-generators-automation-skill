import fs from "node:fs";
const [path, voice] = process.argv.slice(2);
const brief = JSON.parse(fs.readFileSync(path));
const text = brief.beats.map((beat) => beat.caption).join(" ");
if (
  !/^[a-zA-Z0-9_-]{3,80}$/.test(voice || "") ||
  !text.trim() ||
  text.length > 1500
)
  throw Error("Check voice ID and script length");
const filename = process.env.VOICE_OUTPUT_NAME || "narration.mp3";
if (!/^[a-zA-Z0-9_-]+\.mp3$/.test(filename))
  throw Error("Invalid voice filename");
const target = "creative-automation/public/" + filename;
if (!process.argv.includes("--generate")) console.log("Script preview", text);
else {
  if (!process.env.ELEVENLABS_API_KEY || fs.existsSync(target))
    throw Error("Provide a key and an unused narration filename");
  const res = await fetch(
    "https://api.elevenlabs.io/v1/text-to-speech/" + voice,
    {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(90000),
      headers: {
        "xi-api-key": process.env.ELEVENLABS_API_KEY,
        "Content-Type": "application/json",
        Accept: "audio/mpeg",
      },
      body: JSON.stringify({ text, model_id: "eleven_multilingual_v2" }),
    },
  );
  if (!res.ok || !res.headers.get("content-type")?.startsWith("audio/"))
    throw Error("Voice generation failed " + res.status);
  fs.writeFileSync(target, Buffer.from(await res.arrayBuffer()), {
    flag: "wx",
  });
}
