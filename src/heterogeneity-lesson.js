import "./clipping-lesson.css";
import "./heterogeneity-lesson.css";
import icon from "./brand.svg?raw";
import { themeControl } from "./theme.js";
import {
  lessonNavigation,
  setupLessonNavigation,
} from "./lesson-navigation.js";
import {
  heterogeneitySample,
  heterogeneityTruth,
  heterogeneityEstimates,
} from "./heterogeneity-experiment.js";
import { effectComparison } from "./effect-comparison.js";

let seed = 4217;
let stage = 1;
let estimated = false;
document.title = "When treatment effects differ · Causal Sandbox";
document.querySelector("#app").innerHTML =
  `<div class="clipping-page heterogeneity-page"><main>
  <header><a class="brand" href="./">${icon}<span>Causal Sandbox</span></a>${themeControl()}</header>
  ${lessonNavigation({ currentOptional: "heterogeneity" })}
  <div class="eyebrow">Treatment effects · Target populations</div>
  <h1 tabindex="-1">When treatment effects differ</h1>
  <p class="lede">So far, we have averaged the treatment effect across everyone. But that average can hide differences between groups.</p>
  <section id="ate-step" class="experiment" aria-labelledby="ate-title">
    <h2 id="ate-title">1. ATE: What is the average effect across everyone?</h2>
    <p>In this population, the average treatment effect is 2 outcome units.</p>
    <div id="ate-result" class="average-result"></div>
    <button id="show-cate">What is the effect within a particular group? →</button>
  </section>
  <section id="cate-step" class="experiment" aria-labelledby="group-title" hidden>
    <h2 id="group-title" tabindex="-1">2. CATE: What is the effect within a particular group?</h2>
    <p>Here, the effect depends on baseline health, C. Each group contains 200 people.</p>
    <div id="group-effects" class="group-effects"></div>
    <p class="help">CATE is the conditional average treatment effect: the average effect among people with a given C. It does not generally tell us each person’s effect.</p>
    <p>Each group contributes half to the population average:</p>
    <p id="ate-arithmetic" aria-live="polite"></p>
    <button id="show-att">What is the effect among those treated? →</button>
  </section>
  <section id="att-step" class="experiment" aria-labelledby="att-title" hidden>
    <h2 id="att-title" tabindex="-1">3. ATT: What is the effect among those treated?</h2>
    <p>The ATT is the average treatment effect among people who received treatment: how their outcomes would differ if those same people received no treatment.</p>
    <div class="selection-results">
      <div class="control">
        <label for="selection"><b>Who receives treatment?</b></label>
        <input id="selection" type="range" min="0" max="1" step="0.1" value="0" aria-describedby="selection-help">
        <div class="ends"><span>Equal chances</span><span>More often C=1</span></div>
        <output id="selection-value" for="selection"></output>
        <p id="selection-help" class="help">Assignment is random within each C group. Move the slider to give more treatment places to C=1. Everyone’s potential outcomes stay fixed.</p>
      </div>
      <div id="att-result" class="average-result" aria-live="polite"></div>
    </div>
    <p id="target-note"></p>
    <label class="effect-switch"><input id="varying" type="checkbox" checked> Let the effect differ by C</label>
    <details id="prediction-check"><summary>Check your understanding</summary>
      <p>If treatment becomes more common at C=1, which effects change? What happens if you give both groups the same effect?</p>
      <details><summary>Show explanation</summary><p>CATE stays fixed because the group effects have not changed. ATE stays fixed because the population has not changed. ATT rises when more treated people come from the group with the larger effect. With a constant effect, all three targets coincide.</p></details>
    </details>
    <div class="actions"><button id="estimate">Estimate from observed outcomes</button><button id="redraw" hidden>Redraw sample</button></div>
    <section id="estimation" aria-labelledby="estimate-title" hidden>
      <h3 id="estimate-title" tabindex="-1">Estimates from observed outcomes</h3>
      <p>Fit an outcome model that allows the treatment effect to differ by C. Compare its two treatment predictions within each group, then average those differences over everyone or over those treated.</p>
      <div id="estimate-results" class="estimate-results" aria-live="polite"></div>
      <p class="help">Each estimate is compared with its own target’s truth in this sample. Redraw changes the people’s background outcomes and treatment assignment; group sizes and treatment counts stay fixed.</p>
    </section>
  </section>
  <details id="world-details"><summary>Equations and assumptions</summary>
    <p>The world is Y(a) = 1 + 1.5C + aτ(C) + ε, where C is 0 or 1 and ε is independent standard normal noise. With varying effects, τ(C) = 1 + 2C; otherwise τ(C) = 2. Effects are measured as differences in outcome units.</p>
    <p>CATE(c) = E[Y(1) − Y(0) | C=c]; ATE = E[Y(1) − Y(0)]; ATT = E[Y(1) − Y(0) | A=1]. In this simulation, effects are constant within each C group, so the displayed sample truths also equal the population targets for the displayed group proportions.</p>
    <p>We assign exactly 200 treatment places, randomly within each baseline group. The slider moves from 100 places in each group to 50 at C=0 and 150 at C=1. Fixing counts keeps the averaging arithmetic visible without sampling fluctuations in group proportions.</p>
    <p>For estimation, the model Y ~ 1 + A + C + A×C fits the four observed treatment-by-C means. The A×C term allows different treatment effects. Known potential outcomes never enter this fit.</p>
    <p>C is measured before treatment. Assignment within C is independent of potential outcomes, both treatments remain possible, treatment is well defined, and one person’s treatment does not affect another person’s outcome. These assumptions allow the observed comparisons within C to identify causal effects here.</p>
    <p>C can influence both treatment assignment and outcome; A influences outcome. Those familiar arrows allow varying effects, but do not specify their size. Random assignment with equal chances removes confounding while the effects can still differ.</p>
  </details>
  <div class="actions"><button id="restart">Restart chapter</button></div>
  <nav class="chapter-nav" aria-label="Continue learning"><a href="?lesson=outcome-regression">← Return to outcome regression</a><a href="?lesson=mediator">Continue: a mediator →</a><a href="?lesson=trimming">Explore trimming and the target population →</a></nav>
</main></div>`;
setupLessonNavigation();
const selection = document.querySelector("#selection");
const varying = document.querySelector("#varying");
const number = (value) => value.toFixed(2);

