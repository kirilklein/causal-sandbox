import { random } from "./simulation.js";
import { BENEFIT, FINAL_DAY, health } from "./trajectory-model.js";

// Within each severity, assignment order is fixed independently of health.
const cohorts = Array.from({ length: 10 }, (_, severity) => {
  const draw = random(4217 + 9 - severity);
  return Array.from(
    { length: 100 },
    () => health(severity, FINAL_DAY, 0) + 24 * (draw() - 0.5),
  );
});

const treatedAt = (severity, highCount) =>
  Math.round(50 + (highCount - 50) * ((2 * severity) / 9 - 1));

// Each repeat reassigns the same patients within severity. Reuse its random
// order along the slider so only the number of treatment places changes.
let repeatSeries;
function repeatedEstimates() {
  if (repeatSeries) return repeatSeries;
  const draw = random(8729);
  const values = Array.from({ length: 50 }, () => []);
  for (let repeat = 0; repeat < 80; repeat++) {
    const totals = Array(50).fill(0);
    for (const [severity, patients] of cohorts.entries()) {
      const scores = [...patients];
      for (let i = scores.length - 1; i > 0; i--) {
        const j = Math.floor(draw() * (i + 1));
        [scores[i], scores[j]] = [scores[j], scores[i]];
      }
      const prefix = [0];
      for (const score of scores) prefix.push(prefix.at(-1) + score);
      for (let setting = 0; setting < 50; setting++) {
        const n = treatedAt(severity, 50 + setting);
        const gap =
          BENEFIT + prefix[n] / n - (prefix[100] - prefix[n]) / (100 - n);
        totals[setting] += gap / cohorts.length;
      }
    }
    totals.forEach((value, i) => values[i].push(value));
  }
  const radius = Math.ceil(
    Math.max(
      ...values.flat().map((v) => Math.abs(v - BENEFIT)),
      ...values.map((_, i) => Math.abs(study(i + 50).standardized - BENEFIT)),
    ),
  );
  return (repeatSeries = { values, radius });
}

function spreadPlot(count, estimate, supported) {
  if (estimate === null)
    return `<section class="support-estimates"><h3>Adjusted effect unavailable</h3><p>Only ${supported} of 10 severity groups have both treatments. The full-population comparison is missing.</p></section>`;
  const { values, radius } = repeatedEstimates();
  const draws = values[count - 50];
  const x = (value) => 18 + (284 * (value - BENEFIT + radius)) / (2 * radius);
  const sorted = [...draws].sort((a, b) => a - b);
  return `<figure class="support-estimates"><figcaption>Adjusted effect across 80 assignments</figcaption>
    <svg class="support-spread" viewBox="0 0 320 80" role="img" aria-label="80 estimates range from ${sorted[0].toFixed(1)} to ${sorted.at(-1).toFixed(1)} health points. This assignment gives ${estimate.toFixed(1)}. True effect +12.">
    <path class="spread-axis" d="M18 53H302"/><path class="spread-truth" d="M160 12V55"/>
    ${draws.map((v, i) => `<circle class="spread-draw" cx="${x(v)}" cy="${20 + (i % 6) * 5}" r="2.5"/>`).join("")}
    <path class="spread-current" d="M${x(estimate) - 4} 53l4 -6 4 6Z"/>
    <text x="18" y="71">+${BENEFIT - radius}</text><text x="160" y="71" text-anchor="middle">+${BENEFIT} truth</text><text x="302" y="71" text-anchor="end">+${BENEFIT + radius}</text>
    </svg><small>Each dot reassigns treatment to the same patients.<br>▲ This assignment <strong>+${estimate.toFixed(1)}</strong></small></figure>`;
}

function study(highCount) {
  const mass = new Map();
  let sumOfGaps = 0;
  let supported = 0;
  const strata = cohorts.map((scores, severity) => {
    // Random allocation of this exact number of treatment places defines the
    // individual propensity before assignment. Keep one ordering for replay.
    const treated = treatedAt(severity, highCount);
    const remaining = scores.length - treated;
    const bin = mass.get(treated) || [0, 0];
    bin[0] += remaining;
    bin[1] += treated;
    mass.set(treated, bin);
    const treatedMean = treated
      ? scores.slice(0, treated).reduce((a, b) => a + b, 0) / treated + BENEFIT
      : null;
    const untreatedMean = remaining
      ? scores.slice(treated).reduce((a, b) => a + b, 0) / remaining
      : null;
    const gap =
      treatedMean === null || untreatedMean === null
        ? null
        : treatedMean - untreatedMean;
    if (gap !== null) {
      supported++;
      sumOfGaps += gap;
    }
    return { treatedMean, untreatedMean, gap };
  });
  return {
    mass,
    strata,
    supported,
    standardized:
      supported === strata.length ? sumOfGaps / strata.length : null,
  };
}

