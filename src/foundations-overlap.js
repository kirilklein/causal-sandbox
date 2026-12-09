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

function study(highCount) {
  const mass = new Map();
  let sumOfGaps = 0;
  let supported = 0;
  const strata = cohorts.map((scores, severity) => {
    // Random allocation of this exact number of treatment places defines the
    // individual propensity before assignment. Keep one ordering for replay.
    const treated = Math.round(
      50 + (highCount - 50) * ((2 * severity) / 9 - 1),
    );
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
  const x = (ps) => 28 + ps * 2.7;
  const scale =
    Math.ceil(
      Math.max(
        ...bins.flatMap(([, n]) => n.map((v, a) => (100 * v) / totals[a])),
      ) / 10,
    ) * 10;
  const bars = bins
    .map(([ps, n]) =>
      n
        .map((v, a) => {
          if (!v) return "";
          const pct = (100 * v) / totals[a];
          const y = 91 + (((a ? -1 : 1) * pct) / scale) * 51;
          return `<g class="ps-mark arm-${a}"><title>Score ${(ps / 100).toFixed(2)}: ${v} ${a ? "treated" : "untreated"} patients (${pct.toFixed(1)}% of this arm)</title><path d="M${x(ps)} 91V${y}"/><circle cx="${x(ps)}" cy="${y}" r="2"/></g>`;
        })
        .join(""),
    )
    .join("");
  return `<figure class="support-distribution"><figcaption>Propensity scores · all 1,000 patients</figcaption><div class="overlap-key"><span>↑ Treated</span><span>↓ Untreated</span></div>
    <svg viewBox="0 0 326 172" role="img" aria-label="Share of each treatment group by its known treatment probability. Severity 9 has probability ${highCount} percent, with ${highCount} treated and ${100 - highCount} untreated.">
    <text x="5" y="12">Share within each group</text>
    ${[40, 91, 142].map((y, i) => `<path class="ps-grid" d="M28 ${y}H298"/><text x="23" y="${y + 3}" text-anchor="end">${i === 1 ? "0" : scale + "%"}</text>`).join("")}
    <path class="ps-cursor" d="M${x(highCount)} 32V146"/><text x="${x(highCount)}" y="28" text-anchor="${highCount > 80 ? "end" : "middle"}">Severity 9</text>
    ${bars}${[0, 25, 50, 75, 100].map((ps) => `<text x="${x(ps)}" y="161" text-anchor="middle">${ps / 100}</text>`).join("")}</svg>
    <small>Chance of treatment given starting severity</small><p class="ps-overlap">Score distribution overlap <strong>${(sharedMass * 100).toFixed(0)}%</strong></p></figure>`;
}
export function overlapScene(count) {
  return `<label for="support-count">Treated at severity 9 <strong id="support-count-label">${count} of 100</strong></label>
    <p id="support-hint">Move right to favor treating sicker patients. Each step treats one more patient at severity 9 and one fewer at severity 0.</p>
    <input id="support-count" type="range" min="50" max="100" step="1" value="${count}" aria-describedby="support-hint" aria-valuetext="${count} of 100 treated">
    <div class="pilot-axis"><span>Same chance at every severity</span><span>Strongest selection</span></div>
    <div class="overlap-result" aria-live="polite">${overlapResult(count)}</div>`;
}

export function overlapResult(count) {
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
  return `<figure class="overlap-cohort"><figcaption>100 patients at severity 9 · one dot per patient</figcaption>
    <div class="overlap-people">${dots}</div>
    <div class="overlap-key"><span>● ${count} treated</span><span>○ ${remaining} untreated</span></div></figure>
    <div class="support-comparison">${scorePlot(mass, count)}<section class="support-estimates"><h3>Effect on day-12 health</h3><div class="overlap-gap"><span>Observed gap <strong>${gap === null ? "Unavailable" : signed(gap)}</strong></span><span>True effect <strong>+${BENEFIT}</strong></span></div>
    <div class="overlap-gap-track" aria-hidden="true">${gapPosition === null ? "" : `<i style="left:${gapPosition}%"></i>`}</div>
    <small>Observed gap among the 100 patients at severity 9.</small>
    <p class="support-standardized">All severities, adjusted <strong>${standardized === null ? "Unavailable" : signed(standardized)}</strong></p><small>Both groups present at ${supported} of 10 severities.</small></section></div>
    <div class="overlap-means"><h3>Severity 9 · mean day-12 health</h3>${[
      ["Treated", treatedMean, 1],
      ["Untreated", untreatedMean, 0],
    ]
      .map(
        ([label, v, a]) =>
          `<div class="overlap-arm"><span>${label}</span>${v === null ? '<strong class="overlap-missing">No untreated patients</strong>' : `<div class="overlap-bar arm-${a}" aria-hidden="true"><i style="width:${v}%"></i></div><strong>${v.toFixed(1)}</strong>`}</div>`,
      )
      .join("")}</div>
    <p>${remaining === 0 ? "Without an untreated outcome, there is no observed gap to calculate." : remaining === 1 ? "One patient now supplies the entire untreated mean." : "Patients differ in health even at the same severity. Treatment adds 12 points for each one."}</p>`;
}
