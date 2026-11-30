import "./instrument-lesson.css";
import "./confounding-landscape.css";
import { themeControl } from "./theme.js";
import icon from "./brand.svg?raw";
import {
  lessonNavigation,
  setupLessonNavigation,
} from "./lesson-navigation.js";
import {
  landscapePopulation,
  landscapeSummary,
} from "./confounding-landscape-model.js";

const steps = [
  [
    "One profile, two possible outcomes",
    "Treatment lowers this person's symptom burden by 2 points. Only the solid mark is observed. The dashed mark is the alternative outcome supplied by this fictional model.",
    "Introduce severity →",
  ],
  [
    "Move through nearby patient profiles",
    "Move the severity slider. Each position represents a different baseline profile. Both possible outcomes worsen with severity; the treatment benefit stays the same.",
    "Unfold the severity axis →",
  ],
  [
    "Every slider position is now a slice",
    "The highlighted slice is the profile you selected. Across all five severity levels, treatment lowers symptom burden by the same 2 points.",
    "Reveal who receives treatment →",
  ],
  [
    "More severe patients are treated more often",
    "Each slice now contains 10 people. Solid marks show what they received; dashed marks show their alternative outcomes. What will happen if we compare the two treatment groups without severity?",
    "Hide alternatives and pool patients →",
  ],
  [
    "Compare the observed treatment groups",
    "The same observed outcomes are now grouped only by treatment. More severe patients contribute more often to the treated average. No patient's outcome changed when we pooled them.",
    "Restore the severity slices →",
  ],
  [
    "Compare like with like",
    "Within every slice, treated patients do better. Give each severity level the same 20% share in both averages: the comparison recovers the treatment benefit.",
    "Replay the explanation",
  ],
];
const initial = { step: 0, severity: 2, selection: 1, prognosis: 1 };
let state = { ...initial };
const el = (id) => document.getElementById(id);
const number = (v) => v.toFixed(1);
const signed = (v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${number(Math.abs(v))}`;
document.title = "Confounding landscape — Causal Sandbox";
const x = (severity) => 95 + severity * 120;
const y = (outcome) => 305 - outcome * 24;

document.querySelector("#app").innerHTML =
  `<div class="instrument-page landscape-page">
  <header><a class="brand" href="./">${icon}<span>Causal Sandbox</span></a>${themeControl()}</header>
  <main>
    ${lessonNavigation({ currentOptional: "confounding-landscape" })}
    <p class="eyebrow">OPTIONAL · FOUNDATIONS</p>
    <h1>How can a helpful treatment look harmful?</h1>
    <p class="intro">Follow one comparison from a patient profile to a whole population.</p>
    <section class="panel landscape" aria-labelledby="landscape-heading">
      <div class="landscape-progress"><span id="landscape-step"></span><div aria-hidden="true">${steps.map((_, i) => `<span data-progress="${i}"></span>`).join("")}</div><button id="landscape-reset">Restart</button></div>
      <div class="landscape-narrative"><h2 id="landscape-heading" tabindex="-1"></h2><p id="landscape-copy"></p></div>
      <div class="landscape-legend"><span class="landscape-arm0">● Untreated</span><span class="landscape-arm1">▲ Treated</span><span id="landscape-observability">Solid: observed · dashed: counterfactual</span></div>
      <div class="landscape-figure">
        <svg id="landscape-chart" viewBox="0 0 650 365" role="img" aria-labelledby="landscape-chart-title landscape-chart-desc">
          <title id="landscape-chart-title">Symptom burden by severity</title><desc id="landscape-chart-desc"></desc>
          <text x="36" y="19" class="landscape-axis-title">Symptom burden · lower is better</text>
          ${[0, 2, 4, 6, 8, 10].map((v) => `<path class="landscape-grid" d="M36 ${y(v)}H620"/><text x="27" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("")}
          <rect id="landscape-slice" x="0" y="38" width="100" height="277" rx="8"/>
          <g id="landscape-severity-axis">${[0, 1, 2, 3, 4].map((c) => `<text x="${x(c)}" y="333" text-anchor="middle">${c}</text>`).join("")}<text x="335" y="357" text-anchor="middle">Baseline severity (C): low → high</text></g>
          <g id="landscape-single-axis"><text x="335" y="340" text-anchor="middle"></text></g>
          <g id="landscape-pooled-axis"><text x="190" y="340" text-anchor="middle">Untreated</text><text x="480" y="340" text-anchor="middle">Treated</text></g>
          <g id="landscape-patients">${landscapePopulation()
            .map((p) =>
              [0, 1]
                .map(
                  (a) =>
                    `<g data-person="${p.id}" data-arm="${a}" class="landscape-patient landscape-arm${a}">${a ? '<path d="M0 -4L3.5 3H-3.5Z"/>' : '<circle r="3"/>'}</g>`,
                )
                .join(""),
            )
            .join("")}</g>
          <g id="landscape-means">${[0, 1].map((a) => `<g data-mean="${a}" class="landscape-mean landscape-arm${a}"><path d="M-100 0H100"/><text y="-10" text-anchor="middle"></text></g>`).join("")}</g>
        </svg>
      </div>
      <div id="landscape-severity-control" class="landscape-control" hidden><label for="landscape-severity">Selected severity <output id="landscape-severity-value"></output></label><input id="landscape-severity" type="range" min="0" max="4" step="1" value="2"/></div>
      <div id="landscape-selection-control" class="landscape-control" hidden><label for="landscape-selection">Severity → treatment selection <output id="landscape-selection-value"></output></label><input id="landscape-selection" type="range" min="0" max="100" step="25" value="100"/><div class="landscape-range-labels"><span>Equal treatment rates</span><span>Favor higher severity</span></div></div>
      <p id="landscape-reading" class="landscape-reading" role="status"></p>
      <div id="landscape-counts" class="landscape-counts" hidden></div>
      <div id="landscape-result" class="landscape-result" hidden></div>
      <div class="landscape-actions"><button id="landscape-back">← Back</button><button id="landscape-next" class="primary"></button></div>
      <details id="landscape-advanced" hidden><summary>Explore the two confounding pathways</summary><p>Severity affects who is treated (C → A) and symptom burden (C → Y). Remove either connection in this constructed population: the pooled difference equals the fixed treatment effect.</p><div class="landscape-control"><label for="landscape-prognosis">Severity → symptom burden <output id="landscape-prognosis-value"></output></label><input id="landscape-prognosis" type="range" min="0" max="100" step="25" value="100"/></div><p class="small">These controls change the fictional world. Pooling and restoring slices change only how we compare that world.</p></details>
    </section>
    <details><summary>What this example assumes</summary><p>This is a constructed population of 50 people, with 10 at each severity level. Untreated symptom burden is 2 + 2 × severity; treatment subtracts 2. People within a slice have identical potential outcomes. There is no random outcome noise or uncertainty interval.</p><p>At full selection, 1, 3, 5, 7, and 9 of the 10 people are treated as severity increases. The selection slider moves these counts toward 5 in each slice, rounded to whole people. Counts describe this teaching population, not fitted treatment probabilities.</p><p>Equal-slice standardization targets the whole population, which has 20% at each severity. In real data, within-slice comparisons require sufficient overlap and no remaining confounding. Here both hold by construction.</p><p>Counterfactual outcomes are known only because we specified the model. Observational data do not generally identify an individual's missing outcome. <a href="https://arxiv.org/abs/2301.09031">Nasr-Esfahany & Kiciman (2023)</a>.</p><p>The advanced severity–outcome control multiplies the severity term by a value between 0 and 1. The treatment effect remains −2 points.</p></details>
    <nav class="actions" aria-label="Continue learning"><a href="?lesson=confounding">← Return to a common cause</a><a class="primary" href="?lesson=ipw">Continue: Adjustment with IPW →</a></nav>
  </main>
</div>`;
setupLessonNavigation();

function render() {
  const data = landscapePopulation(state.selection, state.prognosis);
  const summary = landscapeSummary(data);
  const { step, severity } = state;
  const pooled = step === 4;
  const unfolded = step >= 2 && !pooled;
  el("landscape-step").textContent = `${step + 1} / ${steps.length}`;
  document
    .querySelectorAll("[data-progress]")
    .forEach((mark, i) => mark.classList.toggle("active", i <= step));
  el("landscape-heading").textContent = steps[step][0];
  el("landscape-copy").textContent = steps[step][1];
  if (step === 1 && state.prognosis === 0)
    el("landscape-copy").textContent =
      "Move the severity slider through different profiles. You removed the severity–outcome connection, so outcomes now stay the same across severity. Treatment still helps by 2 points.";
  if (step === 3 && state.selection === 0) {
    el("landscape-heading").textContent =
      "Treatment rates are equal across severity";
    el("landscape-copy").textContent =
      "Each slice contains 10 people, with 5 treated. Solid marks show observed outcomes; dashed marks show alternatives. Predict the pooled comparison, then increase selection to change the group compositions.";
  }
  if (step === 4 && state.selection === 0)
    el("landscape-copy").textContent =
      "The same observed outcomes are grouped only by treatment. Both groups now have the same severity mix, so pooling preserves the treatment benefit. Increase selection to see that mix change.";
  for (const [id, value] of [
    ["severity", state.severity / 4],
    ["selection", state.selection],
    ["prognosis", state.prognosis],
  ]) {
    el(`landscape-${id}`).style.setProperty("--fill", `${value * 100}%`);
  }
  el("landscape-next").textContent = steps[step][2];
  el("landscape-back").disabled = step === 0;
  el("landscape-severity-control").hidden = step === 0 || pooled;
  el("landscape-selection-control").hidden = step < 3;
  el("landscape-advanced").hidden = step < 5;
  el("landscape-severity-value").textContent = `${severity} / 4`;
  el("landscape-selection-value").textContent = `${state.selection * 100}%`;
  el("landscape-prognosis-value").textContent = `${state.prognosis * 100}%`;
  el("landscape-observability").textContent =
    step < 4
      ? "Solid: observed · dashed: counterfactual"
      : "Observed outcomes only";
  el("landscape-severity-axis").style.opacity = Number(unfolded);
  el("landscape-pooled-axis").style.opacity = Number(pooled);
  el("landscape-single-axis").style.opacity = Number(step < 2);
  el("landscape-single-axis").querySelector("text").textContent =
    `One profile · severity ${severity}`;
  el("landscape-slice").style.transform =
    `translateX(${(unfolded ? x(severity) : 335) - 50}px)`;
  el("landscape-slice").style.opacity = Number(!pooled);
  const ordinals = [0, 0];
  const positions = data.map((p) => {
    const ordinal = ordinals[p.a]++;
    return pooled
      ? (p.a ? 390 : 100) + (ordinal * 200) / (summary.arms[p.a].n - 1)
      : unfolded
        ? x(p.severity) + (step >= 3 ? (p.rank - 4.5) * 8 : 0)
        : 335;
  });
  document.querySelectorAll(".landscape-patient").forEach((mark) => {
    const p = data[Number(mark.dataset.person)];
    const a = Number(mark.dataset.arm);
    const factual = p.a === a;
    const visible =
      (step >= 3 || p.rank === 5) &&
      (step >= 2 || p.severity === severity) &&
      (step < 4 || factual);
    mark.style.transform = `translate(${positions[p.id]}px, ${y(a ? p.y1 : p.y0)}px)`;
    mark.style.opacity = visible ? 1 : 0;
    mark.classList.toggle("counterfactual", !factual);
  });
  el("landscape-means").style.opacity = Number(pooled);
  document.querySelectorAll("[data-mean]").forEach((mark, a) => {
    mark.style.transform = `translate(${a ? 480 : 190}px, ${y(summary.arms[a].mean)}px)`;
    mark.querySelector("text").textContent =
      `Mean ${number(summary.arms[a].mean)}`;
  });
  const selected = summary.slices[severity];
  el("landscape-reading").textContent =
    step < 3
      ? `Severity ${severity}: untreated ${number(selected.arms[0].mean)}, treated ${number(selected.arms[1].mean)}. Treatment difference: −2.0 points.`
      : pooled
        ? `Of ${summary.arms[1].n} treated people, ${data.filter((p) => p.a && p.severity >= 3).length} have severity 3–4; of ${summary.arms[0].n} untreated people, ${data.filter((p) => !p.a && p.severity >= 3).length} do. ${summary.pooledDifference > 0 ? "The pooled comparison suggests harm, although treatment helps everyone in this model." : "With these settings the pooled comparison no longer suggests harm."}`
        : `At severity ${severity}, ${selected.arms[1].n} of 10 people are treated. Their observed mean is ${number(selected.arms[1].mean)} versus ${number(selected.arms[0].mean)} untreated: a −2.0-point difference.`;
  el("landscape-counts").hidden = step < 3 || pooled;
  el("landscape-counts").innerHTML = summary.slices
    .map(
      (s) =>
        `<div class="${s.severity === severity ? "selected" : ""}"><span>Severity ${s.severity}</span><strong>${s.arms[1].n}/10 treated</strong>${step === 5 ? "<span>20% in each average</span>" : ""}</div>`,
    )
    .join("");
  el("landscape-result").hidden = step < 4;
  el("landscape-result").innerHTML =
    `<div><span>Pooled treated − untreated</span><strong>${signed(summary.pooledDifference)} points</strong></div>${step === 5 ? `<div><span>Same severity mix in both groups</span><strong>${signed(summary.standardizedDifference)} points</strong><span>${number(summary.standardized[1])} treated − ${number(summary.standardized[0])} untreated</span></div>` : ""}<div><span>Model's treatment effect</span><strong>−2.0 points</strong></div>`;
  el("landscape-chart-title").textContent = pooled
    ? "Observed symptom burden pooled by treatment"
    : "Symptom burden by baseline severity";
  el("landscape-chart-desc").textContent =
    `${el("landscape-reading").textContent} ${step >= 4 ? `Pooled treated-minus-untreated difference ${signed(summary.pooledDifference)} points.` : "Circles are untreated; triangles are treated. Dashed outlines indicate counterfactuals."}`;
}
function reset() {
  state = { ...initial };
  el("landscape-severity").value = state.severity;
  el("landscape-selection").value = 100;
  el("landscape-prognosis").value = 100;
  el("landscape-advanced").open = false;
  render();
}
el("landscape-next").addEventListener("click", () => {
  if (state.step === steps.length - 1) reset();
  else {
    state.step += 1;
    render();
  }
  el("landscape-heading").focus({ preventScroll: true });
});
el("landscape-back").addEventListener("click", () => {
  state.step = Math.max(0, state.step - 1);
  render();
  el("landscape-heading").focus({ preventScroll: true });
});
el("landscape-reset").addEventListener("click", reset);
for (const [id, key, scale] of [
  ["severity", "severity", 1],
  ["selection", "selection", 100],
  ["prognosis", "prognosis", 100],
]) {
  el(`landscape-${id}`).addEventListener("input", (event) => {
    state[key] = Number(event.target.value) / scale;
    render();
  });
}
render();
