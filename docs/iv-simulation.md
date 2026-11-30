# Randomized encouragement: simulator and point estimator

This is PR B's isolated foundation. It is not connected to lesson navigation or
the sandbox. Weak-instrument inference belongs in PR C; the interactive chapter
must wait for validated confidence sets.

## World and target

The default sample has 2,400 independent people, seed 4217, encouragement
strength s = 2, and constant treatment effect t = 2. The equations are:

```text
U, eY ~ independent Normal(0, 1)
z, a  ~ independent Uniform(0, 1), independent of U and eY
Z     = 1[z < 0.5]
A(Z)  = 1[a < sigmoid(-0.8 + 1.2 U + s Z)]
Y(A)  = t A + 1.5 U + eY
```

`simulateIV(options, noise?)` reuses `makeNoise`; its independent `jitter`
uniform is z. Unused noise fields have no role in this world. Changing strength
preserves the draws, while changing seed generates a new study. With the same
seed, larger samples extend the existing people. A supplied noise array must
have exactly n rows and valid uniforms and finite U/eY values.

Randomized Z is independent of the potential treatments and outcomes. Z affects
Y only through A, and s >= 0 ensures A(1) >= A(0) for each person. No interference
or treatment versions are modeled. U confounds actual treatment and outcome.
The analyst data contain only `{Z, A, Y}`; U and counterfactual values are excluded.

For finite s > 0, population relevance holds. Under the stated assumptions the
binary-IV ratio identifies the complier average effect. Because Y(1) - Y(0) = t
for everyone, it also equals the population ATE. At s = 0 there are no compliers:
`truth.complierEffect` is null, while the known `truth.ate` remains t.
This truth metadata is never passed to the point estimator.

The simulator accepts positive integer n, unsigned 32-bit seed, finite s >= 0,
and finite t. Invalid settings throw `RangeError`; negative encouragement is
excluded to preserve the specified monotonicity direction. The validation grid
uses s = 0, 0.1, 2 and n = 100, 600, 2400. Extreme finite inputs are not a
validated lesson-control range.

## Estimator contract

`estimateIV(data)` uses observed records only. `groups[0]` and `groups[1]` contain
the encouragement-group count n, mean treatment uptake, and mean outcome.
`uptakeDifference` and `outcomeDifference` are group 1 minus group 0.
`estimate` is their outcome-to-uptake ratio; there is no propensity clipping,
denominator regularization, or silent deletion of rows.

| Status                        | Meaning                                                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `ok`                          | A finite ratio was calculated. This does not establish instrument validity, relevance, or adequate precision.                     |
| `missing-encouragement-group` | At least one group is empty, including an empty dataset. Available group summaries are retained; contrasts and estimate are null. |
| `non-finite-outcome`          | At least one outcome is not a finite number. Counts are retained; summaries, contrasts, and estimate are unavailable.             |
| `zero-first-stage`            | Both groups exist but their observed treatment uptake is identical. Contrasts are retained; estimate is null.                     |
| `numerical-failure`           | Finite input arithmetic produced a non-finite outcome contrast or ratio. Estimate is null.                                        |

Malformed nonbinary Z/A throws `RangeError`. Non-finite outcomes take precedence
over missing groups. Null marks unavailable numbers, never a zero estimate.
Consumers must inspect status before rendering; overflowing group summaries
are null. A tiny nonzero uptake contrast or a negative
sample contrast remains a valid calculation and is not suppressed.

At s = 0, random sample imbalance often yields a finite ratio. Neither that ratio
nor a large sample restores identification. Report identification using the
known experimental setting separately from the calculation's status.

## Validation

Run `node --test src/iv-simulation.test.js` or the full `npm test` suite.
Tests intervene on Z using the same latent draws to check monotonicity and
exclusion; check reproducibility, sample prefixes, constant effects, data
separation, invalid settings, unequal group sizes, label reversal, missing
groups, zero and negative contrasts, numerical failure, and extreme ratios.

Across 80 independent seeds 100–179 at the default strong setting, the mean IV
estimate was 2.043, the confounded treated-minus-untreated mean was 3.226, and the
mean uptake contrast was 0.375. This is a finite-sample check, not a claim of
unbiasedness or a guarantee for an individual study. Zero-strength checks use
contrasts rather than means or variances of weak-IV ratios.

An independent NumPy 1.26.4 check used all combinations of n = 100/600/2400,
s = 0/0.1/2, and seeds 100–119. Two-stage least squares agreed on all 180 finite
ratios; maximum absolute difference was 3.42e-11. Nine seed-100 reference values
are retained in the test suite. The reference calculation on observed data was:

```python
z, a, y = np.array([[r["Z"], r["A"], r["Y"]] for r in data]).T
x = np.column_stack((np.ones(len(z)), z))
a_hat = x @ np.linalg.lstsq(x, a, rcond=None)[0]
reference = np.linalg.lstsq(
    np.column_stack((np.ones(len(z)), a_hat)), y, rcond=None
)[0][1]
```

Python/NumPy are reference-validation tools, not application or test dependencies.
Hand-calculated tests separately check undefined denominators. This validation
does not establish confidence-set coverage; PR C must validate the selected
weak-instrument test and its inversion independently.

For the causal assumptions and target, see [Hernán and Robins (2006)](https://pubmed.ncbi.nlm.nih.gov/16755261/).
