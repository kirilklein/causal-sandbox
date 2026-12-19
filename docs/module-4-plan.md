# Module 4 · Estimate the effect

**Course question** — How would the average outcome change if everyone in the target population received treatment versus nobody?

[Visual design decisions](visual-lesson-tracker.md#what-to-carry-forward-from-module-4) · [Course status](foundations-status.md) · [Activities](../src/foundations-activities.js)

Module 1 defines the comparison. Module 2 shows how treatment assignment can reverse the observed gap. Module 3 uses the graph to choose baseline severity for adjustment. Module 4 now has to turn those within-severity comparisons into one estimate. Module 5 asks what evidence and assumptions support it. Module 6 transfers the reasoning to a different study.

## Work order

[PR #345](https://github.com/kirilklein/causal-sandbox/pull/345) supplies the histogram, outcome bars, gap bracket and severity mix slider. Track the follow-up changes below. Check each box after its change reaches dev and link the PR here.

### Integration status

- Activities 1 and 2 reached dev in [#347](https://github.com/kirilklein/causal-sandbox/pull/347).
- [#349](https://github.com/kirilklein/causal-sandbox/pull/349) merged Activity 3 into the counts branch. The dev snapshot at `78bd894` lacks it. The combined branch restores the population experiment from `999d4ff` and integrates [#348](https://github.com/kirilklein/causal-sandbox/pull/348) for Activity 4.
- Activities 5 and 6 are ready for review on `module4-weighting-synthesis`. Check that the ten sickest patients move from 18% and 2% to 10% in both averages. With varying benefits, the four estimates should read −0.13, +12, +12 and +12. Continue into Module 5 to see what happens when the untreated comparison disappears.

### Activity checklist

- [x] **1 · Which patients count most toward each average?** Start with the severity histogram. Select the sickest patients. Nine of 50 treated patients and one of 50 untreated patients give this severity 18% and 2% of the respective averages’ weight. Make the denominators visible. The learner should explain how the two averages give the same severity different influence.
- [x] **2 · What if both averages used the same mix?** Carry the selected severity into the same chart. Change the vertical unit from counts to shares. Slide from the observed mixes to the study mix. The sickest patients now have 10% weight in each average. Their outcomes stay fixed while the overall gap moves from −2.93 to +12. Name standardization here.
- [ ] **3 · Whose mix should we use?** Replace the arithmetic prompt with mild, original and severe clinic populations. Show both expected outcomes and their difference. In the current simulation both means move and the +12 gap stays fixed. Then try a separate, clearly labeled simulation where benefit varies by severity. Verify the target effect against the weighted average of those benefits. Activities 4–6 use the original study mix and the second simulation’s varying benefits.
- [ ] **4 · How does the predicted benefit vary?** Select a patient in either chart. Compare the predicted difference at their severity (+3 to +21) with the study average (+12). Reuse Module 1’s patient view. Distinguish observed outcomes from predictions. Predict under each treatment choice for the same people, average each set and compare. A model estimates conditional means. It cannot reveal a person’s missing outcome with certainty.
- [ ] **5 · Can we change patient influence instead?** Reuse the IPW blocks. Connect the single untreated patient among the ten sickest to a weight of ten. Show the resulting severity shares alongside the standardization target.
- [ ] **6 · Why do the methods agree here?** Compare the crude gap, standardization, outcome regression and weighting on one scale. Explain why this simulation gives the same adjusted estimates. Agreement alone cannot establish that adjustment was sufficient. Ask what happens if no sick patient goes untreated, then enter Module 5.

## Review each change

Start with Activities 1 and 2 in one PR, then tackle 3, 4 and finally 5–6. Keep the target, outcome and treatment contrast explicit across transitions. Use the target population’s actual shares. Equal shares across severity levels happen only because this study has ten people at each level.

Check one numerical example independently. Verify that selecting a bin only changes what is inspected and that changing the mix only changes the weights. Test both directions of navigation, reload, keyboard and touch at phone and desktop widths. Keep visible numbers tied to the question and place supporting arithmetic in optional detail.
