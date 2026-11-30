import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import {
  heterogeneitySample,
  heterogeneityEstimates,
} from "../src/heterogeneity-experiment.js";

const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});
const appUrl = process.env.APP_URL || "http://127.0.0.1:5173/causal-sandbox/";
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1000 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*.goatcounter.com/**", (route) =>
    route.fulfill({ contentType: "application/json", body: '{"count":"0"}' }),
  );
  await page.route("**/gc.zgo.at/count.js", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.goto(`${appUrl}?lesson=outcome-regression`);
  await page
    .getByRole("link", { name: "When treatment effects differ →", exact: true })
    .click();
  await page.locator("#ate-result strong").waitFor();
  assert.equal(await page.locator("#ate-step").isVisible(), true);
  assert.equal(await page.locator("#ate-result strong").innerText(), "2.00");
  assert.equal(await page.locator("#cate-step").isVisible(), false);
  assert.equal(await page.locator("#varying").isVisible(), false);
  assert.equal(await page.locator("#att-step").isVisible(), false);
  await mkdir("test-results/heterogeneity", { recursive: true });
  await page.screenshot({
    path: "test-results/heterogeneity/heterogeneity-desktop.png",
    fullPage: true,
  });
  await page.locator("#show-cate").focus();
  await page.keyboard.press("Enter");
  assert.equal(
    await page
      .locator("#group-title")
      .evaluate((el) => el === document.activeElement),
    true,
  );
  assert.equal(await page.locator("#ate-result strong").innerText(), "2.00");
  assert.equal(await page.locator("#cate-step").isVisible(), true);
  assert.equal(await page.locator("#varying").isVisible(), false);
  assert.deepEqual(await page.locator(".group-cate strong").allTextContents(), [
    "1.00",
    "3.00",
  ]);
  assert.equal(
    await page.locator("#ate-arithmetic").innerText(),
    "50% × 1.00 + 50% × 3.00 = 2.00",
  );
  await page.screenshot({
    path: "test-results/heterogeneity/heterogeneity-cate.png",
    fullPage: true,
  });
  await page.locator("#show-att").click();
  assert.equal(await page.locator("#att-result strong").innerText(), "2.00");
  await page.locator("#selection").focus();
  await page.keyboard.press("End");
  assert.equal(await page.locator("#selection").inputValue(), "1");
  assert.equal(await page.locator("#att-result strong").innerText(), "2.50");
  assert.equal(await page.locator("#ate-result strong").innerText(), "2.00");
  await page.locator("#estimate").click();
  const checkEstimates = async (seed, varying = true) => {
    const result = heterogeneityEstimates(
      heterogeneitySample({ seed, selection: 1, varying }),
    );
    assert.deepEqual(
      await page.locator(".estimate-card strong").allTextContents(),
      [...result.cate, result.ate, result.att].map((value) => value.toFixed(2)),
    );
  };
  await checkEstimates(4217);
  const initial = await page.locator("#estimate-results").innerText();
  await page.locator("#world-details > summary").click();
  assert.equal(await page.locator("#estimate-results").innerText(), initial);
  await page.locator("#world-details > summary").click();
  await page.locator("#redraw").click();
  await checkEstimates(4218);
  assert.notEqual(await page.locator("#estimate-results").innerText(), initial);
  await page.locator("#varying").uncheck();
  assert.equal(await page.locator("#att-result strong").innerText(), "2.00");
  assert.deepEqual(await page.locator(".group-cate strong").allTextContents(), [
    "2.00",
    "2.00",
  ]);
  await checkEstimates(4218, false);
  await page.locator("#varying").check();
  await page.locator("#lesson-menu-toggle").click();
  assert.match(
    await page.locator('.optional-menu a[aria-current="step"]').innerText(),
    /When treatment effects differ/,
  );
  await page.keyboard.press("Escape");
  assert.equal(
    await page.locator("#lesson-menu-toggle").getAttribute("aria-expanded"),
    "false",
  );
  await page.screenshot({
    path: "test-results/heterogeneity/heterogeneity-expanded.png",
    fullPage: true,
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.locator("#restart").tap();
  assert.equal(await page.locator("#cate-step").isVisible(), false);
  assert.equal(await page.locator("#att-step").isVisible(), false);
  assert.equal(await page.locator("#selection").inputValue(), "0");
  assert.equal(await page.locator("#varying").isChecked(), true);
  await page.screenshot({
    path: "test-results/heterogeneity/heterogeneity-mobile-entry.png",
    fullPage: true,
  });
  await page.locator("#show-cate").tap();
  await page.locator("#show-att").tap();
  await page.locator("#selection").tap();
  assert.ok(Number(await page.locator("#selection").inputValue()) > 0);
  await page.locator("#estimate").tap();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.screenshot({
    path: "test-results/heterogeneity/heterogeneity-mobile.png",
    fullPage: true,
  });
  await page
    .getByRole("combobox", { name: "Color theme" })
    .selectOption("dark");
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await page.locator("#att-result").screenshot({
    path: "test-results/heterogeneity/heterogeneity-att-dark.png",
  });
  await page.screenshot({
    path: "test-results/heterogeneity/heterogeneity-mobile-theme.png",
    fullPage: true,
  });
  await page
    .getByRole("link", { name: "Explore trimming and the target population →" })
    .click();
  await page.locator("#heterogeneous-example > summary").click();
  await page
    .getByRole("link", { name: "Explore CATE, ATE, and ATT →" })
    .click();
  assert.equal(await page.locator("#cate-step").isVisible(), false);
  assert.equal(await page.locator("#att-step").isVisible(), false);
  await page.goBack();
  await page.goForward();
  await page.locator("#ate-result strong").waitFor();
  assert.equal(await page.locator("#cate-step").isVisible(), false);
  assert.equal(await page.locator("#att-step").isVisible(), false);
  assert.deepEqual(errors, []);
  console.log("Heterogeneity browser checks passed");
} finally {
  await browser.close();
}
