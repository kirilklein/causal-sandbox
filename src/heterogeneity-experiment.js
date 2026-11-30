import { makeNoise } from "./simulation.js";

export function heterogeneitySample({
  seed = 4217,
  selection = 0,
  varying = true,
} = {}) {
  if (!Number.isFinite(selection) || selection < 0 || selection > 1)
    throw new RangeError("Selection must be between 0 and 1.");
  const noise = makeNoise(400, seed);
  const groups = [0, 1].map((C) => {
    const draws = noise.slice(C * 200, (C + 1) * 200);
    const count = 100 + (C ? 1 : -1) * Math.round(50 * selection);
    // Randomize a fixed treatment count within each baseline group.
    const treated = new Set(
      draws
        .map((draw, i) => ({ i, a: draw.a }))
        .sort((a, b) => a.a - b.a)
        .slice(0, count)
        .map(({ i }) => i),
    );
    return draws.map((draw, i) => {
      const A = Number(treated.has(i));
      const y0 = 1 + 1.5 * C + draw.eY;
      const y1 = y0 + (varying ? 1 + 2 * C : 2);
      return { C, A, Y: A ? y1 : y0, y0, y1 };
    });
  });
  return groups.flat();
}

const mean = (values) =>
  values.length
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : null;

// Four cell means are the fitted values of the saturated model Y ~ 1 + A + C + A*C.
// Only observed C, A, and Y enter estimation.
export function heterogeneityEstimates(rows) {
  const cate = [0, 1].map((C) => {
    const means = [0, 1].map((A) =>
      mean(rows.filter((row) => row.C === C && row.A === A).map(({ Y }) => Y)),
    );
    return means.every(Number.isFinite) ? means[1] - means[0] : null;
  });
  if (!cate.every(Number.isFinite)) return { cate, ate: null, att: null };
  return {
    cate,
    ate: mean(rows.map(({ C }) => cate[C])),
    att: mean(rows.filter(({ A }) => A).map(({ C }) => cate[C])),
  };
}

export function heterogeneityTruth(rows) {
  return {
    cate: [0, 1].map((C) =>
      mean(rows.filter((row) => row.C === C).map(({ y0, y1 }) => y1 - y0)),
    ),
    ate: mean(rows.map(({ y0, y1 }) => y1 - y0)),
    att: mean(rows.filter(({ A }) => A).map(({ y0, y1 }) => y1 - y0)),
  };
}
