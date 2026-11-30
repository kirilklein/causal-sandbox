export function renderBalanceCharts(root, before, after, weighted) {
  const current = weighted ? after : before;
  if (!root.children.length) {
    root.innerHTML = before.features
      .map(
        ({ key, label, unit }) => `
      <section class="ps-balance-feature" aria-labelledby="ps-${key}-heading">
        <div class="ps-balance-heading"><h3 id="ps-${key}-heading">${label}</h3><p><span>Mean gap</span> <strong id="ps-${key}-gap"></strong> <span>${unit}</span></p></div>
        <svg class="ps-chart" viewBox="0 0 400 185" role="img" aria-label="${label} distributions">
          <g class="ps-balance-grid"></g>
          ${[1, 0]
            .map(
              (arm) => `<g class="ps-balance-arm ps-balance-arm-${arm}">
            ${Array.from({ length: 8 }, (_, i) => `<rect class="ps-balance-bar" x="${45 + i * 42}" width="42"><title></title></rect>`).join("")}
            <line class="ps-balance-mean" y1="23" y2="140"><title></title></line>
          </g>`,
            )
            .join("")}
          <g class="ps-balance-ticks"></g>
        </svg>
        <p class="ps-balance-means"></p>
      </section>`,
      )
      .join("");
  }
  current.features.forEach((feature, index) => {
    const card = root.children[index];
    const baseline = before.features[index];
    // Both states share a scale, including when an extreme weight fills a bin.
    const ceiling = Math.max(
      30,
      Math.ceil(
        Math.max(
          ...baseline.arms.flatMap((a) => a.bins),
          ...(after?.features[index].arms.flatMap((a) => a.bins) || []),
        ) / 10,
      ) * 10,
    );
    const x = (value) =>
      45 + ((value - feature.min) / (feature.max - feature.min)) * 336;
    const y = (value) => 140 - (value / ceiling) * 110;
    const gap = Math.abs(feature.arms[1].mean - feature.arms[0].mean);
    card.querySelector(`#ps-${feature.key}-gap`).textContent = gap.toFixed(2);
    card.querySelector(".ps-balance-grid").innerHTML = [0, ceiling / 2, ceiling]
      .map(
        (value) =>
          `<path class="ps-grid" d="M45 ${y(value)}H381"/><text x="37" y="${y(value) + 4}" text-anchor="end">${value}%</text>`,
      )
      .join("");
    card.querySelector(".ps-balance-ticks").innerHTML = [
      feature.min,
      (feature.min + feature.max) / 2,
      feature.max,
    ]
      .map(
        (value) =>
          `<text x="${x(value)}" y="164" text-anchor="middle">${value}</text>`,
      )
      .join("");
    const descriptions = [];
    feature.arms.forEach((arm, a) => {
      const name = a ? "Treated" : "Untreated";
      const group = card.querySelector(`.ps-balance-arm-${a}`);
      const bars = group.querySelectorAll("rect");
      arm.bins.forEach((value, i) => {
        const low = feature.min + (i * (feature.max - feature.min)) / 8;
        const high = feature.min + ((i + 1) * (feature.max - feature.min)) / 8;
        const description = `${name}, ${low}–${high}: ${value.toFixed(1)}%`;
        bars[i].style.y = `${y(value)}px`;
        bars[i].style.height = `${140 - y(value)}px`;
        bars[i].dataset.percent = value;
        bars[i].querySelector("title").textContent = description;
        descriptions.push(description);
      });
      const mean = group.querySelector("line");
      mean.style.transform = `translateX(${x(arm.mean)}px)`;
      mean.dataset.mean = arm.mean;
      mean.querySelector("title").textContent =
        `${name} mean: ${arm.mean.toFixed(2)} ${feature.unit}`;
    });
    card
      .querySelector("svg")
      .setAttribute(
        "aria-label",
        `${feature.label}, ${weighted ? "weighted" : "before weighting"}. Mean gap ${gap.toFixed(2)} ${feature.unit}. ${descriptions.join("; ")}.`,
      );
    card.querySelector(".ps-balance-means").textContent =
      `Mean: untreated ${feature.arms[0].mean.toFixed(2)} · treated ${feature.arms[1].mean.toFixed(2)}`;
  });
}
