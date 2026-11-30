import test from "node:test";
import assert from "node:assert/strict";
import {
  heterogeneitySample,
  heterogeneityTruth,
  heterogeneityEstimates,
} from "./heterogeneity-experiment.js";
const close = (actual, expected, tolerance = 1e-10) =>
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${actual} vs ${expected}`,
  );

test("selection changes ATT through composition while potential outcomes and ATE stay fixed", () => {
  const baseline = heterogeneitySample();
  const selected = heterogeneitySample({ selection: 1 });
  assert.deepEqual(
    selected.map(({ C, y0, y1 }) => ({ C, y0, y1 })),
    baseline.map(({ C, y0, y1 }) => ({ C, y0, y1 })),
  );
  for (const [rows, expected] of [
    [baseline, 2],
    [selected, 2.5],
  ]) {
    const truth = heterogeneityTruth(rows);
    close(truth.cate[0], 1);
    close(truth.cate[1], 3);
    close(truth.ate, 2);
    close(truth.att, expected);
    rows.forEach(({ A, Y, y0, y1 }) => assert.equal(Y, A ? y1 : y0));
  }
  assert.deepEqual(
    [0, 1].map((C) => selected.filter((row) => row.C === C && row.A).length),
    [50, 150],
  );
});

test("a constant effect makes all targets coincide at every selection setting", () => {
  for (let step = 0; step <= 10; step++) {
    const varying = heterogeneitySample({ selection: step / 10 });
    const rows = heterogeneitySample({ selection: step / 10, varying: false });
    assert.deepEqual(
      rows.map(({ A }) => A),
      varying.map(({ A }) => A),
    );
    const truth = heterogeneityTruth(rows);
    [...truth.cate, truth.ate, truth.att].forEach((value) => close(value, 2));
  }
});

test("observed cell means recover the hand-computed CATE, ATE, and ATT", () => {
  const rows = [
    { C: 0, A: 0, Y: 2 },
    { C: 0, A: 0, Y: 4 },
    { C: 0, A: 1, Y: 4 },
    { C: 1, A: 0, Y: 10 },
    { C: 1, A: 1, Y: 12 },
    { C: 1, A: 1, Y: 14 },
  ];
  const result = heterogeneityEstimates(rows);
  assert.deepEqual(result.cate, [1, 3]);
  close(result.ate, 2);
  close(result.att, 7 / 3);
  assert.deepEqual(
    heterogeneityEstimates(rows.map((row) => ({ ...row, y0: -999, y1: 999 }))),
    result,
  );
});

test("missing treatment cells make unsupported estimates unavailable", () => {
  const result = heterogeneityEstimates([
    { C: 0, A: 0, Y: 1 },
    { C: 0, A: 1, Y: 2 },
    { C: 1, A: 1, Y: 5 },
  ]);
  assert.deepEqual(result, { cate: [1, null], ate: null, att: null });
  assert.deepEqual(heterogeneityEstimates([]), {
    cate: [null, null],
    ate: null,
    att: null,
  });
});

test("seeded draws reproduce and regression estimates center on their own targets", () => {
  assert.deepEqual(heterogeneitySample(), heterogeneitySample());
  assert.notDeepEqual(
    heterogeneitySample(),
    heterogeneitySample({ seed: 4218 }),
  );
  for (const selection of [0, 1]) {
    const errors = [0, 0, 0, 0];
    for (let seed = 100; seed < 300; seed++) {
      const rows = heterogeneitySample({ seed, selection });
      const estimate = heterogeneityEstimates(rows);
      const truth = heterogeneityTruth(rows);
      [
        estimate.cate[0] - truth.cate[0],
        estimate.cate[1] - truth.cate[1],
        estimate.ate - truth.ate,
        estimate.att - truth.att,
      ].forEach((error, i) => {
        errors[i] += error / 200;
      });
    }
    errors.forEach((error) => close(error, 0, 0.035));
  }
});

test("rounding treatment places preserves the total between slider steps", () => {
  const rows = heterogeneitySample({ selection: 0.01 });
  assert.equal(rows.filter(({ A }) => A).length, 200);
});
