const treatment = (a) => (a ? "Treated" : "Untreated");
const fmt = (x) => (Number.isFinite(x) ? x.toFixed(3) : "Unavailable");
const percent = (n, total) =>
  total ? `${((100 * n) / total).toFixed(1)}%` : "Unavailable";

export function decisionView(data, selected = 0) {
  const first = [0, 1].map(() => ({ n: 0, high: 0 }));
  const groups = [0, 1].map(() => ({ indices: [], treated: 0 }));
  let minimum = Infinity,
    maximum = -Infinity;
  data.forEach((d, i) => {
    first[d.A1].n++;
    first[d.A1].high += d.L;
    groups[d.L].indices.push(i);
    groups[d.L].treated += d.A2;
    // Cover either second decision so the score axis stays fixed when its rule changes.
    const withoutSecond = d.Y + d.A2;
    minimum = Math.min(minimum, withoutSecond - 1);
    maximum = Math.max(maximum, withoutSecond);
  });
  groups.forEach((group) => {
    const n = Math.min(24, group.indices.length);
    group.shown = Array.from(
      { length: n },
      (_, i) => group.indices[Math.floor((i * group.indices.length) / n)],
    );
    if (group.indices.includes(selected) && !group.shown.includes(selected))
      group.shown[n - 1] = selected;
  });
  return {
    first,
    groups,
    domain: data.length
      ? [Math.floor(minimum / 2) * 2, Math.ceil(maximum / 2) * 2]
      : [0, 2],
  };
}

export function patientJourney() {
  return `<section class="patient-journey" aria-labelledby="journey-heading">
    <p class="eyebrow">ONE VARIABLE · TWO CAUSAL ROLES</p>
    <h2 id="journey-heading">Severity connects the two decisions</h2>
    <section class="severity-origin" aria-labelledby="severity-origin-title">
      <div class="decision-heading"><span class="decision-number">1</span><div><h3 id="severity-origin-title">First treatment changes severity</h3><p class="small">In this simulation, treatment lowers the chance of high severity from 70% to 30%.</p></div></div>
      <div class="severity-comparison">${[0, 1].map((a) => `<div class="severity-row"><strong>${treatment(a)} at visit 1</strong><div id="severity-bar-${a}" class="severity-bar" role="img"><span class="severity-low"></span><span class="severity-high"></span></div><p id="severity-count-${a}" class="small"></p></div>`).join("")}</div>
      <p class="small severity-legend"><span><i class="low-swatch"></i> Low severity</span><span><i class="high-swatch"></i> High severity</span><span>Bars show this sample.</span></p>
    </section>
    <section class="second-decision" aria-labelledby="second-decision-title">
      <div class="decision-heading"><span class="decision-number">2</span><div><h3 id="second-decision-title">Who gets treated at the next visit?</h3><p class="small">Switch the rule. Watch the same patients change treatment status.</p></div></div>
      <div class="longitudinal-steps decision-rules" role="group" aria-label="Second treatment rule">
        <button data-stage="0" aria-pressed="true">Randomized</button><button data-stage="1" aria-pressed="false">Responds to severity</button>
      </div>
      <div class="severity-groups">${[0, 1].map((l) => `<section class="severity-group" aria-labelledby="severity-title-${l}"><div class="severity-group-heading"><h4 id="severity-title-${l}">${l ? "High" : "Low"} severity</h4><span class="small" id="severity-total-${l}"></span></div><div class="decision-probability"><strong id="decision-chance-${l}"></strong><span>chance of treatment<br/>at visit 2</span></div><div class="probability-track" aria-hidden="true"><span id="decision-chance-bar-${l}"></span></div><div id="severity-patients-${l}" class="severity-patients" role="group" aria-label="Patients with ${l ? "high" : "low"} severity"></div><p id="severity-received-${l}" class="small"></p></section>`).join("")}</div>
      <div class="decision-legend"><span><i class="person-key treated">+</i> Treated at visit 2</span><span><i class="person-key untreated">−</i> Untreated at visit 2</span></div>
      <p class="small">24 patients shown per group; counts use the full sample. Select a sphere to inspect a patient.</p>
      <div id="decision-weighting" class="decision-weighting" hidden><button data-stage="2" aria-pressed="false">Try sequential weighting</button><span class="small">Keep the patients. Change their contributions.</span></div>
      <p id="stage-explanation" class="decision-takeaway" aria-live="polite"></p>
    </section>
    <section class="selected-patient" aria-labelledby="selected-patient-title">
      <div class="patient-selector"><label id="selected-patient-title" for="person">Patient <output id="person-number" for="person">1</output></label><input id="person" type="range" min="1" max="2400" step="1" value="1"/></div>
      <dl class="patient-facts" aria-live="polite"><div><dt>Visit 1</dt><dd id="selected-first"></dd></div><div><dt>Updated severity</dt><dd id="selected-severity"></dd></div><div><dt>Visit 2</dt><dd id="selected-second"></dd></div><div><dt>Final score</dt><dd id="selected-outcome"></dd></div></dl>
      <p id="selected-weight" class="small" hidden></p>
    </section>
    <details class="decision-outcomes"><summary>See the observed outcomes on a score scale</summary><p class="small">Each dot is a displayed patient. Horizontal position is their actual final score; rows separate severity groups. Lower scores are better. These observed groups are not a causal-effect comparison.</p><svg id="decision-outcomes" viewBox="0 0 760 200" role="img" aria-label="Observed final symptom scores by updated severity"></svg></details>
  </section>`;
}

