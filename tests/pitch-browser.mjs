import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";

const base = process.env.APP_URL || "http://127.0.0.1:5173/causal-sandbox/";
const url = `${base}docs/intro-study.html`;
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});
await mkdir("test-results/pitch-v3", { recursive: true });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(`${url}?capture=1`);
  await page.waitForFunction(() => window.pitchDemo);
  for (const seconds of [0, 4.5, 6.2, 8, 11, 14, 17, 18.5, 20]) {
    await page.evaluate((t) => window.pitchDemo.seek(t), seconds);
    await page.screenshot({
      path: `test-results/pitch-v3/frame-${seconds}.png`,
    });
  }
  assert.equal(await page.locator("[data-person]").count(), 8);
  assert.equal(await page.locator("[data-ghost]").count(), 8);
  assert.equal(await page.locator("[data-ghost-point]").count(), 8);
  assert.equal(await page.locator("[data-observed]").count(), 8);
  assert.equal(await page.locator("[data-effect]").count(), 8);
  const pairs = await page.evaluate(() =>
    [...document.querySelectorAll("[data-person]")].map((person) => {
      const observed = person.querySelector("circle");
      const ghost = document.querySelector(
        `[data-ghost-point="${person.dataset.person}"] circle`,
      );
      return {
        dx:
          Number(observed.getAttribute("cx")) -
          Number(ghost.getAttribute("cx")),
        dy: Math.abs(
          Number(observed.getAttribute("cy")) -
            Number(ghost.getAttribute("cy")),
        ),
      };
    }),
  );
  assert.ok(pairs.every(({ dx, dy }) => dx === 0 && Math.abs(dy - 96) < 1e-10));
  await page.evaluate(() => window.pitchDemo.seek(11));
  const opacities = await page
    .locator("[data-ghost]")
    .evaluateAll((paths) =>
      paths.map((p) => Number(p.getAttribute("opacity"))),
    );
  assert.ok(opacities.every((opacity) => opacity >= 0.6));
  await page.evaluate(() => window.pitchDemo.seek(4.5));
  assert.equal(await page.locator("[data-ghost]").count(), 0);
  await page.evaluate(() => window.pitchDemo.seek(6));
  assert.equal(await page.locator("[data-ghost]").count(), 1);
  await page.evaluate(() => window.pitchDemo.seek(11));
  const frame = await page.locator(".pitch-scene").innerHTML();
  await page.evaluate(() => window.pitchDemo.seek(20));
  await page.evaluate(() => window.pitchDemo.seek(11));
  assert.equal(await page.locator(".pitch-scene").innerHTML(), frame);
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ]) {
    await page.setViewportSize(viewport);
    for (const time of [11, 20]) {
      await page.evaluate((t) => window.pitchDemo.seek(t), time);
      await page.screenshot({
        path: `test-results/pitch-v3/viewport-${viewport.width}-${time}.png`,
      });
    }
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await page.goto(url);
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const range = page.getByRole("slider", { name: "Animation time" });
  await range.focus();
  const start = Number(await range.inputValue());
  await page.keyboard.press("ArrowRight");
  assert.ok(Number(await range.inputValue()) > start);
  await range.fill("20");
  assert.equal(await page.locator("[data-ghost]").count(), 8);
  await page.getByRole("button", { name: "Replay", exact: true }).click();
  assert.ok(Number(await range.inputValue()) < 1);
  await page.getByRole("button", { name: "Sound off", exact: true }).click();
  assert.equal(
    await page.locator("#pitch-sound").getAttribute("aria-pressed"),
    "true",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForFunction(
    () => document.querySelector("#pitch-time").value === "20",
  );
  assert.equal(await range.inputValue(), "20");
  await page.reload();
  await range.waitFor();
  assert.equal(await range.inputValue(), "20");
  await page.goto(`${base}?intro=force`);
  await page.locator("#effect").waitFor();
  assert.equal(await page.locator(".pitch-study").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Motion study passed: every person forks, eight readable opposite-colour alternatives, deterministic seeking, keyboard, replay, sound, reduced motion, narrow screens, and no app integration.",
  );
} finally {
  await browser.close();
}
