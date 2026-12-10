import { verdict } from "./foundations-verdict.js";
import { learningFrame, learningUrl } from "./learning.js";
import {
  observedPatients,
  observedComparison,
  repeatedDifferences,
} from "./foundations-study.js";
import {
  completeModule,
  readPilot,
  savePilot,
} from "./foundations-progress.js";
import { BENEFIT, SEVERITIES } from "./trajectory-model.js";
import "./foundations.css";

const stages = ["assign", "repeat", "school", "done"];
const saved = readPilot();
const state = {
  stage:
    saved.stage === "transfer" || saved.stage === "write"
      ? "school"
      : stages.includes(saved.stage)
        ? saved.stage
        : "assign",
  assignment: [0, 25, 50, 75, 100].includes(saved.assignment)
    ? saved.assignment
    : 100,
  severity: SEVERITIES.includes(saved.severity) ? saved.severity : null,
  sampleSize: [100, 1600].includes(saved.sampleSize) ? saved.sampleSize : 0,
};
const questions = {
  school: {
    prompt:
      "How can that happen, and what would ten times as many pupils under the same rule change?",
    choices: [
      "Tutoring harms pupils overall. Ten times as many pupils would show the harm more precisely.",
      "Pupils who start low are tutored more and also finish lower. More pupils would narrow the spread of estimates without removing the gap.",
      "The gap is chance in a small school. Ten times as many pupils would make it disappear.",
    ],
    replies: [
      "Within each starting-score group, tutored pupils improve more.",
      "To estimate the effect, compare pupils with the same starting score, then average over one shared mix of starting scores.",
      "A larger sample reduces chance variation. It leaves the difference in starting scores between the groups.",
    ],
    correct: 1,
  },
};
for (const [id, question] of Object.entries(questions)) {
  for (const key of [id, id + "First"]) {
    if (
      Number.isInteger(saved[key]) &&
      question.choices[saved[key]] !== undefined
    )
      state[key] = saved[key];
  }
}
learningFrame(
  "Did treatment harm these patients?",
  "observed-difference",
  '<nav class="course-location"><a href="?lesson=learn">Course modules</a> · Module 2 of 6</nav><section id="patient-pilot" class="panel patient-pilot"></section><p id="pilot-save" role="status"></p><details class="course-resources"><summary>Optional reading and experiments</summary><p><a href="?lesson=uncertainty">Explore confidence intervals</a> · <a href="?lesson=trajectory-landscape">Follow the patient trajectories</a> · <a href="https://miguelhernan.org/whatifbook">What If, chapters 7 and 10</a></p></details>',
);
const panel = document.querySelector("#patient-pilot");
function persist() {
  if (!savePilot({ ...state, current: "pilot" })) {
    document.querySelector("#pilot-save").textContent =
      "Progress is available for this visit. Browser storage is unavailable.";
  }
}
const format = (v) => v.toFixed(2);
const signed = (v) => (v >= 0 ? "+" : "−") + format(Math.abs(v));
function answerFeedback(question, choice) {
  const reply = question.replies[choice];
  if (!reply || question.correct === undefined) return reply || "";
  return `${verdict(choice === question.correct)}. ${reply}`;
}
function ask(id, action) {
  const question = questions[id];
  const selected = state[id];
  const canContinue =
    selected !== undefined &&
    (question.correct === undefined || question.correct === selected);
  const choices = question.choices
    .map(
      (label, index) =>
        `<label><input type="radio" name="answer" value="${index}" ${selected === index ? "checked" : ""}>${label}</label>`,
    )
    .join("");
  return `<fieldset><legend>${question.prompt}</legend>${choices}</fieldset>
    <p role="status" id="answer-feedback">${answerFeedback(question, selected)}</p>
    <button class="primary" data-next ${canContinue ? "" : "disabled"}>${action}</button>`;
}
function experiment() {
  const columns = SEVERITIES.map(
    (severity) =>
      `<button type="button" class="patient-column" data-severity="${severity}" aria-pressed="false"></button>`,
  ).join("");
  return `<p>Treatment adds 12 health points for every patient. Can you recover those 12 points by changing who gets treated?</p>
    <label for="assignment">Change who receives treatment among these 100 patients</label>
    <input id="assignment" type="range" min="0" max="100" step="25" value="${state.assignment}">
    <div class="pilot-axis"><span>Half treated at each severity</span><span>Favor sicker patients</span></div>
    <figure class="patient-sample"><figcaption>100 patients grouped by severity before treatment</figcaption>
    <p>Each dot is one patient. Each column holds 10 patients with the same starting severity. Select a column to compare treated and untreated patients within those 10.</p>
    <p class="sample-key"><span>● Treated</span> <span>○ Untreated</span></p>
    <div class="sample-columns" role="group" aria-label="Compare patients at one severity">${columns}</div>
    <div class="pilot-axis"><span>Milder</span><span>More severe</span></div></figure>
    <button id="whole-sample" type="button">Clear subset selection</button>
    <div id="comparison" aria-live="polite"></div>
    <button class="primary" data-next>Test a larger sample →</button>`;
}
function outcomeRow(label, arms, kind) {
  const [untreated, treated] = arms.map((arm) => arm.mean);
  const gap = treated - untreated;
  return `<div class="pilot-effect-row ${kind}">
    <div class="pilot-effect-label"><strong>${label}</strong><span>Gap ${signed(gap)}</span></div>
    <div class="pilot-outcome-track" aria-hidden="true">
      <i class="outcome-gap" style="left:${Math.min(untreated, treated)}%;width:${Math.abs(gap)}%"></i>
      <i class="outcome-marker untreated" style="left:${untreated}%"></i>
      <i class="outcome-marker treated" style="left:${treated}%"></i>
    </div>
    <small>○ ${arms[0].count} untreated · mean ${format(untreated)}<br>● ${arms[1].count} treated · mean ${format(treated)}</small>
  </div>`;
}
function updateComparison() {
  const patients = observedPatients(state.assignment / 100);
  for (const column of panel.querySelectorAll("[data-severity]")) {
    const severity = Number(column.dataset.severity);
    const members = patients.filter((p) => p.severity === severity);
    const treated = members.filter((p) => p.treatment).length;
    column.setAttribute(
      "aria-label",
      `Severity ${severity}, 10 of 100 patients, ${treated} treated and ${members.length - treated} untreated`,
    );
    column.setAttribute("aria-pressed", String(severity === state.severity));
    column.innerHTML =
      members
        .map((p) => `<i class="sample-dot arm-${p.treatment}"></i>`)
        .join("") + `<b>${severity}</b>`;
  }
  const all = state.severity === null;
  const { arms, strata } = observedComparison(patients);
  panel.querySelector("#whole-sample").hidden = all;
  panel.querySelector("#comparison").innerHTML =
    `<figure class="pilot-effects"><figcaption>Mean day-12 health · higher is better</figcaption>
      ${outcomeRow("All 100 patients", arms, "observed")}
      ${all ? "" : outcomeRow(`Selected 10 of 100 · severity ${state.severity}`, strata[state.severity], "within")}
      <div class="pilot-effect-axis" aria-hidden="true"><span>0</span><span>50</span><span>100</span></div>
    </figure>
    <p class="pilot-truth">True treatment effect: +${BENEFIT} points at every severity.</p>
    <p>${state.assignment === 0 ? "Both groups contain the same mix of mild and severe cases." : all ? "Sicker patients receive treatment more often. Select a severity to compare like with like." : "Try a milder or sicker column. Both health scores move together. The gap within a column stays at +12."}</p>`;
}
function repeatFigure(size) {
  const values = repeatedDifferences(size);
  const center = values.reduce((sum, value) => sum + value, 0) / values.length;
  const range = `${signed(Math.min(...values))} to ${signed(Math.max(...values))}`;
  const x = (value) => 24 + (value + 16) * 8;
  return `<figure><figcaption>${size.toLocaleString("en-US")} patients per study</figcaption>
    <svg class="pilot-repeats" viewBox="0 0 288 84" role="img" aria-label="60 crude differences. Mean ${signed(center)} points. Range ${range}.">
      <path d="M24 56H280 M${x(BENEFIT)} 8V58"/>
      ${values.map((v, i) => `<circle cx="${x(v)}" cy="${12 + (i % 7) * 6}" r="2.5"/>`).join("")}
      <text x="24" y="77">−16</text><text x="${x(0)}" y="77">0</text><text x="${x(BENEFIT)}" y="77" text-anchor="middle">+12 truth</text>
    </svg><small>Mean ${signed(center)} · Range ${range} points</small></figure>`;
}
function repeats() {
  const figures = [100, 1600]
    .filter((size) => size <= state.sampleSize)
    .map(repeatFigure)
    .join("");
  let action =
    '<button class="primary" id="repeat">Run 60 studies of 100 patients</button>';
  if (state.sampleSize === 100)
    action =
      '<button class="primary" id="repeat">Increase to 1,600 patients per study</button>';
  if (state.sampleSize === 1600)
    action = `<p>The larger studies cluster more tightly around the same biased difference. Increasing the sample leaves the assignment rule in place.</p><button class="primary" data-next>Try a new example →</button>`;
  return `<p>Keep treating sicker patients more often. What happens to the observed difference as studies get larger? Each dot shows the treated minus untreated mean in one sample.</p>${figures}${action}`;
}
function render(focus = true) {
  let body;
  switch (state.stage) {
    case "assign":
      body = experiment();
      break;
    case "repeat":
      body = repeats();
      break;
    case "school":
      body =
        "<p>A school offers extra tutoring mainly to pupils with low baseline scores. Within each starting-score group, tutored pupils improve more. Yet their average final score is lower than that of other pupils.</p>" +
        ask("school", "Finish this study");
      break;
    case "done":
      body =
        '<p>You explained how severity-based treatment assignment can reverse a comparison, and why a larger study can narrow its uncertainty while preserving the bias.</p><a class="primary" id="pilot-onward" href="' +
        learningUrl("foundations-adjustment") +
        '">Continue to adjustment choices →</a><p><a href="' +
        learningUrl("trajectory-landscape") +
        '">Explore the patient trajectories</a></p>';
      break;
  }
  const titles = [
    "Change who gets treated",
    "Repeat the study",
    "Explain a new case",
    "Study complete",
  ];
  const index = stages.indexOf(state.stage);
  panel.innerHTML =
    '<h2 tabindex="-1">' +
    titles[index] +
    "</h2>" +
    body +
    (index
      ? '<button class="text-button pilot-back" id="pilot-back">← Previous step</button>'
      : "");
  if (state.stage === "assign") updateComparison();
  if (focus) panel.querySelector("h2").focus();
}
panel.addEventListener("change", (event) => {
  if (event.target.name === "answer") {
    const choice = Number(event.target.value),
      id = state.stage,
      q = questions[id];
    state[id] = choice;
    state[id + "First"] ??= choice;
    document.querySelector("#answer-feedback").innerHTML = answerFeedback(
      q,
      choice,
    );
    panel.querySelector("[data-next]").disabled =
      q.correct !== undefined && choice !== q.correct;
    persist();
  }
});
panel.addEventListener("input", (event) => {
  if (event.target.id === "assignment") {
    state.assignment = Number(event.target.value);
    updateComparison();
    persist();
  }
});
panel.addEventListener("click", (event) => {
  const index = stages.indexOf(state.stage);
  const column = event.target.closest("[data-severity]");
  if (column || event.target.id === "whole-sample") {
    state.severity = column ? Number(column.dataset.severity) : null;
    updateComparison();
    persist();
    return;
  }
  if (event.target.matches("[data-next]")) state.stage = stages[index + 1];
  else if (event.target.id === "pilot-back") state.stage = stages[index - 1];
  else if (event.target.id === "repeat")
    state.sampleSize = state.sampleSize ? 1600 : 100;
  else if (event.target.id === "pilot-onward") {
    savePilot({ current: "adjustment" });
    return;
  } else return;
  if (state.stage === "done") completeModule("pilot");
  persist();
  render();
});
render(false);
