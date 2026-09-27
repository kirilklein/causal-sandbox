import { spawnSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { SCENES, CAPTIONS, DURATION } from "./story.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const assets = path.join(root, "assets");
const scratch = path.join(root, "exports", "audio-work");
await mkdir(assets, { recursive: true });
await mkdir(scratch, { recursive: true });
function run(command, args) {
  const result = spawnSync(command, args, { encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} failed: ${result.stderr}`);
  return result.stdout;
}
const parts = [];
for (const [i, scene] of SCENES.entries()) {
  const source = path.join(scratch, `${i}.aiff`);
  const script = path.join(scratch, `${i}.txt`);
  const destination = path.join(scratch, `${i}.wav`);
  await writeFile(script, scene.voice);
  run("say", [
    "-v",
    process.env.FILM_VOICE || "Daniel",
    "-r",
    "178",
    "-f",
    script,
    "-o",
    source,
  ]);
  const duration = Number(
    run("ffprobe", [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "csv=p=0",
      source,
    ]),
  );
  const slot = scene.end - scene.start;
  if (!Number.isFinite(duration) || duration <= 0)
    throw new Error(`Scene ${i + 1}: speech synthesis produced no audio`);
  const speed = Math.max(1, duration / (slot - 0.25));
  if (speed > 1.35)
    throw new Error(
      `Scene ${i + 1} needs a shorter script (${duration}s in ${slot}s)`,
    );
  run("ffmpeg", [
    "-y",
    "-v",
    "error",
    "-i",
    source,
    "-af",
    `atempo=${speed},adelay=100,apad,atrim=duration=${slot}`,
    "-ar",
    "44100",
    "-ac",
    "1",
    destination,
  ]);
  parts.push(destination);
  console.log(
    `Scene ${i + 1}: speech ${duration.toFixed(2)}s, slot ${slot}s, speed ${speed.toFixed(2)}x`,
  );
}
// Concatenate decoded PCM, keeping each scene at its exact scheduled duration.
const pcm = parts.map((part) => {
  const result = spawnSync(
    "ffmpeg",
    ["-v", "error", "-i", part, "-f", "s16le", "-"],
    { maxBuffer: 16 * 1024 * 1024 },
  );
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(result.stderr.toString());
  return result.stdout;
});
function wav(samples, sampleRate = 44100) {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + samples.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(samples.length, 40);
  return Buffer.concat([header, samples]);
}
await writeFile(path.join(assets, "narration.wav"), wav(Buffer.concat(pcm)));

// Original, deterministic ambient score. No samples or external music assets.
const sr = 44100,
  music = Buffer.alloc(DURATION * sr * 2);
const chords = [
  [130.8128, 164.8138, 195.9977],
  [110, 130.8128, 164.8138],
  [87.3071, 130.8128, 174.6141],
  [97.9989, 146.8324, 195.9977],
];
for (let i = 0; i < DURATION * sr; i++) {
  const t = i / sr;
  let sample = 0;
  for (let j = 0; j < 7; j++) {
    const local = t - j * 7;
    if (local < 0 || local > 9) continue;
    const envelope =
      Math.min(1, local / 1.5) * Math.max(0, Math.min(1, (9 - local) / 2));
    for (const f of chords[j % chords.length])
      sample += (Math.sin(2 * Math.PI * f * local) * envelope) / 3;
  }
  const fade = Math.min(1, t / 2, (DURATION - t) / 2);
  music.writeInt16LE(Math.round(sample * fade * 500), i * 2);
}
await writeFile(path.join(assets, "music.wav"), wav(music));
const timestamp = (s) =>
  new Date(s * 1000).toISOString().slice(11, 23).replace(".", ",");
await writeFile(
  path.join(root, "captions.srt"),
  CAPTIONS.map(
    ([a, b, ...lines], i) =>
      `${i + 1}\n${timestamp(a)} --> ${timestamp(b)}\n${lines.join("\n")}\n`,
  ).join("\n"),
);
await writeFile(
  path.join(root, "narration.txt"),
  SCENES.map((s) => `${s.start}–${s.end}s\n${s.voice}`).join("\n\n") + "\n",
);
console.log(`Audio saved in ${assets}`);
