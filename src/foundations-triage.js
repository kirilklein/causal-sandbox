import { bindFit, fitScene, fits } from "./foundations-fit.js";
import { differenceFigure } from "./foundations-effect.js";

const checks = [
  ["fit", "Model fit"],
  ["overlap", "Overlap"],
  ["assignment", "Treatment choice"],
];

function overlap() {
  const groups = ["treatedCount", "untreatedCount"].map((key, i) => {
    const counts = fits[0].points.map((point) => point[key]);
    const name = i ? "Untreated" : "Treated";
    return `<div class="frailty-group arm-${1 - i}">
      <div class="frailty-label"><strong>${name}</strong></div>
      <div class="sample-columns" role="img" aria-label="${name} from mildest to sickest: ${counts.join(", ")}">
      ${counts.map((n) => `<div>${'<i class="sample-dot"></i>'.repeat(n)}</div>`).join("")}
      </div></div>`;
  });
  return `<p>Can we compare treated and untreated patients at every severity?</p>
    <figure class="frailty-grid report-groups">
      <figcaption>One dot per patient · One column per severity</figcaption>
      ${groups.join("")}
      <div class="pilot-axis"><span>Mildest</span><span>Sickest</span></div>
    </figure>
    <p>Both groups appear in every column. We can compare treated and untreated patients at every severity.</p>`;
}

export function renderTriage(panel, step, record, save, finish, focus) {
  const review = (record.review ??= { view: "fit", setting: 0 });
  const original = "+" + fits[0].effect.toFixed(1);
  panel.innerHTML = `<p class="sample-note">Activity 4 of 4 · Review a study</p>
    <h2 tabindex="-1">${step.title}</h2>
    <blockquote class="study-claim">“We adjusted for severity and estimated an average treatment benefit of <strong>${original} points</strong>.”</blockquote>
    <p>Check whether the study supports a fair comparison and whether the model fits the data.</p>
    <div class="review-tools" role="group" aria-label="Study checks">
      ${checks.map(([key, label]) => `<button type="button" data-review="${key}" aria-controls="review-${key}">${label}<span></span></button>`).join("")}
    </div>
    <section id="review-fit">
      ${fitScene({ text: "Keep the same patients and adjust for the same variable. What happens if you change only the shape of the model?" })}
    </section>
    <section id="review-overlap">${overlap()}</section>
    <section id="review-assignment">
      <p>Did the clinic use anything besides severity to choose who received treatment?</p>
      <details class="adjustment-explanation" data-protocol>
      <summary>Read the clinic’s treatment protocol</summary>
      <blockquote class="study-claim">“Severity determined how many treatment places each group received. We drew names at random within each group.”</blockquote>
      <p>Random assignment within each group means that adjusting for severity is enough here.</p></details>
    </section>
    <div class="review-result" role="status"></div>
    <div class="course-actions"><button data-back>← Previous activity</button>
      <button class="primary" data-next-activity disabled>Finish module →</button></div>`;

  const next = panel.querySelector("[data-next-activity]");
  const result = panel.querySelector(".review-result");
  const tools = panel.querySelectorAll("[data-review]");
  function update() {
    const pending = [];
    tools.forEach((button) => {
      const key = button.dataset.review;
      const active = key === review.view;
      panel.querySelector("#review-" + key).hidden = !active;
      button.setAttribute("aria-pressed", String(active));
      button.querySelector("span").textContent = review[key] ? " ✓" : "";
      if (!review[key]) pending.push(key);
    });
    next.disabled = pending.length > 0;
    result.innerHTML = pending.length
      ? `<p class="sample-note">${checks.length - pending.length} of 3 checks complete${pending.includes("fit") ? " · Try the curve" : pending.includes("overlap") ? " · Inspect overlap" : " · Read the treatment protocol"}</p>`
      : `<h3>Even when the causal assumptions hold, the wrong model can bias the estimate.</h3><p>The analyst adjusted for the right variable. But the straight line missed the curve in the data and underestimated the treatment benefit.</p>`;
  }
  tools.forEach((button) =>
    button.addEventListener("click", () => {
      review.view = button.dataset.review;
      if (review.view === "overlap") review.overlap = true;
      update();
      save();
    }),
  );
  const protocol = panel.querySelector("[data-protocol]");
  protocol.open = Boolean(review.protocolOpen);
  protocol.addEventListener("toggle", () => {
    review.protocolOpen = protocol.open;
    if (protocol.open) review.assignment = true;
    update();
    save();
  });
  bindFit(panel, review, save, (model) => {
    if (model) review.fit = true;
    if (review.fit)
      panel.querySelector("#review-fit > p").textContent =
        "Both models adjust for severity. The estimates differ because only the curve follows the observed pattern.";
    panel.querySelector(".fit-estimate").classList.add("course-estimates");
    panel.querySelector(".fit-estimate").innerHTML = differenceFigure(
      "Estimated benefit in points",
      [
        ["Analyst’s line", fits[0].effect],
        ...(review.fit ? [["Curve", fits[1].effect]] : []),
      ],
      1,
    );
    update();
  });
  next.addEventListener("click", finish);
  if (focus) panel.querySelector("h2").focus();
}
