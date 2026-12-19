# Visual lesson tracker

Each activity leads with one action and one takeaway. Keep the mechanism, assumptions and terminology in an optional explanation. Move an item to shipped after it merges into dev.

| Foundations activity | Status | What the learner changes and sees | Takeaway | Optional explanation |
| --- | --- | --- | --- | --- |
| Module 5 · Positivity and overlap | Shipped (#343) | Change severity-based assignment across 1,000 patients. Compare the propensity-score distributions with the severity-9 gap and the standardized population estimate. Watch the observed gap move while the true effect stays fixed. The untreated mean disappears when the last untreated patient switches. | A within-severity comparison needs observations in both groups. | Distinguish weak overlap, an absent treatment option, and extrapolation. |
| Module 5 · Hidden confounding | Shipped (#351) | Reveal frailty on the existing patient dots, then separately adjust for it. | Groups balanced on measured severity can still differ on a hidden cause. | Why revealing a variable and adjusting for it are different operations. |
| Module 5 · Model fit | Local review | Switch between a straight line and a quadratic fit on the same observations. Inspect the gap at one severity. | Even when we measure the right confounder, the wrong model shape can bias the estimate. | Why overprediction at the extremes matters here and what a good fit cannot establish. |
| Module 4 · Inverse probability weighting | [Shipped (#344)](https://github.com/kirilklein/causal-sandbox/pull/344) | Give the one untreated patient at severity 9 the weight required to represent that group. | A rare assignment gives an observation more influence. | How inverse probabilities determine weights and why large weights amplify noise. |
| Module 4 · From counts to averages | [Shipped (#345)](https://github.com/kirilklein/causal-sandbox/pull/345) | Select a severity in the paired histogram. Compare the counts with the outcome bars and their gap. | Each group’s average gives more influence to severities with more patients in that group. | Why the benefit is constant in this simulation. |
| Module 4 · Standardization | [Shipped (#345)](https://github.com/kirilklein/causal-sandbox/pull/345) | Apply the full cohort’s severity mix to treated and untreated outcomes. | Comparing both treatments in one target population can change the pooled gap. | How target population shares enter each weighted average. |

See the [Module 4 plan](module-4-plan.md) for the six activities, their order and the checks for each revision.

## What to carry forward from Module 4

### Give each activity a distinct job

Check what learners have already done. Module 2 lets them change who gets treated and see the overall gap reverse while the within-severity gap stays fixed. Module 3 uses the causal graph to justify adjusting for baseline severity. Module 4 asks how to combine the comparisons once we have chosen severity. Module 5 asks whether each comparison has adequate evidence.

The first Module 4 screen earns its place by connecting **counts to influence**. Of the ten sickest patients, nine are treated and one is untreated. Their low outcomes therefore count much more toward the treated average. The overall **difference** is negative even though both averages are positive. The next screen applies the full study’s severity mix to both averages.

A possible transition into the first activity is “We chose to adjust for severity. Which patients count most toward each group’s average?” Follow with “What happens if we give each severity the same share in both averages?”

In this study each severity makes up 10% of the target population. In general use the target population’s actual shares. The constant +12 benefit and the reversal are features of this example. Neither is required for standardization. A changed estimate alone cannot establish that adjustment was sufficient.

### Reuse the visual decisions

- **Start with the relationship.** Show the full distribution so learners can see who receives treatment. Align the severity slider with the histogram bins. Selecting a bin by touch or keyboard should update the same highlight and outcome comparison.
- **Distinguish inspection from reweighting.** Moving the severity slider selects patients to inspect. Moving the mix slider changes the shares used in the averages. It leaves individual outcomes fixed. Keep the same severity axis and group colors while changing the vertical label from patients to shares.
- **Give each number one job.** Keep the overall gap (−2.93) visible as a reference. Put the selected gap (+12) on a bracket between the outcome bar ends. The histogram already shows counts. A second count chart, a second gap chart and prose repeating the numbers add work.
- **Keep context when it matters.** Define the outcome and follow-up time when posing the study question. Once established, “Outcome” is enough here. Keep exact values available for inspection and assistive technology. Show them directly when learners need them for a calculation.
- **Ask for reasoning.** Drop questions answered by reading a label. A useful prediction is whether changing only the shares can reverse the overall gap. Let learners test it immediately. Use optional explanations for assumptions and exceptions.

### Apply this to the next revision

Write down the prior observation, the new question, what the learner changes, what stays fixed and the result they can explain. For hidden confounding, start from groups balanced on measured severity. Reveal frailty on the same patients. Revealing it changes what learners can see. Adjusting for it changes the estimate. Keep those actions separate.

Implementation references include [Module 2](../src/foundations-pilot.js), [the activity sequence](../src/foundations-activities.js), [histogram and outcome bars](../src/foundations-experiments.js), [controls](../src/foundations-course.js) and [browser checks](../tests/foundations-browser.mjs). Check the first, middle and last bins, touch and keyboard selection, restored state and narrow screens. Verify the numerical takeaway independently of the layout.
