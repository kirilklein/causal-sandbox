import test from "node:test";
import assert from "node:assert/strict";
import { makeNoise } from "./simulation.js";
import { ivDefaults, simulateIV, estimateIV } from "./iv-simulation.js";

test("encouragement is monotone and affects outcomes only through treatment", () => {
  const noise = makeNoise();
  const without = simulateIV(
    {},
    noise.map((d) => ({ ...d, jitter: 0.75 })),
  );
  const withZ = simulateIV(
    {},
    noise.map((d) => ({ ...d, jitter: 0.25 })),
  );
  let compliers = 0;
  without.data.forEach((d, i) => {
    const encouraged = withZ.data[i];
    assert.equal(d.Z, 0);
    assert.equal(encouraged.Z, 1);
    assert.ok(encouraged.A >= d.A);
    compliers += encouraged.A - d.A;
    assert.ok(Math.abs(encouraged.Y - d.Y - 2 * (encouraged.A - d.A)) < 1e-12);
  });
  assert.ok(compliers > noise.length * 0.3);
  assert.deepEqual(withZ.truth, { ate: 2, complierEffect: 2 });
  const zero = simulateIV({ strength: 0 }, noise);
  const zeroSwitched = simulateIV(
    { strength: 0 },
    noise.map((d) => ({ ...d, jitter: 0.25 })),
  );
  assert.deepEqual(
    zero.data.map(({ A, Y }) => ({ A, Y })),
    zeroSwitched.data.map(({ A, Y }) => ({ A, Y })),
  );
  assert.deepEqual(zero.truth, { ate: 2, complierEffect: null });
});

test("world controls preserve people and draws; the analyst sees only Z, A, Y", () => {
  const baseline = simulateIV();
  assert.deepEqual(simulateIV(), baseline);
  assert.notDeepEqual(simulateIV({ seed: 4218 }).data, baseline.data);
  assert.deepEqual(simulateIV({ n: 50 }).data, baseline.data.slice(0, 50));
  for (const strength of [0, 0.1, 1, 4]) {
    const changed = simulateIV({ strength });
    changed.data.forEach((d, i) => {
      const original = baseline.data[i];
      assert.deepEqual(Object.keys(d), ["Z", "A", "Y"]);
      assert.equal(d.Z, original.Z);
      assert.ok(Math.abs(d.Y - original.Y - 2 * (d.A - original.A)) < 1e-12);
    });
  }
  const negative = simulateIV({ effect: -3 });
  negative.data.forEach((d, i) => {
    assert.equal(d.A, baseline.data[i].A);
    assert.equal(d.Z, baseline.data[i].Z);
    assert.ok(Math.abs(d.Y - baseline.data[i].Y + 5 * d.A) < 1e-12);
  });
  assert.deepEqual(negative.truth, { ate: -3, complierEffect: -3 });
});

test("binary-IV ratio matches hand calculations with unequal group sizes", () => {
  const data = [
    { Z: 0, A: 0, Y: 1 },
    { Z: 0, A: 0, Y: 3 },
    { Z: 1, A: 0, Y: 2 },
    { Z: 1, A: 1, Y: 4 },
    { Z: 1, A: 1, Y: 6 },
  ];
  const result = estimateIV(data);
  assert.deepEqual(result.groups, [
    { n: 2, uptake: 0, outcome: 2 },
    { n: 3, uptake: 2 / 3, outcome: 4 },
  ]);
  assert.equal(result.uptakeDifference, 2 / 3);
  assert.equal(result.outcomeDifference, 2);
  assert.equal(result.estimate, 3);
  assert.equal(result.status, "ok");
  // Relabeling encouragement reverses both contrasts and preserves the ratio.
  const reversed = estimateIV(data.map((d) => ({ ...d, Z: 1 - d.Z })));
  assert.equal(reversed.uptakeDifference, -2 / 3);
  assert.equal(reversed.estimate, 3);
  assert.equal(reversed.status, "ok");
  const shifted = estimateIV(data.map((d) => ({ ...d, Y: d.Y - 100 })));
  assert.equal(shifted.estimate, 3);
  assert.equal(estimateIV(data.map((d) => ({ ...d, Y: 0 }))).estimate, 0);
});

test("unavailable ratios retain groups and contrasts with explicit reasons", () => {
  assert.equal(estimateIV([]).status, "missing-encouragement-group");
  const oneGroup = estimateIV([{ Z: 1, A: 1, Y: 2 }]);
  assert.equal(oneGroup.status, "missing-encouragement-group");
  assert.deepEqual(oneGroup.groups, [
    { n: 0, uptake: null, outcome: null },
    { n: 1, uptake: 1, outcome: 2 },
  ]);
  for (const A of [0, 1]) {
    const zero = estimateIV([
      { Z: 0, A, Y: 1 },
      { Z: 1, A, Y: 3 },
    ]);
    assert.equal(zero.status, "zero-first-stage");
    assert.equal(zero.uptakeDifference, 0);
    assert.equal(zero.outcomeDifference, 2);
    assert.equal(zero.estimate, null);
  }
  for (const Y of [NaN, Infinity, null, "2"]) {
    const failed = estimateIV([
      { Z: 0, A: 0, Y },
      { Z: 1, A: 1, Y: 2 },
    ]);
    assert.equal(failed.status, "non-finite-outcome");
    assert.equal(failed.estimate, null);
    assert.equal(failed.groups[0].n, 1);
  }
  const overflow = estimateIV([
    { Z: 0, A: 0, Y: -Number.MAX_VALUE },
    { Z: 1, A: 1, Y: Number.MAX_VALUE },
  ]);
  assert.equal(overflow.status, "numerical-failure");
  assert.equal(overflow.estimate, null);
  const sumOverflow = estimateIV([
    { Z: 0, A: 0, Y: 0 },
    { Z: 1, A: 1, Y: Number.MAX_VALUE },
    { Z: 1, A: 1, Y: Number.MAX_VALUE },
  ]);
  assert.equal(sumOverflow.status, "numerical-failure");
  assert.equal(sumOverflow.groups[1].outcome, null);
  const ratioOverflow = estimateIV([
    { Z: 0, A: 0, Y: -Number.MAX_VALUE / 2 },
    { Z: 1, A: 0, Y: Number.MAX_VALUE / 2 },
    { Z: 1, A: 1, Y: 0 },
  ]);
  assert.equal(ratioOverflow.status, "numerical-failure");
  assert.ok(Number.isFinite(ratioOverflow.outcomeDifference));
  assert.equal(ratioOverflow.estimate, null);
});

