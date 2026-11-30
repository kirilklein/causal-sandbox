import test from "node:test";
import assert from "node:assert/strict";
import {
  landscapePopulation,
  landscapeSummary,
} from "./confounding-landscape-model.js";

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, `${a} != ${b}`);
test("constructed population reverses the pooled comparison while each slice benefits", () => {
  const data = landscapePopulation();
  const summary = landscapeSummary(data);
  assert.equal(data.length, 50);
  assert.deepEqual(
    summary.slices.map((s) => s.arms[1].n),
    [1, 3, 5, 7, 9],
  );
  close(summary.arms[1].mean, 5.6);
  close(summary.arms[0].mean, 4.4);
  close(summary.pooledDifference, 1.2);
  assert.deepEqual(summary.standardized, [6, 4]);
  for (const s of summary.slices) close(s.arms[1].mean - s.arms[0].mean, -2);
});
test("each supported setting preserves overlap and a fixed effect; either zero pathway removes confounding", () => {
  for (const selection of [0, 0.25, 0.5, 0.75, 1]) {
    for (const prognosis of [0, 0.25, 0.5, 0.75, 1]) {
      const data = landscapePopulation(selection, prognosis);
      const s = landscapeSummary(data);
      close(s.effect, -2);
      close(s.standardizedDifference, -2);
      for (const slice of s.slices) {
        assert.equal(slice.arms[0].n + slice.arms[1].n, 10);
        assert.ok(slice.arms.every((a) => a.n > 0));
      }
      if (!selection || !prognosis) close(s.pooledDifference, -2);
      for (const p of data) {
        assert.ok(p.y0 >= 0 && p.y0 <= 10);
        assert.ok(p.y1 >= 0 && p.y1 <= 10);
      }
    }
  }
});
test("selection changes treatment receipt but preserves people and their potential outcomes", () => {
  const a = landscapePopulation(0);
  const b = landscapePopulation(1);
  assert.deepEqual(
    a.map(({ a, ...p }) => p),
    b.map(({ a, ...p }) => p),
  );
  assert.notDeepEqual(
    a.map((p) => p.a),
    b.map((p) => p.a),
  );
});
