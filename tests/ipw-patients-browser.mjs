import { chromium, expect } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});
const base = process.env.APP_URL || "http://127.0.0.1:5173/causal-sandbox/";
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
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`${base}?lesson=ipw`);
  const panel = page.locator(".ipw-patients");
  const state = () =>
    page.locator(".ipw-patient").evaluateAll((nodes) =>
      nodes
        .map((n) => ({
          id: n.dataset.patient,
          position: n.getAttribute("transform"),
          radius: n.querySelector(".ipw-ball").getAttribute("r"),
        }))
        .sort((a, b) => +a.id - +b.id),
    );
  const settled = () =>
    page.waitForFunction(
      () =>
        !document
          .querySelector(".ipw-patients")
          .getAnimations({ subtree: true })
          .some((a) => a.playState === "running"),
    );
  await expect(page.locator(".ipw-patient")).toHaveCount(24);
  const raw = await state();
  const outcome = await page.locator("#ipw-selected-outcome").innerText();
  await panel.screenshot({ path: "/tmp/ipw-patients-before.png" });
  await page.locator("#reveal-ipw").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#ipw-visual-difference")).toHaveText(
    await page.locator("#ipw").innerText(),
  );
  await expect(page.locator("#ipw-selected-outcome")).toHaveText(outcome);
  const weighted = await state();
  assert.deepEqual(
    weighted.map(({ id, position }) => ({ id, position })),
    raw.map(({ id, position }) => ({ id, position })),
  );
  assert.notDeepEqual(
    weighted.map((p) => p.radius),
    raw.map((p) => p.radius),
  );
  await settled();
  await panel.screenshot({ path: "/tmp/ipw-patients-after.png" });
  await page.screenshot({ path: "/tmp/ipw-patients-page.png", fullPage: true });
  await page.locator("#ipw-compare").click();
  assert.deepEqual(await state(), raw);
  await expect(page.locator("#ipw-visual-difference")).toHaveText(
    await page.locator("#unadjusted").innerText(),
  );
  await page.locator("#ipw-compare").click();
  assert.deepEqual(await state(), weighted);
  const selected = await page
    .locator(".ipw-patient[aria-pressed=true]")
    .getAttribute("data-patient");
  await page.locator(".ipw-patient[aria-pressed=true]").focus();
  await page.keyboard.press("ArrowRight");
  assert.notEqual(
    await page
      .locator(".ipw-patient[aria-pressed=true]")
      .getAttribute("data-patient"),
    selected,
  );
  await expect(page.locator(".ipw-patient[aria-pressed=true]")).toBeFocused();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const colorScheme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme });
      await settled();
      await page.locator("#ipw-compare").tap();
      await page.locator("#ipw-compare").tap();
      await settled();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      assert.ok(
        await page.locator("#ipw-patient-plot").evaluate((svg) => {
          const box = svg.getBoundingClientRect();
          return [...svg.querySelectorAll(".ipw-ball")].every((c) => {
            const r = c.getBoundingClientRect();
            return (
              r.left >= box.left &&
              r.right <= box.right &&
              r.top >= box.top &&
              r.bottom <= box.bottom
            );
          });
        }),
        `circles outside plot at ${width}`,
      );
      await panel.screenshot({
        path: `/tmp/ipw-patients-${width}-${colorScheme}.png`,
      });
    }
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#ipw-compare").tap();
  await expect(page.locator(".ipw-ball").first()).toHaveCSS(
    "transition-duration",
    "0s",
  );
  await page.locator("#redraw").click();
  await expect(page.locator("#ipw-view-label")).toHaveText(
    "Weighted difference",
  );
  assert.notDeepEqual(await state(), weighted);
  await page.locator("#restart").click();
  await expect(page.locator("#ipw-compare")).toBeHidden();
  await expect(page.locator("#ipw-view-label")).toHaveText(
    "Unweighted difference",
  );
  await page.locator("#continue").click();
  await expect(panel).toHaveCount(0);
  await page.goBack();
  await expect(page.locator(".ipw-patient")).toHaveCount(24);
  assert.deepEqual(errors, []);
  console.log(
    "IPW patients: fixed outcomes, exact means, contributions, selection, mobile, themes, reduced motion and navigation passed.",
  );
} finally {
  await browser.close();
}
