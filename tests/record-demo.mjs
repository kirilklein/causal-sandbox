// Capture real UI frames at 12 fps, with exact holds and no cursor jitter.
import assert from "node:assert/strict";
import { chromium, expect } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.env.APP_URL || "http://127.0.0.1:5173/causal-sandbox/";
const fps = 12;
const temporary = mkdtempSync(join(tmpdir(), "causal-demos-"));
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});

try {
  for (const mode of ["lessons", "sandbox"]) {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
      colorScheme: "light",
      reducedMotion: "reduce",
    });
    // Keep recordings local, including when pointed at a built preview.
    await page.route(/googletagmanager|goatcounter/, (route) => route.abort());
    let frame = 0;
    const filename = (i) =>
      join(temporary, `${mode}-${String(i).padStart(4, "0")}.png`);
    async function hold(seconds) {
      const first = filename(frame++);
      await page.screenshot({ path: first });
      for (let i = 1; i < seconds * fps; i++)
        copyFileSync(first, filename(frame++));
    }
    async function frameView() {
      await page.evaluate(
        (zoom) => {
          document.documentElement.style.zoom = zoom;
        },
        mode === "lessons" ? "1" : "0.8",
      );
      // Let navigation/zoom layout settle before locking the capture position.
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      );
      await page
        .locator(mode === "lessons" ? ".experiment" : "#world-panel")
        .evaluate((element) =>
          window.scrollTo(
            0,
            window.scrollY + element.getBoundingClientRect().top - 20,
          ),
        );
    }
    async function start() {
      await page.goto(
        `${url}${mode === "lessons" ? "?lesson=confounding" : "?sandbox&scenario=observed"}`,
      );
      await page.addStyleTag({
        content:
          "html { scroll-behavior: auto !important; overflow-anchor: none; }",
      });
      await page.locator("#theme").selectOption("light");
      if (mode === "sandbox") {
        await page.locator("#world-tab").click();
        await page.locator('[data-param="ca"]').fill("0");
      }
      await page.evaluate(() => document.fonts.ready);
      await frameView();
    }
    async function drag(selector, to) {
      const slider = page.locator(selector);
      const box = await slider.boundingBox();
      const min = Number(await slider.getAttribute("min"));
      const max = Number(await slider.getAttribute("max"));
      // Native range thumbs have a half-thumb inset at each end.
      const inset = box.height / 2;
      const x = (value) =>
        box.x + inset + ((value - min) / (max - min)) * (box.width - 2 * inset);
      const y = box.y + box.height / 2;
      await page.mouse.move(x(0), y);
      await page.mouse.down();
      for (let i = 1; i <= 4 * fps; i++) {
        await page.mouse.move(x((to * i) / (4 * fps)), y, { steps: 2 });
        await page.waitForTimeout(1000 / fps);
        await hold(1 / fps);
      }
      await page.mouse.up();
      await expect(slider).toHaveValue(String(to));
    }
    const values = () =>
      mode === "lessons"
        ? page.locator("#known-effect, #unadjusted, #ipw").allTextContents()
        : page.locator("#truth-value, .effect-value strong").allTextContents();

    await start();
    const initial = (await values()).map(Number);
    assert(
      Math.abs(initial[1] - initial[0]) < 0.2,
      "Initial estimate should be close to truth",
    );
    console.log(mode, "start", initial);
    await hold(2);
    await drag(mode === "lessons" ? "#selection" : '[data-param="ca"]', 1.2);
    const confounded = (await values()).map(Number);
    assert(
      confounded[1] - confounded[0] > 1,
      "Confounding should visibly move the estimate",
    );
    console.log(mode, "confounded", confounded);
    await page.screenshot({ path: join(temporary, `${mode}-confounded.png`) });
    if (mode === "lessons") {
      await page.locator("#continue").click();
      await expect(page.locator("#reveal-ipw")).toBeVisible();
      await frameView();
    }
    await hold(1);
    if (mode === "lessons") {
      await page.locator("#reveal-ipw").click();
      await expect(page.locator("#ipw-result")).toBeVisible();
    } else {
      await page
        .getByRole("checkbox", {
          name: "Adjust for C (Confounder)",
          exact: true,
        })
        .check();
    }
    await frameView();
    const adjusted = (await values()).map(Number);
    assert.equal(
      adjusted[1],
      confounded[1],
      "Adjustment must preserve the unadjusted estimate",
    );
    assert(
      adjusted.slice(2).every((value) => Math.abs(value - adjusted[0]) < 0.2),
      "Adjusted estimates should return close to truth",
    );
    console.log(mode, "adjusted", adjusted);
    await hold(4);
    await page.screenshot({ path: join(temporary, `${mode}-adjusted.png`) });
    await start();
    await hold(1);
    await page.close();

    const input = join(temporary, `${mode}-%04d.png`);
    const palette = join(temporary, `${mode}-palette.png`);
    const output = `docs/${mode === "lessons" ? "demo" : "sandbox-demo"}.gif`;
    // Fixed crops preserve the framing across all states. Keep the lesson's
    // question, graph, controls and results; keep both sandbox columns.
    const crop =
      mode === "lessons" ? "crop=768:720:256:12" : "crop=1120:776:80:12";
    const scale = `${crop},scale=800:-1:flags=lanczos`;
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-framerate",
      String(fps),
      "-i",
      input,
      "-vf",
      `${scale},palettegen=stats_mode=diff`,
      "-frames:v",
      "1",
      palette,
    ]);
    execFileSync("ffmpeg", [
      "-v",
      "error",
      "-y",
      "-framerate",
      String(fps),
      "-i",
      input,
      "-i",
      palette,
      "-lavfi",
      `${scale}[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=5`,
      "-loop",
      "0",
      output,
    ]);
    const size = statSync(output).size;
    if (size >= 5_000_000)
      throw new Error(`${output} exceeds 5 MB (${size} bytes)`);
    console.log(
      `${output}: ${frame / fps}s, ${(size / 1_000_000).toFixed(2)} MB`,
    );
  }
} finally {
  await browser.close();
  if (process.env.KEEP_DEMO_FRAMES) console.log(`Frames: ${temporary}`);
  else rmSync(temporary, { recursive: true, force: true });
}
