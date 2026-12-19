import { hiddenStudy } from "./foundations-analysis.js";
import { differenceFigure } from "./foundations-effect.js";
import { BENEFIT } from "./trajectory-model.js";

const { rows, adjusted, withFrailty } = hiddenStudy();
const levels = [...new Set(rows.map((row) => row.severity))].sort(
  (a, b) => a - b,
);

function patientGroup(arm) {
  const patients = rows.filter((row) => row.treatment === arm);
  const percent =
    (100 * patients.filter((row) => row.frail).length) / patients.length;
  return `<div class="frailty-group arm-${arm}">
    <div class="frailty-label"><strong>${arm ? "Treated" : "Untreated"}</strong><span hidden>${percent}% frail</span></div>
    <div class="sample-columns" aria-hidden="true">${levels
      .map(
        (level) =>
          `<div>${patients
            .filter((row) => row.severity === level)
            .map(
              (row) => `<i class="sample-dot${row.frail ? " frail" : ""}"></i>`,
            )
            .join("")}</div>`,
      )
      .join("")}</div>
    </div>`;
}

export function frailtyScene(step) {
  return `<p>${step.text}</p>
    <figure class="frailty-grid">
      <figcaption>One dot per patient · each column is one severity</figcaption>
      ${patientGroup(1)}${patientGroup(0)}
      <div class="pilot-axis"><span>Mildest</span><span>Sickest</span></div>
    </figure>
    <div class="frailty-controls">
      <label class="weight-switch"><input type="checkbox" id="reveal-frailty"> Reveal frailty</label>
      <label class="weight-switch"><input type="checkbox" id="adjust-frailty" disabled> Adjust for frailty</label>
    </div>
    <div class="frailty-result adjustment-readout" aria-live="polite"></div>`;
}

export function bindFrailty(panel, record, save) {
  const reveal = panel.querySelector("#reveal-frailty");
  const adjust = panel.querySelector("#adjust-frailty");
  const grid = panel.querySelector(".frailty-grid");
  // The original dropdown combined revealing and adjusting in its second option.
  reveal.checked = record.revealed ?? record.setting === 1;
  adjust.checked = record.adjusted ?? record.setting === 1;
  function paint() {
    if (!reveal.checked) adjust.checked = false;
    adjust.disabled = !reveal.checked;
    grid.classList.toggle("revealed", reveal.checked);
    grid.querySelector("figcaption").textContent = reveal.checked
      ? "Filled dots mark frail patients"
      : "One dot per patient · each column is one severity";
    grid
      .querySelectorAll(".frailty-label span")
      .forEach((label) => (label.hidden = !reveal.checked));
    const message = adjust.checked
      ? "Comparing patients with the same severity and frailty recovers the benefit. Frailty was a hidden confounder."
      : reveal.checked
        ? "Frailty makes treatment more likely and lowers outcomes. The estimate still uses severity alone."
        : "Reveal who was frail before treatment. Does seeing that information change the estimate?";
    panel.querySelector(".frailty-result").innerHTML =
      differenceFigure(
        "Treatment benefit in points",
        [
          [
            adjust.checked ? "Severity + frailty" : "Severity alone",
            adjust.checked ? withFrailty : adjusted,
          ],
          ["True effect", BENEFIT],
        ],
        0,
      ) + `<p>${message}</p>`;
  }
  paint();
  function update() {
    paint();
    record.revealed = reveal.checked;
    record.adjusted = adjust.checked;
    save();
  }
  reveal.addEventListener("change", update);
  adjust.addEventListener("change", update);
}
