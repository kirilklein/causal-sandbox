import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import path from "node:path";

const url = process.env.APP_URL || "http://127.0.0.1:5173/causal-sandbox/";
const output = path.resolve(process.env.OUTPUT_DIR || "test-results/pitch-v3");
const width = Number(process.env.WIDTH || 1920);
const height = Number(process.env.HEIGHT || 1080);
const fps = Number(process.env.FPS || 30);
if (
  ![width, height, fps].every((v) => Number.isInteger(v) && v > 0) ||
  width % 2 ||
  height % 2
) {
  throw new Error(
    "Use positive integer dimensions and FPS, with even width and height.",
  );
}
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});
let encoder;
try {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: "light",
    reducedMotion: "no-preference",
  });
  await page.goto(`${url}docs/intro-study.html?capture=1`);
  await page.waitForFunction(() => window.pitchDemo);
  await page.evaluate(() => document.fonts.ready);
  const duration = await page.evaluate(() => window.pitchDemo.duration + 2);
  const wav = await page.evaluate(async (duration) => {
    const bytes = await window.pitchDemo.renderScore(duration);
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192)
      binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    return btoa(binary);
  }, duration);
  const soundtrack = path.join(output, "soundtrack.wav");
  await writeFile(soundtrack, Buffer.from(wav, "base64"));
  const video = path.join(output, "causal-sandbox-motion-study.mp4");
  encoder = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      String(fps),
      "-i",
      "pipe:0",
      "-i",
      soundtrack,
      "-c:v",
      "libx264",
      "-preset",
      "medium",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-movflags",
      "+faststart",
      "-shortest",
      video,
    ],
    { stdio: ["pipe", "inherit", "inherit"] },
  );
  const completion = new Promise((resolve, reject) => {
    encoder.once("error", reject);
    encoder.once("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`FFmpeg exited with ${code}`)),
    );
  });
  async function* frames() {
    for (let frame = 0; frame < Math.ceil(duration * fps); frame++) {
      await page.evaluate(
        (seconds) => window.pitchDemo.seek(seconds),
        frame / fps,
      );
      yield await page.screenshot();
      if (frame % fps === 0)
        console.log(`Rendered ${frame / fps}s / ${duration}s`);
    }
  }
  await Promise.all([pipeline(frames(), encoder.stdin), completion]);
  console.log(video);
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill();
  await browser.close();
}
