const stops = [
  "First treatment",
  "Updated health",
  "Second treatment",
  "Final outcome",
];
const fmt = (n) => (Number.isFinite(n) ? n.toFixed(2) : "Unavailable");
const treatment = (a) => (a ? "treated" : "untreated");

export function timelineSummary(sample, weighted = false, selected = 0) {
  const groups = [0, 1, 2].map(() => ({ n: 0, total: 0, sum: 0 }));
  let low = Infinity,
    high = -Infinity;
  sample.data.forEach((d, i) => {
    const g = groups[d.A1 === d.A2 ? d.A1 : 2];
    const weight = weighted ? sample.weights[i].weight : 1;
    g.n++;
    g.total += weight;
    g.sum += weight * d.Y;
    // Include either second decision to keep the axis fixed when its rule changes.
    low = Math.min(low, d.Y + d.A2 - 1);
    high = Math.max(high, d.Y + d.A2);
  });
  const means = groups.map((g, i) =>
    i === 2 || (weighted && !sample.supported) ? NaN : g.sum / g.total,
  );
  const count = Math.min(48, sample.data.length);
  const shown = Array.from({ length: count }, (_, i) =>
    Math.floor((i * sample.data.length) / count),
  );
  if (count && !shown.includes(selected)) shown[count - 1] = selected;
  return {
    groups,
    means,
    shown,
    domain: sample.data.length ? [Math.floor(low), Math.ceil(high)] : [0, 1],
  };
}

export function patientTimeline() {
  return `<section class="patient-timeline" aria-labelledby="timeline-title">
    <div class="timeline-heading"><div><p class="eyebrow">FOLLOW THE SAME PATIENTS</p><h2 id="timeline-title">Two decisions. One patient history.</h2></div><button id="timeline-play" type="button">Play visits</button></div>
    <div class="timeline-stops" role="group" aria-label="Patient timeline">${stops.map((name, i) => `<button type="button" data-stop="${i}" aria-pressed="${i === 0}"><span>${i + 1}</span>${name}</button>`).join("")}</div>
    <p id="timeline-explanation" class="timeline-explanation" aria-live="polite"></p>
    <div class="timeline-plot"><svg id="timeline-svg" aria-label="Selectable patient histories" role="group">
      <defs>${[0, 1].map((a) => `<radialGradient id="timeline-orb-${a}" cx="30%" cy="25%" r="75%"><stop offset="0" stop-color="var(--surface)"/><stop offset=".5" stop-color="var(--arm-${a})"/><stop offset="1" stop-color="var(--arm-${a})"/></radialGradient>`).join("")}</defs>
      <g id="timeline-guides" aria-hidden="true"></g><path id="timeline-trail" aria-hidden="true"/><g id="timeline-trail-stops" aria-hidden="true"></g><g id="timeline-patients"></g><g id="timeline-means" aria-hidden="true">${[0, 1].map((a) => `<g data-mean="${a}"><path d="M0 -26V26"/><text y="-36" text-anchor="middle"></text></g>`).join("")}</g>
    </svg></div>
    <div class="timeline-tools"><label><input id="timeline-flat" type="checkbox"/> Flat view</label><span class="small" id="timeline-legend"></span></div>
    <p class="small timeline-footnote" id="timeline-footnote"></p>
    <div id="timeline-average" class="timeline-average" hidden>
      <div><span id="timeline-mean-label">Observed group means</span><p>Both visits <strong id="timeline-both"></strong> − neither <strong id="timeline-neither"></strong> = <strong id="timeline-difference"></strong></p></div>
      <label id="timeline-weight-control" hidden><input id="timeline-weighted" type="checkbox" checked/> Apply sequential weights</label>
      <p id="timeline-average-note" class="small"></p>
    </div>
    <div class="timeline-person"><label for="timeline-person">Patient <output id="timeline-person-number">1</output></label><input id="timeline-person" type="range" min="1" max="2400" value="1"/><p id="timeline-history" aria-live="polite"></p><p id="timeline-contribution" class="small"></p></div>
  </section>`;
}

