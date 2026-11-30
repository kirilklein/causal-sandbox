import test from "node:test";
import assert from "node:assert/strict";
import { estimate, EstimationError, fitPropensity } from "./simulation.js";
import { lessonBaseline, lessonResult } from "./lesson-simulation.js";
import {
  extent,
  propensityBaseline,
  propensityCohort,
  propensityContours,
  propensityBalance,
} from "./propensity-experiment.js";

test("assignment controls preserve people and random draws, and reset reproduces the cohort", () => {
  const baseline = propensityCohort(propensityBaseline);
  const changed = propensityCohort({
    ...propensityBaseline,
    age: 2,
    severity: -2,
  });
  const positions = (data) =>
    data.map(({ person, C1, C2, age, severity, jitter }) => ({
      person,
      C1,
      C2,
      age,
      severity,
      jitter,
    }));
  assert.deepEqual(positions(baseline), positions(changed));
  assert.ok(baseline.some((d, i) => d.A !== changed[i].A));
  assert.deepEqual(propensityCohort(propensityBaseline), baseline);
  assert.notDeepEqual(
    propensityCohort({ ...propensityBaseline, seed: 4218 }),
    baseline,
  );
});

test("the treatment-only fit matches IPW raw scores and never reads outcomes", () => {
  const data = propensityCohort({ ...propensityBaseline, age: 2, severity: 2 });
  const fit = fitPropensity(data, ["C"]);
  const existing = estimate(data, ["C"], {
    strict: true,
    predictionPoints: data,
  });
  assert.deepEqual(fit.propensities, existing.propensities);
  assert.deepEqual(
    data.map(fit.predict),
    existing.predictions.map((p) => p.treatment),
  );
  assert.deepEqual(
    fitPropensity(
      data.map(({ C1, C2, A }) => ({ C1, C2, A })),
      ["C"],
    ).propensities,
    fit.propensities,
  );
  assert.ok(fit.propensities.some((p) => p < 0.02 || p > 0.98));
  assert.ok(fit.propensities.every((p) => p > 0 && p < 1));
});

test("preview fits the same single-C sample before and after Try IPW", () => {
  const state = lessonBaseline(3);
  const before = lessonResult(state);
  const after = lessonResult({ ...state, adjusted: true });
  assert.deepEqual(before.propensityData, after.propensityData);
  assert.ok(before.propensityData.every((d) => !("C1" in d) && !("C2" in d)));
  const fit = fitPropensity(before.propensityData, ["C"]);
  assert.deepEqual(
    fit.propensities,
    estimate(after.propensityData, ["C"]).propensities,
  );
  assert.equal(lessonResult(state).ipw, before.ipw);
});

test("contour endpoints lie on the fitted probability, including vertical and horizontal contours", () => {
  for (const beta of [
    [-0.4, 0.8, 0.8],
    [0, 1, 0],
    [0, 0, 1],
    [0, -2, 2],
  ]) {
    const contours = propensityContours(beta);
    assert.equal(contours.length, 3);
    for (const { p, points } of contours) {
      for (const { C1, C2 } of [
        ...points,
        {
          C1: (points[0].C1 + points[1].C1) / 2,
          C2: (points[0].C2 + points[1].C2) / 2,
        },
      ]) {
        assert.ok(
          Math.abs(C1) <= extent + 1e-9 && Math.abs(C2) <= extent + 1e-9,
        );
        assert.ok(
          Math.abs(
            1 / (1 + Math.exp(-beta[0] - beta[1] * C1 - beta[2] * C2)) - p,
          ) < 1e-12,
        );
      }
    }
  }
  assert.deepEqual(propensityContours([0, 0, 0]), []);
  assert.deepEqual(propensityContours([20, 0.1, 0.1]), []);
});

