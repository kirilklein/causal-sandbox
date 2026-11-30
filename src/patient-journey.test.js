import test from "node:test";
import assert from "node:assert/strict";
import { decisionView } from "./patient-journey.js";
import { longitudinalSample } from "./longitudinal-simulation.js";

test("severity displays count actual records and preserve their observed outcomes", () => {
  const data = [
    { A1: 0, L: 0, A2: 0, Y: 8 },
    { A1: 0, L: 1, A2: 1, Y: 9 },
    { A1: 1, L: 0, A2: 1, Y: 3 },
    { A1: 1, L: 0, A2: 0, Y: 5 },
    { A1: 1, L: 1, A2: 1, Y: 7 },
  ];
  data.forEach(Object.freeze);
  Object.freeze(data);
  const view = decisionView(data, 4);
  assert.deepEqual(view.first, [
    { n: 2, high: 1 },
    { n: 3, high: 1 },
  ]);
  assert.deepEqual(
    view.groups.map((g) => g.indices),
    [
      [0, 2, 3],
      [1, 4],
    ],
  );
  assert.deepEqual(
    view.groups.map((g) => g.treated),
    [1, 2],
  );
  assert.deepEqual(
    view.groups.map((g) => g.shown),
    [
      [0, 2, 3],
      [1, 4],
    ],
  );
  assert.deepEqual(view.domain, [2, 10]);
  assert.deepEqual(decisionView([]).domain, [0, 2]);
});

test("changing the second rule preserves severity groups, displayed identities, and score scale", () => {
  const randomized = longitudinalSample();
  const confounded = longitudinalSample({ confounded: true });
  for (const selected of [0, 431, 1200, 2399]) {
    const before = decisionView(randomized.data, selected);
    const after = decisionView(confounded.data, selected);
    assert.deepEqual(before.first, after.first);
    assert.deepEqual(before.domain, after.domain);
    assert.deepEqual(
      before.groups.map((g) => g.indices),
      after.groups.map((g) => g.indices),
    );
    assert.deepEqual(
      before.groups.map((g) => g.shown),
      after.groups.map((g) => g.shown),
    );
    assert.notDeepEqual(
      before.groups.map((g) => g.treated),
      after.groups.map((g) => g.treated),
    );
    assert.ok(
      after.groups[confounded.data[selected].L].shown.includes(selected),
    );
    for (const group of after.groups) {
      assert.equal(group.shown.length, 24);
      assert.equal(new Set(group.shown).size, 24);
      for (const index of group.shown) {
        assert.ok(group.indices.includes(index));
        assert.ok(confounded.data[index].Y >= after.domain[0]);
        assert.ok(confounded.data[index].Y <= after.domain[1]);
      }
    }
  }
});