function scorePlot(mass, highCount) {
  const bins = [...mass.entries()];
  const totals = [0, 1].map((a) => bins.reduce((sum, [, n]) => sum + n[a], 0));
  const sharedMass = bins.reduce(
    (sum, [, counts]) =>
      sum + Math.min(counts[0] / totals[0], counts[1] / totals[1]),
    0,
  );
  // Reflect each Gaussian at 0 and 1 to keep probability mass on the score scale.
  const bandwidth = 0.065;
  const kernel = (d) =>
    Math.exp(-0.5 * (d / bandwidth) ** 2) /
    (bandwidth * Math.sqrt(2 * Math.PI));
  const curves = totals.map((total, arm) =>
    Array.from({ length: 121 }, (_, i) => {
      const x = i / 120;
      return bins.reduce((density, [ps, counts]) => {
        const p = ps / 100;
        return (
          density +
          (counts[arm] / total) *
            (kernel(x - p) + kernel(x + p) + kernel(x - (2 - p)))
        );
      }, 0);
    }),
  );
  const ymax = Math.ceil(Math.max(...curves.flat()));
  const curvesSvg = curves.map((values, arm) => {
    const line = values
      .map(
        (v, i) =>
          `${i ? "L" : "M"}${(28 + (280 * i) / 120).toFixed(2)} ${(115 - (86 * v) / ymax).toFixed(2)}`,
      )
      .join(" ");
    return `<g class="ps-density arm-${arm}"><path class="density-fill" d="${line} L308 115H28Z"/><path class="density-line" d="${line}"/></g>`;
  });
  return `<figure class="support-distribution"><figcaption>Propensity scores</figcaption><div class="overlap-key"><span>━ Treated</span><span>┄ Untreated</span></div>
    <svg viewBox="0 0 326 140" role="img" aria-label="Smoothed densities of known treatment probabilities. Exact score overlap is ${Math.round(sharedMass * 100)} percent. In the sickest group the probability is ${highCount} percent.">
    <text x="5" y="12">Density</text>
    ${[0, ymax].map((v) => `<path class="ps-grid" d="M28 ${115 - (86 * v) / ymax}H308"/><text x="21" y="${118 - (86 * v) / ymax}" text-anchor="end">${v}</text>`).join("")}
    ${curvesSvg.reverse().join("")}${[0, 0.25, 0.5, 0.75, 1].map((p) => `<text x="${28 + 280 * p}" y="132" text-anchor="middle">${p}</text>`).join("")}</svg>
    <small>Chance of treatment</small><p class="ps-overlap">Exact score overlap <strong>${(sharedMass * 100).toFixed(0)}%</strong></p></figure>`;
}
export function overlapScene(count) {
  return `<p>Think of 1,000 patients grouped from mildly to severely ill. To estimate an effect for everyone, we need enough treated and untreated patients across that range.</p>
    <label class="support-count-label" for="support-count">Treated among the sickest patients <strong id="support-count-label">${count} of 100</strong></label>
    <p id="support-hint">Move right to make sicker patients more likely to receive treatment.</p>
    <input id="support-count" type="range" min="50" max="100" step="1" value="${count}" aria-describedby="support-hint" aria-valuetext="${count} of 100 treated">
    <div class="pilot-axis"><span>Same chance at every severity</span><span>Strongest selection</span></div>
    <div class="overlap-result" aria-live="polite">${overlapResult(count)}</div>`;
}

export function overlapResult(count, patientsOpen = false) {
  const { mass, strata, standardized, supported } = study(count);
  const { treatedMean, untreatedMean, gap } = strata[9];
  const remaining = 100 - count;
  const dots = cohorts[9]
    .map(
      (_, i) =>
        `<span class="overlap-person arm-${Number(i < count)}" aria-hidden="true"></span>`,
    )
    .join("");
  const signed = (value) =>
    (value < 0 ? "−" : "+") + Math.abs(value).toFixed(1);
  // Individual untreated scores span 24 points, bounding the gap to truth ±24.
  const gapPosition = gap === null ? null : 50 + ((gap - BENEFIT) / 24) * 50;
  return `<div class="support-comparison">${scorePlot(mass, count)}${spreadPlot(count, standardized, supported)}</div>
    <p><strong>As overlap shrinks, the estimates spread out.</strong> That wider spread means higher variance.</p>
    <details class="support-patient-detail" ${patientsOpen ? "open" : ""}><summary>Inspect the sickest group</summary>
    <figure class="overlap-cohort"><figcaption>The 100 sickest patients · one dot per patient</figcaption>
    <div class="overlap-people">${dots}</div>
    <div class="overlap-key"><span>● ${count} treated</span><span>○ ${remaining} untreated</span></div></figure>
    <div class="overlap-gap"><span>Observed gap <strong>${gap === null ? "Unavailable" : signed(gap)}</strong></span><span>True effect <strong>+${BENEFIT}</strong></span></div>
    <div class="overlap-gap-track" aria-hidden="true">${gapPosition === null ? "" : `<i style="left:${gapPosition}%"></i>`}</div>
    <div class="overlap-means"><h3>Average health score</h3>${[
      ["Treated", treatedMean, 1],
      ["Untreated", untreatedMean, 0],
    ]
      .map(
        ([label, v, a]) =>
          `<div class="overlap-arm"><span>${label}</span>${v === null ? '<strong class="overlap-missing">No untreated patients</strong>' : `<div class="overlap-bar arm-${a}" aria-hidden="true"><i style="width:${v}%"></i></div><strong>${v.toFixed(1)}</strong>`}</div>`,
      )
      .join("")}</div>
    <p>${remaining === 0 ? "No untreated group to compare." : remaining === 1 ? "One patient supplies the untreated mean." : "Patients at the same severity can have different health scores."}</p></details>`;
}