test("bounded controls fit across repeated samples; average coefficients recover assignment relationships", () => {
  const totals = [0, 0, 0];
  for (let seed = 100; seed < 140; seed++) {
    const baseline = fitPropensity(
      propensityCohort({ ...propensityBaseline, seed }),
      ["C"],
    );
    baseline.beta.forEach((b, i) => (totals[i] += b));
    for (const age of [-2, 0, 2]) {
      for (const severity of [-2, 0, 2]) {
        const data = propensityCohort({ seed, age, severity });
        const fit = fitPropensity(data, ["C"]);
        assert.ok(
          fit.propensities.every((p) => Number.isFinite(p) && p > 0 && p < 1),
        );
      }
    }
  }
  [-0.4, 0.8, 0.8].forEach((truth, i) =>
    assert.ok(Math.abs(totals[i] / 40 - truth) < 0.08),
  );
});

test("missing arms and singular fits fail explicitly", () => {
  const data = propensityCohort(propensityBaseline);
  assert.throws(() => fitPropensity([], ["C"]), EstimationError);
  assert.throws(
    () =>
      fitPropensity(
        data.map((d) => ({ ...d, A: 1 })),
        ["C"],
      ),
    EstimationError,
  );
  assert.throws(
    () =>
      fitPropensity(
        data.map((d) => ({ ...d, C2: d.C1 })),
        ["C"],
      ),
    EstimationError,
  );
});

test("one set of IPW weights balances both features in a hand-computed cohort", () => {
  const data = [
    ...Array.from({ length: 5 }, (_, i) => ({
      A: +(i < 4),
      p: 0.8,
      age: 80,
      severity: 10,
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      A: +(i < 1),
      p: 0.2,
      age: 40,
      severity: 0,
    })),
  ];
  const original = structuredClone(data);
  const before = propensityBalance(data);
  const after = propensityBalance(data, true);
  assert.deepEqual(
    before.features.map((f) => f.arms.map((a) => a.mean)),
    [
      [48, 72],
      [2, 8],
    ],
  );
  for (const [f, mean] of [
    [0, 60],
    [1, 5],
  ]) {
    for (const arm of after.features[f].arms) {
      assert.ok(Math.abs(arm.mean - mean) < 1e-12);
      assert.ok(Math.abs(arm.bins[0] - 50) < 1e-12);
      assert.ok(Math.abs(arm.bins[7] - 50) < 1e-12);
      assert.ok(Math.abs(arm.bins.reduce((a, b) => a + b, 0) - 100) < 1e-12);
    }
  }
  assert.ok(Math.abs(after.relativeWeights[4] - 2.5) < 1e-12);
  assert.ok(Math.abs(after.relativeWeights[0] - 0.625) < 1e-12);
  assert.deepEqual(data, original);
});

test("balance retains residual differences and improves average mean gaps across samples", () => {
  const totals = [
    [0, 0],
    [0, 0],
  ];
  for (let seed = 100; seed < 140; seed++) {
    const sample = propensityCohort({ ...propensityBaseline, seed });
    const fit = fitPropensity(sample, ["C"]);
    const data = sample.map((d, i) => ({ ...d, p: fit.propensities[i] }));
    const summaries = [propensityBalance(data), propensityBalance(data, true)];
    summaries.forEach((summary, s) => {
      summary.features.forEach((feature, f) => {
        totals[s][f] += Math.abs(feature.arms[1].mean - feature.arms[0].mean);
        for (const arm of feature.arms)
          assert.ok(
            Math.abs(arm.bins.reduce((a, b) => a + b, 0) - 100) < 1e-10,
          );
      });
      for (const a of [0, 1]) {
        const weights = summary.relativeWeights.filter(
          (_, i) => data[i].A === a,
        );
        assert.ok(
          Math.abs(weights.reduce((a, b) => a + b, 0) - weights.length) < 1e-10,
        );
      }
    });
  }
  for (const f of [0, 1]) {
    assert.ok(totals[1][f] > 0);
    assert.ok(totals[1][f] < totals[0][f] / 4);
  }
});

test("balance reports unusable weights instead of silently clipping them", () => {
  const sample = propensityCohort(propensityBaseline);
  assert.throws(() => propensityBalance(sample, true), EstimationError);
  assert.throws(
    () =>
      propensityBalance(
        sample.map((d) => ({ ...d, p: d.A ? 0 : 1 })),
        true,
      ),
    EstimationError,
  );
  assert.throws(() => propensityBalance([]), EstimationError);
});
