import test from "node:test";
import assert from "node:assert/strict";
import {
  DURATION,
  healthAt,
  laneAt,
  makeCohort,
  positionAt,
  sceneAt,
  sceneSvg,
} from "./intro-scene.js";

test("all eight people have a shared past and paired structural endpoints", () => {
  const people = makeCohort();
  assert.deepEqual(makeCohort(), people);
  assert.equal(people.length, 8);
  assert.equal(new Set(people.map((p) => p.fork)).size, 8);
  for (const person of people) {
    assert.equal(person.A, +(person.lane > 0));
    assert.ok(Math.abs(person.y1 - person.y0 - 2) < 1e-12);
    for (const t of [0, person.fork / 2, person.fork])
      assert.equal(healthAt(person, t, 0), healthAt(person, t, 1));
    assert.ok(Math.abs(healthAt(person, 1, 0) - person.y0) < 1e-12);
    assert.ok(Math.abs(healthAt(person, 1, 1) - person.y1) < 1e-12);
  }
});

test("front view aligns each paired endpoint and preserves exactly two outcome units", () => {
  for (const compact of [false, true]) {
    const scene = { ...sceneAt(DURATION), compact };
    const positions = makeCohort().map((person) => {
      const untreated = positionAt(person, 1, 0, scene);
      const treated = positionAt(person, 1, 1, scene);
      assert.equal(untreated[0], treated[0]);
      assert.ok(
        Math.abs((untreated[1] - treated[1]) / (compact ? 64 : 48) - 2) < 1e-12,
      );
      assert.ok(Math.abs(laneAt(person, 1) - person.lane) < 1e-12);
      return untreated[0];
    });
    const spacing = positions[1] - positions[0];
    assert.ok(spacing > 0);
    for (let i = 2; i < positions.length; i++)
      assert.ok(Math.abs(positions[i] - positions[i - 1] - spacing) < 1e-10);
  }
});

test("motion precedes treatment and all counterfactuals remain visible", () => {
  const people = makeCohort();
  assert.ok(sceneAt(5).time > 0);
  assert.ok(sceneAt(5).time < Math.min(...people.map((p) => p.fork)));
  const count = (svg, type) =>
    [...svg.matchAll(new RegExp(`data-${type}="`, "g"))].length;
  assert.equal(count(sceneSvg(people, 5), "ghost"), 0);
  assert.equal(count(sceneSvg(people, 6), "ghost"), 1);
  assert.equal(count(sceneSvg(people, 20), "ghost"), 8);
  assert.equal(count(sceneSvg(people, 20), "observed"), 8);
  assert.equal(count(sceneSvg(people, 20), "ghost-point"), 8);
  const frame = sceneSvg(people, 12);
  sceneSvg(people, 20);
  assert.equal(sceneSvg(people, 12), frame);
  let previous = 0;
  for (let t = 0; t <= DURATION; t += 0.1) {
    const state = sceneAt(t);
    assert.ok(state.time >= previous && state.time <= 1);
    assert.doesNotMatch(sceneSvg(people, t), /NaN|Infinity/);
    previous = state.time;
  }
  assert.equal(sceneAt(DURATION).time, 1);
});
