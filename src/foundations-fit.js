import { curvedStudy } from "./foundations-analysis.js";
import { differenceFigure } from "./foundations-effect.js";
import { BENEFIT } from "./trajectory-model.js";

export const fits = [curvedStudy(false), curvedStudy(true)];
const x = (i) => 30 + i * 28;
const y = (value) => 158 - value * 1.8;

function plot({ points }) {
  const gaps = points
    .map(({ observed, predicted }, i) =>
      Math.abs(y(observed) - y(predicted)) < 0.5
        ? ""
        : `<line x1="${x(i)}" x2="${x(i)}" y1="${y(observed)}" y2="${y(predicted)}"/>`,
    )
    .join("");
  const label = gaps
    ? "The straight line sits above the observed averages at both ends and below them in the middle."
    : "The curve matches the observed averages at every severity.";
  return `<svg viewBox="0 -6 312 172" role="img" aria-label="${label}">
    ${[0, 20, 40, 60, 80].map((value) => `<path d="M26 ${y(value)}H290"/><text x="20" y="${y(value) + 4}" text-anchor="end">${value}</text>`).join("")}
    ${gaps}
    <polyline points="${points.map((p, i) => `${x(i)},${y(p.predicted)}`).join(" ")}"/>
    ${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.observed)}" r="4"/>`).join("")}
  </svg>`;
}

export function fitScene(step) {
  return `<p>${step.text}</p>
    <div class="fit-options" role="group" aria-label="Outcome model">
      ${["Straight line", "Curve"].map((name, i) => `<button type="button" data-fit="${i}">${name}</button>`).join("")}
    </div>
    <figure class="course-fit">
      <figcaption>Average outcome without treatment</figcaption>
      <div class="fit-legend"><span>Observed</span><span>Predicted</span></div>
      <div data-fit-plot></div>
      <div class="pilot-axis"><span>Mildest</span><span>Severity</span><span>Sickest</span></div>
    </figure>
    <div class="adjustment-readout fit-estimate" aria-live="polite"></div>`;
}

export function bindFit(panel, record, save, onCompare) {
  const buttons = panel.querySelectorAll("[data-fit]");
  function compare() {
    const model = record.setting || 0;
    buttons.forEach((button, index) =>
      button.setAttribute("aria-pressed", String(model === index)),
    );
    panel.querySelector("[data-fit-plot]").innerHTML = plot(fits[model]);
    if (onCompare) return onCompare(model);
    const takeaway = model
      ? "The curve follows the dots. In this simulation, the estimated benefit now matches the true effect."
      : "At both ends, the line overestimates outcomes without treatment. That makes treatment look less helpful.";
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
  compare();
}
