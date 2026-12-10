# Visual lesson tracker

Each activity leads with one action and one takeaway. Keep the mechanism, assumptions and terminology in an optional explanation. Move an item to shipped after it merges into dev.

| Foundations activity | Status | What the learner changes and sees | Takeaway | Optional explanation |
| --- | --- | --- | --- | --- |
| Module 5 · Positivity and overlap | Shipped (#343) | Change severity-based assignment across 1,000 patients. Compare the propensity-score distributions with the severity-9 gap and the standardized population estimate. Watch the observed gap move while the true effect stays fixed. The untreated mean disappears when the last untreated patient switches. | A within-severity comparison needs observations in both groups. | Distinguish weak overlap, an absent treatment option, and extrapolation. |
| Module 5 · Hidden confounding | Deferred | Reveal frailty on the existing patient dots, then separately adjust for it. | Groups balanced on measured severity can still differ on a hidden cause. | Why revealing a variable and adjusting for it are different operations. |
| Module 4 · Inverse probability weighting | [Shipped (#344)](https://github.com/kirilklein/causal-sandbox/pull/344) | Give the one untreated patient at severity 9 the weight required to represent that group. | A rare assignment gives an observation more influence. | How inverse probabilities determine weights and why large weights amplify noise. |
| Module 4 · Standardization | In review | Apply the full cohort’s severity mix to treated and untreated outcomes. | Comparing both treatments in one target population can change the pooled gap. | How target population shares enter each weighted average. |
