const fmt = (n) => (Number.isFinite(n) ? n.toFixed(2) : "Unavailable");

export function patientContributions(rows, weighted) {
  const groups = [0, 1].map((arm) => {
    const indices = rows.flatMap((row, i) => (row.A === arm ? [i] : []));
    const total = indices.reduce(
      (s, i) => s + (weighted ? rows[i].weight : 1),
      0,
    );
    const mean = total
      ? indices.reduce(
          (s, i) => s + rows[i].Y * (weighted ? rows[i].weight : 1),
          0,
        ) / total
      : NaN;
    const sorted = indices.toSorted((a, b) => rows[a].C - rows[b].C);
    const n = Math.min(12, sorted.length);
    const shown = Array.from(
      { length: n },
      (_, i) =>
        sorted[n === 1 ? 0 : Math.round((i * (sorted.length - 1)) / (n - 1))],
    );
    return { indices, shown, total, mean };
  });
  const values = rows.map((row) => row.Y);
  return {
    groups,
    shares: rows.map(
      (row) => (weighted ? row.weight : 1) / groups[row.A].total,
    ),
    domain: rows.length
      ? [
          Math.floor(Math.min(...values)) - 1,
          Math.ceil(Math.max(...values)) + 1,
        ]
      : [-1, 1],
  };
}

export function ipwPatientPanel() {
  return `<figure class="ipw-patients" aria-labelledby="ipw-patients-title">
    <div class="ipw-patients-heading"><div><span class="ipw-kicker">FROM PEOPLE TO AVERAGES</span><h3 id="ipw-patients-title">Who shapes the average?</h3></div><button id="reveal-ipw" class="primary">Try IPW</button></div>
    <p class="ipw-visual-key">Position is the outcome. Circle area is the contribution to its group’s average.</p>
    <svg id="ipw-patient-plot" role="group" aria-label="Patients at their recorded outcomes. Select a circle to inspect its contribution; arrow keys cycle through patients."><g class="ipw-guides" aria-hidden="true"></g><g class="ipw-dots"></g><g class="ipw-means" aria-hidden="true">${[0, 1].map((a) => `<g data-mean="${a}"><path d="M0 -29V29"/><path class="ipw-mean-diamond" d="M0 -38L4 -34L0 -30L-4 -34Z"/></g>`).join("")}</g></svg>
    <div class="ipw-comparison"><p><span id="ipw-view-label">Unweighted difference</span><strong id="ipw-visual-difference"></strong><span class="ipw-difference-unit">outcome units</span></p><button id="ipw-compare" type="button" hidden>Show before weighting</button></div>
    <div class="ipw-selected" aria-live="polite"><div class="ipw-selected-heading"><strong id="ipw-selected-name"></strong><span id="ipw-selected-risk"></span></div><div class="ipw-selected-values"><div><span>Recorded outcome</span><strong id="ipw-selected-outcome"></strong></div><div><span>Share of group average</span><strong id="ipw-selected-share"></strong></div></div><p id="ipw-selected-reason"></p></div>
    <figcaption id="ipw-patients-caption"></figcaption>
  </figure>`;
}

