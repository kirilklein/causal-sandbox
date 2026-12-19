import { profiles } from "./trajectory-model.js";
import { varyingPatients } from "./foundations-study.js";
import { outcomeModel } from "./foundations-analysis.js";

const { predictions, means } = outcomeModel(varyingPatients);
const people = profiles().map(({ id }) => predictions.find((p) => p.id === id));
const y = (score) => 124 - score * 1.15;
const points = (value) => +value.toFixed(1);
const label = (i) => String(i + 1).padStart(2, "0");
const calculation = ([without, withTreatment]) =>
  `${points(withTreatment)} − ${points(without)} = +${points(withTreatment - without)} points`;

function plot(arm, selected) {
  const title = arm ? "Everyone treated" : "Nobody treated";
  const marks = people
    .map(({ treatment, score, fitted }, i) => {
      const x = 36 + i * 29;
      const observed = treatment === arm;
      const description = observed ? "observed " + points(score) : "unobserved";
      return `<g data-patient="${i}" role="button" tabindex="${i === selected ? 0 : -1}" aria-pressed="${i === selected}" aria-label="Patient ${label(i)}, ${title}, ${description}, predicted ${points(fitted[arm])}">
      <rect x="${x - 14.5}" y="1" width="29" height="128"/>
      ${observed ? `<circle class="observed-score" cx="${x}" cy="${y(score)}" r="4"/>` : ""}
      <circle class="fitted-score" cx="${x}" cy="${y(fitted[arm])}" r="7"/>
      <text x="${x}" y="124">${label(i)}</text></g>`;
    })
    .join("");
  return `<figure class="prediction-plot arm-${arm}">
    <figcaption>${title}<span>Mean ${points(means[arm])}</span></figcaption>
    <svg viewBox="0 0 318 132" role="group" aria-label="${title}, outcome in points">
      ${[20, 60, 100].map((v) => `<text x="11" y="${y(v) + 4}">${v}</text><path opacity=".16" stroke="currentColor" d="M24 ${y(v)}H314"/>`).join("")}
      <path stroke="currentColor" stroke-dasharray="4 3" d="M24 ${y(means[arm])}H314"/>
      ${marks}
    </svg>
  </figure>`;
}

function detail(i) {
  const { severity, fitted } = people[i];
  return `<span>Patient ${label(i)} · Severity ${severity}</span><strong>${calculation(fitted)}</strong>`;
}

export function predictionView(record, step) {
  const selected =
    Number.isInteger(record.patient) && people[record.patient]
      ? record.patient
      : 7;
  return `<div class="prediction-view">
    <p>${step.text}</p>
    <div class="prediction-key"><span>Observed</span><span>Predicted</span><span>Mean prediction</span></div>
    ${plot(1, selected)}${plot(0, selected)}
    <div class="prediction-math">
      <div role="status" data-contrast>${detail(selected)}</div>
      <div><span>All 100 patients</span><strong>${calculation(means)}</strong></div>
    </div>
    <p><strong>Outcome regression</strong> predicts both outcomes at each severity. The gap estimates the average benefit at that severity. Average all 100 predicted gaps to estimate the study effect.</p>
    <details class="adjustment-explanation"><summary>How does outcome regression work?</summary>
    <p>We fit a line to observed outcomes by severity in each treatment group. The two slopes can differ, so the predicted benefit can change with severity. We use both lines for every patient.</p>
    <p>The rings match the observed dots exactly in this simulation. In real studies, people at the same severity can have different outcomes. A prediction cannot tell us a person’s missing outcome with certainty.</p>
    <p>A causal interpretation requires adequate adjustment, both treatment choices at each severity and a suitable model for average outcomes.</p></details>
  </div>`;
}

export function bindPredictions(panel, record, save) {
  const view = panel.querySelector(".prediction-view");
  function select(i, plot) {
    record.patient = i;
    for (const mark of view.querySelectorAll("[data-patient]")) {
      const active = Number(mark.dataset.patient) === i;
      mark.setAttribute("aria-pressed", String(active));
      mark.tabIndex = active ? 0 : -1;
    }
    plot.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    view.querySelector("[data-contrast]").innerHTML = detail(i);
    save();
  }
  view.addEventListener("click", (event) => {
    const mark = event.target.closest("[data-patient]");
    if (mark) select(Number(mark.dataset.patient), mark.closest("svg"));
  });
  view.addEventListener("keydown", (event) => {
    const mark = event.target.closest("[data-patient]");
    if (!mark) return;
    const i = Number(mark.dataset.patient);
    const last = people.length - 1;
    const next = {
      ArrowLeft: Math.max(0, i - 1),
      ArrowRight: Math.min(last, i + 1),
      Home: 0,
      End: last,
      Enter: i,
      " ": i,
    }[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    select(next, mark.closest("svg"));
  });
}
