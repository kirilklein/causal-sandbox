import { random } from "./simulation.js";
import { BENEFIT, FINAL_DAY, health } from "./trajectory-model.js";

const draw = random(4217);
// Assignment follows a fixed order independent of the untreated outcomes.
const untreatedScores = Array.from(
  { length: 100 },
  () => health(9, FINAL_DAY, 0) + 24 * (draw() - 0.5),
);

export function overlapScene(count) {
  return `<label for="support-count">Patients receiving treatment <strong id="support-count-label">${count} of 100</strong></label>
    <p id="support-hint">Each step to the right switches one patient from untreated to treated. Watch the observed gap as the untreated group shrinks.</p>
    <input id="support-count" type="range" min="50" max="100" step="1" value="${count}" aria-describedby="support-hint" aria-valuetext="${count} of 100 treated">
    <div class="pilot-axis"><span>Half treated</span><span>All treated</span></div>
    <div class="overlap-result" aria-live="polite">${overlapResult(count)}</div>`;
}

export function overlapResult(count) {
  const sums = [0, 0];
  const dots = untreatedScores
    .map((score, i) => {
      const treated = Number(i < count);
      sums[treated] += score + BENEFIT * treated;
      return `<span class="overlap-person arm-${treated}" aria-hidden="true"></span>`;
    })
    .join("");
  const remaining = untreatedScores.length - count;
  const untreatedMean = remaining ? sums[0] / remaining : null;
  const treatedMean = sums[1] / count;
  const gap = untreatedMean === null ? null : treatedMean - untreatedMean;
  const signed = (value) =>
    (value < 0 ? "−" : "+") + Math.abs(value).toFixed(1);
  // Individual untreated scores span 24 points, bounding the gap to truth ±24.
  const gapPosition = gap === null ? null : 50 + ((gap - BENEFIT) / 24) * 50;
  return `<figure class="overlap-cohort"><figcaption>100 patients at severity 9 · one dot per patient</figcaption>
    <div class="overlap-people">${dots}</div>
    <div class="overlap-key"><span>● ${count} treated</span><span>○ ${remaining} untreated</span></div></figure>
    <div class="overlap-means"><h3>Mean day-12 health</h3>${[
      ["Treated", treatedMean, 1],
      ["Untreated", untreatedMean, 0],
    ]
      .map(
        ([label, v, a]) =>
          `<div class="overlap-arm"><span>${label}</span>${v === null ? '<strong class="overlap-missing">No untreated patients</strong>' : `<div class="overlap-bar arm-${a}" aria-hidden="true"><i style="width:${v}%"></i></div><strong>${v.toFixed(1)}</strong>`}</div>`,
      )
      .join("")}</div>
    <div class="overlap-gap"><span>Observed gap <strong>${gap === null ? "Unavailable" : signed(gap)}</strong></span><span>True effect <strong>+${BENEFIT}</strong></span></div>
    <div class="overlap-gap-track" aria-hidden="true">${gapPosition === null ? "" : `<i style="left:${gapPosition}%"></i>`}</div>
    <p>${remaining === 0 ? "Without an untreated outcome, there is no observed gap to calculate." : remaining === 1 ? "One patient now supplies the entire untreated mean." : "Patients differ in health even at the same severity. Treatment adds 12 points for each one."}</p>`;
}
