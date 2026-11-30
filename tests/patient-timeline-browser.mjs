import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
import { longitudinalSample } from "../src/longitudinal-simulation.js";

const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});
const url = process.env.APP_URL || "http://127.0.0.1:5173/causal-sandbox/";
const errors = [];
try {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 1000 },
    hasTouch: true,
  });
  await context.route("**/*.goatcounter.com/**", (route) =>
    route.fulfill({ contentType: "application/json", body: '{"count":"0"}' }),
  );
  await context.route("**/gc.zgo.at/count.js", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${url}?lesson=time-varying-confounding`);
  const patientState = () =>
    page.locator("[data-patient]").evaluateAll((nodes) =>
      nodes
        .map((n) => ({
          id: n.dataset.patient,
          x: n.dataset.x,
          y: n.dataset.y,
          outcome: n.dataset.outcome,
        }))
        .sort((a, b) => Number(a.id) - Number(b.id)),
    );
  const settled = () =>
    page.waitForFunction(
      () =>
        !document
          .querySelector(".patient-timeline")
          .getAnimations({ subtree: true })
          .some((a) => a.playState === "running"),
    );
  const sample = longitudinalSample({ confounded: true });
  await expect(page.locator("[data-patient]")).toHaveCount(48);
  await expect(page.locator('[data-stop="0"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.locator('[data-patient="0"]').focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#timeline-person-number")).toHaveText("51");
  await expect(page.locator('[data-patient="50"]')).toBeFocused();
  await expect(page.locator("#person")).toHaveValue("51");
  await page.locator('[data-stop="1"]').click();
  await settled();
  await page
    .locator(".patient-timeline")
    .screenshot({ path: "/tmp/patient-timeline-health.png" });
  const firstHistory = await patientState();
  await page.locator('[data-stage="1"]').click();
  assert.deepEqual(
    (await patientState()).map(({ id, x, y }) => ({ id, x, y })),
    firstHistory.map(({ id, x, y }) => ({ id, x, y })),
  );
  await page.locator('[data-stop="2"]').click();
  await settled();
  await expect(page.locator("#timeline-explanation")).toContainText("80%");
  await page
    .locator(".patient-timeline")
    .screenshot({ path: "/tmp/patient-timeline-decisions.png" });
  await page.locator('[data-stop="3"]').click();
  await expect(page.locator("#timeline-difference")).toHaveText(
    sample.unadjusted.toFixed(2),
  );
  const rawPatients = await patientState();
  await page.locator('[data-stage="2"]').click();
  await expect(page.locator("#timeline-difference")).toHaveText(
    sample.ipw.toFixed(2),
  );
  assert.deepEqual(
    await patientState(),
    rawPatients,
    "weighting must not move any outcome",
  );
  await settled();
  const means = await page
    .locator("[data-mean]")
    .evaluateAll((nodes) => nodes.map((n) => n.style.transform));
  await page.locator("#timeline-weighted").uncheck();
  await expect(page.locator("#timeline-difference")).toHaveText(
    sample.unadjusted.toFixed(2),
  );
  assert.deepEqual(await patientState(), rawPatients);
  assert.notDeepEqual(
    await page
      .locator("[data-mean]")
      .evaluateAll((nodes) => nodes.map((n) => n.style.transform)),
    means,
  );
  await page.locator("#timeline-weighted").check();
  await settled();
  await page
    .locator(".patient-timeline")
    .screenshot({ path: "/tmp/patient-timeline-outcomes.png" });

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      for (const stop of [1, 3]) {
        await page.locator(`[data-stop="${stop}"]`).tap();
        await settled();
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        const bounds = await page.locator("#timeline-svg").evaluate((svg) => {
          const rect = svg.getBoundingClientRect();
          return [...svg.querySelectorAll(".patient-ball")].every((ball) => {
            const b = ball.getBoundingClientRect();
            return (
              b.left >= rect.left &&
              b.right <= rect.right &&
              b.top >= rect.top &&
              b.bottom <= rect.bottom
            );
          });
        });
        assert.ok(
          bounds,
          `patient outside plot: ${width}, ${colorScheme}, stop ${stop}`,
        );
        await page.locator(".patient-timeline").screenshot({
          path: `/tmp/patient-timeline-${width}-${colorScheme}-${stop}.png`,
        });
      }
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('[data-stop="1"]').tap();
  await expect(page.locator(".timeline-patient").first()).toHaveCSS(
    "transition-duration",
    "0s",
  );
  await page.locator("#timeline-flat").check();
  await page.locator("#timeline-play").click();
  await expect(page.locator("#timeline-play")).toHaveText("Pause");
  await page.locator("#timeline-play").click();
  await expect(page.locator("#timeline-play")).toHaveText("Play visits");
  await page.locator("#timeline-play").click();
  await expect(page.locator('[data-stop="3"]')).toHaveAttribute(
    "aria-pressed",
    "true",
    { timeout: 7000 },
  );
  await expect(page.locator("#timeline-play")).toHaveText("Play visits");
  await page.locator("#restart").click();
  await expect(page.locator('[data-stop="0"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#timeline-person-number")).toHaveText("1");
  await expect(page.locator("#timeline-flat")).not.toBeChecked();
  await expect(page.locator("#timeline-average")).toBeHidden();
  assert.deepEqual(errors, []);
  console.log(
    "Patient timeline: identity, weights, means, keyboard, touch, mobile, themes, playback, reduced motion and reset passed.",
  );
} finally {
  await browser.close();
}
