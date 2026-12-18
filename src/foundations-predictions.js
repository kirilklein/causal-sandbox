import { profiles } from "./trajectory-model.js";
import { outcomeModel } from "./foundations-analysis.js";

const { predictions, means } = outcomeModel();
const people = profiles().map(({ id }) => predictions.find((p) => p.id === id));
const y = (score) => 130 - score * 1.2;
const points = (value) => +value.toFixed(1);

function plot(arm, show) {
  const title = arm
    ? "If everyone received treatment"
    : "If nobody received treatment";
  const marks = people
    .map(({ treatment, score, fitted }, i) => {
      const x = 36 + i * 29;
      const label = String(i + 1).padStart(2, "0");
      const observed = treatment === arm;
      const description = observed ? "observed " + points(score) : "unobserved";
      const value = show ? fitted[arm] : observed ? score : null;
      return `<g role="img" aria-label="Patient ${label}, ${description}${show ? ", predicted " + points(value) : ""}">
      ${observed ? `<circle class="observed-score" cx="${x}" cy="${y(score)}" r="4"/>` : ""}
      ${show ? `<circle class="fitted-score" cx="${x}" cy="${y(value)}" r="7"/>` : ""}
      ${value === null ? '<text y="120" x="' + x + '">?</text>' : i === 7 ? `<text x="${x}" y="${y(value) + 21}">${points(value)}</text>` : ""}
      <text x="${x}" y="136">${label}</text></g>`;
    })
    .join("");
  return `<figure class="prediction-plot arm-${arm}">
    <figcaption>${title}</figcaption>
    <svg viewBox="0 0 318 142" role="group" aria-label="${title}, day-12 health points">
      <rect x="223" y="2" width="32" height="138" opacity=".1" fill="currentColor"/>
      ${[20, 60, 100].map((v) => `<text x="11" y="${y(v) + 4}">${v}</text><path opacity=".2" stroke="currentColor" d="M24 ${y(v)}H314"/>`).join("")}
      ${show ? `<path stroke="currentColor" stroke-dasharray="4 3" d="M24 ${y(means[arm])}H314"/>` : ""}
      ${marks}
    </svg>
    ${show ? `<strong>Predicted mean · all 100 patients · ${points(means[arm])}</strong>` : ""}
    </figure>`;
}

export function predictionView(show) {
  return `<div class="prediction-view">
    <p>Ten patients from Module 1, ordered by severity. Solid dots show observed scores. ${show ? "Rings show model predictions. Dashed lines mark their averages." : "Question marks show missing scores."}</p>
    ${plot(1, show)}${plot(0, show)}
    ${
      show
        ? `<div class="course-readout"><strong>Estimated effect · ${points(means[1])} − ${points(means[0])} = +${points(means[1] - means[0])} points</strong>
    <p>Outcome regression uses observed scores to learn how average health depends on severity and treatment. Without treatment, the model predicts an average of ${points(people[7].fitted[0])} for patients as sick as Patient 08. We still cannot know Patient 08’s missing score.</p></div>
    <details class="adjustment-explanation"><summary>Why do the rings fit the dots so closely?</summary><p>In this simulation, severity and treatment determine the score exactly, and the model fits that relationship. Real patients with the same severity and treatment can have different outcomes.</p><p>A causal interpretation still requires adequate adjustment, both treatment choices at each severity and a suitable model for average health.</p></details>`
        : "<p>Add predictions to see how the same patients contribute to both averages.</p>"
    }
    </div>`;
}
