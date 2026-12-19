import { BENEFIT } from "./trajectory-model.js";

export function effectFigure(
  estimate,
  title = "Effect on later health (points)",
) {
  return differenceFigure(title, [
    ["Estimated", estimate],
    ["True total effect", BENEFIT],
  ]);
}

export function differenceFigure(title, rows, decimals = 2) {
  const signed = (n) =>
    (n === 0 ? "" : n > 0 ? "+" : "−") + Math.abs(n).toFixed(decimals);
  return `<figure><figcaption>${title}</figcaption>${rows
    .map(
      ([label, v]) =>
        `<div class="adjustment-bar"><span>${label}</span><strong>${signed(v)}</strong><div aria-hidden="true"><i style="left:${50 + Math.min(v, 0) * 2.5}%;width:${Math.abs(v) * 2.5}%"></i></div></div>`,
    )
    .join(
      "",
    )}<div class="adjustment-axis" aria-hidden="true"><span>−20</span><span>0</span><span>+20</span></div></figure>`;
}