export function setupPatientJourney() {
  const el = (id) => document.getElementById(id);
  const root = document.querySelector(".patient-journey");
  let current;
  let lastWidth;
  new ResizeObserver(([entry]) => {
    if (entry.contentRect.width === lastWidth) return;
    lastWidth = entry.contentRect.width;
    if (current) renderOutcomes(current);
  }).observe(root);

  function renderOutcomes({ sample, view, selected }) {
    const [lo, hi] = view.domain;
    const style = getComputedStyle(root);
    const width =
      root.clientWidth -
      parseFloat(style.paddingLeft) -
      parseFloat(style.paddingRight);
    const left = width < 500 ? 42 : 65;
    const x = (value) =>
      left + ((value - lo) / (hi - lo)) * (width - left - 18);
    el("decision-outcomes").setAttribute("viewBox", `0 0 ${width} 200`);
    const tickStep = width < 500 ? 4 : 2;
    const ticks = Array.from(
      { length: Math.floor((hi - lo) / tickStep) + 1 },
      (_, i) => lo + i * tickStep,
    );
    if (ticks.at(-1) !== hi) ticks.push(hi);
    el("decision-outcomes").innerHTML =
      `${ticks.map((value) => `<line x1="${x(value)}" x2="${x(value)}" y1="22" y2="130" class="outcome-grid"/><text x="${x(value)}" y="155" text-anchor="middle">${value}</text>`).join("")}<text x="${(left + width - 18) / 2}" y="190" text-anchor="middle">Final symptom score →</text>${view.groups
        .map(
          (group, l) =>
            `<text x="${left - 12}" y="${l ? 106 : 55}" text-anchor="end">${l ? "High" : "Low"}</text>${group.shown
              .map((index, i) => {
                const person = sample.data[index];
                const cy = (l ? 100 : 49) + ((i % 5) - 2) * 5;
                return `<circle class="outcome-dot" data-outcome-patient="${index}" cx="${x(person.Y)}" cy="${cy}" r="${index === selected ? 6 : 3.5}" fill="var(--arm-${person.A2})" ${index === selected ? 'stroke="var(--text)" stroke-width="2"' : 'opacity=".45"'}><title>Patient ${index + 1}: ${person.Y.toFixed(2)} points</title></circle>`;
              })
              .join("")}`,
        )
        .join("")}`;
  }

  function select(index) {
    el("person").value = index + 1;
    el("person").dispatchEvent(new Event("input", { bubbles: true }));
  }
  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-patient]");
    if (button) {
      const index = Number(button.dataset.patient);
      select(index);
      root.querySelector(`[data-patient="${index}"]`).focus();
    }
  });
  root.addEventListener("keydown", (event) => {
    const button = event.target.closest("[data-patient]");
    if (!button) return;
    const buttons = [
      ...button.parentElement.querySelectorAll("[data-patient]"),
    ];
    const index = buttons.indexOf(button);
    const columns = getComputedStyle(
      button.parentElement,
    ).gridTemplateColumns.split(" ").length;
    const offset = {
      ArrowRight: 1,
      ArrowLeft: -1,
      ArrowDown: columns,
      ArrowUp: -columns,
    }[event.key];
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? buttons.length - 1
          : offset === undefined
            ? null
            : (index + offset + buttons.length) % buttons.length;
    if (next === null) return;
    event.preventDefault();
    const target = Number(buttons[next].dataset.patient);
    select(target);
    root.querySelector(`[data-patient="${target}"]`).focus();
  });

  return {
    update(sample, stage) {
      el("decision-weighting").hidden = stage === 0;
      root.querySelector('[data-stage="2"]').textContent =
        stage === 2
          ? "Sequential weighting applied"
          : "Try sequential weighting";
      const selected = Number(el("person").value) - 1;
      const view = decisionView(sample.data, selected);
      el("person").style.setProperty(
        "--fill",
        `${(selected / (sample.data.length - 1)) * 100}%`,
      );
      view.first.forEach(({ n, high }, a) => {
        const bar = el(`severity-bar-${a}`);
        bar.children[0].style.width = `${n ? (100 * (n - high)) / n : 0}%`;
        bar.children[1].style.width = `${n ? (100 * high) / n : 0}%`;
        bar.setAttribute(
          "aria-label",
          `${treatment(a)} at visit 1: ${percent(n - high, n)} low severity; ${percent(high, n)} high severity.`,
        );
        el(`severity-count-${a}`).textContent =
          `${percent(n - high, n)} low · ${percent(high, n)} high · ${n.toLocaleString("en")} patients`;
      });
      view.groups.forEach((group, l) => {
        const chance = stage ? (l ? 80 : 20) : 50;
        el(`decision-chance-${l}`).textContent = `${chance}%`;
        el(`decision-chance-bar-${l}`).style.width = `${chance}%`;
        el(`severity-total-${l}`).textContent =
          `${group.indices.length.toLocaleString("en")} patients`;
        el(`severity-received-${l}`).textContent =
          `Received treatment: ${group.treated.toLocaleString("en")} / ${group.indices.length.toLocaleString("en")} (${percent(group.treated, group.indices.length)})`;
        const grid = el(`severity-patients-${l}`);
        // Keep the same DOM nodes when only the assignment rule changes, so status crossfades.
        if (grid.dataset.indices !== group.shown.join(",")) {
          grid.innerHTML = group.shown
            .map(
              (index) =>
                `<button type="button" class="cohort-person" data-patient="${index}"><span class="patient-orb" aria-hidden="true"><span></span></span></button>`,
            )
            .join("");
          grid.dataset.indices = group.shown.join(",");
        }
        [...grid.children].forEach((button, i) => {
          const index = group.shown[i];
          const d = sample.data[index];
          button.dataset.treated = d.A2;
          button.dataset.selected = index === selected;
          button.tabIndex =
            index === selected || (!group.shown.includes(selected) && i === 0)
              ? 0
              : -1;
          const label = `Patient ${index + 1}: ${treatment(d.A1).toLowerCase()} at visit 1, ${l ? "high" : "low"} severity, ${treatment(d.A2).toLowerCase()} at visit 2, final score ${d.Y.toFixed(2)}`;
          button.setAttribute("aria-label", label);
          button.setAttribute("aria-pressed", index === selected);
          button.title = label;
          button.querySelector(".patient-orb span").textContent = d.A2
            ? "+"
            : "−";
        });
      });
      const d = sample.data[selected];
      el("selected-first").textContent = treatment(d.A1);
      el("selected-severity").textContent = d.L ? "High" : "Low";
      el("selected-second").textContent = treatment(d.A2);
      el("selected-outcome").textContent = `${d.Y.toFixed(2)} points`;
      el("selected-weight").hidden = stage !== 2;
      const weight = sample.weights[selected];
      const role =
        d.A1 === d.A2
          ? `Contributes to the ${d.A1 ? "both-visits" : "neither-visits"} outcome mean.`
          : "This mixed history informs the treatment model, but neither strategy’s outcome mean.";
      el("selected-weight").textContent =
        `History weight: 1 ÷ (0.500 × ${fmt(weight.observedP2)}) = ${fmt(weight.weight)}. The second probability is fitted for the decision actually received. ${role}`;
      current = { sample, view, selected };
      renderOutcomes(current);
    },
  };
}
