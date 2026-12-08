import {
  launchBrowser,
  getAppUrl,
  collectPageErrors,
} from "./browser-setup.mjs";
import { expect } from "@playwright/test";
import assert from "node:assert/strict";
import { searchEntries } from "../src/search-index.js";

const browser = await launchBrowser();
const url = getAppUrl();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
  });
  const errors = [];
  collectPageErrors(page, errors);
  const open = page.getByRole("button", { name: "Search", exact: true });
  const dialog = page.getByRole("dialog", { name: "Search topics" });
  const input = page.getByRole("searchbox", {
    name: "Find a lesson or concept",
  });
  const links = page.locator("#search-results a");
  await page.goto(url);
  await open.click();
  await expect(input).toBeFocused();
  await expect(links).toHaveCount(0);
  await input.fill("extreme weights");
  await expect(links.first()).toContainText("Clipping and extreme weights");
  await page.keyboard.press("ArrowDown");
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(links.nth(1)).toBeFocused();
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(input).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(open).toBeFocused();
  await open.press("Enter");
  await expect(input).toHaveValue("extreme weights");
  await page.getByRole("button", { name: "Close search" }).focus();
  await page.keyboard.press("Shift+Tab");
  await expect(links.last()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Close search" }),
  ).toBeFocused();
  await input.fill("<img src=x onerror=alert(1)>");
  await expect(page.locator(".search-status")).toContainText(
    "No matching topics",
  );
  await expect(dialog.locator("img, script")).toHaveCount(0);
  await input.fill("AIPW");
  await input.press("Enter");
  await expect(page).toHaveURL(`${url}glossary/#aipw`);
  await expect(page.locator("#aipw")).toBeInViewport();
  await open.click();
  await input.fill("exchangeability");
  await links.first().click();
  await expect(dialog).not.toBeVisible();
  await expect(page.locator("#exchangeability")).toBeInViewport();

  // Search survives the guided lesson renderer replacing the header and Contents.
  await page.goto(url);
  await page.getByRole("link", { name: "Learn", exact: true }).click();
  await page.getByRole("button", { name: "Contents", exact: true }).click();
  await page.locator(".lesson-nav .topic-menu summary").click();
  await page.getByRole("link", { name: "A common cause", exact: true }).click();
  await open.click();
  await expect(input).toBeFocused();
  await expect(page.locator("#lesson-menu")).not.toBeVisible();
  await input.fill("extreme weights");
  await links.first().click();
  await expect(page).toHaveURL(`${url}propensity-score-clipping-trimming/`);

  for (const path of [
    "?lesson=assumptions",
    "?sandbox",
    "?sandbox=graph-lab",
    "methodology/",
    "confounding/",
    "glossary/",
  ]) {
    await page.goto(url + path);
    await open.click();
    await expect(input).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(open).toBeFocused();
  }

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(url + "?lesson=topics");
    const experiments = page.getByRole("region", {
      name: "Experiments to try",
    });
    await expect(experiments).toBeVisible();
    await expect(
      experiments.getByRole("link", {
        name: "When causal paths cancel",
        exact: false,
      }),
    ).toBeVisible();
    await page.screenshot({
      path: `/tmp/experiment-topics-${width}.png`,
      fullPage: true,
    });
    await experiments
      .getByRole("link", {
        name: "Repeated studies: sampling variation",
        exact: false,
      })
      .click();
    await expect(page.locator("#repeated-studies")).toHaveAttribute("open", "");
    await expect(page.locator("#repeated-studies > summary")).toBeFocused();
    await expect(page.locator(".lesson-prediction")).toHaveCount(0);
    await page
      .getByRole("button", { name: "Repeat study", exact: true })
      .click();
    await expect(page.locator("#sampling-values tr")).toHaveCount(2);
    await open.click();
    await input.fill("repeated studies bias");
    await input.press("Enter");
    await expect(page).toHaveURL(url + "?lesson=confounding#repeated-studies");
    await expect(page.locator("#repeat-study")).toBeVisible();
    await open.click();
    await input.fill("paths cancel");
    await input.press("Enter");
    await expect(page.locator("#cancel")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expect(page.locator("#z-total")).toHaveText("0.000");
    await open.click();
    await input.fill("bias amplification");
    await input.press("Enter");
    await expect(page).toHaveURL(url + "?lesson=instrument-hidden-confounding");
    await expect(page.locator("#hidden-strength")).toBeVisible();
    await open.click();
    await input.fill("Both models are too simple");
    await input.press("Enter");
    await expect(page.locator("#scenario-select")).toHaveValue("both-models");
    await open.click();
    await input.fill("P K R pretreatment collider");
    await input.press("Enter");
    await expect(page.locator("#lab-preset")).toHaveValue("pkr");
    await page.goto(url + "?lesson=randomization");
    await expect(page.locator(".lesson-prediction")).toBeVisible();
    await expect(page.locator("#repeated-studies")).not.toBeVisible();
  }

  // Verify all index destinations, including client-rendered glossary fragments.
  for (const href of new Set(
    searchEntries.map(({ href }) => href.split("#")[0]),
  )) {
    const response = await page.goto(url + href);
    assert.ok(response.ok(), href);
    await expect(page.locator("h1").first()).toBeVisible();
  }
  await page.goto(`${url}glossary/`);
  for (const { href } of searchEntries.filter(
    ({ type }) => type === "Glossary",
  )) {
    await expect(page.locator(`[id="${href.split("#")[1]}"]`)).toHaveCount(1);
  }

  for (const path of [
    "?lesson=introduction",
    "?lesson=randomization",
    "?sandbox",
    "?sandbox=graph-lab",
    "methodology/",
  ]) {
    await page.goto(url + path);
    for (const theme of ["light", "dark"]) {
      await page
        .getByRole("switch", { name: "Dark mode" })
        .setChecked(theme === "dark");
      for (const width of [1280, 390, 320]) {
        await page.setViewportSize({ width, height: 800 });
        const trigger = await open.boundingBox();
        assert.ok(trigger.x >= 0 && trigger.x + trigger.width <= width);
        const contents = page.getByRole("button", {
          name: "Contents",
          exact: true,
        });
        if (await contents.count()) {
          const box = await contents.boundingBox();
          assert.ok(
            box.x + box.width <= trigger.x ||
              trigger.x + trigger.width <= box.x ||
              box.y + box.height <= trigger.y ||
              trigger.y + trigger.height <= box.y,
            "Search and Contents must not overlap",
          );
        }
        if (path === "?lesson=randomization" && theme === "light") {
          await page.screenshot({
            path: `/tmp/causal-search-trigger-${width}.png`,
          });
        }
        await open.click();
        await input.fill("weights");
        const box = await dialog.boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width);
        assert.ok(box.y >= 0 && box.y + box.height <= 800);
        assert.ok(
          await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
        );
        if (path === "?lesson=randomization") {
          await page.screenshot({
            path: `/tmp/causal-search-${theme}-${width}.png`,
          });
        }
        await page.keyboard.press("Escape");
      }
    }
  }
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 700 },
    isMobile: true,
    hasTouch: true,
  });
  await mobile.goto(url);
  await mobile.getByRole("button", { name: "Search", exact: true }).tap();
  await expect(mobile.getByRole("dialog")).toBeVisible();
  await mobile.getByRole("button", { name: "Close search" }).tap();
  await expect(mobile.getByRole("dialog")).not.toBeVisible();
  assert.deepEqual(errors, []);
  console.log(
    "Search ranking, navigation, anchors, keyboard, focus, themes, mobile and touch checks passed.",
  );
} finally {
  await browser.close();
}