test("small nonzero first stages retain extreme estimates without clipping", () => {
  const data = Array.from({ length: 10000 }, (_, i) => ({
    Z: +(i >= 5000),
    A: +(i === 9999),
    Y: +(i >= 5000),
  }));
  const result = estimateIV(data);
  assert.equal(result.uptakeDifference, 1 / 5000);
  assert.equal(result.estimate, 5000);
  assert.equal(result.status, "ok");
});

test("invalid simulator parameters and nonbinary data fail loudly", () => {
  for (const options of [
    { n: 0 },
    { n: 2.5 },
    { n: Infinity },
    { seed: -1 },
    { seed: 2 ** 32 },
    { seed: 0.5 },
    { strength: -1 },
    { strength: NaN },
    { effect: Infinity },
  ])
    assert.throws(() => simulateIV(options), RangeError);
  assert.throws(() => simulateIV({ n: 2 }, []), RangeError);
  const draw = makeNoise(1)[0];
  for (const invalid of [
    { a: 1 },
    { jitter: NaN },
    { U: Infinity },
    { eY: null },
  ])
    assert.throws(
      () => simulateIV({ n: 1 }, [{ ...draw, ...invalid }]),
      RangeError,
    );
  for (const invalid of [{ Z: 2 }, { A: 0.5 }, { Z: true }])
    assert.throws(
      () => estimateIV([{ Z: 0, A: 0, Y: 0, ...invalid }]),
      RangeError,
    );
});

test("strong encouragement recovers the effect across studies despite confounded uptake", () => {
  const ratios = [],
    raw = [],
    uptake = [],
    reduced = [],
    imbalance = [];
  for (let seed = 100; seed < 180; seed++) {
    const noise = makeNoise(ivDefaults.n, seed);
    const { data } = simulateIV({ seed }, noise);
    const result = estimateIV(data);
    assert.equal(result.status, "ok");
    ratios.push(result.estimate);
    uptake.push(result.uptakeDifference);
    reduced.push(result.outcomeDifference);
    const mean = (rows, value) =>
      rows.reduce((s, d) => s + value(d), 0) / rows.length;
    raw.push(
      mean(
        data.filter((d) => d.A === 1),
        (d) => d.Y,
      ) -
        mean(
          data.filter((d) => d.A === 0),
          (d) => d.Y,
        ),
    );
    imbalance.push(
      mean(
        noise.filter((_, i) => data[i].Z === 1),
        (d) => d.U,
      ) -
        mean(
          noise.filter((_, i) => data[i].Z === 0),
          (d) => d.U,
        ),
    );
  }
  const average = (values) => values.reduce((s, v) => s + v, 0) / values.length;
  assert.ok(Math.abs(average(ratios) - 2) < 0.06);
  assert.ok(average(raw) - 2 > 1);
  assert.ok(average(uptake) > 0.3);
  assert.ok(Math.abs(average(reduced) - 2 * average(uptake)) < 0.02);
  assert.ok(Math.abs(average(imbalance)) < 0.02);
  console.log(
    `IV 80-study means: IV ${average(ratios).toFixed(3)}, confounded ${average(raw).toFixed(3)}, uptake ${average(uptake).toFixed(3)}.`,
  );
});

test("zero strength loses identification even when a sample ratio is computable", () => {
  let finite = 0;
  for (const n of [100, 2400]) {
    let uptake = 0,
      reduced = 0;
    for (let seed = 200; seed < 280; seed++) {
      const { data, truth } = simulateIV({ n, seed, strength: 0 });
      assert.equal(truth.complierEffect, null);
      const result = estimateIV(data);
      uptake += result.uptakeDifference / 80;
      reduced += result.outcomeDifference / 80;
      if (result.status === "ok") finite++;
    }
    assert.ok(Math.abs(uptake) < 0.03);
    assert.ok(Math.abs(reduced) < 0.15);
  }
  assert.ok(finite > 100);
});

test("IV agrees with independent NumPy two-stage least-squares references", () => {
  // NumPy 1.26.4: regress A on [1,Z], then Y on [1,fitted A], both via lstsq.
  // Fixed seed 100; no simulator truth is used in either reference regression.
  for (const [n, strength, reference] of [
    [100, 0, 3.59218527287655],
    [100, 0.1, 3.27107227666615],
    [100, 2, 2.48635884541245],
    [600, 0, -16.0800228729345],
    [600, 0.1, -2.16512923622252],
    [600, 2, 1.73339647552316],
    [2400, 0, -14.2963052410333],
    [2400, 0.1, -0.505531047221684],
    [2400, 2, 1.87784333204295],
  ]) {
    const { data } = simulateIV({ n, strength, seed: 100 });
    const result = estimateIV(data);
    assert.equal(result.status, "ok");
    assert.ok(Math.abs(result.estimate - reference) < 1e-9);
  }
});
