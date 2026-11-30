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
    colorScheme: "light",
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
  await page.goto(`${url}?lesson=timing`);
  await page
    .locator('main > p a[href="?lesson=time-varying-confounding"]')
    .click();
  await expect(page.locator("h1")).toHaveText(
    "When treatment changes the next treatment decision",
  );
  await page.getByRole("button", { name: "Contents", exact: true }).click();
  await expect(
    page.locator('.optional-menu [aria-current="step"]'),
  ).toHaveAttribute("href", "?lesson=time-varying-confounding");
  await page.keyboard.press("Escape");
  await expect(page.locator("#lesson-menu-toggle")).toBeFocused();
  const randomized = longitudinalSample();
  const confounded = longitudinalSample({ confounded: true });
  await expect(page.locator("#decision-chance-0")).toHaveText("50%");
  await expect(page.locator("#decision-chance-1")).toHaveText("50%");
  await expect(page.locator(".cohort-person")).toHaveCount(48);
  await expect(page.locator("#journey-flat, #journey-play")).toHaveCount(0);
  const severityBars = await page.locator(".severity-comparison").innerHTML();
  const identities = await page
    .locator(".cohort-person")
    .evaluateAll((nodes) => nodes.map((node) => node.dataset.patient));
  await page.locator(".cohort-person").first().focus();
  await page.keyboard.press("ArrowRight");
  const selectedIndex = Number(await page.locator("#person").inputValue()) - 1;
  await expect(page.locator("#selected-outcome")).toHaveText(
    `${randomized.data[selectedIndex].Y.toFixed(2)} points`,
  );
  await expect(
    page.locator(`.cohort-person[data-patient="${selectedIndex}"]`),
  ).toBeFocused();
  await page.locator("#person").focus();
  await page.keyboard.press("Home");
  await page.locator(".decision-outcomes > summary").click();
  const scores = await page.locator(".outcome-dot").evaluateAll((dots) =>
    dots.map((dot) => ({
      index: Number(dot.dataset.outcomePatient),
      x: Number(dot.getAttribute("cx")),
    })),
  );
  scores.sort((a, b) => a.x - b.x);
  for (let i = 1; i < scores.length; i++)
    assert.ok(
      randomized.data[scores[i].index].Y >=
        randomized.data[scores[i - 1].index].Y,
    );
  assert.ok(
    new Set(scores.map((p) => p.x)).size > 40,
    "Outcomes occupy their actual distinct score positions",
  );
  const outcomePlot = await page.locator("#decision-outcomes").innerHTML();
  await page.getByLabel("Color theme").selectOption("dark");
  assert.equal(
    await page.locator("#decision-outcomes").innerHTML(),
    outcomePlot,
  );
  await page.getByLabel("Color theme").selectOption("system");
  await page.locator(".decision-outcomes > summary").click();
  await expect(page.locator("#regression-value")).toHaveText(
    randomized.unadjusted.toFixed(2),
  );
  await expect(page.locator("#ipw-card")).toBeHidden();
  await expect(page.locator("#severity-treatment-path")).toHaveCSS(
    "visibility",
    "hidden",
  );
  await page.locator("#adjust-severity").focus();
  await page.keyboard.press("Space");
  await expect(page.locator("#regression-value")).toHaveText(
    randomized.adjusted.toFixed(2),
  );
  await page.locator('[data-stage="1"]').focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#severity-treatment-path")).toHaveCSS(
    "visibility",
    "visible",
  );
  await expect(page.locator("#regression-value")).toHaveText(
    confounded.adjusted.toFixed(2),
  );
  await page.locator("#adjust-severity").uncheck();
  await expect(page.locator("#decision-chance-0")).toHaveText("20%");
  await expect(page.locator("#decision-chance-1")).toHaveText("80%");
  assert.equal(
    await page.locator(".severity-comparison").innerHTML(),
    severityBars,
  );
  assert.deepEqual(
    await page
      .locator(".cohort-person")
      .evaluateAll((nodes) => nodes.map((node) => node.dataset.patient)),
    identities,
  );
  const assignment = await page.locator(".cohort-person").evaluateAll((nodes) =>
    nodes.map((node) => ({
      index: Number(node.dataset.patient),
      treated: Number(node.dataset.treated),
    })),
  );
  for (const person of assignment)
    assert.equal(person.treated, confounded.data[person.index].A2);
  const groupsBeforeWeighting = await page
    .locator(".severity-groups")
    .innerHTML();
  await expect(page.locator("#regression-value")).toHaveText(
    confounded.unadjusted.toFixed(2),
  );
  const graph = await page.locator("#history-graph").innerHTML();
  await page.locator('[data-stage="2"]').click();
  assert.equal(
    await page.locator(".severity-groups").innerHTML(),
    groupsBeforeWeighting,
  );
  await expect(page.locator("#selected-weight")).toContainText(
    confounded.weights[0].observedP2.toFixed(3),
  );
  const patientBeforeAdjustment = await page
    .locator(".patient-facts")
    .innerHTML();
  await page.locator("#adjust-severity").check();
  assert.equal(
    await page.locator(".patient-facts").innerHTML(),
    patientBeforeAdjustment,
  );
  await page.locator("#adjust-severity").uncheck();
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page
      .locator(".patient-orb")
      .first()
      .evaluate((node) => getComputedStyle(node, "::after").transitionDuration),
    "0s",
  );
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("#ipw-value")).toHaveText(
    confounded.ipw.toFixed(2),
  );
  assert.equal(await page.locator("#history-graph").innerHTML(), graph);
  await expect(page.locator("#regression-value")).toHaveText(
    confounded.unadjusted.toFixed(2),
  );
  await page.locator("#weight-detail > summary").click();
  await expect(page.locator("#person-weight")).toContainText(
    confounded.weights[0].weight.toFixed(3),
  );
  await page.locator("#person").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#person-number")).toHaveText("2");
  await expect(page.locator("#person-weight")).toContainText(
    confounded.weights[1].weight.toFixed(3),
  );
  await expect(page.locator("#selected-weight")).toContainText(
    confounded.weights[1].weight.toFixed(3),
  );
  await page.locator(".patient-journey").screenshot({
    path: "/tmp/patient-decision-desktop.png",
    animations: "disabled",
  });
  await page.locator("#studies > summary").click();
  await page.locator("#repeat").click();
  await expect(page.locator("#study-status")).toHaveText(
    "60 studies complete.",
  );
  await expect(page.locator("#study-results tbody tr")).toHaveCount(3);
  const studies = await page.locator("#study-results").innerHTML();
  await page.locator("#redraw").click();
  await expect(page.locator("#sample")).toContainText("4218");
  assert.equal(await page.locator("#study-results").innerHTML(), studies);
  // Keep batch cancellation deterministic by initiating both clicks in one task.
  await page.evaluate(() => {
    document.querySelector("#repeat").click();
    document.querySelector('[data-stage="0"]').click();
  });
  await expect(page.locator("#study-results")).toBeEmpty();
  await expect(page.locator("#study-status")).toBeEmpty();
  await expect(page.locator("#repeat")).toBeEnabled();
  await page.locator("#restart").click();
  await expect(page.locator("#sample")).toContainText("4217");
  await expect(page.locator("#adjust-severity")).not.toBeChecked();
  await expect(page.locator("main details[open]")).toHaveCount(0);
  await expect(page.locator("#person")).toHaveValue("1");
  await expect(page.locator("#regression-value")).toHaveText(
    randomized.unadjusted.toFixed(2),
  );
  await page.locator('[data-stage="1"]').click();
  await page.locator('[data-stage="2"]').click();
  await page.screenshot({
    path: "/tmp/longitudinal-desktop.png",
    fullPage: true,
  });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    for (const theme of ["light", "dark"]) {
      await page.emulateMedia({ colorScheme: theme });
      await page.locator('[data-stage="1"]').tap();
      await page.locator('[data-stage="2"]').tap();
      await expect(page.locator("#ipw-card")).toBeVisible();
      await expect(page.locator(".longitudinal-intro")).toHaveCSS(
        "display",
        "block",
      );
      assert.notEqual(
        await page
          .locator(".result.truth")
          .evaluate((el) => getComputedStyle(el).backgroundColor),
        "rgba(0, 0, 0, 0)",
      );
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        `overflow at ${width} ${theme}`,
      );
      await page.locator(".cohort-person").first().tap();
      const mobileSelected =
        Number(await page.locator("#person").inputValue()) - 1;
      await expect(page.locator("#selected-outcome")).toHaveText(
        `${confounded.data[mobileSelected].Y.toFixed(2)} points`,
      );
      if (width === 390)
        await page.locator(".patient-journey").screenshot({
          path: `/tmp/patient-decision-mobile-${theme}.png`,
          animations: "disabled",
        });
      if (
        !(await page
          .locator(".decision-outcomes")
          .evaluate((node) => node.open))
      )
        await page.locator(".decision-outcomes > summary").click();
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Open outcome plot fits the viewport",
      );
      await page.locator("#severity-patients-0 .cohort-person").first().focus();
      const thirdRowPatient = await page
        .locator("#severity-patients-0 .cohort-person")
        .nth(3)
        .getAttribute("data-patient");
      await page.keyboard.press("ArrowDown");
      await expect(page.locator("#person")).toHaveValue(
        String(Number(thirdRowPatient) + 1),
      );
    }
  }
  await page
    .getByRole("link", { name: "← What timing tells us", exact: true })
    .click();
  await expect(page.locator("#timing-restart")).toBeVisible();
  await page.goBack();
  await expect(page.locator('[data-stage="0"]')).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  assert.deepEqual(errors, []);
  console.log("Longitudinal lesson browser checks passed.");
} finally {
  await browser.close();
}
