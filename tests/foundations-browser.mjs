import { expect } from "@playwright/test";
import { launchBrowser, getAppUrl, stubGoatCounter } from "./browser-setup.mjs";

const browser = await launchBrowser();
try {
  for (const width of [320, 390, 430, 1280]) {
    const context = await browser.newContext({
      viewport: { width, height: width === 320 ? 700 : 844 },
      reducedMotion: "reduce",
      hasTouch: width < 500,
    });
    await stubGoatCounter(context);
    let page = await context.newPage();
    const home = getAppUrl();
    await page.goto(home);
    await page
      .getByRole("link", { name: "Start lesson 1 →", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Show this patient without treatment" })
      .click();
    await expect(page.locator("#trajectory-description")).toContainText(
      "individual treatment effect",
    );
    await expect(page.locator('[data-chapter="1"]')).toHaveAttribute(
      "aria-current",
      "step",
    );
    for (let scene = 1; scene < 3; scene++) {
      const next = page.locator("#trajectory-next");
      if (width < 500) await next.tap();
      else await next.click();
    }
    await page.goto(new URL("?lesson=what-if", home).href);
    await page.getByRole("link", { name: "Resume Foundations" }).click();
    await expect(page.locator('[data-chapter="3"]')).toHaveAttribute(
      "aria-current",
      "step",
    );
    await expect(
      page.getByRole("link", { name: "Resume Foundations" }),
    ).toHaveCount(0);
    await page
      .getByRole("button", { name: "Randomly assign treatment" })
      .click();
    const reassign = page.getByRole("button", {
      name: "Reassign the same patients",
    });
    for (let trial = 2; trial <= 4; trial++) await reassign.click();
    const checkRecent = async () => {
      await expect(page.locator("#trial-history [data-trial]")).toHaveText([
        "Trial 2: +16.72",
        "Trial 3: +13.30",
        "Trial 4: +4.95",
      ]);
      await expect(page.locator("#trial-history strong")).toHaveText(
        "Trial 4: +4.95",
      );
      await expect(page.locator("#trial-result")).toContainText(
        "Difference: +4.95 points",
      );
      await expect(page.locator("#trial-history")).toContainText(
        "Simulator truth: +12.00",
      );
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        ),
      ).toBe(false);
    };
    await checkRecent();
    const before = page.getByRole("radio", { name: /Change since day 4/ });
    await before.check();
    await expect(page.locator("#target-feedback")).toContainText("✗ Incorrect");
    await expect(page.locator("#opening-next-locked")).toBeVisible();
    await expect(page.locator("#opening-next-locked")).toBeDisabled();
    await page.reload();
    await expect(before).toBeChecked();
    await checkRecent();
    await page.getByRole("radio", { name: /Average outcome/ }).check();
    await expect(page.locator("#target-feedback")).toContainText(
      "Module 1 complete",
    );
    await expect(page.locator("#target-feedback")).toContainText("✓ Correct");
    await expect(page.locator("#opening-next")).toBeVisible();
    await expect(page.locator("#trial-result")).toContainText(
      "Average outcomes",
    );
    if (width === 390) {
      await page.goto(home);
      await page.locator(".intro-opening").click();
    } else {
      await page.getByRole("link", { name: /Continue to module 2/ }).click();
    }
    await expect(page).toHaveURL(/lesson=observed-difference/);
    await expect(page.locator(".sample-dot")).toHaveCount(100);
    await expect(page.locator(".pilot-truth")).toContainText("+12 points");
    await expect(page.locator(".pilot-effect-row.observed")).toContainText(
      "−2.93",
    );
    const slider = page.locator("#assignment");
    if (width < 500) {
      await slider.tap({ position: { x: 8, y: 22 } });
    } else {
      await slider.focus();
      await page.keyboard.press("Home");
    }
    await expect(page.locator(".pilot-effect-row.observed")).toContainText(
      "+12.00",
    );
    await page.getByRole("button", { name: /^Severity 9,/ }).click();
    await expect(page.locator(".pilot-effect-row.within")).toContainText(
      "Selected 10 of 100 · severity 9",
    );
    await page.goto(new URL("?lesson=foundations-capstone", home).href);
    await expect(page.locator("#course-activity h2")).toBeVisible();
    await page.close();
    page = await context.newPage();
    await page.goto(home);
    await expect(page.locator(".intro-opening")).toHaveText("Continue →");
    await page.locator(".intro-opening").click();
    await expect(page.locator("#assignment")).toHaveValue("0");
    await expect(page.locator('[data-severity="9"]')).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.locator("#assignment").focus();
    await page.keyboard.press("End");
    await expect(page.locator('[data-severity="9"] .arm-1')).toHaveCount(9);
    await expect(page.locator(".pilot-effect-row.observed")).toContainText(
      "−2.93",
    );
    await expect(page.locator(".pilot-effect-row.within")).toContainText(
      "+12.00",
    );
    const marker = page.locator(".within .outcome-marker.treated");
    const severePosition = await marker.evaluate((el) =>
      parseFloat(el.style.left),
    );
    await page.getByRole("button", { name: /^Severity 2,/ }).click();
    expect(
      await marker.evaluate((el) => parseFloat(el.style.left)),
    ).toBeGreaterThan(severePosition);
    await page.getByRole("button", { name: "Clear subset selection" }).click();
    await expect(page.locator(".pilot-effect-row.observed")).toContainText(
      "−2.93",
    );
    const overflows = () =>
      page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    expect(await overflows()).toBe(false);
    await page.getByRole("button", { name: /Test a larger sample/ }).click();
    await page.getByRole("button", { name: /Run 60/ }).click();
    await page.getByRole("button", { name: /Increase to/ }).click();
    await expect(page.locator(".pilot-repeats")).toHaveCount(2);
    await expect(page.locator("#patient-pilot")).toContainText(
      "Increasing the sample leaves the assignment rule in place.",
    );
    expect(await overflows()).toBe(false);
    const newExample = page.getByRole("button", { name: "Try a new example" });
    await newExample.click();
    await expect(page.locator("#patient-pilot")).toContainText(
      "Yet their average final score is lower",
    );
    await expect(page.locator("#patient-pilot textarea")).toHaveCount(0);
    expect(await overflows()).toBe(false);
    await page.getByRole("radio").first().check();
    await expect(page.locator("#answer-feedback")).toContainText("✗ Incorrect");
    await expect(
      page.getByRole("button", { name: "Finish this study" }),
    ).toBeDisabled();
    await page.getByRole("radio", { name: /tutored more/ }).check();
    await page.getByRole("button", { name: "Finish this study" }).click();
    await page.reload();
    await expect(page.locator("#patient-pilot textarea")).toHaveCount(0);
    expect(await overflows()).toBe(false);
    await page.locator("#pilot-onward").click();
    const tasks = [
      [
        "adjustment",
        [
          { graph: "C", choice: 1 },
          { choice: 1 },
          { graph: "C", choice: 0 },
          { graph: "none", choice: 2 },
        ],
      ],
      [
        "estimation",
        [
          { within: true },
          { standardize: true },
          { population: true },
          { predictions: true },
          { weight: true },
          {
            estimates: ["−0.13", "+12.00", "+12.00", "+12.00"],
            choice: 2,
          },
        ],
      ],
      [
        "trust",
        [
          { settings: [1, 2], choice: 1 },
          { frailty: true },
          { curve: true },
          { triage: true },
        ],
      ],
      [
        "capstone",
        [
          { choice: 1 },
          { graph: "C", choice: 2 },
          { choice: 1 },
          { number: 16 },
          { choice: 0 },
        ],
      ],
    ];
    for (const [module, steps] of tasks) {
      await expect(page).toHaveURL(new RegExp("lesson=foundations-" + module));
      for (const [index, task] of steps.entries()) {
        const panel = page.locator("#course-activity");
        if (module === "trust" && index === 0) {
          const result = panel.locator(".overlap-result");
          const slider = panel.getByRole("slider");
          const untreated = result.locator(".overlap-person.arm-0");
          const gap = result.locator(".overlap-gap strong").first();
          await expect(untreated).toHaveCount(50);
          await expect(result.locator(".density-line")).toHaveCount(2);
          const repeats = result.locator(".spread-draw");
          await expect(repeats).toHaveCount(80);
          const spread = () =>
            repeats.evaluateAll((dots) => {
              const xs = dots.map((dot) => Number(dot.getAttribute("cx")));
              return Math.max(...xs) - Math.min(...xs);
            });
          const baselineSpread = await spread();
          await expect(result.locator(".ps-overlap strong")).toHaveText("100%");
          await expect(result.locator(".overlap-people")).toBeHidden();
          await result.locator(".support-patient-detail summary").click();
          const initial = await gap.innerText();
          await slider.focus();
          await page.keyboard.press("End");
          await page.keyboard.press("ArrowLeft");
          await expect(untreated).toHaveCount(1);
          await expect(result.locator(".overlap-people")).toBeVisible();
          expect(await spread()).toBeGreaterThan(baselineSpread);
          const lastGap = await gap.innerText();
          expect(lastGap).not.toBe(initial);
          await page.keyboard.press("ArrowRight");
          await expect(result.locator(".density-line")).toHaveCount(2);
          await expect(result).toContainText("8 of 10 severity groups");
          await expect(result.locator(".support-estimates h3")).toContainText(
            "unavailable",
          );
          await expect(result.locator(".ps-overlap strong")).toHaveText("44%");
          await expect(untreated).toHaveCount(0);
          await expect(gap).toHaveText("Unavailable");
          await expect(result).toContainText("No untreated patients");
          await expect(result.locator(".overlap-gap")).toContainText(
            "True effect +12",
          );
          await page.reload();
          await expect(slider).toHaveValue("100");
          await slider.focus();
          await page.keyboard.press("ArrowLeft");
          await expect(gap).toHaveText(lastGap);
          expect(await overflows()).toBe(false);
          await panel.locator("[data-next-activity]").click();
          continue;
        }
        if (module === "adjustment") {
          const note = panel.locator(".adjustment-explanation");
          await expect(note.locator("p")).toBeHidden();
          await note.locator("summary").focus();
          await page.keyboard.press("Enter");
          await expect(note.locator("p")).toBeVisible();
        }
        if (module === "adjustment" && task.graph) {
          const output = panel.locator(".adjustment-bar strong").first();
          const toggle = (id) =>
            panel.locator(`[data-adjust-node="${id}"]`).click();
          if (index === 3) {
            await expect(output).toHaveText("+12.00");
            await toggle("K");
            await expect(panel.locator(".adjustment-summary")).toContainText(
              "75 of 100",
            );
            await expect(output).not.toHaveText("+12.00");
            await toggle("K");
          } else {
            await expect(output).toHaveText("−2.93");
            await toggle("C");
            await expect(output).toHaveText("+12.00");
            if (index === 2) {
              await toggle("M");
              await expect(output).toHaveText("+6.00");
              await page.reload();
              await expect(output).toHaveText("+6.00");
            }
          }
          expect(await overflows()).toBe(false);
          await panel.locator("[data-next-activity]").click();
          continue;
        }
        if (task.curve) {
          const gaps = panel.locator(".course-fit line");
          await expect(panel.getByRole("slider")).toHaveCount(0);
          const curve = panel.getByRole("button", {
            name: "Curve",
            exact: true,
          });
          const estimates = panel.locator(".fit-estimate strong");
          const dots = panel.locator(".course-fit circle");
          const coordinates = () =>
            dots.evaluateAll((nodes) =>
              nodes.map((node) => node.getAttribute("cy")),
            );
          const original = await coordinates();
          expect(original).toHaveLength(10);
          await expect(estimates).toHaveText(["+5.8", "+12.0"]);
          await expect(gaps).toHaveCount(10);
          await expect(gaps.first()).toHaveCSS("stroke-dasharray", "3px, 2px");
          await expect(panel.locator(".course-fit svg text")).toHaveText([
            "0",
            "20",
            "40",
            "60",
            "80",
          ]);
          await curve.click();
          expect(await coordinates()).toEqual(original);
          await expect(estimates).toHaveText(["+12.0", "+12.0"]);
          await expect(gaps).toHaveCount(0);
          await page.reload();
          await expect(gaps).toHaveCount(0);
          await expect(curve).toHaveAttribute("aria-pressed", "true");
          await panel
            .getByRole("button", { name: "Straight line" })
            .press("Space");
          await expect(gaps).toHaveCount(10);
          await expect(estimates).toHaveText(["+5.8", "+12.0"]);
          await panel.locator(".adjustment-explanation summary").click();
          expect(await overflows()).toBe(false);
          await panel.locator("[data-next-activity]").click();
          continue;
        }
        if (task.triage) {
          const next = panel.locator("[data-next-activity]");
          const status = panel.locator(".review-result");
          const tab = (id) => panel.locator(`[data-review="${id}"]`);
          const curve = panel.locator('[data-fit="1"]');
          const estimates = panel.locator(".fit-estimate strong");
          await expect(next).toBeDisabled();
          await expect(panel).not.toContainText("True effect");
          await expect(estimates).toHaveText(["+5.8"]);
          await expect(panel.locator(".course-fit line")).toHaveCount(10);
          await tab("assignment").click();
          await expect(status).toContainText("0 of 3");
          await panel.locator("[data-protocol] summary").press("Enter");
          await expect(status).toContainText("1 of 3");
          expect(await overflows()).toBe(false);
          await tab("fit").click();
          if (width < 500) await curve.tap();
          else await curve.press("Space");
          await expect(panel.locator(".course-fit line")).toHaveCount(0);
          await expect(estimates).toHaveText(["+5.8", "+12.0"]);
          await page.reload();
          await expect(curve).toHaveAttribute("aria-pressed", "true");
          await expect(panel.locator("#review-fit")).toContainText(
            "Both models adjust for severity",
          );
          await expect(status).toContainText("2 of 3");
          await expect(next).toBeDisabled();
          await panel.locator("[data-back]").click();
          await expect(panel.locator('[data-fit="0"]')).toHaveAttribute(
            "aria-pressed",
            "true",
          );
          await next.click();
          await expect(curve).toHaveAttribute("aria-pressed", "true");
          await tab("overlap").click();
          await expect(
            panel.locator("#review-overlap .sample-dot"),
          ).toHaveCount(100);
          await expect(
            panel.locator(
              "#review-overlap .arm-0 .sample-columns > div:last-child i",
            ),
          ).toHaveCount(2);
          await expect(status.locator("h3")).toContainText(
            "the wrong model can bias the estimate",
          );
          expect(await overflows()).toBe(false);
          await tab("assignment").click();
          await expect(
            panel.locator("[data-protocol] blockquote"),
          ).toBeVisible();
          await tab("fit").click();
          await panel.locator('[data-fit="0"]').click();
          await expect(estimates).toHaveText(["+5.8", "+12.0"]);
          expect(await overflows()).toBe(false);
          await next.click();
          await expect(panel).toContainText(
            "Even with the right causal assumptions",
          );
          await panel.locator("[data-back]").click();
          await expect(status).toContainText(
            "underestimated the treatment benefit",
          );
          await next.click();
          continue;
        }
        if (task.frailty) {
          const reveal = panel.getByRole("checkbox", {
            name: "Reveal frailty",
          });
          const adjust = panel.getByRole("checkbox", {
            name: "Adjust for frailty",
          });
          const estimates = panel.locator(".frailty-result strong");
          const dots = panel.locator(".frailty-grid .sample-dot");
          await expect(dots).toHaveCount(100);
          await expect(adjust).toBeDisabled();
          await expect(estimates).toHaveText(["0", "+12"]);
          await reveal.press("Space");
          await expect(panel.locator(".frailty-label span")).toHaveText([
            "80% frail",
            "20% frail",
          ]);
          await expect(panel.locator(".revealed .arm-1 .frail")).toHaveCount(
            40,
          );
          await expect(panel.locator(".revealed .arm-0 .frail")).toHaveCount(
            10,
          );
          await expect(estimates).toHaveText(["0", "+12"]);
          await adjust.check();
          await expect(estimates).toHaveText(["+12", "+12"]);
          await page.reload();
          await expect(adjust).toBeChecked();
          await expect(reveal).toBeChecked();
          await panel.locator(".adjustment-explanation summary").click();
          expect(await overflows()).toBe(false);
          await reveal.uncheck();
          await expect(adjust).toBeDisabled();
          await expect(adjust).not.toBeChecked();
          await expect(estimates).toHaveText(["0", "+12"]);
          await panel.locator("[data-next-activity]").click();
          continue;
        }
        if (task.population) {
          const slider = panel.locator("#population-slider");
          const toggle = panel.locator("#population-benefit");
          const means = panel.locator(".population-means > strong");
          const benefit = panel.locator(".outcome-gap-bracket strong");
          await expect(panel.getByRole("spinbutton")).toHaveCount(0);
          await expect(means).toHaveText(["66", "54"]);
          await slider.press("Home");
          await expect(means).toHaveText(["74.8", "62.8"]);
          await expect(benefit).toHaveText("+12");
          await toggle.check();
          await expect(benefit).toHaveText("+8.7");
          await slider.press("End");
          await expect(benefit).toHaveText("+15.3");
          await expect(means).toHaveText(["60.5", "45.2"]);
          await page.reload();
          await expect(toggle).toBeChecked();
          await expect(slider).toHaveValue("10");
          await panel.locator(".adjustment-explanation summary").click();
          const chart = panel.locator(".benefit-chart svg");
          await expect(chart).toBeVisible();
          await expect(chart).toHaveAccessibleName(
            /Original study: .12.*Second simulation: .3.*.21/,
          );
          expect(await overflows()).toBe(false);
          await panel.locator("[data-next-activity]").click();
          await expect(panel.locator(".prediction-plot")).toHaveCount(2);
          await panel.locator("[data-back]").click();
          await expect(benefit).toHaveText("+15.3");
          await panel.locator("[data-next-activity]").click();
          continue;
        }
        if (task.within) {
          await expect(panel.getByRole("radio")).toHaveCount(0);
          const slider = panel.locator("#inspect-severity");
          const bins = panel.locator(".mix-column");
          await expect(bins).toHaveCount(10);
          await expect(panel.locator(".severity-share")).toHaveText([
            "9/50 = 18%",
            "1/50 = 2%",
          ]);
          await bins.nth(4).click();
          await expect(slider).toHaveValue("4");
          await slider.press("Home");
          await expect(bins.first()).toHaveAttribute("aria-pressed", "true");
          await expect(panel.locator(".severity-share")).toHaveText([
            "1/50 = 2%",
            "9/50 = 18%",
          ]);
          const track = await slider.boundingBox();
          for (const i of [0, 4, 9]) {
            const bin = await bins.nth(i).boundingBox();
            expect(
              Math.abs(
                bin.x +
                  bin.width / 2 -
                  (track.x + 6 + ((track.width - 12) * i) / 9),
              ),
            ).toBeLessThan(2);
          }
          const heights = await bins
            .first()
            .locator("i")
            .evaluateAll((bars) =>
              bars.map((bar) => bar.getBoundingClientRect().height),
            );
          expect(heights[1] / heights[0]).toBeCloseTo(9, 0);
          await expect(bins.first()).toHaveAttribute(
            "aria-label",
            "Severity 0, 1 treated, 9 untreated",
          );
          await expect(
            panel.getByRole("img", { name: "Average outcome: 90" }),
          ).toBeVisible();
          await slider.press("End");
          await expect(bins.last()).toHaveAttribute("aria-pressed", "true");
          await expect(bins.last()).toHaveAttribute(
            "aria-label",
            "Severity 9, 9 treated, 1 untreated",
          );
          await expect(
            panel.getByRole("img", { name: "Average outcome: 42" }),
          ).toBeVisible();
          await expect(panel.locator(".overall-gap-callout strong")).toHaveText(
            "−2.93",
          );
          await expect(panel.locator(".outcome-gap-bracket")).toHaveText("+12");
          expect(await overflows()).toBe(false);
          await panel.locator("[data-next-activity]").click();
          continue;
        }
        if (task.weight || task.standardize) {
          const toggle = panel.getByRole("checkbox");
          const estimate = panel.locator(".adjustment-bar strong").first();
          await expect(estimate).toHaveText(task.weight ? "−0.13" : "−2.93");
          const slider = panel.locator("#mix-slider");
          if (task.standardize) {
            const legend = panel.locator(".severity-mix figcaption span");
            expect((await legend.first().boundingBox()).y).toBe(
              (await legend.last().boundingBox()).y,
            );
            const severity = panel.locator("#inspect-severity");
            const shares = panel.locator(".severity-share");
            await panel.locator(".adjustment-explanation summary").click();
            await expect(panel.locator("[data-mix-example]")).toContainText(
              "18% × 42 = 7.56",
            );
            await expect(shares).toHaveText(["18%", "2%"]);
            await severity.press("Home");
            await panel.locator("[data-back]").click();
            await expect(severity).toHaveValue("0");
            await severity.press("ArrowRight");
            await panel.locator("[data-next-activity]").click();
            await expect(severity).toHaveValue("1");
            await severity.press("End");
            await slider.focus();
            await page.keyboard.press("ArrowRight");
            await expect(estimate).toHaveText("−2.19");
            await expect(shares).toHaveText(["17.6%", "2.4%"]);
            await expect(panel).not.toContainText(
              "randomized controlled trial",
            );
            await page.keyboard.press("End");
          } else {
            await expect(panel.locator(".weight-label strong")).toHaveText([
              "18%",
              "2%",
            ]);
            await toggle.focus();
            await page.keyboard.press("Space");
          }
          await expect(estimate).toHaveText("+12.00");
          if (task.standardize) {
            await expect(panel).toContainText("randomized controlled trial");
            await expect(panel).toContainText("Nobody switches treatment.");
            await panel.locator(".adjustment-explanation summary").click();
            const calculation = panel.locator("[data-mix-example]");
            await expect(calculation).toBeVisible();
            await expect(calculation).toContainText("10% × 42 = 4.2");
            await expect(
              panel.locator(".adjustment-explanation"),
            ).toContainText("Average = Σ");
            await expect(
              panel.locator(".adjustment-explanation input"),
            ).toHaveCount(0);
            await slider.press("Home");
            await expect(calculation).toContainText("18% × 42 = 7.56");
            await slider.press("End");
            await expect(panel.locator(".severity-share")).toHaveText([
              "10%",
              "10%",
            ]);
            await expect(
              panel.getByRole("img", { name: "Average outcome: 42" }),
            ).toBeVisible();
            await panel.locator("#inspect-severity").press("Home");
            await expect(calculation).toContainText("10% × 90 = 9");
            await expect(panel.locator(".mix-column").first()).toHaveAttribute(
              "aria-label",
              "Severity 0, 10% treated, 10% untreated",
            );
            await expect(
              panel.getByRole("img", { name: "Average outcome: 90" }),
            ).toBeVisible();
          } else {
            await expect(panel.locator(".weight-patients")).toContainText(
              "1 untreated · weight 10",
            );
            await expect(panel.locator(".weight-label strong")).toHaveText([
              "10%",
              "10%",
            ]);
            const tracks = panel.locator(".weight-track");
            await expect(tracks.first().locator("i")).toHaveCount(9);
            await expect(tracks.last().locator("i")).toHaveCount(1);
            for (const track of await tracks.all()) {
              const fraction = await track.evaluate(
                (el) =>
                  Array.from(el.children).reduce(
                    (sum, block) => sum + block.getBoundingClientRect().width,
                    0,
                  ) / el.getBoundingClientRect().width,
              );
              expect(fraction).toBeCloseTo(0.5, 2);
            }
          }
          expect(await overflows()).toBe(false);
          await page.reload();
          if (task.standardize) {
            await expect(slider).toHaveValue("100");
            await slider.focus();
            await page.keyboard.press("Home");
          } else {
            await expect(toggle).toBeChecked();
            await toggle.uncheck();
          }
          if (task.standardize) {
            await expect(panel.locator("#inspect-severity")).toHaveValue("0");
            await expect(panel.locator(".mix-column").first()).toHaveAttribute(
              "aria-label",
              "Severity 0, 2% treated, 18% untreated",
            );
          }
          await expect(estimate).toHaveText(task.weight ? "−0.13" : "−2.93");
          await panel.locator("[data-next-activity]").click();
          continue;
        }
        if (task.estimates) {
          await expect(panel.locator(".course-estimates strong")).toHaveText(
            task.estimates,
          );
          const marks = panel.locator(".course-estimates .adjustment-bar i");
          const positions = await marks.evaluateAll((items) =>
            items.map((el) => [el.style.left, el.style.width]),
          );
          expect(positions[0][0]).not.toBe("50%");
          for (const position of positions.slice(1))
            expect(position).toEqual(["50%", "30%"]);
        }
        if (task.predictions) {
          const plots = panel.locator(".prediction-plot");
          const contrast = panel.locator("[data-contrast]");
          await expect(panel.locator("#course-setting")).toHaveCount(0);
          await expect(plots.locator(".observed-score")).toHaveCount(10);
          await expect(plots.locator(".fitted-score")).toHaveCount(20);
          await expect(contrast).toContainText("57.7 − 40.7 = +17 points");
          const first = plots.first().locator('[data-patient="0"]');
          if (width < 500) await first.tap();
          else await first.click();
          await expect(contrast).toContainText("81 − 78 = +3 points");
          await expect(
            plots.locator('[data-patient="0"][aria-pressed="true"]'),
          ).toHaveCount(2);
          await first.press("ArrowRight");
          await expect(contrast).toContainText("+5 points");
          await page.keyboard.press("End");
          await expect(contrast).toContainText("51 − 30 = +21 points");
          await expect(panel).toContainText("66 − 54 = +12 points");
          await page.reload();
          await expect(contrast).toContainText("+21 points");
          await plots.last().locator('[data-patient="4"]').click();
          await expect(contrast).toContainText("+11 points");
          await panel.locator(".prediction-view summary").click();
          await expect(panel).toContainText("adequate adjustment");
          expect(await overflows()).toBe(false);
          await panel.locator("[data-back]").click();
          await panel.locator("[data-next-activity]").click();
          await expect(contrast).toContainText("+11 points");
          await panel.locator("[data-next-activity]").click();
          continue;
        }
        if (task.graph === "none")
          await panel
            .getByLabel("No adjustment needed", { exact: true })
            .check();
        else if (task.graph)
          await panel
            .locator('[data-adjust-node="' + task.graph + '"]')
            .click();
        if (task.choice !== undefined)
          await panel.locator("input[name=reason]").nth(task.choice).check();
        else await panel.getByRole("spinbutton").fill(String(task.number));
        await expect(panel.locator("textarea")).toHaveCount(0);
        if (module === "capstone" && index === 4) {
          await page.goto(home);
          await page.locator(".intro-opening").click();
          await expect(
            panel.locator("input[name=reason]").nth(task.choice),
          ).toBeChecked();
          await expect(panel.locator(".sample-note").first()).toContainText(
            "Activity 5 of 5",
          );
        }
        if (module === "capstone") {
          await expect(panel.locator("#course-feedback")).toBeEmpty();
          await panel.getByRole("button", { name: "Save decision" }).click();
          if (index === steps.length - 1)
            await expect(panel.locator("h2")).toHaveText("Commit your study");
          else {
            await expect(panel.locator(".sample-note").first()).toContainText(
              `Activity ${index + 2} of 5`,
            );
            await expect(panel.locator("#course-feedback")).toBeEmpty();
          }
          expect(await overflows()).toBe(false);
          continue;
        }
        await panel.getByRole("button", { name: "Check my decision" }).click();
        await expect(panel.locator("#course-feedback")).not.toBeEmpty();
        expect(await overflows()).toBe(false);
        await panel
          .getByRole("button", {
            name:
              index === steps.length - 1 ? "Finish module" : "Next activity",
          })
          .click();
      }
      if (module === "estimation")
        await expect(page.locator("#course-activity")).toContainText(
          "which comparison disappears",
        );
      if (module !== "capstone")
        await page.locator("#course-activity a.primary").click();
    }
    const review = page.locator("#course-activity");
    await expect(review).not.toContainText("modules completed");
    await review.getByRole("button", { name: "Commit my study" }).click();
    const checkReview = async () => {
      await expect(
        page.getByRole("heading", { name: "Your final study" }),
      ).toBeVisible();
      await expect(review).toContainText("6 of 6 modules completed");
      await expect(review).toContainText(
        "4 of 5 decisions correct on first submission",
      );
      await expect(review).toContainText(
        "Incorrect. Your answer: Only 20 experienced applicants",
      );
      await expect(review).toContainText(
        "Correct answer: Both offer choices occur in each experience group",
      );
      await expect(review).toContainText(
        "Correct. Your answer: Adjust for prior work experience.",
      );
      await expect(review).toContainText(
        "Correct. Your answer: 16 percentage points",
      );
      await expect(review).toContainText(
        "Standardized estimate: 16 percentage points",
      );
      await expect(review).toContainText(
        "Simulator truth: 16 percentage points",
      );
      await expect(review).not.toContainText(/undefined|null|NaN/);
      expect(await overflows()).toBe(false);
    };
    await checkReview();
    await page.reload();
    await checkReview();
    await review.getByRole("button", { name: "Review last activity" }).click();
    await expect(review.locator("#course-feedback")).not.toBeEmpty();
    await review.getByRole("button", { name: "Finish module" }).click();
    await checkReview();
    if (width === 1280) {
      await page.evaluate(() => {
        const key = "causal-sandbox-foundations-v1";
        const saved = JSON.parse(localStorage.getItem(key));
        const capstone = saved.activities.capstone;
        delete capstone.records.support;
        delete capstone.committed;
        localStorage.setItem(key, JSON.stringify(saved));
      });
      await page.reload();
      await expect(review).toContainText(
        "Check who received each choiceNot attempted.",
      );
      await expect(review).toContainText(
        "4 of 5 decisions correct on first submission",
      );
      await expect(review).not.toContainText(/undefined|null|NaN/);
    }
    await page.goto(home);
    await page.locator(".intro-opening").click();
    await expect(
      page.getByRole("heading", { name: "Your final study" }),
    ).toBeVisible();
    await context.close();
  }
} finally {
  await browser.close();
}