export function setupIpwPatients() {
  const root = document.querySelector(".ipw-patients");
  const el = (id) => root.querySelector(`#ipw-${id}`);
  const svg = el("patient-plot");
  let rows,
    view,
    selected,
    seed,
    applied = false,
    before = false,
    width = 640;
  const nodes = new Map();
  const x = (value) =>
    24 +
    ((value - view.domain[0]) / (view.domain[1] - view.domain[0])) *
      (width - 48);

  function draw(animate = true) {
    if (!rows) return;
    const weighted = applied && !before;
    view = patientContributions(rows, weighted);
    svg.setAttribute("viewBox", `0 0 ${width} 290`);
    const ticks = [];
    for (
      let value = Math.ceil(view.domain[0] / 2) * 2;
      value <= view.domain[1];
      value += width < 400 ? 4 : 2
    )
      ticks.push(value);
    root.querySelector(".ipw-guides").innerHTML =
      `${ticks.map((value) => `<path class="ipw-grid" d="M${x(value)} 45V250"/><text x="${x(value)}" y="267" text-anchor="middle">${value}</text>`).join("")}${view.groups.map((g, arm) => `<text class="ipw-arm-label" x="0" y="${24 + arm * 117}">${arm ? "Treated" : "Untreated"}</text><text x="${width}" y="${24 + arm * 117}" text-anchor="end">Mean ${fmt(g.mean)}</text>`).join("")}<text x="${width / 2}" y="288" text-anchor="middle">Recorded outcome →</text>`;
    const shown = view.groups.flatMap((g) => g.shown);
    for (const [id, node] of nodes)
      if (!shown.includes(id)) {
        node.remove();
        nodes.delete(id);
      }
    view.groups.forEach((g, arm) => {
      const ordered = g.shown.toSorted((a, b) => rows[a].Y - rows[b].Y);
      ordered.forEach((id, j) => {
        let node = nodes.get(id);
        if (!node) {
          node = document.createElementNS("http://www.w3.org/2000/svg", "g");
          node.setAttribute("class", "ipw-patient");
          node.setAttribute("role", "button");
          node.dataset.patient = id;
          node.innerHTML =
            '<circle class="ipw-hit" r="16"/><circle class="ipw-selection"/><circle class="ipw-ball"/>';
          root.querySelector(".ipw-dots").append(node);
          nodes.set(id, node);
        }
        const radius = 230 * Math.sqrt(view.shares[id]);
        node.style.setProperty("--patient-color", `var(--arm-${arm})`);
        node.setAttribute(
          "transform",
          `translate(${x(rows[id].Y)} ${83 + arm * 117 + ((j % 3) - 1) * 15})`,
        );
        node.setAttribute("tabindex", selected === id ? 0 : -1);
        node.setAttribute("aria-pressed", selected === id);
        node.setAttribute(
          "aria-label",
          `Patient ${id + 1}, ${arm ? "treated" : "untreated"}, risk score ${fmt(rows[id].C)}, outcome ${fmt(rows[id].Y)}, ${(100 * view.shares[id]).toFixed(2)} percent of their group's average`,
        );
        node.querySelector(".ipw-ball").style.transition = animate
          ? ""
          : "none";
        node.querySelector(".ipw-ball").setAttribute("r", radius);
        node.querySelector(".ipw-selection").setAttribute("r", radius + 5);
      });
      const mean = root.querySelector(`[data-mean="${arm}"]`);
      mean.style.display = Number.isFinite(g.mean) ? "" : "none";
      if (Number.isFinite(g.mean)) {
        mean.style.transition = animate ? "" : "none";
        mean.style.transform = `translate(${x(g.mean)}px, ${83 + arm * 117}px)`;
      }
    });
    if (selected !== undefined)
      root.querySelector(".ipw-dots").append(nodes.get(selected));
    el("view-label").textContent = weighted
      ? "Weighted difference"
      : "Unweighted difference";
    el("visual-difference").textContent = fmt(
      view.groups[1].mean - view.groups[0].mean,
    );
    el("compare").hidden = !applied;
    el("compare").textContent = before
      ? "Show weighted"
      : "Show before weighting";
    el("patients-caption").textContent =
      `${shown.length} selected patients spanning risk scores; averages use all ${rows.length.toLocaleString("en")} people. ${weighted ? "The outcomes stay fixed. The averages move because contributions change." : "Within each group, everyone contributes equally."}`;
    const person = rows[selected];
    if (!person) {
      root.querySelector(".ipw-selected").hidden = true;
      return;
    }
    root.querySelector(".ipw-selected").hidden = false;
    const relative =
      view.shares[selected] * view.groups[person.A].indices.length;
    el("selected-name").textContent =
      `Patient ${selected + 1} · ${person.A ? "treated" : "untreated"}`;
    el("selected-risk").textContent = `Risk score ${fmt(person.C)}`;
    el("selected-outcome").textContent = fmt(person.Y);
    el("selected-share").textContent =
      `${(view.shares[selected] * 100).toFixed(2)}%`;
    el("selected-reason").textContent = weighted
      ? `Estimated chance of receiving ${person.A ? "treatment" : "no treatment"} at this risk score: ${(100 * (person.A ? person.propensity : 1 - person.propensity)).toFixed(0)}%. This patient's share is ${relative.toFixed(1)}× their unweighted share.`
      : "Select a patient to follow their contribution. Arrow keys move between patients.";
  }

  root.addEventListener("click", (event) => {
    const node = event.target.closest("[data-patient]");
    if (node) {
      selected = Number(node.dataset.patient);
      draw();
      nodes.get(selected).focus();
    }
  });
  root.querySelector(".ipw-dots").addEventListener("keydown", (event) => {
    const ids = view.groups.flatMap((g) => g.shown);
    if (
      ![
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "Home",
        "End",
        "Enter",
        " ",
      ].includes(event.key)
    )
      return;
    event.preventDefault();
    if (event.key === "Home") selected = ids[0];
    else if (event.key === "End") selected = ids.at(-1);
    else if (event.key.startsWith("Arrow"))
      selected =
        ids[
          (ids.indexOf(selected) +
            (event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 1) +
            ids.length) %
            ids.length
        ];
    draw();
    nodes.get(selected).focus();
  });
  el("compare").addEventListener("click", () => {
    before = !before;
    draw();
  });
  const resize = new ResizeObserver(([entry]) => {
    width = entry.contentRect.width;
    draw(false);
  });
  resize.observe(svg);
  return {
    update(nextRows, revealed, nextSeed) {
      if (nextSeed !== seed) {
        nodes.forEach((node) => node.remove());
        nodes.clear();
        selected = undefined;
        before = false;
      }
      if (revealed !== applied) before = false;
      rows = nextRows;
      applied = revealed;
      seed = nextSeed;
      selected ??= patientContributions(rows, false).groups[1].shown[0] ?? 0;
      draw();
    },
    destroy() {
      resize.disconnect();
    },
  };
}
