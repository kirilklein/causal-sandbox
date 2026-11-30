import { makeNoise } from "./simulation.js";

export const ivDefaults = { n: 2400, seed: 4217, strength: 2, effect: 2 };

export function simulateIV(options = {}, noise) {
  const { n, seed, strength, effect } = { ...ivDefaults, ...options };
  if (!Number.isSafeInteger(n) || n < 1)
    throw new RangeError("Sample size must be a positive safe integer");
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff)
    throw new RangeError("Seed must be an unsigned 32-bit integer");
  if (!Number.isFinite(strength) || strength < 0)
    throw new RangeError(
      "Encouragement strength must be finite and nonnegative",
    );
  if (!Number.isFinite(effect)) throw new RangeError("Effect must be finite");
  noise ??= makeNoise(n, seed);
  if (noise.length !== n)
    throw new RangeError("Noise length must match sample size");

  // Reuse the independent uniform jitter draw for randomized encouragement.
  const data = noise.map(({ U, a, eY, jitter: z }) => {
    if (
      !Number.isFinite(U) ||
      !Number.isFinite(eY) ||
      !Number.isFinite(a) ||
      a < 0 ||
      a >= 1 ||
      !Number.isFinite(z) ||
      z < 0 ||
      z >= 1
    )
      throw new RangeError("Invalid IV noise draw");
    const Z = +(z < 0.5);
    const A = +(a < 1 / (1 + Math.exp(0.8 - 1.2 * U - strength * Z)));
    const Y = effect * A + 1.5 * U + eY;
    // The analyst receives neither U nor potential treatment/outcome values.
    return { Z, A, Y };
  });
  return {
    data,
    truth: { ate: effect, complierEffect: strength > 0 ? effect : null },
  };
}

export function estimateIV(data) {
  const groups = [0, 1].map(() => ({ n: 0, uptake: null, outcome: null }));
  const sums = [0, 1].map(() => ({ A: 0, Y: 0 }));
  for (const { Z, A, Y } of data) {
    if (![0, 1].includes(Z) || ![0, 1].includes(A))
      throw new RangeError("Z and A must be binary numbers");
    groups[Z].n++;
    sums[Z].A += A;
    sums[Z].Y += Y;
  }
  const result = {
    groups,
    uptakeDifference: null,
    outcomeDifference: null,
    estimate: null,
    status: "missing-encouragement-group",
  };
  if (data.some(({ Y }) => !Number.isFinite(Y)))
    return { ...result, status: "non-finite-outcome" };
  groups.forEach((group, z) => {
    if (group.n) {
      group.uptake = sums[z].A / group.n;
      group.outcome = sums[z].Y / group.n;
    }
  });
  if (groups.some(({ n, outcome }) => n > 0 && !Number.isFinite(outcome))) {
    groups.forEach((group) => {
      if (!Number.isFinite(group.outcome)) group.outcome = null;
    });
    return { ...result, status: "numerical-failure" };
  }
  if (groups.some(({ n }) => n === 0)) return result;
  result.uptakeDifference = groups[1].uptake - groups[0].uptake;
  result.outcomeDifference = groups[1].outcome - groups[0].outcome;
  if (!Number.isFinite(result.outcomeDifference))
    return { ...result, outcomeDifference: null, status: "numerical-failure" };
  if (result.uptakeDifference === 0)
    return { ...result, status: "zero-first-stage" };
  const estimate = result.outcomeDifference / result.uptakeDifference;
  return Number.isFinite(estimate)
    ? { ...result, estimate, status: "ok" }
    : { ...result, status: "numerical-failure" };
}
