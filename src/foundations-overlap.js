import { supportStudy } from "./foundations-analysis.js";
import { observedComparison } from "./foundations-study.js";
import { BENEFIT } from "./trajectory-model.js";

const rules = ["balanced", "weak", "empty"];

export function overlapScene(setting) {
  return `<p>At severity 9, make treatment more common. Watch the untreated group.</p>
    <fieldset class="overlap-controls"><legend>Treated out of the same 10 patients</legend>
      ${[5, 9, 10].map((n, i) => `<label><input type="radio" name="support-rule" value="${i}" ${i === setting ? "checked" : ""}>${n} of 10</label>`).join("")}
    </fieldset><div class="overlap-result" aria-live="polite">${overlapResult(setting)}</div>`;
}

export function overlapResult(setting) {
  const patients = supportStudy(rules[setting]).filter((p) => p.severity === 9);
  const { arms } = observedComparison(patients);
  const gap = arms[0].mean === null ? null : arms[1].mean - arms[0].mean;
  return `<figure class="overlap-cohort"><figcaption>10 patients with the same starting severity</figcaption>
    <div class="overlap-people">${patients.map((p) => `<span class="overlap-person arm-${p.treatment}" aria-hidden="true">${p.treatment ? "●" : "○"}</span>`).join("")}</div>
    <div class="overlap-key"><span>● ${arms[1].count} treated</span><span>○ ${arms[0].count} untreated</span></div></figure>
    <div class="overlap-means"><h3>Mean day-12 health</h3>${[1, 0].map((a) => `<div class="overlap-arm"><span>${a ? "Treated" : "Untreated"}</span>${arms[a].mean === null ? '<strong class="overlap-missing">No untreated patients</strong>' : `<div class="overlap-bar arm-${a}" aria-hidden="true"><i style="width:${arms[a].mean}%"></i></div><strong>${arms[a].mean.toFixed(0)}</strong>`}</div>`).join("")}</div>
    <div class="overlap-gap"><span>Observed gap <strong>${gap === null ? "Unavailable" : "+" + gap.toFixed(0)}</strong></span><span>True effect <strong>+${BENEFIT}</strong></span></div>
    <p>${["Both groups contribute five outcomes to the comparison.", "One patient now supplies the entire untreated mean.", "Without an untreated outcome at severity 9, there is no observed gap to calculate."][setting]}</p>`;
}