function update() {
  selection.style.setProperty("--fill", `${Number(selection.value) * 100}%`);
  const rows = heterogeneitySample({
    seed,
    selection: Number(selection.value),
    varying: varying.checked,
  });
  const truth = heterogeneityTruth(rows);
  const treatedCounts = [0, 1].map(
    (C) => rows.filter((row) => row.C === C && row.A).length,
  );
  document.querySelector("#group-effects").innerHTML =
    truth.cate
      .map((effect, C) => {
        const untreated = 1 + 1.5 * C;
        const treated = untreated + effect;
        const x = (value) => 25 + value * 47;
        return `<figure><figcaption>C=${C} · 200 people</figcaption>
      <svg viewBox="0 0 340 144" role="img" aria-label="C=${C}: population mean outcome without treatment ${untreated}, with treatment ${treated}; CATE ${effect} outcome units">
        <text x="${x(untreated)}" y="20" text-anchor="middle">${untreated.toFixed(1)}</text><text x="${x(treated)}" y="20" text-anchor="middle">${treated.toFixed(1)}</text>
        <path d="M${x(untreated)} 40H${x(treated)}" stroke="var(--text-secondary)" stroke-width="2"/>
        <circle cx="${x(untreated)}" cy="40" r="6" fill="var(--arm-0)"/>
        <path d="M${x(treated)} 33l7 13h-14Z" fill="var(--arm-1)"/>
        <text x="${(x(untreated) + x(treated)) / 2}" y="70" text-anchor="middle">+${number(effect)}</text>
        <path d="M25 90H307" stroke="var(--border-strong)"/>
        ${[0, 2, 4, 6].map((tick) => `<text x="${x(tick)}" y="109" text-anchor="middle">${tick}</text>`).join("")}
        <text x="166" y="137" text-anchor="middle">Population mean outcome</text>
      </svg><p class="group-cate">Known CATE: <strong>${number(effect)}</strong></p></figure>`;
      })
      .join("") +
    '<p class="plot-key"><span>● No treatment</span><span>▲ Treatment</span></p>';
  document.querySelector("#ate-result").innerHTML =
    `<span>Known ATE · everyone</span><strong>${number(truth.ate)}</strong>`;
  document.querySelector("#ate-arithmetic").textContent =
    `50% × ${number(truth.cate[0])} + 50% × ${number(truth.cate[1])} = ${number(truth.ate)}`;
  const shares = treatedCounts.map((count) => count / 2);
  document.querySelector("#selection-value").textContent =
    `Treated: ${treatedCounts[0]} of 200 at C=0; ${treatedCounts[1]} of 200 at C=1`;
  document.querySelector("#att-result").innerHTML =
    `<span>Known ATT · those treated</span><strong>${number(truth.att)}</strong><p>${shares[0]}% × ${number(truth.cate[0])} + ${shares[1]}% × ${number(truth.cate[1])} = ${number(truth.att)}</p><small>Of the 200 treated people, ${shares[1]}% have C=1.</small>`;
  document.querySelector("#target-note").textContent = !varying.checked
    ? "Both groups have effect 2. Changing who receives treatment leaves CATE, ATE, and ATT at 2."
    : Number(selection.value) === 0
      ? "Both groups have equal treatment chances. The treated group has the same mix of C as the population, so ATT equals ATE even though the group effects differ."
      : "More treated people now come from C=1, where the effect is larger. ATT exceeds ATE. Both are correct averages for their target populations.";
  if (estimated) {
    const estimates = heterogeneityEstimates(rows);
    document.querySelector("#estimate-results").innerHTML = [
      ["CATE · C=0", estimates.cate[0], truth.cate[0]],
      ["CATE · C=1", estimates.cate[1], truth.cate[1]],
      ["ATE · everyone", estimates.ate, truth.ate],
      ["ATT · those treated", estimates.att, truth.att],
    ]
      .map(([label, estimate, target]) => {
        const comparison = effectComparison(estimate, target);
        return `<div class="estimate-card" style="--error-tint: ${comparison.tint}%"><span>${label}</span><strong>${comparison.value}</strong><small>Truth ${number(target)} · ${comparison.difference}</small></div>`;
      })
      .join("");
  }
  document.querySelector("#cate-step").hidden = stage < 2;
  document.querySelector("#att-step").hidden = stage < 3;
  document.querySelector("#show-cate").hidden = stage >= 2;
  document.querySelector("#show-att").hidden = stage >= 3;
  document.querySelector("#estimate").hidden = estimated;
  document.querySelector("#estimation").hidden = !estimated;
  document.querySelector("#redraw").hidden = !estimated;
}
selection.addEventListener("input", update);
varying.addEventListener("change", update);
document.querySelector("#show-cate").addEventListener("click", () => {
  stage = 2;
  update();
  document.querySelector("#group-title").focus();
});
document.querySelector("#show-att").addEventListener("click", () => {
  stage = 3;
  update();
  document.querySelector("#att-title").focus();
});
document.querySelector("#estimate").addEventListener("click", () => {
  estimated = true;
  update();
  document.querySelector("#estimate-title").focus();
});
document.querySelector("#redraw").addEventListener("click", () => {
  seed++;
  update();
});
document.querySelector("#restart").addEventListener("click", () => {
  seed = 4217;
  stage = 1;
  estimated = false;
  selection.value = "0";
  varying.checked = true;
  document.querySelectorAll("main details").forEach((details) => {
    details.open = false;
  });
  update();
  document.querySelector("h1").focus();
});
update();
document.querySelector("h1").focus();
