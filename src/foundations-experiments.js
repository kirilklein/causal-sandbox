import { effectFigure } from "./foundations-effect.js";
import { observedPatients, observedComparison } from "./foundations-study.js";
import {
  weightPatients,
  hiddenStudy,
  curvedStudy,
  trainingGroups,
  predictedMeans,
} from "./foundations-analysis.js";

const patients = observedPatients(1);
const { arms, strata } = observedComparison(patients);
const format = (value) => value.toFixed(2);
const signed = (value) => (value >= 0 ? "+" : "−") + format(Math.abs(value));
function means(values) {
  return `<div class="pilot-means">${[
    ["Treated", format(values[1])],
    ["Untreated", format(values[0])],
    ["Difference", signed(values[1] - values[0])],
  ]
    .map(
      ([label, value]) =>
        `<div><span>${label}</span><strong>${value}</strong></div>`,
    )
    .join("")}</div><small>Mean day-12 health, in points</small>`;
}
export const settings = {
  predict: ["Nobody treated", "Everyone treated"],
  within: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"],
  hidden: [
    "Measured severity only",
    "Reveal the hidden cause and adjust for it",
  ],
  curve: ["Straight line", "Add a quadratic term"],
};
const labels = {
  predict: "Set treatment for prediction",
  within: "Baseline severity",
  hidden: "Available adjustment",
  curve: "Outcome model",
};
export function experimentControl(id, index, severity = 9) {
  if (!settings[id]) return "";
  return `<label for="course-setting">${labels[id]}</label><select id="course-setting">${settings[id].map((label, i) => `<option value="${i}" ${i === index ? "selected" : ""}>${label}</option>`).join("")}</select>${id === "curve" ? `<label for="inspect-fit">Inspect severity</label><select id="inspect-fit">${strata.map((_, i) => `<option value="${i}" ${i === severity ? "selected" : ""}>${i}</option>`).join("")}</select>` : ""}`;
}
function fitPlot(points, severity) {
  const x = (i) => 32 + i * 26,
    y = (v) => 118 - v * 1.32;
  const line = points.map((p, i) => x(i) + "," + y(p.predicted)).join(" ");
  return `<figure class="course-fit"><figcaption>Untreated health by baseline severity</figcaption>
  <svg viewBox="0 0 298 146" role="img" aria-label="Dots are observed group means. The line is the fitted model. At severity ${severity} the mean is ${format(points[severity].observed)} and the prediction is ${format(points[severity].predicted)}.">
  ${[0, 40, 80].map((v) => `<path d="M26 ${y(v)}H275"/><text x="21" y="${y(v) + 4}" text-anchor="end">${v}</text>`).join("")}
  <polyline points="${line}"/>${points.map((p, i) => `<circle cx="${x(i)}" cy="${y(p.observed)}" r="${i === severity ? 5 : 3}"/>`).join("")}
  <text x="28" y="139">0 · mild</text><text x="275" y="139" text-anchor="end">9 · severe</text></svg>
  <small>Dots: observed mean health · Line: fitted untreated health</small></figure>`;
}
export function experimentResult(id, setting, severity = 9) {
  switch (id) {
    case "predict": {
      const values = predictedMeans();
      return `<div class="course-readout"><strong>Predicted mean: ${format(values[setting])} health points</strong><p>100 predictions, one per patient if ${setting ? "everyone received" : "nobody received"} treatment.</p></div>`;
    }
    case "within": {
      const cell = strata[setting];
      return `<p>Severity ${setting} includes ${cell[1].count} treated and ${cell[0].count} untreated patients.</p>${means(cell.map((c) => c.mean))}`;
    }
    case "standardize": {
      const shares = [0, 1].map((arm) =>
        strata.map((cell) => {
          const observedShare = cell[arm].count / arms[arm].count;
          const studyShare = (cell[0].count + cell[1].count) / patients.length;
          return observedShare + ((studyShare - observedShare) * setting) / 100;
        }),
      );
      const averages = shares.map((mix, arm) =>
        mix.reduce((sum, share, i) => sum + share * strata[i][arm].mean, 0),
      );
      const percent = (fraction) => +(100 * fraction).toFixed(1) + "%";
      const group = strata[severity];
      return `<figure class="severity-mix"><figcaption>How much each severity counts · select a column</figcaption>
        <div class="mix-columns"><div class="mix-labels"><span>Treated</span><span>Untreated</span></div>
        ${strata
          .map(
            (
              _,
              i,
            ) => `<button type="button" class="mix-column" data-mix-severity="${i}" aria-label="Inspect severity ${i}" aria-pressed="${i === severity}">
          ${[1, 0].map((arm) => `<span><i class="arm-${arm}" style="height:${500 * shares[arm][i]}%"></i></span>`).join("")}</button>`,
          )
          .join("")}</div>
        <div class="pilot-axis"><span>Mildest</span><span>Sickest</span></div></figure>
        <p class="mix-detail"><strong>Severity ${severity}${severity === 9 ? " · sickest" : severity === 0 ? " · mildest" : ""}</strong><br>
        Treated: ${+group[1].mean.toFixed(1)} health points · ${percent(shares[1][severity])} of treated average<br>
        Untreated: ${+group[0].mean.toFixed(1)} health points · ${percent(shares[0][severity])} of untreated average</p>
        <div class="adjustment-readout">${effectFigure(averages[1] - averages[0], "Effect across all 100 patients (points)")}</div>
        <p>${setting === 100 ? "Giving each severity the same share in both averages recovers the 12-point benefit. This is standardization." : setting > 0 ? "The two mixes are closer. The health scores at each severity are the same as before." : "Treated patients score 12 points higher at every severity. Pooled together, they look worse because more of them were sick to begin with."}</p>`;
    }
    case "weight": {
      const sickest = strata.at(-1);
      const total = sickest[0].count + sickest[1].count;
      const estimate = setting
        ? weightPatients(patients).effect
        : arms[1].mean - arms[0].mean;
      return `<figure class="weight-patients"><figcaption>The ${total} sickest patients</figcaption><small>One block per patient. Width shows how much their outcome counts.</small>
        ${[1, 0]
          .map((arm) => {
            const count = sickest[arm].count;
            const weight = setting ? total / count : 1;
            return `<div><strong>${count} ${arm ? "treated" : "untreated"}</strong> · weight ${Number(weight.toFixed(2))} each</div><div class="weight-track" aria-hidden="true">${Array.from({ length: count }, () => `<i class="arm-${arm}" style="width:${(100 * weight) / total}%"></i>`).join("")}</div>`;
          })
          .join("")}</figure>
        <div class="adjustment-readout">${effectFigure(estimate, "Effect across all 100 patients (health points)")}</div>
        <p>${setting ? "The lone untreated patient now carries the same total weight as the nine treated patients in this group." : "The sickest patients contribute mostly to the treated average."}</p>`;
    }
    case "hidden": {
      const result = hiddenStudy();
      return `<div class="course-readout"><strong>Adjusted difference: ${format(setting ? result.withFrailty : result.adjusted)} points</strong><p>${setting ? "Half the patients are frail. Frailty lowers health by 20 points. Within each severity, four of five treated patients are frail versus one of five untreated. Comparing within both severity and frailty recovers the simulated effect." : "Each severity has five treated and five untreated patients. On measured severity the groups look perfectly balanced."}</p></div>`;
    }
    case "curve": {
      const result = curvedStudy(Boolean(setting));
      return `${fitPlot(result.points, severity)}<div class="course-readout"><strong>Adjusted difference: ${format(result.effect)} points</strong><p>At severity ${severity}, observed untreated health averages ${format(result.points[severity].observed)}. The model predicts ${format(result.points[severity].predicted)} points.</p></div>`;
    }
    case "employment":
      return trainingGroups
        .map(
          (group) =>
            `<section class="course-readout"><strong>${group.name}</strong><p>Employed after an offer: ${group.offer.join(" of ")}.<br>Employed without an offer: ${group.usual.join(" of ")}.</p></section>`,
        )
        .join("");
    case "estimates": {
      const [untreated, treated] = predictedMeans();
      const values = [
        arms[1].mean - arms[0].mean,
        observedComparison(patients).standardized,
        treated - untreated,
        weightPatients(patients).effect,
      ];
      return `<div class="pilot-means course-estimates">${["Crude", "Standardized", "Regression", "Weighted"].map((label, i) => `<div><span>${label}</span><strong>${signed(values[i])}</strong></div>`).join("")}</div><small>Treated minus untreated mean day-12 health, in points</small>`;
    }
    default:
      return "";
  }
}

export function explored(id, seen = []) {
  if (!settings[id]) return true;
  return seen.length >= 2;
}
