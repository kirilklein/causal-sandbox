import { predictionView } from "./foundations-predictions.js";
import { differenceFigure, effectFigure } from "./foundations-effect.js";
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
function severityShares(setting) {
  return [0, 1].map((arm) =>
    strata.map((cell) => {
      const observedShare = cell[arm].count / arms[arm].count;
      const studyShare = (cell[0].count + cell[1].count) / patients.length;
      return observedShare + ((studyShare - observedShare) * setting) / 100;
    }),
  );
}

export function mixExample(setting, severity) {
  const share = severityShares(setting)[1][severity];
  const mean = strata[severity][1].mean;
  const value = share * mean;
  const rounded = +value.toFixed(2);
  const exact = Number.isInteger(mean) && Math.abs(rounded - value) < 1e-8;
  return `Patients at severity ${severity} contribute ${+(100 * share).toFixed(1)}% × ${+mean.toFixed(2)} ${exact ? "=" : "≈"} ${rounded} points to the treated average.`;
}

export function severityColumns(value, mix) {
  const shares = mix === undefined ? null : severityShares(mix);
  return strata
    .map((cell, i) => {
      const values = [1, 0].map((arm) =>
        shares ? +(shares[arm][i] * 100).toFixed(1) : cell[arm].count,
      );
      const unit = shares ? "%" : "";
      const description = `Severity ${i}, ${values[0]}${unit} treated, ${values[1]}${unit} untreated`;
      return `<button type="button" class="mix-column" data-mix-severity="${i}" aria-label="${description}" title="${description}" aria-pressed="${i === value}">
      ${values.map((v, j) => `<i class="arm-${1 - j}" style="height:${v * (shares ? 5 : 10)}%"></i>`).join("")}
      <span>${i}</span></button>`;
    })
    .join("");
}

export function severitySlider(id, value, mix) {
  const counts = mix === undefined;
  return `<figure class="severity-mix">
    <figcaption><strong>${counts ? "Patients" : "Share"}</strong>
      <span class="arm-1">Treated</span><span class="arm-0">Untreated</span></figcaption>
    <div class="severity-plot">
      <div class="mix-labels" aria-hidden="true"><span>${counts ? "10" : "20%"}</span><span>${counts ? "5" : "10%"}</span><span>0</span></div>
      <div class="mix-columns">${severityColumns(value, mix)}</div>
      <input class="severity-slider" id="${id}" type="range" min="0" max="9" value="${value}">
      <div class="pilot-axis"><span>Mildest</span><label for="${id}">Severity</label><span>Sickest</span></div>
    </div></figure>`;
}

export function overallGapFigure() {
  return `<div class="overall-gap-callout"><span>Overall outcome gap</span><strong>${signed(arms[1].mean - arms[0].mean)}</strong></div>`;
}

function severityBars(index, shares) {
  const cell = strata[index];
  const low = Math.min(cell[0].mean, cell[1].mean);
  const gap = cell[1].mean - cell[0].mean;
  const gapLabel = (gap >= 0 ? "+" : "−") + +Math.abs(gap).toFixed(1);
  return `<div class="mix-detail">
    <span>Severity ${index}</span><span>Outcome</span><span>Share</span>
    ${[1, 0]
      .map((arm) => {
        const { mean, count } = cell[arm];
        const fraction = shares ? shares[arm][index] : count / arms[arm].count;
        return `<span>${arm ? "Treated" : "Untreated"}</span>
        <div class="severity-value" role="img" aria-label="Average outcome: ${+mean.toFixed(1)}" title="Average outcome: ${+mean.toFixed(1)}"><span><i class="arm-${arm}" style="width:${mean}%"></i></span></div>
        <span class="severity-share">${shares ? "" : `${count}/${arms[arm].count} = `}<strong>${+(fraction * 100).toFixed(1)}%</strong></span>`;
      })
      .join("")}
    <span></span><div class="outcome-gap-bracket" role="img" aria-label="Within-severity gap: ${gapLabel}"><span style="left:${low}%;width:${Math.abs(gap)}%"><strong>${gapLabel}</strong></span></div>
  </div>`;
}
export const settings = {
  predict: ["Observed scores only", "Add model predictions"],
  hidden: [
    "Measured severity only",
    "Reveal the hidden cause and adjust for it",
  ],
  curve: ["Straight line", "Add a quadratic term"],
};
const labels = {
  predict: "Day-12 health scores",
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
    case "predict":
      return predictionView(setting);
    case "within": {
      return `${severityBars(severity)}
        <p>The larger the share, the more that outcome counts. Sicker patients have lower outcomes and make up more of the treated group. That pulls its average below the untreated average.</p>`;
    }
    case "standardize": {
      const shares = severityShares(setting);
      const averages = shares.map((mix, arm) =>
        mix.reduce((sum, share, i) => sum + share * strata[i][arm].mean, 0),
      );
      return `${severityBars(severity, shares)}
        <div class="adjustment-readout">${effectFigure(averages[1] - averages[0], "Overall outcome gap")}</div>
        <p>${setting === 100 ? "In a randomized controlled trial, random assignment tends to balance severity, though chance differences can remain. Here, <strong>standardization</strong> gives each severity exactly 10% of both averages. Nobody switches treatment." : setting > 0 ? "Only the shares change. The gap within each severity stays fixed." : "Each average still uses its own group’s shares."}</p>`;
    }
    case "weight": {
      const sickest = strata.at(-1);
      const total = sickest[0].count + sickest[1].count;
      const weighted = setting ? weightPatients(patients) : null;
      const target = (100 * total) / patients.length;
      const estimate = weighted ? weighted.effect : arms[1].mean - arms[0].mean;
      return `<figure class="weight-patients">
        <figcaption>Share of each average from the ${total} sickest patients</figcaption>
        <small>Each block is one patient. Wider blocks count more.</small>
        <div class="weight-target">Study share · ${target}%</div>
        ${[1, 0]
          .map((arm) => {
            const count = sickest[arm].count;
            const weight = weighted ? total / count : 1;
            const mass = weighted ? weighted.mass[arm] : arms[arm].count;
            const share = (100 * count * weight) / mass;
            const width = (50 * share) / (count * target);
            return `<div class="weight-label"><span>${count} ${arm ? "treated" : "untreated"} · weight ${+weight.toFixed(2)}${count > 1 ? " each" : ""}</span><strong>${+share.toFixed(1)}%</strong></div>
            <div class="weight-track" aria-hidden="true">${Array.from({ length: count }, () => `<i class="arm-${arm}" style="width:${width}%"></i>`).join("")}</div>`;
          })
          .join("")}
      </figure>
      <div class="adjustment-readout">${effectFigure(estimate, "Overall outcome gap")}</div>
      <p>${weighted ? "The sickest patients now count equally in both averages, just as in standardization. One patient supplies the entire untreated share." : "The sickest patients have nine times as much influence on the treated average as on the untreated average."}</p>`;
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
      const comparisons = [
        ["Crude gap", arms[1].mean - arms[0].mean],
        ["Standardization", observedComparison(patients).standardized],
        ["Outcome regression", treated - untreated],
        ["Weighting", weightPatients(patients).effect],
      ];
      return `<div class="adjustment-readout course-estimates">${differenceFigure("Outcome difference in points", comparisons)}</div>
        <p>Standardization matches severity shares. Weighting recreates those shares. Regression predicts both outcomes for each patient and fits the pattern exactly here.</p>`;
    }
    default:
      return "";
  }
}

export function explored(id, seen = []) {
  if (!settings[id]) return true;
  return seen.length >= 2;
}
