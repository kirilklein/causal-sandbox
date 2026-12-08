// Run from the repository root.
import { chromium } from "@playwright/test";
import { createServer } from "vite";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { writeFile, rename } from "node:fs/promises";

const server = await createServer({
  configFile: false,
  root: "film",
  server: { host: "127.0.0.1" },
});
let browser;
let encoder;
const output = "film/exports/intro-short";
try {
  await server.listen();
  browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0] + "?t=0");
  await page.waitForFunction(() => Boolean(window.cohortFilm));
  async function frame(seconds, poster = false) {
    const data = await page.evaluate(
      ({ seconds, poster }) => {
        const canvas = document.querySelector("canvas");
        canvas.width = 1280;
        canvas.height = 720;
        window.cohortFilm.render(canvas, seconds, true);
        if (poster) {
          const still = document.createElement("canvas");
          still.width = 640;
          still.height = 240;
          still
            .getContext("2d")
            .drawImage(canvas, 0, 225, 1280, 355, 0, 0, 640, 240);
          return still.toDataURL("image/webp", 0.94).split(",")[1];
        }
        return canvas.toDataURL("image/jpeg", 0.97).split(",")[1];
      },
      { seconds, poster },
    );
    return Buffer.from(data, "base64");
  }
  encoder = spawn(
    "ffmpeg",
    [
      "-y",
      "-loglevel",
      "error",
      "-f",
      "image2pipe",
      "-framerate",
      "30",
      "-vcodec",
      "mjpeg",
      "-i",
      "-",
      "-an",
      "-c:v",
      "libx264",
      "-crf",
      "18",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      output + ".tmp.mp4",
    ],
    { stdio: ["pipe", "ignore", "inherit"] },
  );
  const done = once(encoder, "close");
  for (let i = 0; i < 300; i++) {
    if (!encoder.stdin.write(await frame(i / 30)))
      await once(encoder.stdin, "drain");
  }
  encoder.stdin.end();
  const [code] = await done;
  if (code !== 0) throw new Error("Short film encoding failed");
  await rename(output + ".tmp.mp4", output + ".mp4");
  await writeFile(output + ".webp", await frame(3.2, true));
} finally {
  encoder?.kill();
  await browser?.close();
  await server.close();
}
