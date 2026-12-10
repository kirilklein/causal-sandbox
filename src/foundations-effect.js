import { BENEFIT } from "./trajectory-model.js";

export function effectFigure(
  estimate,
  title = "Effect on later health (points)",
) {
  const signed = (n) => (n >= 0 ? "+" : "−") + Math.abs(n).toFixed(2);
  return `<figure><figcaption>${title}</figcaption>${[
    ["Estimated", estimate],
    ["True total effect", BENEFIT],
  ]
    .map(
      ([label, v]) =>
        `<div class="adjustment-bar"><span>${label}</span><strong>${signed(v)}</strong><div aria-hidden="true"><i style="left:${50 + Math.min(v, 0) * 2.5}%;width:${Math.abs(v) * 2.5}%"></i></div></div>`,
    )
    .join(
      "",
    )}<div class="adjustment-axis" aria-hidden="true"><span>−20</span><span>0</span><span>+20</span></div></figure>`;
}
