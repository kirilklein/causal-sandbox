import { chromium } from "@playwright/test";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  headless: true,
  channel: process.env.CI ? undefined : "chrome",
});
const url = process.env.APP_URL || "http://127.0.0.1:5173/causal-sandbox/";
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 1050 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*.goatcounter.com/**", (route) =>
    route.fulfill({ contentType: "application/json", body: '{"count":"0"}' }),
  );
  await page.route("**/gc.zgo.at/count.js", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.goto(`${url}?lesson=confounding`);
  await page
    .locator('.optional-preview a[href="?lesson=confounding-landscape"]')
    .click();
  await page.locator("#landscape-next").waitFor();
  assert.match(await page.locator("#landscape-step").innerText(), /1 \/ 6/);
  assert.equal(await page.locator("#landscape-severity").isVisible(), false);
  const marks = () =>
    page
      .locator(".landscape-patient")
      .evaluateAll(
        (nodes) => nodes.filter((n) => n.style.opacity === "1").length,
      );
  assert.equal(await marks(), 2);
  await page.locator("#landscape-next").click();
  await page.locator("#landscape-severity").focus();
  await page.keyboard.press("End");
  assert.equal(await page.locator("#landscape-severity").inputValue(), "4");
  await page.locator("#landscape-next").click();
  assert.equal(await marks(), 10);
  assert.match(
    await page.locator("#landscape-slice").getAttribute("style"),
    /525px/,
  );
  await page.locator(".landscape").screenshot({
    path: "/tmp/landscape-unfolded-desktop.png",
    animations: "disabled",
  });
  await page.locator("#landscape-next").click();
  assert.equal(await marks(), 100);
  await page.locator("#landscape-next").click();
  assert.equal(await marks(), 50);
  assert.match(
    await page.locator("#landscape-result").innerText(),
    /\+1.2 points/,
  );
  await page.locator(".landscape").screenshot({
    path: "/tmp/landscape-pooled-desktop.png",
    animations: "disabled",
  });
  await page.locator("#landscape-selection").focus();
  await page.keyboard.press("Home");
  assert.match(
    await page.locator("#landscape-result").innerText(),
    /−2.0 points/,
  );
  await page.keyboard.press("End");
  await page.locator("#landscape-next").click();
  assert.equal(await marks(), 50);
  assert.match(
    await page.locator("#landscape-result").innerText(),
    /Same severity mix in both groups\n−2.0 points/,
  );
  await page.locator("#landscape-advanced summary").click();
  await page.locator("#landscape-prognosis").focus();
  await page.keyboard.press("Home");
  assert.match(
    await page.locator("#landscape-result").innerText(),
    /Pooled treated − untreated\n−2.0 points/,
  );
  await page.locator("#landscape-reset").click();
  assert.equal(await page.locator("#landscape-prognosis").inputValue(), "100");
  assert.equal(await page.locator("#landscape-severity").inputValue(), "2");
  assert.equal(await marks(), 2);
  await page.emulateMedia({ reducedMotion: "reduce" });
  assert.equal(
    await page
      .locator(".landscape-patient")
      .first()
      .evaluate((n) => getComputedStyle(n).transitionDuration),
    "0s",
  );
  await page.setViewportSize({ width: 390, height: 844 });
  for (let step = 0; step < 6; step++) {
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `overflow at step ${step}`,
    );
    if (step < 5) await page.locator("#landscape-next").click();
  }
  await page.locator(".landscape").screenshot({
    path: "/tmp/landscape-restored-mobile.png",
    animations: "disabled",
  });
  await page.emulateMedia({ colorScheme: "dark" });
  await page.locator(".landscape").screenshot({
    path: "/tmp/landscape-restored-dark.png",
    animations: "disabled",
  });
  await page
    .locator('nav[aria-label="Continue learning"] a[href="?lesson=ipw"]')
    .click();
  await page.locator("#reveal-ipw").waitFor();
  await page.goBack();
  await page.locator("#landscape-next").waitFor();
  assert.match(await page.locator("#landscape-step").innerText(), /1 \/ 6/);
  assert.deepEqual(errors, []);
  console.log(
    "Landscape: entry, six steps, population marks, reversal, pathway removal, reset, keyboard, reduced motion, mobile and return navigation passed.",
  );
} finally {
  await browser.close();
}
