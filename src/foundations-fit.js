import { curvedStudy } from "./foundations-analysis.js";
import { differenceFigure } from "./foundations-effect.js";
import { BENEFIT } from "./trajectory-model.js";

const fits = [curvedStudy(false), curvedStudy(true)];
const x = (i) => 30 + i * 28;
const y = (value) => 158 - value * 1.8;
const display = (value) => +value.toFixed(1);

function plot({ points }, severity) {
  const { observed, predicted } = points[severity];
  const label = `Severity ${severity}. Observed average ${display(observed)}. Predicted average ${display(predicted)}.`;
  return `<svg viewBox="0 0 312 172" role="img" aria-label="${label}">
    ${[0, 20, 40, 60, 80].map((value) => `<path d="M26 ${y(value)}H290"/><text x="20" y="${y(value) + 4}" text-anchor="end">${value}</text>`).join("")}
    <rect x="${x(severity) - 11}" y="6" width="22" height="156" rx="5" fill="currentColor" opacity=".07"/>
    <polyline points="${points.map((p, i) => `${x(i)},${y(p.predicted)}`).join(" ")}"/>
    <line x1="${x(severity)}" x2="${x(severity)}" y1="${y(observed)}" y2="${y(predicted)}" stroke="currentColor" stroke-dasharray="3 2" stroke-width="2"/>
    ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.observed)}" r="${i === severity ? 5 : 4}"/>`).join("")}
    <circle class="fit-ring" cx="${x(severity)}" cy="${y(predicted)}" r="7"/>
  </svg>`;
}

export function fitScene(step, record) {
  return `<p>${step.text}</p>
    <div class="fit-options" role="group" aria-label="Outcome model">
      ${["Straight line", "Curve"].map((name, i) => `<button type="button" data-fit="${i}">${name}</button>`).join("")}
    </div>
    <figure class="course-fit">
      <figcaption>Average outcome without treatment</figcaption>
      <div class="fit-legend"><span>Observed</span><span>Predicted</span></div>
      <div data-fit-plot></div>
      <input id="inspect-fit" type="range" min="0" max="9" value="${record.severity ?? 9}">
      <div class="pilot-axis"><span>Mildest</span><label for="inspect-fit">Severity <strong data-level></strong></label><span>Sickest</span></div>
      <div class="fit-values" aria-live="polite"></div>
    </figure>
    <div class="adjustment-readout fit-estimate" aria-live="polite"></div>`;
}

export function bindFit(panel, record, save) {
  const slider = panel.querySelector("#inspect-fit");
  const buttons = panel.querySelectorAll("[data-fit]");
  function inspect() {
    const level = slider.valueAsNumber;
    const fit = fits[record.setting || 0];
    const { observed, predicted } = fit.points[level];
    panel.querySelector("[data-fit-plot]").innerHTML = plot(fit, level);
    panel.querySelector("[data-level]").textContent = level;
    panel.querySelector(".fit-values").innerHTML =
      `<span>Observed <strong>${display(observed)}</strong></span><span>Predicted <strong>${display(predicted)}</strong></span>`;
  }
  function compare() {
    const model = record.setting || 0;
    buttons.forEach((button, index) =>
      button.setAttribute("aria-pressed", String(model === index)),
    );
    inspect();
    const takeaway = model
      ? "The curve follows the observed pattern and recovers the simulated benefit."
      : "At both ends, the line predicts too high an outcome without treatment. That makes the benefit look smaller.";
    panel.querySelector(".fit-estimate").innerHTML =
      differenceFigure(
        "Treatment benefit in points",
        [
          ["Estimated", fits[model].effect],
          ["True effect", BENEFIT],
        ],
        1,
      ) + `<p>${takeaway}</p>`;
  }
  buttons.forEach((button, index) =>
    button.addEventListener("click", () => {
      record.setting = index;
      compare();
      save();
    }),
  );
  slider.addEventListener("input", () => {
    record.severity = slider.valueAsNumber;
    inspect();
    save();
  });
  compare();
}
