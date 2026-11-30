import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { fitPropensity } from "../src/simulation.js";
import {
  propensityBaseline,
  propensityCohort,
} from "../src/propensity-experiment.js";

const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});
const url = process.env.APP_URL || "http://127.0.0.1:5173/causal-sandbox/";
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1000 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*.goatcounter.com/**", (route) =>
    route.fulfill({ contentType: "application/json", body: '{"count":"0"}' }),
  );
  await page.route("**/gc.zgo.at/count.js", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );

  await page.goto(`${url}?lesson=ipw`);
  await page.locator("#reveal-ipw").click();
  const estimate = await page.locator("#ipw").textContent();
  const sample = await page.locator("#sample-label").textContent();
  await page.locator(".lesson-explanation > summary").click();
  assert.equal(
    await page.locator("#propensity-preview .ps-patient").count(),
    120,
  );
  assert.equal(await page.locator("#propensity-preview select").count(), 0);
  assert.match(
    await page.locator("#propensity-preview").innerText(),
    /similar scores can receive either treatment/,
  );
  assert.equal(await page.locator("#ipw").textContent(), estimate);
  assert.equal(await page.locator("#sample-label").textContent(), sample);
  await page
    .locator(".lesson-explanation")
    .screenshot({ path: "/tmp/propensity-preview-desktop.png" });
  await page.locator("#propensity-preview a").click();
  await page.locator("#ps-fit").waitFor();
  assert.equal(
    new URL(page.url()).searchParams.get("lesson"),
    "propensity-score",
  );
  assert.equal(await page.locator("#ps-scatter .ps-patient").count(), 400);
  assert.equal(await page.locator("#ps-score-section").isVisible(), false);
  const selected = await page.locator("#ps-person").inputValue();
  await page.locator("#ps-fit").focus();
  await page.locator("#ps-fit").press("Enter");
  assert.equal(await page.locator("#ps-person").inputValue(), selected);
  assert.equal(await page.locator("#ps-score-section").isVisible(), true);
  const data = propensityCohort(propensityBaseline);
  const fit = fitPropensity(data, ["C"]);
  assert.equal(
    await page.locator("#ps-person-prediction strong").textContent(),
    `${(100 * fit.propensities[Number(selected) - 1]).toFixed(1)}%`,
  );
  assert.equal(await page.locator("#ps-scores .ps-patient").count(), 400);
  for (const [selector, arm] of [
    [".ps-treated", 1],
    [".ps-untreated", 0],
  ])
    assert.equal(
      await page.locator(`#ps-scores ${selector}`).count(),
      data.filter((d) => d.A === arm).length,
    );
  const balanceState = () =>
    page.locator("#ps-scatter .ps-patient").evaluateAll((marks) =>
      Object.fromEntries(
        marks.map((m) => [
          m.dataset.patient,
          {
            position: m.getAttribute("transform"),
            arm: !!m.querySelector(".ps-treated"),
            scale: m.querySelector(".ps-contribution").style.transform,
          },
        ]),
      ),
    );
  const unweightedState = await balanceState();
  const gaps = () =>
    Promise.all(
      ["age", "severity"].map((key) =>
        page.locator(`#ps-${key}-gap`).textContent(),
      ),
    );
  assert.deepEqual(await gaps(), ["8.85", "2.13"]);
  await page.locator("#ps-apply").focus();
  await page.locator("#ps-apply").press("Enter");
  assert.equal(
    await page.locator("#ps-apply").getAttribute("aria-pressed"),
    "true",
  );
  assert.deepEqual(await gaps(), ["0.25", "0.09"]);
  const weightedState = await balanceState();
  for (const id of Object.keys(unweightedState)) {
    assert.equal(weightedState[id].position, unweightedState[id].position);
    assert.equal(weightedState[id].arm, unweightedState[id].arm);
  }
  assert.ok(
    Object.keys(weightedState).some(
      (id) => weightedState[id].scale !== unweightedState[id].scale,
    ),
  );
  for (const [f, key] of ["age", "severity"].entries()) {
    for (const arm of [0, 1]) {
      const people = data
        .map((d, i) => ({
          ...d,
          w: 1 / (d.A ? fit.propensities[i] : 1 - fit.propensities[i]),
        }))
        .filter((d) => d.A === arm);
      const expectedMean =
        people.reduce((sum, d) => sum + d[key] * d.w, 0) /
        people.reduce((sum, d) => sum + d.w, 0);
      const actualMean = Number(
        await page
          .locator(`.ps-balance-feature`)
          .nth(f)
          .locator(`.ps-balance-arm-${arm} line`)
          .getAttribute("data-mean"),
      );
      assert.ok(Math.abs(actualMean - expectedMean) < 1e-10);
    }
  }
  await page
    .locator("#ps-balance-stage")
    .screenshot({ path: "/tmp/propensity-balance-weighted.png" });
  const weightedChartsTop = await page
    .locator("#ps-balance-charts")
    .evaluate((node) => node.getBoundingClientRect().top + scrollY);
  for (const line of await page.locator(".ps-balance-mean").all()) {
    assert.equal(
      await line.evaluate((node) => getComputedStyle(node).transform),
      await line.evaluate((node) =>
        new DOMMatrix(node.style.transform).toString(),
      ),
    );
  }
  await page.locator("#ps-before").click();
  assert.deepEqual(await balanceState(), unweightedState);
  assert.equal(
    await page
      .locator("#ps-balance-charts")
      .evaluate((node) => node.getBoundingClientRect().top + scrollY),
    weightedChartsTop,
  );
  assert.deepEqual(await gaps(), ["8.85", "2.13"]);
  await page
    .locator("#ps-balance-stage")
    .screenshot({ path: "/tmp/propensity-balance-before.png" });
  await page.locator('#ps-scatter [data-patient="1"]').click();
  assert.equal(await page.locator("#ps-person").inputValue(), "1");
  assert.equal(
    await page.locator('#ps-scores [data-patient="1"] .ps-selection').count(),
    1,
  );
  await page.locator('#ps-scores [data-patient="400"]').click();
  assert.equal(await page.locator("#ps-person").inputValue(), "400");
  await page.locator("#ps-person").selectOption("2");

  const positions = () =>
    page
      .locator("#ps-scatter .ps-patient")
      .evaluateAll((marks) =>
        Object.fromEntries(
          marks.map((m) => [m.dataset.patient, m.getAttribute("transform")]),
        ),
      );
  const initialPositions = await positions();
  const initialPrediction = await page
    .locator("#ps-person-prediction")
    .textContent();
  await page.locator("#ps-age").focus();
  await page.locator("#ps-age").press("ArrowRight");
  assert.equal(await page.locator("#ps-age").inputValue(), "0.9");
  assert.deepEqual(await positions(), initialPositions);
  assert.notEqual(
    await page.locator("#ps-person-prediction").textContent(),
    initialPrediction,
  );
  assert.equal(await page.locator("#ps-person").inputValue(), "2");
  await page.locator("#ps-age").fill("2");
  await page.locator("#ps-severity").fill("-2");
  const changedFit = fitPropensity(
    propensityCohort({ ...propensityBaseline, age: 2, severity: -2 }),
    ["C"],
  );
  assert.equal(
    await page.locator("#ps-person-prediction strong").textContent(),
    `${(100 * changedFit.propensities[1]).toFixed(1)}%`,
  );
  await page.locator("#ps-age").fill("0");
  await page.locator("#ps-severity").fill("0");
  assert.equal(await page.locator("#ps-score-section").isVisible(), true);
  await page.locator("#ps-redraw").click();
  assert.match(await page.locator("#ps-sample").innerText(), /4218/);
  await page.locator("#ps-reset").click();
  assert.equal(await page.locator("#ps-score-section").isVisible(), false);
  assert.match(await page.locator("#ps-sample").innerText(), /4217/);
  assert.equal(await page.locator("#ps-weight-actions").isVisible(), false);
  assert.deepEqual(await gaps(), ["8.85", "2.13"]);
  await page.locator("#ps-fit").click();
  await page.locator("#ps-age").fill("1.5");
  await page.locator("#ps-severity").fill("1.5");
  await page
    .locator("main")
    .screenshot({ path: "/tmp/propensity-desktop.png" });
  await page.locator("#ps-apply").click();
  const modelText = await page.locator("#ps-person-prediction").textContent();
  await page.getByLabel("Color theme").selectOption("dark");
  assert.equal(
    await page.locator("#ps-person-prediction").textContent(),
    modelText,
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page
      .locator("#ps-scatter .ps-contribution")
      .first()
      .evaluate((node) => getComputedStyle(node).transitionDuration),
    "0s",
  );
  await page.setViewportSize({ width: 320, height: 850 });
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page
    .locator("main")
    .screenshot({ path: "/tmp/propensity-mobile-dark.png" });
  await page.getByRole("button", { name: "Contents", exact: true }).click();
  assert.match(
    await page.locator('.optional-menu [aria-current="step"]').textContent(),
    /Propensity scores/,
  );
  await page
    .getByRole("button", { name: "Contents", exact: true })
    .press("Escape");
  await page
    .getByRole("link", { name: "← Return to IPW", exact: true })
    .click();
  await page.locator("#reveal-ipw").waitFor();
  await page.locator(".lesson-explanation > summary").click();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page
    .locator(".lesson-explanation")
    .screenshot({ path: "/tmp/propensity-preview-mobile.png" });
  await page.goBack();
  await page.locator("#ps-fit").waitFor();
  await page.reload();
  assert.equal(await page.locator("#ps-score-section").isVisible(), false);
  assert.deepEqual(errors, []);
  const touch = await browser.newPage({
    viewport: { width: 375, height: 850 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: "reduce",
  });
  await touch.route("**/*.goatcounter.com/**", (route) =>
    route.fulfill({ contentType: "application/json", body: '{"count":"0"}' }),
  );
  await touch.route("**/gc.zgo.at/count.js", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await touch.goto(`${url}?lesson=propensity-score`);
  await touch.locator("#ps-fit").tap();
  await touch.locator("#ps-apply").tap();
  assert.equal(
    await touch.locator("#ps-apply").getAttribute("aria-pressed"),
    "true",
  );
  await touch.locator("#ps-age").tap({ position: { x: 20, y: 2 } });
  assert.notEqual(await touch.locator("#ps-age").inputValue(), "0.8");
  assert.equal(
    await touch.locator("#ps-apply").getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await touch.locator("#ps-score-section").isVisible(), true);
  assert.ok(
    await touch.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await touch
    .locator("main")
    .screenshot({ path: "/tmp/propensity-mobile-light.png" });
  await touch.close();
  console.log("Propensity lesson browser checks passed.");
} finally {
  await browser.close();
}
