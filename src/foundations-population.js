import { observedComparison, observedPatients } from "./foundations-study.js";
import { BENEFIT } from "./trajectory-model.js";

const { strata } = observedComparison(observedPatients(1));

const benefitAt = (severity, varying) =>
  varying ? BENEFIT + 2 * severity - 9 : BENEFIT;

// Symmetric changes preserve total mass and keep every severity represented.
// The alternate benefit has the same study-wide mean as the original.
export function targetPopulation(tilt, varying) {
  const shares = strata.map((_, i) => (10 + (tilt / 10) * (2 * i - 9)) / 100);
  const means = [0, 1].map((arm) =>
    shares.reduce((total, share, i) => {
      const benefit = benefitAt(i, varying);
      return total + share * (strata[i][0].mean + arm * benefit);
    }, 0),
  );
  return { shares, means, gap: means[1] - means[0] };
}

const display = (value) => +value.toFixed(2);
function result({ tilt = 0, varying = false }) {
  const { shares, means, gap } = targetPopulation(tilt, varying);
  const message = !varying
    ? "The two averages move together. Treatment adds 12 points at every severity."
    : tilt === 0
      ? "In the study population, the smaller and larger benefits average out to 12 points. Try a different clinic."
      : tilt > 0
        ? "Sicker patients benefit more. They make up a larger share of this clinic, so the average benefit rises above 12 points."
        : "Patients with milder illness benefit less. They make up a larger share of this clinic, so the average benefit falls below 12 points.";
  return `<figure class="severity-mix">
    <figcaption><strong>Share of patients</strong></figcaption>
    <div class="severity-plot">
      <div class="mix-labels" aria-hidden="true"><span>20%</span><span>10%</span><span>0</span></div>
      <div class="mix-columns population-columns" role="img" aria-label="${shares.map((s, i) => `Severity ${i}: ${display(100 * s)}%`).join(", ")}">
        ${shares.map((share, i) => `<div class="mix-column" title="Severity ${i} · ${display(100 * share)}%"><i style="height:${500 * share}%"></i><span>${i}</span></div>`).join("")}
      </div>
      <div class="pilot-axis"><span>Mildest</span><span>Severity</span><span>Sickest</span></div>
    </div>
  </figure>
  <div class="mix-detail population-means">
    <span>Treatment</span><span>Average outcome</span><span></span>
    ${[1, 0]
      .map(
        (arm) => `<span>${arm ? "Everyone" : "Nobody"}</span>
    <div class="severity-value" aria-hidden="true"><span><i class="arm-${arm}" style="width:${means[arm]}%"></i></span></div>
    <strong>${display(means[arm])}</strong>`,
      )
      .join("")}
    <small>Benefit</small><div class="outcome-gap-bracket"><span style="left:${means[0]}%;width:${gap}%"><strong>+${display(gap)}</strong></span></div>
  </div>
  <p>${message}</p>`;
}

function benefitChart() {
  const low = benefitAt(0, true);
  const high = benefitAt(strata.length - 1, true);
  return `<figure class="benefit-chart">
    <figcaption>Benefit at each severity (points)</figcaption>
    <svg viewBox="0 0 310 155" role="img" aria-label="Original study: +${BENEFIT} at every severity. Second simulation: +${low} for the mildest cases, rising to +${high} for the sickest.">
      <path d="M36 72H274" stroke="currentColor" stroke-dasharray="5 4" stroke-width="2"/>
      <path d="M36 122L274 22" stroke="var(--arm-1)" stroke-width="3"/>
      <g fill="var(--arm-1)">
        <circle cx="36" cy="122" r="4"/><circle cx="274" cy="22" r="4"/>
        <text x="4" y="127">+${low}</text>
        <text x="279" y="27">+${high}</text>
        <text x="125" y="23">Varying benefit</text>
      </g>
      <g fill="currentColor">
        <text x="2" y="77">+${BENEFIT}</text>
        <text x="36" y="61">Equal benefit</text>
        <text x="36" y="150" text-anchor="middle">Mildest</text>
        <text x="274" y="150" text-anchor="middle">Sickest</text>
      </g>
    </svg>
  </figure>`;
}

export function populationScene(record, step) {
  return `<p>${step.text}</p><label for="population-slider">Target population</label>
    <input type="range" id="population-slider" min="-10" max="10" value="${record.tilt ?? 0}">
    <div class="pilot-axis"><span>Milder</span><span>Study</span><span>Sicker</span></div>
    <label class="weight-switch"><input id="population-benefit" type="checkbox" ${record.varying ? "checked" : ""}> Simulate a larger benefit for sicker patients</label>
    <div class="population-result" aria-live="polite">${result(record)}</div>
    <details class="adjustment-explanation"><summary>${step.explanation.summary}</summary>
      ${benefitChart()}<p>${step.explanation.text}</p>
    </details>`;
}

export function bindPopulation(panel, record, save) {
  const slider = panel.querySelector("#population-slider");
  const toggle = panel.querySelector("#population-benefit");
  const describe = () =>
    slider.setAttribute(
      "aria-valuetext",
      slider.valueAsNumber === 0
        ? "Study population"
        : `${Math.abs(slider.valueAsNumber)} of 10 steps toward ${slider.valueAsNumber > 0 ? "sicker" : "milder"} patients`,
    );
  describe();
  function update() {
    record.tilt = slider.valueAsNumber;
    record.varying = toggle.checked;
    describe();
    panel.querySelector(".population-result").innerHTML = result(record);
    save();
  }
  slider.addEventListener("input", update);
  toggle.addEventListener("change", update);
}
