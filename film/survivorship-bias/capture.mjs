import { chromium } from "@playwright/test";
import { mkdir, writeFile, rename } from "node:fs/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import path from "node:path";
import assert from "node:assert/strict";
import { WIDTH, HEIGHT, FPS, DURATION, SCENES } from "./story.js";

const root = path.dirname(fileURLToPath(import.meta.url));
const output = path.join(root, "exports");
const url = process.env.FILM_URL || "http://127.0.0.1:5199/";
await mkdir(output, { recursive: true });
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});
let encoder;
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${url}?t=0`);
  await page.waitForFunction(() => Boolean(window.survivorshipFilm));
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector("audio").currentTime > 0.2,
  );
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  assert.ok(await page.locator("audio").evaluate((el) => el.paused));
  const slider = page.getByRole("slider");
  await slider.focus();
  await slider.press("ArrowRight");
  assert.ok(Number(await slider.inputValue()) > 0);
  for (const [i, scene] of SCENES.entries()) {
    const data = await page.evaluate(
      (t) => {
        const canvas = document.querySelector("canvas");
        window.survivorshipFilm.render(canvas, t);
        return canvas.toDataURL("image/png").split(",")[1];
      },
      scene.start + Math.min(3, (scene.end - scene.start) / 2),
    );
    await writeFile(
      path.join(output, `scene-${i + 1}.png`),
      Buffer.from(data, "base64"),
    );
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}?t=29`);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({
    path: path.join(output, "mobile-preview.png"),
    fullPage: true,
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  assert.equal(await page.getByRole("button").textContent(), "Play");
  assert.ok(await page.locator("audio").evaluate((el) => el.paused));
  if (process.argv.includes("--video")) {
    await page.setViewportSize({ width: WIDTH, height: HEIGHT });
    await page.goto(`${url}?t=0`);
    await page.waitForFunction(() => Boolean(window.survivorshipFilm));
    const destination = path.join(
      output,
      "causal-sandbox-survivorship-linkedin.mp4",
    );
    const temporary = path.join(output, "rendering.mp4");
    const narration =
      process.env.FILM_NARRATION || path.join(root, "assets/narration.wav");
    encoder = spawn(
      "ffmpeg",
      [
        "-y",
        "-v",
        "warning",
        "-f",
        "image2pipe",
        "-framerate",
        String(FPS),
        "-i",
        "pipe:0",
        "-i",
        narration,
        "-i",
        path.join(root, "assets/music.wav"),
        "-filter_complex",
        `[1:a]apad,atrim=duration=${DURATION},loudnorm=I=-16:TP=-2:LRA=7[voice];[voice][2:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[a]`,
        "-map",
        "0:v",
        "-map",
        "[a]",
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
        "-ar",
        "48000",
        "-movflags",
        "+faststart",
        "-t",
        String(DURATION),
        temporary,
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    let inputError;
    encoder.stdin.on("error", (error) => {
      inputError = error;
    });
    const completion = once(encoder, "close");
    for (let frame = 0; frame < DURATION * FPS; frame++) {
      if (inputError) throw inputError;
      const data = await page.evaluate((t) => {
        const canvas = document.querySelector("canvas");
        window.survivorshipFilm.render(canvas, t);
        return canvas.toDataURL("image/png").split(",")[1];
      }, frame / FPS);
      if (!encoder.stdin.write(Buffer.from(data, "base64")))
        await once(encoder.stdin, "drain");
      if (frame % 300 === 0)
        console.log(`Rendered ${frame}/${DURATION * FPS} frames`);
    }
    encoder.stdin.end();
    const [code] = await completion;
    assert.equal(code, 0, "ffmpeg encoding failed");
    await rename(temporary, destination);
    console.log(`Saved ${destination}`);
  }
  assert.deepEqual(errors, [], "Browser errors");
  console.log(
    "Playback, pause, keyboard seeking, phone layout, reduced motion and browser errors checked.",
  );
} finally {
  if (encoder && encoder.exitCode === null) encoder.kill();
  await browser.close();
}