export function setupPatientTimeline(onSelect) {
  const el = (id) => document.getElementById(`timeline-${id}`);
  const root = document.querySelector(".patient-timeline");
  const svg = el("svg");
  const ns = "http://www.w3.org/2000/svg";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let sample,
    stage = 0,
    selected = 0,
    stop = 0,
    timer;
  let summary;
  let width = 760;
  const height = 340;
  const nodes = new Map();

  function pause() {
    clearInterval(timer);
    timer = undefined;
    el("play").textContent = "Play visits";
  }

  function point(d, i, at) {
    if (at === 3) {
      const [lo, hi] = summary.domain;
      const group = d.A1 === d.A2 ? d.A1 : 2;
      return [scoreX(d.Y, lo, hi), 90 + group * 85 + ((i % 5) - 2) * 7];
    }
    const compact = width < 560;
    const flat = el("flat").checked;
    const center = compact ? width / 2 : 100 + (at * (width - 185)) / 2;
    const a = at < 2 ? d.A1 : d.A2;
    // Depth separates treatment lanes; small within-lane offsets only separate people.
    const depth = a ? 1 : -1;
    const lane = summary.shown.filter((index) => {
      const other = sample.data[index];
      return (
        (at < 2 ? other.A1 : other.A2) === a && (at === 0 || other.L === d.L)
      );
    });
    const rank = lane.indexOf(summary.shown[i]);
    const x = center + depth * (flat ? 43 : 32) + ((rank % 4) - 1.5) * 13;
    const y =
      (at === 0 ? 160 : d.L ? 115 : 240) -
      depth * (flat ? 0 : 19) +
      (Math.floor(rank / 4) - (Math.ceil(lane.length / 4) - 1) / 2) * 13;
    return [x, y];
  }

  function scoreX(value, lo, hi) {
    const left = width < 560 ? 62 : 100;
    return left + ((value - lo) / (hi - lo)) * (width - left - 25);
  }

  function guides() {
    const compact = width < 560;
    const flat = el("flat").checked;
    if (stop === 3) {
      const [lo, hi] = summary.domain;
      const x = (n) => scoreX(n, lo, hi);
      const step = width < 560 ? 4 : 2;
      const ticks = [];
      for (let n = Math.ceil(lo / step) * step; n <= hi; n += step)
        ticks.push(n);
      return `${ticks.map((n) => `<path class="timeline-grid" d="M${x(n)} 48V293"/><text x="${x(n)}" y="310" text-anchor="middle">${n}</text>`).join("")}${["Neither", "Both", "Mixed"].map((label, i) => `<text x="8" y="${95 + i * 85}">${label}</text>`).join("")}<text x="${width / 2}" y="334" text-anchor="middle">Final score · lower is better</text>`;
    }
    return [0, 1, 2]
      .filter((at) => !compact || at === stop)
      .map((at) => {
        const center = compact ? width / 2 : 100 + (at * (width - 185)) / 2;
        const depth = flat ? 0 : 19;
        return `<g opacity="${at === stop ? 1 : 0.35}"><path class="timeline-plane" d="M${center - 67} ${55 + depth}L${center + 67} ${55 - depth}V${280 - depth}L${center - 67} ${280 + depth}Z"/><text x="${center}" y="27" text-anchor="middle">${["Visit 1", "Health", "Visit 2"][at]}</text>${[0, 1].map((a) => `<text x="${center + (a ? 1 : -1) * (flat ? 43 : 32)}" y="${315 - (a ? 1 : -1) * depth}" text-anchor="middle">${a ? "+" : "−"}</text>`).join("")}${at ? `<text x="${center}" y="62" text-anchor="middle">High severity</text><text x="${center}" y="184" text-anchor="middle">Low severity</text>` : ""}</g>`;
      })
      .join("");
  }

  function draw(animate = true) {
    if (!sample) return;
    const weighted = stage === 2 && el("weighted").checked;
    summary = timelineSummary(sample, weighted, selected);
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    el("guides").innerHTML = guides();
    root
      .querySelectorAll("[data-stop]")
      .forEach((button) =>
        button.setAttribute(
          "aria-pressed",
          Number(button.dataset.stop) === stop,
        ),
      );
    el("flat").disabled = stop === 3;
    el("flat").parentElement.hidden = stop === 3;
    el("average").hidden = stop !== 3;
    el("weight-control").hidden = stage !== 2;
    el("means").style.display = stop === 3 ? "" : "none";
    el("explanation").textContent = [
      "First visit: treatment is randomized. Select a patient, then advance to see their updated health.",
      "First treatment lowers the chance of high severity from 70% to 30%. Each patient is now in their observed low- or high-severity lane.",
      stage === 0
        ? "Second visit: both severity groups have a 50% chance of treatment. Try lesson stage 2 above to make this decision respond to health."
        : "Second visit: high severity gives an 80% chance of treatment; low severity gives 20%. Switch lesson stages 1 and 2 to see who changes lanes.",
      weighted
        ? "The outcomes stay fixed. Rings show each patient's share of their group's weighted mean; the mean markers move."
        : "The same patients now sit at their final scores. Mean markers use everyone in the both-visits and neither-visits groups.",
    ][stop];
    el("legend").textContent =
      stop === 3
        ? "+ / − = treatment at visit 2 · Mixed = one visit only"
        : `+ treated · − untreated at visit ${stop < 2 ? 1 : 2}`;
    el("footnote").textContent =
      `${summary.shown.length} of ${sample.data.length.toLocaleString("en")} patients shown. ${stop === 3 ? "Means use the full sample. Vertical spacing only separates people." : "Movement connects recorded steps; it is not a measured health curve."}`;
    for (const [i, node] of nodes) {
      if (!summary.shown.includes(i)) {
        node.remove();
        nodes.delete(i);
      }
    }
    summary.shown.forEach((i, slot) => {
      let node = nodes.get(i);
      if (!node) {
        node = document.createElementNS(ns, "g");
        node.setAttribute("class", "timeline-patient");
        node.setAttribute("role", "button");
        node.dataset.patient = i;
        node.innerHTML =
          '<circle class="patient-hit" r="13"/><circle class="patient-share"/><circle class="patient-selection" r="11"/><circle class="patient-ball" r="6"/><text class="patient-symbol" text-anchor="middle" y="3"></text>';
        el("patients").append(node);
        nodes.set(i, node);
      }
      const d = sample.data[i];
      const a = stop < 2 ? d.A1 : d.A2;
      const [x, y] = point(d, slot, stop);
      node.style.transition = animate ? "" : "none";
      node.style.transform = `translate(${x}px, ${y}px)`;
      node.dataset.x = x;
      node.dataset.y = y;
      node.dataset.outcome = d.Y;
      node.setAttribute("tabindex", i === selected ? "0" : "-1");
      node.setAttribute("aria-pressed", i === selected);
      node.setAttribute(
        "aria-label",
        `Patient ${i + 1}: ${treatment(d.A1)} at visit 1, ${d.L ? "high" : "low"} severity, ${treatment(d.A2)} at visit 2, final score ${fmt(d.Y)}`,
      );
      node
        .querySelector(".patient-ball")
        .setAttribute("fill", `url(#timeline-orb-${a})`);
      node.querySelector(".patient-symbol").textContent = a ? "+" : "−";
      const share =
        stop === 3 && d.A1 === d.A2 && (!weighted || sample.supported)
          ? (weighted ? sample.weights[i].weight : 1) /
            summary.groups[d.A1].total
          : 0;
      node
        .querySelector(".patient-share")
        .setAttribute("r", 250 * Math.sqrt(share));
      node.querySelector(".patient-share").style.display =
        stop === 3 ? "" : "none";
    });
    // The selected patient stays visible above overlapping spheres and rings.
    el("patients").append(nodes.get(selected));
    const d = sample.data[selected];
    const selectedSlot = summary.shown.indexOf(selected);
    el("trail").setAttribute(
      "d",
      stop === 3 || width < 560
        ? ""
        : Array.from(
            { length: stop + 1 },
            (_, at) =>
              `${at ? "L" : "M"}${point(d, selectedSlot, at).join(" ")}`,
          ).join(" "),
    );
    el("trail-stops").innerHTML =
      stop === 3 || width < 560
        ? ""
        : Array.from({ length: stop }, (_, at) => {
            const [x, y] = point(d, selectedSlot, at);
            return `<circle cx="${x}" cy="${y}" r="3" fill="var(--text)"/>`;
          }).join("");
    el("person-number").textContent = selected + 1;
    el("person").value = selected + 1;
    el("person").max = sample.data.length;
    el("person").style.setProperty(
      "--fill",
      `${(100 * selected) / Math.max(1, sample.data.length - 1)}%`,
    );
    el("history").textContent =
      `Visit 1: ${treatment(d.A1)} → health: ${d.L ? "high" : "low"} severity → visit 2: ${treatment(d.A2)} → final score: ${fmt(d.Y)}.`;
    const group = d.A1 === d.A2 ? summary.groups[d.A1] : null;
    el("contribution").textContent =
      stop !== 3
        ? "Select a ball or use the patient slider. Arrow keys cycle through patients."
        : !group
          ? "This mixed history helps fit treatment probabilities, but contributes to neither strategy's outcome mean."
          : weighted && !sample.supported
            ? "Cannot calculate the weighted comparison: at least one observed history cell is empty."
            : `This patient contributes ${(((weighted ? sample.weights[selected].weight : 1) / group.total) * 100).toFixed(2)}% of the ${d.A1 ? "both-visits" : "neither-visits"} mean. ${weighted ? `History weight: ${fmt(sample.weights[selected].weight)}.` : "Each patient in this group has equal weight."}`;
    el("mean-label").textContent = weighted
      ? "Sequentially weighted means"
      : "Observed group means";
    el("both").textContent = fmt(summary.means[1]);
    el("neither").textContent = fmt(summary.means[0]);
    el("difference").textContent = fmt(summary.means[1] - summary.means[0]);
    el("average-note").textContent = weighted
      ? "This difference is the sequential IPW estimate below. Ring area represents contribution within each group; weighting changes no outcomes."
      : stage === 0
        ? "With randomized decisions, this comparison estimates the total strategy effect. One sample can differ from truth."
        : "This observed difference mixes treatment effects with selection by severity. It is not the true strategy effect.";
    summary.means.slice(0, 2).forEach((mean, a) => {
      const node = root.querySelector(`[data-mean="${a}"]`);
      node.style.display = Number.isFinite(mean) ? "" : "none";
      if (!Number.isFinite(mean)) return;
      const [lo, hi] = summary.domain;
      node.style.transition = animate ? "" : "none";
      node.style.transform = `translate(${scoreX(mean, lo, hi)}px, ${90 + a * 85}px)`;
      node.querySelector("text").textContent = `Mean ${fmt(mean)}`;
    });
  }

  function select(i) {
    selected = i;
    pause();
    draw();
    onSelect(i);
  }
  root.addEventListener("click", (event) => {
    const patient = event.target.closest("[data-patient]");
    if (patient) {
      select(Number(patient.dataset.patient));
      nodes.get(selected).focus();
    }
    const button = event.target.closest("[data-stop]");
    if (button) {
      pause();
      stop = Number(button.dataset.stop);
      draw();
    }
  });
  el("patients").addEventListener("keydown", (event) => {
    if (["Enter", " "].includes(event.key)) {
      event.preventDefault();
      select(Number(event.target.closest("[data-patient]").dataset.patient));
    }
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
      ].includes(event.key)
    )
      return;
    event.preventDefault();
    const ids = summary.shown;
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? ids.length - 1
          : (ids.indexOf(selected) +
              (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1) +
              ids.length) %
            ids.length;
    select(ids[next]);
    nodes.get(selected).focus();
  });
  el("person").addEventListener("input", () =>
    select(Number(el("person").value) - 1),
  );
  el("flat").addEventListener("change", draw);
  el("weighted").addEventListener("change", draw);
  el("play").addEventListener("click", () => {
    if (timer) {
      pause();
      return;
    }
    if (stop === 3) stop = 0;
    draw();
    el("play").textContent = "Pause";
    timer = setInterval(() => {
      stop++;
      draw();
      if (stop === 3) pause();
    }, 1800);
  });
  reduced.addEventListener("change", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  window.addEventListener("pagehide", pause);
  new ResizeObserver(([entry]) => {
    width = entry.contentRect.width;
    draw(false);
  }).observe(svg.parentElement);
  return {
    update(nextSample, nextStage, person) {
      pause();
      if (nextStage === 2 && stage !== 2) {
        stop = 3;
        el("weighted").checked = true;
      }
      sample = nextSample;
      stage = nextStage;
      selected = person;
      draw();
    },
    reset() {
      pause();
      stop = 0;
      el("flat").checked = false;
      el("weighted").checked = true;
    },
  };
}
