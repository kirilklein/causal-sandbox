import { observedPatients } from "./foundations-study.js";
import { BENEFIT } from "./trajectory-model.js";
import { selectedNodes } from "./adjustment-model.js";
import { graphMarkup } from "./quiz-graph.js";

// Four equally frequent recovery profiles per patient preserve the severity mix.
// Recovery rates are 1/4 without treatment and 3/4 with treatment.
const patients = observedPatients(1);
const recoveryPatients = patients.flatMap((p) =>
  Array.from({ length: 4 }, (_, rank) => {
    const M = Number(rank < (p.treatment ? 3 : 1));
    return { ...p, M, score: p.score - 6 * p.treatment + 12 * M - 3 };
  }),
);
// Independent referral tendency and prognosis. Either qualifies a patient for entry.
const registryPatients = Array.from({ length: 100 }, (_, i) => {
  const referral = Number(i % 50 < 25);
  const prognosis = Number(i < 50);
  const treatment = Number(i % 25 < (referral ? 20 : 5));
  return {
    treatment,
    registered: referral || prognosis,
    score: 40 + 24 * prognosis + BENEFIT * treatment,
  };
});

export function adjustmentResult(id, choice) {
  const selected = selectedNodes(choice);
  const rows =
    id === "collider"
      ? registryPatients.filter((p) => !selected.includes("K") || p.registered)
      : id === "mediator"
        ? recoveryPatients
        : patients;
  const groups = new Map();
  for (const p of rows) {
    const key = [
      selected.includes("C") ? p.severity : "",
      selected.includes("M") ? p.M : "",
    ].join("/");
    if (!groups.has(key))
      groups.set(key, [
        { n: 0, sum: 0 },
        { n: 0, sum: 0 },
      ]);
    const arm = groups.get(key)[p.treatment];
    arm.n++;
    arm.sum += p.score;
  }
  let estimate = 0;
  for (const [u, t] of groups.values())
    estimate += ((u.n + t.n) / rows.length) * (t.sum / t.n - u.sum / u.n);
  return { estimate, count: rows.length };
}

const instructions = {
  common:
    "Sicker patients receive treatment more often and tend to finish with lower health scores. Select severity (C) to compare patients who started equally sick.",
  mediator:
    "Treatment also helps through early recovery (M). Try severity alone, then add recovery. Watch how much benefit each comparison captures.",
  collider:
    "Referral tendency (U) and prognosis (V) both influence registry entry (K). Select K to keep only registered patients.",
};
export function adjustmentScene(step) {
  return `<p>${instructions[step.id]}</p><div class="adjustment-input adjustment-scene">${graphMarkup(step.graph, { interactive: true, showLabels: true })}<p class="adjustment-summary"></p><div class="adjustment-readout" aria-live="polite"></div></div>`;
}
export function paintAdjustment(root, step, choice) {
  const { estimate, count } = adjustmentResult(step.id, choice);
  const nodes = selectedNodes(choice);
  const signed = (n) => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(2);
  const status =
    step.id === "collider"
      ? `${count} of 100 patients · ${nodes.includes("K") ? "registry only" : "whole sample"}`
      : nodes.length
        ? "Comparing within " +
          nodes
            .map((n) =>
              step.graph.facts.find(([id]) => id === n)[1].toLowerCase(),
            )
            .join(" and ") +
          " groups"
        : "Comparing all treated with all untreated patients";
  root.querySelector(".adjustment-summary").textContent = status;
  for (const edge of root.querySelectorAll("[data-path]")) {
    const [from, to] = edge.dataset.path.split(":");
    const isBlocked =
      (nodes.includes("C") && from === "C") ||
      (nodes.includes("M") && (from === "M" || to === "M"));
    edge.classList.toggle("held-fixed-path", isBlocked);
    edge.classList.toggle(
      "registry-path",
      nodes.includes("K") && !(from === "A" && to === "Y"),
    );
  }
  const caption =
    step.id === "collider"
      ? nodes.length
        ? "Within the registry, treatment now carries information about prognosis."
        : "Referral tendency and prognosis are independent in the full sample."
      : nodes.includes("M")
        ? "Holding recovery fixed leaves out the benefit that passes through M."
        : nodes.includes("C")
          ? "Both treatment groups now contribute the same mix of baseline severities."
          : "The treated group includes more severely ill patients.";
  root.querySelector(".adjustment-readout").innerHTML =
    `<figure><figcaption>Effect on later health (points)</figcaption>${[
      ["Estimated", estimate],
      ["True total effect", BENEFIT],
    ]
      .map(
        ([label, v]) =>
          `<div class="adjustment-bar"><span>${label}</span><strong>${signed(v)}</strong><div aria-hidden="true"><i style="left:${50 + Math.min(v, 0) * 2.5}%;width:${Math.abs(v) * 2.5}%"></i></div></div>`,
      )
      .join(
        "",
      )}<div class="adjustment-axis" aria-hidden="true"><span>−20</span><span>0</span><span>+20</span></div></figure><p>${caption}</p>`;
}
