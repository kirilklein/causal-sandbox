import test from "node:test";
import assert from "node:assert/strict";
import { timelineSummary } from "./patient-timeline.js";
import { longitudinalSample } from "./longitudinal-simulation.js";

test("timeline means use all matching histories, with separate group denominators", () => {
  const sample = {
    data: [
      { A1: 0, A2: 0, Y: 4 },
      { A1: 0, A2: 0, Y: 8 },
      { A1: 1, A2: 1, Y: 2 },
      { A1: 1, A2: 1, Y: 6 },
      { A1: 0, A2: 1, Y: 100 },
    ],
    weights: [1, 3, 4, 1, 20].map((weight) => ({ weight })),
    supported: true,
  };
  sample.data.forEach(Object.freeze);
  const raw = timelineSummary(sample);
  const weighted = timelineSummary(sample, true);
  assert.deepEqual(raw.means.slice(0, 2), [6, 4]);
  assert.deepEqual(weighted.means.slice(0, 2), [7, 2.8]);
  assert.ok(Number.isNaN(weighted.means[2]));
  assert.deepEqual(
    weighted.groups.map((g) => g.n),
    [2, 2, 1],
  );
  assert.deepEqual(
    weighted.groups.map((g) => g.total),
    [4, 5, 20],
  );
  assert.deepEqual(raw.domain, weighted.domain);
  sample.supported = false;
  assert.ok(timelineSummary(sample, true).means.every(Number.isNaN));
  assert.deepEqual(timelineSummary(sample).means.slice(0, 2), [6, 4]);
});

test("timeline selection and weighting preserve patients and match the existing estimators", () => {
  const randomized = longitudinalSample();
  const confounded = longitudinalSample({ confounded: true });
  const original = structuredClone(confounded);
  for (const selected of [0, 123, 2399]) {
    const before = timelineSummary(randomized, false, selected);
    const raw = timelineSummary(confounded, false, selected);
    const weighted = timelineSummary(confounded, true, selected);
    assert.deepEqual(raw.shown, before.shown);
    assert.deepEqual(raw.shown, weighted.shown);
    assert.ok(raw.shown.includes(selected));
    assert.equal(new Set(raw.shown).size, 48);
    assert.deepEqual(raw.domain, before.domain);
    assert.deepEqual(raw.domain, weighted.domain);
    assert.ok(
      Math.abs(raw.means[1] - raw.means[0] - confounded.unadjusted) < 1e-12,
    );
    assert.ok(
      Math.abs(weighted.means[1] - weighted.means[0] - confounded.ipw) < 1e-12,
    );
  }
  assert.deepEqual(confounded, original);
});
