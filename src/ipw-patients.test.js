import test from "node:test";
import assert from "node:assert/strict";
import { patientContributions } from "./ipw-patients.js";
import { lessonBaseline, lessonResult } from "./lesson-simulation.js";

test("patient contributions normalize separately and reproduce hand-calculated means", () => {
  const rows = [
    { A: 0, C: -1, Y: 2, weight: 1 },
    { A: 0, C: 1, Y: 6, weight: 3 },
    { A: 1, C: 0, Y: 10, weight: 20 },
  ];
  rows.forEach(Object.freeze);
  const raw = patientContributions(rows, false);
  const weighted = patientContributions(rows, true);
  assert.deepEqual(raw.shares, [0.5, 0.5, 1]);
  assert.deepEqual(weighted.shares, [0.25, 0.75, 1]);
  assert.deepEqual(
    raw.groups.map((g) => g.mean),
    [4, 10],
  );
  assert.deepEqual(
    weighted.groups.map((g) => g.mean),
    [5, 10],
  );
  assert.deepEqual(raw.domain, weighted.domain);
  assert.deepEqual(
    raw.groups.map((g) => g.shown),
    weighted.groups.map((g) => g.shown),
  );
  assert.ok(Number.isNaN(patientContributions([], false).groups[0].mean));
});

test("the visualization uses the lesson's exact clipped weights and unchanged observed records", () => {
  for (const selection of [1.2, 5]) {
    const state = { ...lessonBaseline(3), selection };
    const before = lessonResult(state);
    const after = lessonResult({ ...state, adjusted: true });
    const raw = patientContributions(before.ipwPatients, false);
    const weighted = patientContributions(after.ipwPatients, true);
    assert.deepEqual(
      before.ipwPatients.map(({ A, C, Y }) => ({ A, C, Y })),
      after.ipwPatients.map(({ A, C, Y }) => ({ A, C, Y })),
    );
    assert.ok(
      Math.abs(raw.groups[1].mean - raw.groups[0].mean - before.unadjusted) <
        1e-12,
    );
    assert.ok(
      Math.abs(weighted.groups[1].mean - weighted.groups[0].mean - after.ipw) <
        1e-12,
    );
    assert.deepEqual(raw.domain, weighted.domain);
    assert.deepEqual(
      raw.groups.map((g) => g.shown),
      weighted.groups.map((g) => g.shown),
    );
    for (const g of weighted.groups) {
      assert.equal(new Set(g.shown).size, 12);
      assert.ok(
        Math.abs(g.indices.reduce((s, i) => s + weighted.shares[i], 0) - 1) <
          1e-12,
      );
    }
    for (const person of after.ipwPatients) {
      const p = Math.max(0.02, Math.min(0.98, person.propensity));
      assert.equal(person.weight, person.A ? 1 / p : 1 / (1 - p));
    }
  }
});
