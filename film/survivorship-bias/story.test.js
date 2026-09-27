import test from "node:test";
import assert from "node:assert/strict";
import {
  COHORT,
  DOTS,
  CUSTOMERS_PER_DOT,
  satisfaction,
  retention,
  DURATION,
  SCENES,
  CAPTIONS,
} from "./story.js";

test("every dot reconciles to the fictional cohort and the survey denominator", () => {
  assert.equal(COHORT.started, COHORT.left + COHORT.surveyed);
  assert.equal(DOTS.length * CUSTOMERS_PER_DOT, COHORT.started);
  assert.equal(
    DOTS.filter((d) => d.retained).length * CUSTOMERS_PER_DOT,
    COHORT.surveyed,
  );
  assert.equal(
    DOTS.filter((d) => d.happy).length * CUSTOMERS_PER_DOT,
    COHORT.happy,
  );
  assert.ok(DOTS.filter((d) => d.happy).every((d) => d.retained));
  assert.equal(satisfaction, 0.9);
  assert.equal(retention, 0.1);
});
test("scene and caption timelines cover the film without gaps", () => {
  for (const ranges of [SCENES.map((s) => [s.start, s.end]), CAPTIONS]) {
    assert.equal(ranges[0][0], 0);
    assert.equal(ranges.at(-1)[1], DURATION);
    ranges.forEach(([start, end], i) => {
      assert.ok(end > start);
      if (i) assert.equal(start, ranges[i - 1][1]);
    });
  }
});
